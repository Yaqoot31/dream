<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RealtimeBridge
{
    public function dispatch(string $event, array $payload): void
    {
        $url = config('services.node_realtime.url');
        $secret = config('services.node_realtime.secret');
        if (!$url || !$secret) {
            return;
        }

        try {
            Http::timeout(2)
                ->withHeaders(['X-RentKr-Internal-Key' => $secret])
                ->post($url, [
                    'event' => $event,
                    'payload' => $payload,
                    'timestamp' => now()->toIso8601String(),
                ]);
        } catch (\Throwable $e) {
            Log::warning('Realtime webhook dispatch skipped', ['event' => $event, 'error' => $e->getMessage()]);
        }
    }
}
