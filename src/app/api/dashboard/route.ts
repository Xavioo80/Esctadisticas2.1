import { NextResponse } from 'next/server';
import { getCachedPeriodos, queryDatabase } from '@/lib/db';

function getInitials(name: string): string {
  const parts = name
    .replace(/^(DR\.?|DRA\.?|LIC\.?|ENF\.?)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'MD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatFechaDisplay(raw: unknown): { fechaStr: string; fechaIso: string } {
  if (!raw) return { fechaStr: '-', fechaIso: '' };
  let iso = '';
  if (raw instanceof Date) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    iso = `${y}-${m}-${d}`;
  } else {
    iso = String(raw).trim().slice(0, 10);
  }
  const isIso = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const fechaStr = isIso ? iso.split('-').reverse().join('/') : String(raw);
  return { fechaStr, fechaIso: isIso ? iso : '' };
}

export async function GET() {
  try {
    const periodos = await getCachedPeriodos();
    const activeYear = periodos.latestYear || new Date().getFullYear().toString();
    const activeMonth = (periodos.latestMonth || 'ENERO').toUpperCase();

    const [yearRows, monthRows, recentRows] = await Promise.all([
      queryDatabase<{ totalAnio: number; medicosActivos: number }>(
        `SELECT COUNT(*) AS totalAnio, COUNT(DISTINCT NULLIF(TRIM(medico), '')) AS medicosActivos
         FROM registros_globales
         WHERE ano = ?`,
        [activeYear]
      ),
      queryDatabase<{
        totalMes: number;
        nuevos: number;
        subsec: number;
        maxSe: number | null;
      }>(
        `SELECT
           COUNT(*) AS totalMes,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'N' THEN 1 ELSE 0 END) AS nuevos,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'S' THEN 1 ELSE 0 END) AS subsec,
           MAX(CAST(NULLIF(TRIM(se), '') AS UNSIGNED)) AS maxSe
         FROM registros_globales
         WHERE ano = ? AND UPPER(TRIM(mes)) = ?`,
        [activeYear, activeMonth]
      ),
      queryDatabase<{
        fecha: unknown;
        medico: string;
        se: string | number | null;
        mes: string | null;
        atenciones: number;
      }>(
        `SELECT
           fecha,
           COALESCE(NULLIF(TRIM(medico), ''), 'SIN MÉDICO') AS medico,
           MAX(se) AS se,
           MAX(mes) AS mes,
           COUNT(*) AS atenciones
         FROM registros_globales
         WHERE ano = ? AND fecha IS NOT NULL
         GROUP BY fecha, COALESCE(NULLIF(TRIM(medico), ''), 'SIN MÉDICO')
         ORDER BY fecha DESC, atenciones DESC
         LIMIT 12`,
        [activeYear]
      ),
    ]);

    const activeSe = monthRows[0]?.maxSe ? String(monthRows[0].maxSe) : '1';

    const weekRows = await queryDatabase<{ totalSemana: number }>(
      `SELECT COUNT(*) AS totalSemana
       FROM registros_globales
       WHERE ano = ? AND CAST(NULLIF(TRIM(se), '') AS UNSIGNED) = ?`,
      [activeYear, Number(activeSe) || 1]
    );

    const totalAnio = Number(yearRows[0]?.totalAnio || 0);
    const medicosActivos = Number(yearRows[0]?.medicosActivos || 0);
    const totalMes = Number(monthRows[0]?.totalMes || 0);
    const nuevos = Number(monthRows[0]?.nuevos || 0);
    const subsec = Number(monthRows[0]?.subsec || 0);
    const totalSemana = Number(weekRows[0]?.totalSemana || 0);

    const medicosRecientes = recentRows.map((row) => {
      const { fechaStr, fechaIso } = formatFechaDisplay(row.fecha);
      const seNum = row.se ? String(row.se).trim().padStart(2, '0') : activeSe.padStart(2, '0');
      const countDia = Number(row.atenciones || 0);
      return {
        iniciales: getInitials(row.medico || ''),
        medico: row.medico || 'SIN MÉDICO',
        usuario: '-',
        fecha: fechaStr,
        fechaIso,
        se: `SE ${seNum}`,
        dia: countDia,
        mes: totalMes > 0 ? countDia : 0,
      };
    });

    return NextResponse.json({
      success: true,
      kpis: {
        se: activeSe,
        anio: activeYear,
        mesTexto: activeMonth,
        totalAnio,
        totalMes,
        totalSemana,
        nuevos,
        subsec,
        medicosActivos,
        totalLotes: medicosRecientes.length,
      },
      medicosRecientes,
    });
  } catch (error) {
    console.error('[Dashboard API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al consultar métricas del dashboard' },
      { status: 500 }
    );
  }
}
