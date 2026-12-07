'use client';

import { use } from 'react';
import IngresosSpreadsheetEditor from '@/app/ingresos/create/IngresosSpreadsheetEditor';

interface PageProps {
  params: Promise<{ fecha: string }>;
}

export default function DetallesFechaPage({ params }: PageProps) {
  const { fecha } = use(params);
  return (
    <IngresosSpreadsheetEditor
      mode="edit-fecha"
      initialFecha={decodeURIComponent(fecha)}
    />
  );
}
