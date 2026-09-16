<?php

header('Content-Type: text/plain');

echo "=== INVALIDACIÓN DE OPCACHE PARA AT2RNCONTROLLER.PHP ===\n\n";

$targetFile = realpath(__DIR__ . '/../app/Http/Controllers/Informes/At2rNController.php');

echo "Target File Path: {$targetFile}\n";

if (function_exists('opcache_is_script_cached')) {
    echo "Is script cached in OPcache: " . (opcache_is_script_cached($targetFile) ? "YES" : "NO") . "\n";
}

if (function_exists('opcache_invalidate')) {
    $inv = opcache_invalidate($targetFile, true);
    echo "opcache_invalidate() result: " . ($inv ? "SUCCESS (Invalidated in Web Server OPcache!)" : "FAILED") . "\n";
}

if (function_exists('opcache_reset')) {
    $res = opcache_reset();
    echo "opcache_reset() result: " . ($res ? "SUCCESS (Full OPcache Reset!)" : "FAILED") . "\n";
}

// Clear compiled blade views:
$viewsDir = realpath(__DIR__ . '/../storage/framework/views');
if ($viewsDir && is_dir($viewsDir)) {
    $files = glob($viewsDir . '/*.php');
    $count = 0;
    foreach ($files as $file) {
        if (is_file($file)) {
            @unlink($file);
            $count++;
        }
    }
    echo "Compiled blade view files deleted: {$count}\n";
}

echo "\nDone!\n";
