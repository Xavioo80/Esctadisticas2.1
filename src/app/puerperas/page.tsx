'use client';

import React from 'react';
import EpiCrudBaseView, { EpiFieldDef } from '@/components/EpiCrudBaseView';

const FIELDS: EpiFieldDef[] = [
  { key: 'expediente', label: 'Expediente' },
  { key: 'identidad', label: 'Identidad' },
  { key: 'nombre_completo', label: 'Nombre Completo', required: true },
  { key: 'fecha_nacimiento', label: 'F. Nacimiento', type: 'date', isBirthDate: true, inTable: false },
  { key: 'edad', label: 'Edad', type: 'number' },
  { key: 'telefono', label: 'Teléfono' },
  { key: 'colonia', label: 'Colonia' },
  { key: 'fecha_parto', label: 'Fecha Parto', type: 'date' },
  { key: 'tipo_parto', label: 'Tipo Parto', type: 'select', options: ['EUTÓCICO', 'CESÁREA', 'INSTRUMENTADO'] },
  { key: 'lugar_parto', label: 'Lugar Parto', inTable: false },
  { key: 'fecha_control', label: 'Fecha Control', type: 'date' },
  { key: 'planificacion_familiar', label: 'Planificación Familiar', inTable: false },
  { key: 'complicaciones', label: 'Complicaciones', inTable: false },
  { key: 'medico', label: 'Médico' },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea', colSpan2: true, inTable: false },
];

export default function PuerperasPage() {
  return (
    <EpiCrudBaseView
      modulo="puerperas"
      title="Base de Datos de Puérperas"
      subtitle="Control y seguimiento de pacientes en puerperio"
      fields={FIELDS}
    />
  );
}
