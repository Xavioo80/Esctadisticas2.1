'use client';

import React from 'react';
import EpiCrudBaseView, { EpiFieldDef } from '@/components/EpiCrudBaseView';

const FIELDS: EpiFieldDef[] = [
  { key: 'expediente', label: 'Expediente' },
  { key: 'identidad', label: 'Identidad' },
  { key: 'nombre_completo', label: 'Nombre Completo', required: true },
  { key: 'fecha_nacimiento', label: 'F. Nacimiento', type: 'date', isBirthDate: true, inTable: false },
  { key: 'edad', label: 'Edad', type: 'number' },
  { key: 'sexo', label: 'Sexo', type: 'select', options: ['M', 'H'] },
  { key: 'telefono', label: 'Teléfono' },
  { key: 'colonia', label: 'Colonia' },
  {
    key: 'patologia_cronica',
    label: 'Patología Crónica',
    type: 'select',
    required: true,
    options: [
      'HIPERTENSIÓN ARTERIAL',
      'DIABETES MELLITUS',
      'HTA + DIABETES',
      'ASMA BRONQUIAL',
      'EPOC',
      'EPILEPSIA',
      'ENFERMEDAD RENAL CRÓNICA',
      'CARDIOPATÍA',
      'HIPOTIROIDISMO',
      'OTRA CRÓNICA',
    ],
  },
  { key: 'cod_cie', label: 'Código CIE-10' },
  { key: 'fecha_ingreso', label: 'Fecha Ingreso', type: 'date', inTable: false },
  { key: 'fecha_ultimo_control', label: 'Último Control', type: 'date' },
  { key: 'estado_control', label: 'Estado', type: 'select', options: ['CONTROLADO', 'DESCOMPENSADO', 'INASISTENTE', 'REFERIDO'] },
  { key: 'tratamiento', label: 'Tratamiento', inTable: false },
  { key: 'medico', label: 'Médico' },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea', colSpan2: true, inTable: false },
];

export default function CronicosPage() {
  return (
    <EpiCrudBaseView
      modulo="cronicos"
      title="Base de Datos de Pacientes Crónicos"
      subtitle="Registro y seguimiento de enfermedades crónicas no transmisibles"
      fields={FIELDS}
      extraFilterLabel="Patología"
      extraFilterParam="patologia"
    />
  );
}
