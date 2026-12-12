<?php

namespace Tests\Feature;

use App\Models\CitizenReport;
use App\Models\MaintenanceTask;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReportWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        Storage::fake('public');
    }

    /**
     * Build a real 1x1 PNG without relying on the GD extension.
     */
    private function fakeImage(string $name = 'road.png'): UploadedFile
    {
        $png = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
        );
        $path = tempnam(sys_get_temp_dir(), 'ai_img_') . '.png';
        file_put_contents($path, $png);

        return new UploadedFile($path, $name, 'image/png', null, true);
    }

    private function submitReport(): array
    {
        $response = $this->post('/api/v1/reports', [
            'location' => 'Jl. Raya Darmo',
            'latitude' => -7.2891,
            'longitude' => 112.7367,
            'category' => 'pothole',
            'description' => 'Lubang dalam di lajur kiri.',
            'reporter_name' => 'Warga Uji',
            'image' => $this->fakeImage(),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(201);

        return $response->json('data');
    }

    public function test_report_uses_highest_confidence_detection_and_real_severity(): void
    {
        Http::fake([
            '*predict*' => Http::response([
                'success' => true,
                'device' => 'cpu',
                'detections' => [
                    ['class_id' => 1, 'class_name' => 'debris', 'confidence' => 0.41, 'box' => [1, 2, 3, 4], 'severity' => 'LOW'],
                    ['class_id' => 0, 'class_name' => 'pothole', 'confidence' => 0.92, 'box' => [5, 6, 7, 8], 'severity' => 'HIGH'],
                ],
            ], 200),
        ]);

        $data = $this->submitReport();

        $this->assertSame('pothole', $data['ai_predicted_class']);
        $this->assertEqualsWithDelta(0.92, $data['ai_confidence'], 0.001);
        $this->assertSame('HIGH', $data['severity']);
        $this->assertGreaterThan(80, $data['severity_score']);
    }

    public function test_report_without_detections_is_not_marked_high(): void
    {
        Http::fake([
            '*predict*' => Http::response([
                'success' => true,
                'device' => 'cpu',
                'detections' => [],
            ], 200),
        ]);

        $data = $this->submitReport();

        $this->assertSame('UNKNOWN', $data['severity']);
        $this->assertSame(0, $data['severity_score']);
        $this->assertNull($data['ai_predicted_class']);
    }

    public function test_report_with_unreachable_ai_service_still_persists_as_unknown(): void
    {
        // Both the configured host and 127.0.0.1 fail: the report must still be
        // stored, but never as a fabricated HIGH severity.
        Http::fake([
            '*predict*' => Http::failedConnection(),
        ]);

        $data = $this->submitReport();

        $this->assertSame('UNKNOWN', $data['severity']);
        $this->assertSame(0, $data['severity_score']);
    }

    public function test_full_work_order_lifecycle_and_duplicate_guard(): void
    {
        Http::fake([
            '*predict*' => Http::response([
                'success' => true,
                'device' => 'cpu',
                'detections' => [
                    ['class_id' => 0, 'class_name' => 'pothole', 'confidence' => 0.9, 'box' => [1, 2, 3, 4], 'severity' => 'HIGH'],
                ],
            ], 200),
        ]);

        $report = CitizenReport::where('tracking_code', $this->submitReport()['tracking_code'])->firstOrFail();

        $supervisor = User::where('username', 'supervisor')->firstOrFail();
        $maintenance = User::where('username', 'maintenance')->firstOrFail();

        // 1. Create the work order
        $create = $this->actingAs($supervisor, 'sanctum')->postJson('/api/v1/maintenance/work-orders', [
            'citizen_report_id' => $report->id,
            'assigned_team' => 'Tim Reaksi Cepat PU',
            'priority' => 'HIGH',
        ]);
        $create->assertStatus(201);
        $taskId = $create->json('data.id');

        // 2. Duplicate work order for the same report is rejected
        $this->actingAs($supervisor, 'sanctum')->postJson('/api/v1/maintenance/work-orders', [
            'citizen_report_id' => $report->id,
        ])->assertStatus(409);

        // 3. Cannot jump straight to Resolved
        $this->actingAs($maintenance, 'sanctum')
            ->patchJson("/api/v1/maintenance/work-orders/{$taskId}/status", ['status' => 'Verification Pending'])
            ->assertStatus(422);

        // 4. Valid transitions
        $this->actingAs($maintenance, 'sanctum')
            ->patchJson("/api/v1/maintenance/work-orders/{$taskId}/status", ['status' => 'In progress'])
            ->assertOk();
        $this->actingAs($maintenance, 'sanctum')
            ->patchJson("/api/v1/maintenance/work-orders/{$taskId}/status", ['status' => 'Verification Pending'])
            ->assertOk();

        // 5. Rejecting sends the crew back to work instead of a dead-end state
        $this->actingAs($supervisor, 'sanctum')
            ->postJson("/api/v1/maintenance/work-orders/{$taskId}/verify", ['approved' => false, 'notes' => 'Perlu penambalan ulang.'])
            ->assertOk();
        $this->assertSame('In progress', MaintenanceTask::findOrFail($taskId)->status);

        // 6. Re-submit and approve
        $this->actingAs($maintenance, 'sanctum')
            ->patchJson("/api/v1/maintenance/work-orders/{$taskId}/status", ['status' => 'Verification Pending'])
            ->assertOk();
        $this->actingAs($supervisor, 'sanctum')
            ->postJson("/api/v1/maintenance/work-orders/{$taskId}/verify", ['approved' => true])
            ->assertOk();

        $this->assertSame('Resolved', MaintenanceTask::findOrFail($taskId)->status);
        $this->assertSame('Closed', $report->fresh()->status);
    }

    public function test_analytics_endpoint_returns_real_counts(): void
    {
        Http::fake(['*predict*' => Http::response(['success' => true, 'detections' => []], 200)]);
        $this->submitReport();

        $analyst = User::where('username', 'analyst')->firstOrFail();

        $this->actingAs($analyst, 'sanctum')
            ->getJson('/api/v1/analytics?range=7d')
            ->assertOk()
            ->assertJsonPath('data.totals.reports', 1)
            ->assertJsonPath('data.range_days', 7);
    }

    public function test_report_status_transitions_are_guarded(): void
    {
        Http::fake(['*predict*' => Http::response(['success' => true, 'detections' => []], 200)]);
        $report = CitizenReport::where('tracking_code', $this->submitReport()['tracking_code'])->firstOrFail();
        $supervisor = User::where('username', 'supervisor')->firstOrFail();

        // Submitted -> Closed is not allowed
        $this->actingAs($supervisor, 'sanctum')
            ->patchJson("/api/v1/supervisor/citizen-reports/{$report->id}/status", ['status' => 'Closed'])
            ->assertStatus(422);

        // Valid path: Submitted -> Under Review -> Accepted -> Closed
        $this->actingAs($supervisor, 'sanctum')
            ->patchJson("/api/v1/supervisor/citizen-reports/{$report->id}/status", ['status' => 'Under Review'])
            ->assertOk();
        $this->actingAs($supervisor, 'sanctum')
            ->patchJson("/api/v1/supervisor/citizen-reports/{$report->id}/status", ['status' => 'Accepted'])
            ->assertOk();
        $this->actingAs($supervisor, 'sanctum')
            ->patchJson("/api/v1/supervisor/citizen-reports/{$report->id}/status", ['status' => 'Closed'])
            ->assertOk();

        // Closed is terminal
        $this->actingAs($supervisor, 'sanctum')
            ->patchJson("/api/v1/supervisor/citizen-reports/{$report->id}/status", ['status' => 'Submitted'])
            ->assertStatus(422);
    }

    public function test_ai_preview_proxy_requires_auth_and_forwards_inference(): void
    {
        Http::fake([
            '*predict*' => Http::response([
                'success' => true,
                'device' => 'cpu',
                'detections' => [
                    ['class_id' => 0, 'class_name' => 'pothole', 'confidence' => 0.88, 'box' => [1, 2, 3, 4], 'severity' => 'HIGH'],
                ],
            ], 200),
        ]);

        // Unauthenticated preview is rejected
        $this->post('/api/v1/ai/preview', ['file' => $this->fakeImage()], ['Accept' => 'application/json'])
            ->assertStatus(401);

        $supervisor = User::where('username', 'supervisor')->firstOrFail();

        $this->actingAs($supervisor, 'sanctum')
            ->post('/api/v1/ai/preview', ['file' => $this->fakeImage()], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('detections.0.class_name', 'pothole');
    }
}
