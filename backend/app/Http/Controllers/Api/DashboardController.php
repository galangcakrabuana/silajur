<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CitizenReport;
use App\Models\MaintenanceTask;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class DashboardController extends Controller
{
    /**
     * Admin console summary — all values are read from the database.
     */
    public function admin(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'admin',
            'title' => 'Administrator Command Console',
            'summary' => [
                'total_users' => User::count(),
                'active_users' => User::where('is_active', true)->count(),
                'total_reports' => CitizenReport::count(),
                'total_work_orders' => MaintenanceTask::count(),
                'database_driver' => DB::connection()->getDriverName(),
                'ai_service' => $this->aiServiceStatus(),
            ],
        ]);
    }

    /**
     * Admin: full user provisioning list (used by AdminDashboard).
     */
    public function users(Request $request): JsonResponse
    {
        $users = User::with('roles')->orderBy('id')->get()->map(fn (User $user) => [
            'id' => $user->id,
            'username' => $user->username,
            'name' => $user->name,
            'email' => $user->email,
            'is_active' => $user->is_active,
            'roles' => $user->roles->map(fn ($role) => [
                'name' => $role->name,
                'label' => $role->label,
            ]),
        ]);

        return response()->json([
            'success' => true,
            'data' => $users,
        ]);
    }

    /**
     * Admin: real health probe for database + AI inference service.
     */
    public function health(Request $request): JsonResponse
    {
        $database = ['status' => 'offline', 'driver' => DB::connection()->getDriverName()];
        try {
            DB::select('select 1');
            $database['status'] = 'online';
        } catch (\Throwable $e) {
            $database['error'] = $e->getMessage();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'database' => $database,
                'ai_service' => $this->aiServiceStatus(),
            ],
        ]);
    }

    /**
     * Supervisor console summary — real counts.
     */
    public function supervisor(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'role' => 'supervisor',
            'title' => 'Infrastructure Supervisor Command Center',
            'summary' => [
                'open_reports' => CitizenReport::whereNotIn('status', ['Closed', 'Rejected'])->count(),
                'high_severity_reports' => CitizenReport::where('severity', 'HIGH')->count(),
                'pending_verification' => MaintenanceTask::where('status', 'Verification Pending')->count(),
                'active_work_orders' => MaintenanceTask::whereNotIn('status', ['Resolved'])->count(),
                'reports_by_status' => CitizenReport::select('status', DB::raw('count(*) as total'))
                    ->groupBy('status')
                    ->pluck('total', 'status'),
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
                'reports_awaiting_review' => CitizenReport::whereIn('status', ['Submitted', 'Under Review'])->count(),
                'high_severity_reports' => CitizenReport::where('severity', 'HIGH')->count(),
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
                'pending' => MaintenanceTask::where('status', 'Pending')->count(),
                'in_progress' => MaintenanceTask::where('status', 'In progress')->count(),
                'verification_pending' => MaintenanceTask::where('status', 'Verification Pending')->count(),
                'resolved' => MaintenanceTask::where('status', 'Resolved')->count(),
            ],
        ]);
    }

    /**
     * Analyst summary — real aggregates.
     */
    public function analyst(Request $request): JsonResponse
    {
        $data = $this->analyticsData(30);

        return response()->json([
            'success' => true,
            'role' => 'analyst',
            'title' => 'Infrastructure Intelligence Analytics',
            'summary' => [
                'total_reports' => $data['totals']['reports'],
                'total_work_orders' => $data['totals']['work_orders'],
                'avg_resolution_hours' => $data['avg_resolution_hours'],
                'avg_ai_confidence_pct' => $data['avg_ai_confidence_pct'],
                'maintenance_efficiency_pct' => $data['maintenance_efficiency_pct'],
                'range_days' => $data['range_days'],
            ],
        ]);
    }

    /**
     * Analytics endpoint shared by AnalystDashboard and AnalyticsView.
     * Everything is computed from citizen_reports + maintenance_tasks.
     */
    public function analytics(Request $request): JsonResponse
    {
        $days = match ($request->query('range', '7d')) {
            '30d' => 30,
            '90d' => 90,
            default => 7,
        };

        return response()->json([
            'success' => true,
            'data' => $this->analyticsData($days),
        ]);
    }

    private function analyticsData(int $days): array
    {
        $since = Carbon::now()->subDays($days - 1)->startOfDay();
        $reports = CitizenReport::where('created_at', '>=', $since)->get();
        $tasksInRange = MaintenanceTask::where('created_at', '>=', $since)->get();

        $reportedByDay = $reports->groupBy(fn ($r) => $r->created_at->toDateString())
            ->map->count();

        $resolvedByDay = $tasksInRange
            ->filter(fn ($t) => $t->status === 'Resolved' && $t->completed_at !== null)
            ->groupBy(fn ($t) => $t->completed_at->toDateString())
            ->map->count();

        $dailySeries = [];
        for ($i = 0; $i < $days; $i++) {
            $date = Carbon::now()->subDays($days - 1 - $i)->toDateString();
            $dailySeries[] = [
                'date' => $date,
                'reported' => (int) ($reportedByDay[$date] ?? 0),
                'resolved' => (int) ($resolvedByDay[$date] ?? 0),
            ];
        }

        $resolvedTasks = $tasksInRange->filter(
            fn ($t) => $t->started_at !== null && $t->completed_at !== null
        );
        $avgResolution = $resolvedTasks->isNotEmpty()
            ? round($resolvedTasks->avg(fn ($t) => $t->started_at->diffInMinutes($t->completed_at)) / 60, 1)
            : null;

        $confidences = $reports->pluck('ai_confidence')->filter(fn ($c) => $c !== null);
        $avgConfidence = $confidences->isNotEmpty()
            ? round(((float) $confidences->avg()) * 100, 1)
            : null;

        $analyzed = $reports->filter(fn ($r) => $r->ai_predicted_class !== null)->count();
        $detectionRate = $reports->isNotEmpty()
            ? round(($analyzed / $reports->count()) * 100, 1)
            : null;

        $resolvedInRange = $tasksInRange->where('status', 'Resolved')->count();
        $efficiency = $tasksInRange->isNotEmpty()
            ? round(($resolvedInRange / $tasksInRange->count()) * 100, 1)
            : null;

        return [
            'range_days' => $days,
            'totals' => [
                'reports' => $reports->count(),
                'work_orders' => $tasksInRange->count(),
                'reports_open' => $reports->whereNotIn('status', ['Closed', 'Rejected'])->count(),
                'reports_closed' => $reports->where('status', 'Closed')->count(),
            ],
            'status_breakdown' => $reports->groupBy('status')->map->count()
                ->map(fn ($count, $status) => ['status' => $status, 'count' => $count])->values(),
            'category_breakdown' => $reports->groupBy('category')->map->count()
                ->map(fn ($count, $category) => ['category' => $category, 'count' => $count])
                ->sortByDesc('count')->values(),
            'daily_series' => $dailySeries,
            'avg_resolution_hours' => $avgResolution,
            'avg_ai_confidence_pct' => $avgConfidence,
            'detection_rate_pct' => $detectionRate,
            'maintenance_efficiency_pct' => $efficiency,
        ];
    }

    private function aiServiceStatus(): array
    {
        $base = rtrim((string) config('services.ai.url', 'http://127.0.0.1:8001'), '/');

        try {
            $response = Http::timeout(3)->get($base . '/health');
            if (! $response->successful()) {
                return ['status' => 'offline', 'url' => $base, 'http_status' => $response->status()];
            }

            $json = $response->json();

            return [
                'status' => 'online',
                'url' => $base,
                'device' => $json['device'] ?? null,
                'models' => $json['models'] ?? null,
                'severity_strategy' => $json['severity_strategy'] ?? null,
            ];
        } catch (\Throwable $e) {
            return ['status' => 'offline', 'url' => $base, 'error' => $e->getMessage()];
        }
    }
}
