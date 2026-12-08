import { NextResponse } from 'next/server';
import { getCachedPeriodos } from '@/lib/db';

export const dynamic = 'force-dynamic';

const ORDEN_MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

export async function GET() {
  try {
    const periodos = await getCachedPeriodos();

    return NextResponse.json({
      success: true,
      availableYears: periodos.availableYears,
      latestYear: periodos.latestYear,
      latestMonth: periodos.latestMonth,
      latestMonthTitle: periodos.latestMonthTitle,
      monthsByYear: periodos.monthsByYear,
    });
  } catch (error: any) {
    console.error('Error in /api/periodos:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Error al obtener periodos',
        availableYears: ['2027', '2026', '2025', '2024'],
        latestYear: '2027',
        latestMonth: 'ENERO',
        latestMonthTitle: 'Enero',
        monthsByYear: {
          '2027': ['ENERO'],
          '2026': ORDEN_MESES,
          '2025': ORDEN_MESES,
          '2024': ORDEN_MESES,
        },
      },
      { status: 500 }
    );
  }
}
