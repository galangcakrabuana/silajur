<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CitizenReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CitizenReportController extends Controller
{
    /**
     * Submit new public citizen report with mandatory photo & YOLO inference (PRD Bab 7 & 14)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'location' => 'required|string|max:255',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'category' => 'required|string|in:pothole,water,cracking,guardrail,debris,other',
            'description' => 'required|string',
            'reporter_name' => 'nullable|string|max:100',
            'image' => 'required|image|max:10240', // Wajib Foto Bukti (Max 10MB)
        ]);

        $trackingCode = 'SBY-' . date('Y') . '-' . strtoupper(Str::random(4)) . rand(10, 99);

        // Store original uploaded image on the configured public disk
        $imageFile = $request->file('image');
        $mediaPath = $imageFile->store('citizen_reports', 'public');

        // Run automated YOLO inference via Python Service (PRD Bab 7 & 8).
        // Defaults are UNKNOWN/0 — a photo with no detection must never be
        // reported as a HIGH severity hazard.
        $aiDetectionResults = null;
        $predictedClass = null;
        $confidence = null;
        $severity = 'UNKNOWN';
        $severityScore = 0;

        $aiBaseUrl = rtrim((string) config('services.ai.url', 'http://127.0.0.1:8001'), '/');
        $candidateUrls = array_values(array_unique([
            $aiBaseUrl . '/predict',
            'http://127.0.0.1:8001/predict',
        ]));

        $imageName = $imageFile->getClientOriginalName();
        $imageContents = '';
        try {
            $imageContents = Storage::disk('public')->get($mediaPath);
        } catch (\Throwable $e) {
            \Log::warning("Gagal membaca foto laporan {$mediaPath}: {$e->getMessage()}");
        }

        if ($imageContents === '') {
            $candidateUrls = []; // nothing to send; store the report as UNKNOWN
        }

        // Try each candidate independently. A connection failure on the first
        // host must still fall through to the next one (the previous code let
        // ConnectionException escape straight to the outer catch).
        foreach ($candidateUrls as $candidateUrl) {
            try {
                $aiRequest = Http::timeout((int) config('services.ai.timeout', 15));
                if ($aiKey = config('services.ai.key')) {
                    $aiRequest = $aiRequest->withHeaders(['X-API-Key' => $aiKey]);
                }

                $aiResponse = $aiRequest
                    ->attach('file', $imageContents, $imageName)
                    ->post($candidateUrl);

                if (! $aiResponse->successful()) {
                    \Log::warning("AI inference HTTP {$aiResponse->status()} from {$candidateUrl}");
                    continue;
                }

                $aiData = $aiResponse->json();
                $aiDetectionResults = $aiData;

                $detections = is_array($aiData['detections'] ?? null) ? $aiData['detections'] : [];

                if ($detections !== []) {
                    // Pick the most confident detection, not merely the first
                    // box emitted by the model.
                    usort($detections, fn ($a, $b) => ($b['confidence'] ?? 0) <=> ($a['confidence'] ?? 0));

                    $primary = $detections[0];
                    $predictedClass = $primary['class_name'] ?? null;
                    $confidence = isset($primary['confidence']) ? (float) $primary['confidence'] : null;
                    $severity = strtoupper((string) ($primary['severity'] ?? 'UNKNOWN'));
                    if (! in_array($severity, ['HIGH', 'MEDIUM', 'LOW'], true)) {
                        $severity = 'UNKNOWN';
                    }

                    if ($confidence !== null) {
                        $severityScore = match ($severity) {
                            'HIGH' => (int) min(98, round(75 + ($confidence * 23))),
                            'MEDIUM' => (int) min(74, round(45 + ($confidence * 29))),
                            'LOW' => (int) min(44, round(15 + ($confidence * 29))),
                            default => 0,
                        };
                    }
                }

                break; // stop after the first successful inference
            } catch (\Throwable $e) {
                \Log::warning("AI inference failed at {$candidateUrl}: {$e->getMessage()}");
            }
        }

        $report = CitizenReport::create([
            'tracking_code' => $trackingCode,
            'location' => $validated['location'],
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'category' => $validated['category'],
            'description' => $validated['description'],
            'reporter_name' => $validated['reporter_name'] ?? null,
            'media_path' => $mediaPath,
            'ai_detection_results' => $aiDetectionResults,
            'ai_predicted_class' => $predictedClass,
            'ai_confidence' => $confidence,
            'severity' => $severity,
            'severity_score' => $severityScore,
            'status' => 'Submitted',
            'admin_notes' => $aiDetectionResults
                ? 'Laporan telah diterima dan dianalisis otomatis oleh model AI YOLO11. Menunggu verifikasi supervisor dinas terkait.'
                : 'Laporan telah diterima. Analisis AI tidak tersedia saat ini, sehingga laporan menunggu verifikasi manual supervisor dinas terkait.',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Laporan berhasil dibuat dan dianalisis model AI.',
            'data' => [
                'id' => $report->id,
                'tracking_code' => $report->tracking_code,
                'location' => $report->location,
                'category' => $report->category,
                'status' => $report->status,
                'severity' => $report->severity,
                'severity_score' => $report->severity_score,
                'ai_predicted_class' => $report->ai_predicted_class,
                'ai_confidence' => $report->ai_confidence,
                'created_at' => $report->created_at->format('Y-m-d H:i:s'),
            ],
        ], 201);
    }

    /**
     * Track status by tracking code (PRD Bab 14.4 & 21)
     */
    public function show(string $trackingCode): JsonResponse
    {
        $report = CitizenReport::where('tracking_code', strtoupper(trim($trackingCode)))->first();

        if (! $report) {
            return response()->json([
                'success' => false,
                'message' => 'Laporan dengan kode pelacakan tersebut tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'tracking_code' => $report->tracking_code,
                'location' => $report->location,
                'coordinates' => $report->latitude && $report->longitude ? [
                    'lat' => $report->latitude,
                    'lng' => $report->longitude,
                ] : null,
                'category' => $report->category,
                'status' => $report->status,
                'severity' => $report->severity,
                'severity_score' => $report->severity_score,
                'ai_predicted_class' => $report->ai_predicted_class,
                'ai_confidence' => $report->ai_confidence,
                'ai_analyzed' => $report->ai_detection_results !== null,
                'admin_notes' => $report->admin_notes,
                'created_at' => $report->created_at->format('d F Y, H:i') . ' WIB',
            ],
        ]);
    }

    /**
     * Internal endpoint: List reports for supervisor (PRD Bab 9 & 14)
     */
    public function index(Request $request): JsonResponse
    {
        $reports = CitizenReport::orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $reports,
        ]);
    }

    /**
     * Internal endpoint: Update status & notes by supervisor (PRD Bab 14.4)
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|string|in:Submitted,Under Review,Accepted,Linked to Event,Rejected,Closed',
            'admin_notes' => 'nullable|string',
        ]);

        $report = CitizenReport::findOrFail($id);

        // Keep the report lifecycle consistent. A closed ticket must not jump
        // back to Submitted, and a brand-new report cannot be closed directly.
        $allowedTransitions = [
            'Submitted' => ['Under Review', 'Accepted', 'Rejected'],
            'Under Review' => ['Accepted', 'Rejected'],
            'Accepted' => ['Linked to Event', 'Closed', 'Rejected'],
            'Linked to Event' => ['Closed', 'Rejected'],
            'Rejected' => ['Under Review', 'Accepted'],
            'Closed' => [],
        ];

        if ($request->status !== $report->status
            && ! in_array($request->status, $allowedTransitions[$report->status] ?? [], true)) {
            return response()->json([
                'success' => false,
                'message' => "Transisi status laporan tidak valid: {$report->status} → {$request->status}.",
                'allowed_from_current_status' => $allowedTransitions[$report->status] ?? [],
            ], 422);
        }

        $report->status = $request->status;
        if ($request->has('admin_notes')) {
            $report->admin_notes = $request->admin_notes;
        }
        $report->save();

        return response()->json([
            'success' => true,
            'message' => 'Status laporan berhasil diperbarui.',
            'data' => $report,
        ]);
    }
}
