'use client';

import React, { useState } from 'react';
import EpiCrudBaseView, { EpiFieldDef } from '@/components/EpiCrudBaseView';

type UtaTabKey = 'arbovirosis' | 'zoonosis' | 'mordeduras' | 'diarreas' | 'neumonias';

const TABS: Array<{
  key: UtaTabKey;
  label: string;
  description: string;
  subtipos: string[];
}> = [
  {
    key: 'arbovirosis',
    label: 'Arbovirosis (Dengue / Zika / Chik)',
    description: 'Dengue sin signos de alarma, Dengue con signos de alarma, Dengue grave, Zika y Chikungunya',
    subtipos: [
      'DENGUE SIN SIGNOS DE ALARMA',
      'DENGUE CON SIGNOS DE ALARMA',
      'DENGUE GRAVE',
      'ZIKA',
      'CHIKUNGUNYA',
    ],
  },
  {
    key: 'zoonosis',
    label: 'Zoonosis',
    description: 'Vigilancia de enfermedades zoonóticas (Leptospirosis, Rabia, Brucelosis, Leishmaniasis, etc.)',
    subtipos: [
      'LEPTOSPIROSIS',
      'RABIA HUMANA',
      'LEISHMANIASIS',
      'BRUCELOSIS',
      'CHAGAS',
      'OTRA ZOONOSIS',
    ],
  },
  {
    key: 'mordeduras',
    label: 'Casos de Mordeduras',
    description: 'Registro y seguimiento de agresiones/mordeduras por animales transmisores de rabia',
    subtipos: [
      'MORDEDURA DE PERRO',
      'MORDEDURA DE GATO',
      'MORDEDURA DE MURCIÉLAGO',
      'MORDEDURA DE ROEDOR',
      'MORDEDURA DE SERPIENTE',
      'OTRO ANIMAL',
    ],
  },
  {
    key: 'diarreas',
    label: 'Diarreas',
    description: 'Vigilancia epidemiológica de enfermedades diarreicas agudas (EDA / Disentería / Cólera)',
    subtipos: [
      'DIARREA AGUDA SIN DESHIDRATACIÓN',
      'DIARREA CON DESHIDRATACIÓN MODERADA',
      'DIARREA CON DESHIDRATACIÓN GRAVE',
      'DISENTERÍA',
      'DIARREA PERSISTENTE',
      'SOSPECHA DE CÓLERA',
    ],
  },
  {
    key: 'neumonias',
    label: 'Neumonías',
    description: 'Vigilancia de infecciones respiratorias agudas graves y neumonías',
    subtipos: [
      'NEUMONÍA LEVE / AMBULATORIA',
      'NEUMONÍA GRAVE',
      'BRONCONEUMONÍA',
      'IRAG (INFECCIÓN RESPIRATORIA AGUDA GRAVE)',
      'NEUMONÍA VIRAL',
      'NEUMONÍA BACTERIANA',
    ],
  },
];

export default function UtaVigilanciaPage() {
  const [activeTab, setActiveTab] = useState<UtaTabKey>('arbovirosis');
  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0];

  const fields: EpiFieldDef[] = [
    { key: 'subtipo', label: 'Evento / Tipo', type: 'select', options: currentTab.subtipos, required: true },
    { key: 'expediente', label: 'Expediente' },
    { key: 'identidad', label: 'Identidad' },
    { key: 'nombre_completo', label: 'Nombre Completo', required: true },
    { key: 'fecha_nacimiento', label: 'F. Nacimiento', type: 'date', isBirthDate: true, inTable: false },
    { key: 'edad', label: 'Edad', type: 'number' },
    { key: 'tipo_edad', label: 'Tipo Edad', type: 'select', options: ['A', 'M', 'D'], inTable: false },
    { key: 'sexo', label: 'Sexo', type: 'select', options: ['M', 'H'] },
    { key: 'telefono', label: 'Teléfono', inTable: false },
    { key: 'colonia', label: 'Colonia' },
    { key: 'fecha_notificacion', label: 'Fecha Notificación', type: 'date' },
    { key: 'semana_epi', label: 'SE', type: 'number' },
    { key: 'cod_cie', label: 'CIE-10' },
    { key: 'diagnostico', label: 'Diagnóstico', inTable: false },
    { key: 'clasificacion', label: 'Clasificación', type: 'select', options: ['SOSPECHOSO', 'PROBABLE', 'CONFIRMADO', 'DESCARTADO'] },
    { key: 'estado_caso', label: 'Estado', type: 'select', options: ['EN SEGUIMIENTO', 'RECUPERADO', 'HOSPITALIZADO', 'REFERIDO', 'FALLECIDO'] },
    { key: 'medico', label: 'Médico', inTable: false },
    { key: 'observaciones', label: 'Observaciones', type: 'textarea', colSpan2: true, inTable: false },
  ];

  return (
    <EpiCrudBaseView
      key={activeTab}
      modulo="uta"
      title="UTA — Vigilancia Epidemiológica"
      subtitle={currentTab.description}
      fields={fields}
      extraParams={{ categoria: activeTab }}
      defaultValues={{ categoria: activeTab, subtipo: currentTab.subtipos[0] }}
      extraFilterLabel="Evento / Subtipo"
      extraFilterParam="subtipo"
      extraFilterOptions={currentTab.subtipos}
      headerSlot={
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0 border-b border-[var(--border-color)]">
          {TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-t-md text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border-b-2 ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-500/10'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      }
    />
  );
}
