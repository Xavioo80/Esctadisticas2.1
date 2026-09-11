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
        Schema::create('ai_memories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('category', 50)->default('regla_negocio'); // regla_negocio, equivalencia, preferencia, auditoria, nota
            $table->string('topic', 100); // ej. 'condicion_paciente', 'diarreas', 'at2_vs_morbilidad'
            $table->text('content'); // El aprendizaje o regla concreta
            $table->json('metadata')->nullable(); // Contexto adicional estructurado
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['category', 'is_active']);
            $table->index('topic');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_memories');
    }
};
