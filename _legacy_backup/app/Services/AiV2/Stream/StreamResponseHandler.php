<?php

namespace App\Services\AiV2\Stream;

use Symfony\Component\HttpFoundation\StreamedResponse;

class StreamResponseHandler
{
    /**
     * Create a Laravel StreamedResponse with SSE headers
     */
    public function createStream(callable $callback): StreamedResponse
    {
        return response()->stream(function () use ($callback) {
            // Disable output buffering
            while (ob_get_level()) {
                ob_end_flush();
            }

            // Flush initial ping to open connection
            echo ": open\n\n";
            flush();

            $emitter = function (string $type, $data) {
                $payload = json_encode($data, JSON_UNESCAPED_UNICODE);
                echo "event: {$type}\n";
                echo "data: {$payload}\n\n";
                flush();
            };

            $callback($emitter);

            echo "event: done\n";
            echo "data: [DONE]\n\n";
            flush();
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
