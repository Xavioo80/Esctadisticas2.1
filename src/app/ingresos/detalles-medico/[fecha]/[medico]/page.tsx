'use client';

import { use } from 'react';
import IngresosSpreadsheetEditor from '@/app/ingresos/create/IngresosSpreadsheetEditor';

interface PageProps {
  params: Promise<{ fecha: string; medico: string }>;
}

export default function DetallesMedicoPage({ params }: PageProps) {
  const { fecha, medico } = use(params);
  return (
    <IngresosSpreadsheetEditor
      mode="edit-medico"
      initialFecha={decodeURIComponent(fecha)}
      initialMedico={decodeURIComponent(medico)}
    />
  );
}
