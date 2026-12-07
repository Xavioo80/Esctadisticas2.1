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
  { key: 'fum', label: 'FUM', type: 'date' },
  { key: 'fpp', label: 'FPP', type: 'date' },
  { key: 'semanas_gestacion', label: 'Sem. Gestación', type: 'number' },
  { key: 'riesgo_obstetrico', label: 'Riesgo Obstétrico', type: 'select', options: ['BAJO', 'MODERADO', 'ALTO'] },
  { key: 'numero_control', label: 'N° Control', type: 'number' },
  { key: 'fecha_control', label: 'Fecha Control', type: 'date' },
  { key: 'diagnostico', label: 'Diagnóstico' },
  { key: 'medico', label: 'Médico', inTable: false },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea', colSpan2: true, inTable: false },
];

export default function EmbarazadasPage() {
  return (
    <EpiCrudBaseView
      modulo="embarazadas"
      title="Base de Datos de Embarazadas"
      subtitle="Control prenatal, riesgo obstétrico y seguimiento nominal"
      fields={FIELDS}
      extraFilterLabel="Riesgo"
      extraFilterParam="riesgo_obstetrico"
      extraFilterOptions={['BAJO', 'MODERADO', 'ALTO']}
    />
  );
}
