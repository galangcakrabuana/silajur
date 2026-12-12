<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AiController extends Controller
{
    /**
     * Authenticated preview proxy. Keeps the AI service private (API key stays
     * server-side) and avoids exposing the inference port to the browser.
     */
    public function preview(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|image|max:10240',
        ]);

        $file = $request->file('file');
        $contents = file_get_contents($file->getRealPath());

        if ($contents === false || $contents === '') {
            return response()->json([
                'success' => false,
                'message' => 'Gagal membaca berkas gambar.',
            ], 422);
        }

        $url = rtrim((string) config('services.ai.url', 'http://127.0.0.1:8001'), '/') . '/predict';

        try {
            $http = Http::timeout((int) config('services.ai.timeout', 15));
            if ($key = config('services.ai.key')) {
                $http = $http->withHeaders(['X-API-Key' => $key]);
            }

            $response = $http
                ->attach('file', $contents, $file->getClientOriginalName())
                ->post($url);
        } catch (\Throwable $e) {
            \Log::warning("AI preview request failed: {$e->getMessage()}");

            return response()->json([
                'success' => false,
                'message' => 'Layanan AI tidak dapat dijangkau.',
            ], 503);
        }

        $payload = $response->json();

        if (! $response->successful() || ! is_array($payload)) {
            return response()->json([
                'success' => false,
                'message' => is_array($payload) ? ($payload['detail'] ?? 'Layanan AI mengembalikan error.') : 'Layanan AI mengembalikan error.',
            ], $response->successful() ? 502 : $response->status());
        }

        return response()->json($payload, 200);
    }
}
