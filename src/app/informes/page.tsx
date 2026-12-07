'use client';
import { showAlert } from '@/lib/swal';

import React from 'react';
import {
  FileSpreadsheet,
  Download,
  FileCheck,
  Calendar,
  AlertCircle,
  FileText,
  Printer,
} from 'lucide-react';

const informes = [
  {
    codigo: 'INFORME-AT1',
    nombre: 'Informe Mensual de Atenciones Médicas (AT1)',
    periodo: 'Septiembre - Octubre 2026',
    estado: 'Consolidado',
    registros: 48290,
    descripcion: 'Reporte estandarizado de primeras veces, subsecuentes, distribución por edades y grupos prioritarios.',
  },
  {
    codigo: 'INFORME-AT2',
    nombre: 'Informe de Morbilidad por Causas (AT2)',
    periodo: 'Tercer Trimestre 2026',
    estado: 'Consolidado',
    registros: 12450,
    descripcion: 'Desglose epidemiológico de patologías codificadas bajo la Clasificación Internacional de Enfermedades CIE-10.',
  },
  {
    codigo: 'INFORME-TB9',
    nombre: 'Vigilancia Epidemiológica de Micobacteriosis (TB9)',
    periodo: 'Semana Epidemiológica 43',
    estado: 'Vigente',
    registros: 142,
    descripcion: 'Seguimiento de baciloscopías, cultivos y esquemas de tratamiento estricto supervisado (TAES).',
  },
  {
    codigo: 'INFORME-SM107',
    nombre: 'Reporte Integral de Salud Mental y Adicciones',
    periodo: 'Octubre 2026',
    estado: 'Borrador',
    registros: 580,
    descripcion: 'Tamizaje y atención de trastornos afectivos, ansiedad, depresión y canalizaciones comunitarias.',
  },
];

export default function InformesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <FileSpreadsheet className="text-blue-500" />
            Informes Epidemiológicos Oficiales
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Generación y descarga de formatos normativos de la Secretaría de Salud
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {informes.map((inf) => (
          <div
            key={inf.codigo}
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="p-6 rounded-2xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                  {inf.codigo}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    inf.estado === 'Consolidado'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : inf.estado === 'Vigente'
                      ? 'bg-blue-500/10 text-blue-400'
                      : 'bg-amber-500/10 text-amber-400'
                  }`}
                >
                  {inf.estado}
                </span>
              </div>

              <h3 className="font-bold text-sm mb-1.5" style={{ color: 'var(--text-primary)' }}>
                {inf.nombre}
              </h3>
              <p className="text-xs text-slate-400 mb-4">{inf.descripcion}</p>

              <div className="p-3 rounded-xl mb-4 text-xs space-y-1" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="flex justify-between">
                  <span className="text-slate-400">Periodo evaluado:</span>
                  <span className="font-medium text-slate-200">{inf.periodo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total registros:</span>
                  <span className="font-mono font-bold text-blue-400">{inf.registros.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                onClick={() => showAlert(`Descargando ${inf.codigo} en Excel...`)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all"
              >
                <Download size={14} />
                Excel (.xlsx)
              </button>
              <button
                onClick={() => showAlert(`Generando versión imprimible de ${inf.codigo}...`)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border text-slate-300 hover:text-white transition-all"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <Printer size={14} />
                Imprimir PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
