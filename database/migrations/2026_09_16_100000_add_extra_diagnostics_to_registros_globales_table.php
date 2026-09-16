<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        \Illuminate\Support\Facades\DB::statement('SET SESSION innodb_strict_mode=0');

        Schema::table('registros_globales', function (Blueprint $table) {
            for ($i = 8; $i <= 20; $i++) {
                if (!Schema::hasColumn('registros_globales', "cond_{$i}")) {
                    $table->string("cond_{$i}", 10)->nullable();
                }
                if (!Schema::hasColumn('registros_globales', "cod_{$i}")) {
                    $table->string("cod_{$i}", 30)->nullable();
                }
                if (!Schema::hasColumn('registros_globales', "diagnostico_{$i}")) {
                    $table->text("diagnostico_{$i}")->nullable();
                }
            }
        });

        // Also check if registros_globales_pruebas exists
        if (Schema::hasTable('registros_globales_pruebas')) {
            Schema::table('registros_globales_pruebas', function (Blueprint $table) {
                for ($i = 8; $i <= 20; $i++) {
                    if (!Schema::hasColumn('registros_globales_pruebas', "cond_{$i}")) {
                        $table->string("cond_{$i}", 10)->nullable();
                    }
                    if (!Schema::hasColumn('registros_globales_pruebas', "cod_{$i}")) {
                        $table->string("cod_{$i}", 30)->nullable();
                    }
                    if (!Schema::hasColumn('registros_globales_pruebas', "diagnostico_{$i}")) {
                        $table->text("diagnostico_{$i}")->nullable();
                    }
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        \Illuminate\Support\Facades\DB::statement('SET SESSION innodb_strict_mode=0');

        Schema::table('registros_globales', function (Blueprint $table) {
            $columns = [];
            for ($i = 8; $i <= 20; $i++) {
                if (Schema::hasColumn('registros_globales', "cond_{$i}")) $columns[] = "cond_{$i}";
                if (Schema::hasColumn('registros_globales', "cod_{$i}")) $columns[] = "cod_{$i}";
                if (Schema::hasColumn('registros_globales', "diagnostico_{$i}")) $columns[] = "diagnostico_{$i}";
            }
            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });

        if (Schema::hasTable('registros_globales_pruebas')) {
            Schema::table('registros_globales_pruebas', function (Blueprint $table) {
                $columns = [];
                for ($i = 8; $i <= 20; $i++) {
                    if (Schema::hasColumn('registros_globales_pruebas', "cond_{$i}")) $columns[] = "cond_{$i}";
                    if (Schema::hasColumn('registros_globales_pruebas', "cod_{$i}")) $columns[] = "cod_{$i}";
                    if (Schema::hasColumn('registros_globales_pruebas', "diagnostico_{$i}")) $columns[] = "diagnostico_{$i}";
                }
                if (!empty($columns)) {
                    $table->dropColumn($columns);
                }
            });
        }
    }
};
