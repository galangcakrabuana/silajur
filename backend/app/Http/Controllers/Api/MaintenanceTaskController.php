<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CitizenReport;
use App\Models\MaintenanceTask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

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

        $woCode = 'WO-' . date('Y') . '-' . str_pad((string) (MaintenanceTask::count() + 1), 4, '0', STR_PAD_LEFT);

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

        // Update citizen report status
        $report->status = 'Accepted';
        $report->admin_notes = "Surat Perintah Kerja {$woCode} telah diterbitkan ke {$task->assigned_team}. Menunggu pelaksanaan lapangan.";
        $report->save();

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

        if ($request->approved) {
            $task->status = 'Resolved';
            if ($task->citizenReport) {
                $task->citizenReport->status = 'Closed';
                $task->citizenReport->admin_notes = 'Pekerjaan perbaikan jalan telah lolos verifikasi akhir pengawas dinas. Laporan ditutup dengan status SELESAI.';
                $task->citizenReport->save();
            }
        } else {
            $task->status = 'Rejected';
            if ($task->citizenReport) {
                $task->citizenReport->admin_notes = 'Hasil perbaikan memerlukan perbaikan ulang oleh tim lapangan: ' . ($request->notes ?? '');
                $task->citizenReport->save();
            }
        }

        if ($request->has('notes')) {
            $task->notes = $request->notes;
        }

        $task->save();

        return response()->json([
            'success' => true,
            'message' => $request->approved ? 'Verifikasi disetujui. Tiket perbaikan resmi selesai.' : 'Perbaikan ditolak untuk pengerjaan ulang.',
            'data' => $task,
        ]);
    }
}
