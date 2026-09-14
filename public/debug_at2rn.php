<?php

require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Http\Controllers\Informes\At2rNController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

header('Content-Type: text/plain');

echo "=== DIAGNÓSTICO EN EJECUCIÓN APACHE (DEBUG_AT2RN.PHP) ===\n\n";

echo "Database Name: " . DB::connection()->getDatabaseName() . "\n";
echo "Database Host: " . DB::connection()->getConfig('host') . "\n";

$ctrl = app(At2rNController::class);
$req = Request::create('/informes/at2r-n', 'GET', [
    'ano' => 2026,
    'mes' => 'JULIO',
    'prof' => 'TODAS',
    'medico' => 'TODOS',
    'sexo' => 'AMBOS',
    'jornada' => 'TODAS'
]);
$res = $ctrl->index($req);

$finalData = $res->original->getData()['finalData'];

foreach ($finalData as $idx => $r) {
    if (str_contains($r['label'], 'Número de atencion de adolescentes de 10 a 19 años mujeres') && !str_contains($r['label'], '(base)')) {
        echo "Row Index {$idx}:\n";
        echo "Label: '{$r['label']}'\n";
        echo "  - Col 1 (Aux): {$r['cols'][1]}\n";
        echo "  - Col 2 (Prof): {$r['cols'][2]}\n";
        echo "  - Col 3 (General): {$r['cols'][3]}\n";
        echo "  - Col 4 (Especialista): {$r['cols'][4]}\n";
    }
}
