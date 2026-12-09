<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'supervisor',
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.username', 'supervisor')
            ->assertJsonPath('data.default_dashboard', '/supervisor/dashboard');

        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'supervisor',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username']);
    }

    public function test_supervisor_can_access_supervisor_dashboard_but_forbidden_on_admin(): void
    {
        $user = User::where('username', 'supervisor')->first();

        // 1. Can access supervisor dashboard
        $response = $this->actingAs($user, 'sanctum')->getJson('/api/v1/dashboard/supervisor');
        $response->assertStatus(200)
            ->assertJsonPath('role', 'supervisor');

        // 2. Forbidden on admin dashboard
        $forbidden = $this->actingAs($user, 'sanctum')->getJson('/api/v1/dashboard/admin');
        $forbidden->assertStatus(403)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Forbidden. Insufficient role permissions.');
    }

    public function test_admin_can_access_admin_dashboard(): void
    {
        $admin = User::where('username', 'admin')->first();

        $response = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/dashboard/admin');
        $response->assertStatus(200)
            ->assertJsonPath('role', 'admin');
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/api/v1/dashboard/supervisor');
        $response->assertStatus(401);
    }
}
