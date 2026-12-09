<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function admin(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'admin',
            'title' => 'Administrator Command Console',
            'summary' => [
                'total_users' => 5,
                'active_models' => ['YOLOv8-Road-Defects-v1'],
                'inference_service_status' => 'online',
                'pending_jobs' => 0,
            ],
        ]);
    }

    public function supervisor(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'supervisor',
            'title' => 'Infrastructure Supervisor Command Center',
            'summary' => [
                'active_events' => 12,
                'unverified_observations' => 4,
                'high_priority_hazards' => 3,
                'active_teams' => 5,
            ],
        ]);
    }

    public function field(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'field_officer',
            'title' => 'Field Inspection & Evidence Upload',
            'summary' => [
                'assigned_inspections' => 2,
                'pending_upload_reviews' => 1,
            ],
        ]);
    }

    public function maintenance(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'maintenance_officer',
            'title' => 'Maintenance Dispatch & Work Orders',
            'summary' => [
                'active_work_orders' => 6,
                'pending_verification' => 2,
                'completed_today' => 3,
            ],
        ]);
    }

    public function analyst(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'analyst',
            'title' => 'Infrastructure Intelligence Analytics',
            'summary' => [
                'recurrent_pothole_corridors' => ['Jl. Raya Darmo', 'Jl. Mayjen Sungkono'],
                'avg_repair_resolution_hours' => 18.4,
            ],
        ]);
    }
}
