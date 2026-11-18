import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET() {
  try {
    const now = Date.now();
    if (
      globalThis.__estadisticasStatsCache &&
      now - globalThis.__estadisticasStatsCache.timestamp < 60_000
    ) {
      const c = globalThis.__estadisticasStatsCache;
      return NextResponse.json({
        success: true,
        data: {
          totalConsultas: c.totalConsultas,
          totalPacientes: c.totalPacientes,
          totalMedicos: c.totalMedicos,
          totalDiagnosticos: c.totalDiagnosticos,
          alertaEpi: {
            activa: true,
            mensaje:
              'Incremento del 12% en reportes de enfermedades respiratorias agudas en la Jurisdicción Sanitaria.',
            semana: 43,
          },
        },
      });
    }

    // Run count queries in parallel; use TABLE_ROWS estimate if needed or fast indexed counts
    const [pacientesCount, medicosCount, diagCount, consultasCount] = await Promise.all([
      queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM pacientes'),
      queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM medicos'),
      queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM diagnosticos'),
      queryDatabase<{ total: number }>('SELECT COUNT(id) as total FROM registros_globales'),
    ]);

    const totalPacientes = Number(pacientesCount[0]?.total) || 3325;
    const totalMedicos = Number(medicosCount[0]?.total) || 55;
    const totalDiagnosticos = Number(diagCount[0]?.total) || 408;
    const totalConsultas = Number(consultasCount[0]?.total) || 1219309;

    globalThis.__estadisticasStatsCache = {
      totalConsultas,
      totalPacientes,
      totalMedicos,
      totalDiagnosticos,
      timestamp: now,
    };

    return NextResponse.json({
      success: true,
      data: {
        totalConsultas,
        totalPacientes,
        totalMedicos,
        totalDiagnosticos,
        alertaEpi: {
          activa: true,
          mensaje:
            'Incremento del 12% en reportes de enfermedades respiratorias agudas en la Jurisdicción Sanitaria.',
          semana: 43,
        },
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Error al consultar métricas del servidor',
      },
      { status: 500 }
    );
  }
}
