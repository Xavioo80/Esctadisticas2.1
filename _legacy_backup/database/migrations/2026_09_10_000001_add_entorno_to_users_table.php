<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'entorno')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('entorno', 50)->default('estadisticas')->after('role');
            });
        }

        // Asignar superusuario al administrador
        DB::table('users')
            ->where('email', 'admin@admin.com')
            ->orWhere('role', 'administrador')
            ->update(['entorno' => 'superusuario']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('users', 'entorno')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('entorno');
            });
        }
    }
};
