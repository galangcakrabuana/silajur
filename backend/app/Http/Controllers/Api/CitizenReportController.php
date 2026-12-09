<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CitizenReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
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

        // Store original uploaded image
        $imageFile = $request->file('image');
        $mediaPath = $imageFile->store('citizen_reports', 'public');
        $fullImagePath = storage_path('app/public/' . $mediaPath);

        // Run automated YOLO inference via Python Service (PRD Bab 7 & 8)
        $aiDetectionResults = null;
        $predictedClass = null;
        $confidence = null;
        $severity = 'HIGH';
        $severityScore = 80;

        try {
            // Container to host gateway or direct localhost
            $aiHost = env('AI_SERVICE_URL', 'http://host.containers.internal:8001/predict');
            
            $aiResponse = Http::timeout(8)
                ->attach('file', file_get_contents($fullImagePath), $imageFile->getClientOriginalName())
                ->post($aiHost);

            if (!$aiResponse->successful()) {
                // fallback to localhost
                $aiResponse = Http::timeout(8)
                    ->attach('file', file_get_contents($fullImagePath), $imageFile->getClientOriginalName())
                    ->post('http://127.0.0.1:8001/predict');
            }

            if ($aiResponse->successful()) {
                $aiData = $aiResponse->json();
                $aiDetectionResults = $aiData;

                if (!empty($aiData['detections'])) {
                    $primary = $aiData['detections'][0];
                    $predictedClass = $primary['class_name'] ?? null;
                    $confidence = $primary['confidence'] ?? null;
                    $severity = $primary['severity'] ?? 'HIGH';
                    
                    // Score calculation based on confidence and severity
                    $severityScore = $severity === 'HIGH' 
                        ? (int) min(98, round(75 + ($confidence * 23))) 
                        : (int) min(75, round(50 + ($confidence * 20)));
                }
            }
        } catch (\Throwable $e) {
            // Keep going even if AI service has network delay
            \Log::warning("AI Inference failed for report: " . $e->getMessage());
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
            'admin_notes' => 'Laporan telah diterima dan diuji otomatis oleh model AI YOLO11. Menunggu verifikasi supervisor dinas terkait.',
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
