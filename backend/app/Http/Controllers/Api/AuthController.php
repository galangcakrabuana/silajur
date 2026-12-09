<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Authenticate user with username & password (PRD Section 4.1 - 4.3)
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::with('roles.permissions')->where('username', $request->username)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['Kredensial username atau password salah.'],
            ]);
        }

        if (! $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun dinonaktifkan. Silakan hubungi Administrator.',
            ], 403);
        }

        // Revoke older tokens if needed or issue a new scoped token
        $user->tokens()->delete();
        $token = $user->createToken('road-intelligence-auth')->plainTextToken;

        $primaryRole = $user->roles->first();

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data' => [
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'username' => $user->username,
                    'name' => $user->name,
                    'email' => $user->email,
                    'roles' => $user->roles->map(fn($r) => [
                        'name' => $r->name,
                        'label' => $r->label,
                        'dashboard_url' => $r->dashboard_url,
                    ]),
                    'permissions' => $user->getAllPermissions(),
                ],
                'default_dashboard' => $primaryRole ? $primaryRole->dashboard_url : '/login',
            ],
        ]);
    }

    /**
     * Invalidate current token / session (PRD Section 4.4)
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.',
        ]);
    }

    /**
     * Get authenticated user profile with roles & permissions
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('roles.permissions');

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->roles->map(fn($r) => [
                    'name' => $r->name,
                    'label' => $r->label,
                    'dashboard_url' => $r->dashboard_url,
                ]),
                'permissions' => $user->getAllPermissions(),
            ],
        ]);
    }
}
