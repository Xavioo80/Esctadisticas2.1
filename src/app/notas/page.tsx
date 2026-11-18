'use client';

import React, { useState } from 'react';
import { CheckSquare, Plus, Trash2, CheckCircle2, Square, Clock, Pin } from 'lucide-react';

interface Nota {
  id: number;
  titulo: string;
  contenido: string;
  esChecklist: boolean;
  color: string;
  items: { id: string; texto: string; completado: boolean }[];
  fecha: string;
}

const mockNotas: Nota[] = [
  {
    id: 1,
    titulo: 'Pendientes Cierre Epidemiológico Semana 43',
    contenido: 'Verificar reportes consolidados antes del viernes.',
    esChecklist: true,
    color: '#4d7cfe',
    fecha: '2026-10-22',
    items: [
      { id: '1', texto: 'Conciliar celdas de morbilidad AT2-R-N con hojas de turno', completado: true },
      { id: '2', texto: 'Validar expedientes de Notificación SVS con epidemiología', completado: true },
      { id: '3', texto: 'Generar reporte consolidado de horas médico (HSC)', completado: false },
      { id: '4', texto: 'Exportar respaldo de base de datos a Excel', completado: false },
    ],
  },
  {
    id: 2,
    titulo: 'Vigilancia Activa de Casos Respiratorios (IRAS)',
    contenido: 'Se detectó incremento del 12% en consultas infantiles por rinofaringitis (J00) y bronquiolitis.',
    esChecklist: false,
    color: '#f59e0b',
    fecha: '2026-10-21',
    items: [],
  },
  {
    id: 3,
    titulo: 'Abastecimiento de Métodos Anticonceptivos (Implantes)',
    contenido: 'Coordinar con farmacia central la recepción del lote trimestral de implantes subdérmicos para el módulo de planificación familiar.',
    esChecklist: false,
    color: '#22c55e',
    fecha: '2026-10-20',
    items: [],
  },
];

export default function NotasPage() {
  const [notas, setNotas] = useState<Nota[]>(mockNotas);
  const [nuevaNotaTitulo, setNuevaNotaTitulo] = useState('');
  const [nuevaNotaContenido, setNuevaNotaContenido] = useState('');

  const handleToggleItem = (notaId: number, itemId: string) => {
    setNotas(
      notas.map((n) => {
        if (n.id === notaId) {
          return {
            ...n,
            items: n.items.map((it) =>
              it.id === itemId ? { ...it, completado: !it.completado } : it
            ),
          };
        }
        return n;
      })
    );
  };

  const handleCrearNota = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevaNotaTitulo.trim()) return;

    const nueva: Nota = {
      id: Date.now(),
      titulo: nuevaNotaTitulo,
      contenido: nuevaNotaContenido,
      esChecklist: false,
      color: '#4d7cfe',
      fecha: new Date().toISOString().split('T')[0],
      items: [],
    };

    setNotas([nueva, ...notas]);
    setNuevaNotaTitulo('');
    setNuevaNotaContenido('');
  };

  const handleEliminarNota = (id: number) => {
    setNotas(notas.filter((n) => n.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <CheckSquare className="text-blue-500" />
            Bloc de Notas & Tareas Sanitarias
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Organización de recordatorios clínicos, listas de verificación y pendientes de turno
          </p>
        </div>
      </div>

      {/* Creación rápida de nota */}
      <form
        onSubmit={handleCrearNota}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-5 rounded-2xl border shadow-sm max-w-2xl space-y-3"
      >
        <div className="flex items-center gap-2">
          <Pin size={16} className="text-blue-500" />
          <h2 className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Nueva Nota Rápida</h2>
        </div>
        <input
          type="text"
          required
          value={nuevaNotaTitulo}
          onChange={(e) => setNuevaNotaTitulo(e.target.value)}
          placeholder="Título del recordatorio o tarea..."
          style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
          className="w-full text-xs px-3 py-2 rounded-lg border outline-none font-semibold"
        />
        <textarea
          rows={2}
          value={nuevaNotaContenido}
          onChange={(e) => setNuevaNotaContenido(e.target.value)}
          placeholder="Detalles adicionales..."
          style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
          className="w-full text-xs px-3 py-2 rounded-lg border outline-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
          >
            <Plus size={15} />
            Crear Nota
          </button>
        </div>
      </form>

      {/* Grid de Notas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {notas.map((nota) => (
          <div
            key={nota.id}
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="p-5 rounded-2xl border shadow-sm flex flex-col justify-between relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: nota.color }} />

            <div>
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                  {nota.titulo}
                </h3>
                <button
                  onClick={() => handleEliminarNota(nota.id)}
                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                  title="Eliminar nota"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {nota.contenido && (
                <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                  {nota.contenido}
                </p>
              )}

              {/* Items checklist */}
              {nota.items.length > 0 && (
                <div className="space-y-2 my-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  {nota.items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleItem(nota.id, item.id)}
                      className="flex items-center gap-2 text-xs cursor-pointer select-none group"
                    >
                      {item.completado ? (
                        <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      ) : (
                        <Square size={15} className="text-slate-400 group-hover:text-blue-400 shrink-0" />
                      )}
                      <span className={item.completado ? 'line-through text-slate-500' : 'text-slate-200'}>
                        {item.texto}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t text-[10px] text-slate-500 font-mono flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
              <span>Registrado el {nota.fecha}</span>
              {nota.items.length > 0 && (
                <span className="font-bold text-emerald-400">
                  {nota.items.filter((i) => i.completado).length}/{nota.items.length} completados
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
