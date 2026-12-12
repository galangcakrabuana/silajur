<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CitizenReport;
use App\Models\MaintenanceTask;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MaintenanceTaskController extends Controller
{
    /**
     * Get all Work Orders (PRD Bab 15 & 21)
     */
    public function index(Request $request): JsonResponse
    {
        $tasks = MaintenanceTask::with('citizenReport')->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $tasks,
        ]);
    }

    /**
     * Supervisor: Issue new Work Order from Citizen Report (PRD Bab 15.4)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'citizen_report_id' => 'required|exists:citizen_reports,id',
            'assigned_team' => 'nullable|string',
            'priority' => 'nullable|string|in:HIGH,MEDIUM,LOW',
            'notes' => 'nullable|string',
        ]);

        $report = CitizenReport::findOrFail($validated['citizen_report_id']);

        // Idempotency guard: a citizen report must only ever produce one WO.
        $existing = MaintenanceTask::where('citizen_report_id', $report->id)->first();
        if ($existing) {
            return response()->json([
                'success' => false,
                'message' => "Laporan {$report->tracking_code} sudah memiliki Surat Perintah Kerja ({$existing->work_order_code}).",
                'data' => $existing,
            ], 409);
        }

        try {
            $task = DB::transaction(function () use ($report, $validated) {
                // Build the code from max(id) instead of count() so deletions
                // cannot produce a duplicate code.
                $nextNumber = ((int) MaintenanceTask::max('id')) + 1;
                $woCode = 'WO-' . date('Y') . '-' . str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);

                $task = MaintenanceTask::create([
                    'work_order_code' => $woCode,
                    'citizen_report_id' => $report->id,
                    'issue' => "Perbaikan: {$report->category} ({$report->location})",
                    'location' => $report->location,
                    'latitude' => $report->latitude,
                    'longitude' => $report->longitude,
                    'category' => $report->category,
                    'priority' => $validated['priority'] ?? 'HIGH',
                    'assigned_team' => $validated['assigned_team'] ?? 'Tim Reaksi Cepat PU',
                    'status' => 'Pending',
                    'notes' => $validated['notes'] ?? $report->description,
                    'before_photo' => $report->media_path,
                ]);

                $report->status = 'Accepted';
                $report->admin_notes = "Surat Perintah Kerja {$woCode} telah diterbitkan ke {$task->assigned_team}. Menunggu pelaksanaan lapangan.";
                $report->save();

                return $task;
            });
        } catch (QueryException $e) {
            // Unique(citizen_report_id) or work_order_code collision — most
            // likely two supervisors submitting at the same time.
            return response()->json([
                'success' => false,
                'message' => 'Work order untuk laporan ini sudah ada atau sedang diproses.',
            ], 409);
        }

        return response()->json([
            'success' => true,
            'message' => 'Surat Perintah Kerja (WO) berhasil diterbitkan.',
            'data' => $task,
        ], 201);
    }

    /**
     * Maintenance Team: Update status (Mulai pengerjaan, Ajukan verifikasi)
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|string|in:In progress,Verification Pending,Resolved,Rejected',
            'notes' => 'nullable|string',
            'after_photo' => 'nullable|string',
        ]);

        $task = MaintenanceTask::findOrFail($id);

        // Enforce a small, explicit state machine instead of allowing any
        // status jump (e.g. Resolved straight from Pending).
        $allowedTransitions = [
            'Pending' => ['In progress'],
            'In progress' => ['Verification Pending'],
            'Rejected' => ['In progress'],
            'Verification Pending' => [],
            'Resolved' => [],
        ];

        if ($task->status !== $request->status
            && ! in_array($request->status, $allowedTransitions[$task->status] ?? [], true)) {
            return response()->json([
                'success' => false,
                'message' => "Transisi status tidak valid: {$task->status} → {$request->status}.",
                'allowed_from_current_status' => $allowedTransitions[$task->status] ?? [],
            ], 422);
        }

        DB::transaction(function () use ($task, $request) {
            $task->status = $request->status;

            if ($request->status === 'In progress' && ! $task->started_at) {
                $task->started_at = now();
                if ($task->citizenReport) {
                    $task->citizenReport->admin_notes = 'Tim Reaksi Cepat PU sedang melakukan pengerjaan fisik di lokasi.';
                    $task->citizenReport->save();
                }
            }

            if ($request->status === 'Verification Pending') {
                $task->completed_at = now();
                if ($request->has('after_photo')) {
                    $task->after_photo = $request->after_photo;
                }
                if ($task->citizenReport) {
                    $task->citizenReport->admin_notes = 'Pekerjaan fisik selesai dilakukan. Sedang menunggu inspeksi verifikasi pengawas dinas.';
                    $task->citizenReport->save();
                }
            }

            if ($request->has('notes')) {
                $task->notes = $request->notes;
            }

            $task->save();
        });

        return response()->json([
            'success' => true,
            'message' => 'Status pengerjaan berhasil diperbarui.',
            'data' => $task,
        ]);
    }

    /**
     * Supervisor: Post-Repair Verification approval (PRD Bab 16)
     */
    public function verify(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'approved' => 'required|boolean',
            'notes' => 'nullable|string',
        ]);

        $task = MaintenanceTask::findOrFail($id);

        if ($task->status !== 'Verification Pending') {
            return response()->json([
                'success' => false,
                'message' => "Hanya Work Order berstatus 'Verification Pending' yang dapat diverifikasi. Status saat ini: {$task->status}.",
            ], 422);
        }

        DB::transaction(function () use ($task, $request) {
            if ($request->approved) {
                $task->status = 'Resolved';
                if ($task->citizenReport) {
                    $task->citizenReport->status = 'Closed';
                    $task->citizenReport->admin_notes = 'Pekerjaan perbaikan jalan telah lolos verifikasi akhir pengawas dinas. Laporan ditutup dengan status SELESAI.';
                    $task->citizenReport->save();
                }
            } else {
                // Send the job back to the crew instead of leaving it in a
                // terminal "Rejected" state with no available next action.
                $task->status = 'In progress';
                $task->completed_at = null;
                if ($task->citizenReport) {
                    $task->citizenReport->status = 'Accepted';
                    $task->citizenReport->admin_notes = 'Hasil perbaikan memerlukan perbaikan ulang oleh tim lapangan: ' . ($request->notes ?? '');
                    $task->citizenReport->save();
                }
            }

            if ($request->has('notes')) {
                $task->notes = $request->notes;
            }

            $task->save();
        });

        return response()->json([
            'success' => true,
            'message' => $request->approved ? 'Verifikasi disetujui. Tiket perbaikan resmi selesai.' : 'Perbaikan ditolak untuk pengerjaan ulang.',
            'data' => $task,
        ]);
    }
}
