import { NextResponse } from 'next/server';
import { getCachedPeriodos, queryDatabase } from '@/lib/db';

const MESES_ORDEN = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

const MESES_SHORT: Record<string, string> = {
  ENERO: 'Ene',
  FEBRERO: 'Feb',
  MARZO: 'Mar',
  ABRIL: 'Abr',
  MAYO: 'May',
  JUNIO: 'Jun',
  JULIO: 'Jul',
  AGOSTO: 'Ago',
  SEPTIEMBRE: 'Sep',
  OCTUBRE: 'Oct',
  NOVIEMBRE: 'Nov',
  DICIEMBRE: 'Dic',
};

export interface DashboardSeriesPoint {
  label: string;
  total: number;
  nuevos: number;
  subsec: number;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(DR\.?|DRA\.?|LIC\.?|ENF\.?|MSS\.?|G\.O\.)\s+/i, '')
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const periodos = await getCachedPeriodos();

    const requestedYear = searchParams.get('ano')?.trim();
    const requestedMonth = searchParams.get('mes')?.trim().toUpperCase();

    const activeYear =
      requestedYear && periodos.availableYears.includes(requestedYear)
        ? requestedYear
        : periodos.latestYear || new Date().getFullYear().toString();
    const monthsOfYear = periodos.monthsByYear[activeYear] || [];
    const activeMonth =
      requestedMonth && (monthsOfYear.includes(requestedMonth) || requestedMonth === 'TODOS')
        ? requestedMonth
        : monthsOfYear[monthsOfYear.length - 1] || (periodos.latestMonth || 'ENERO').toUpperCase();

    const effectiveMonth = activeMonth === 'TODOS' ? periodos.latestMonth : activeMonth;

    const [
      yearRows,
      monthRows,
      recentRows,
      doctorMonthRows,
      diasRows,
      semanasRows,
      mesesRows,
      aniosRows,
    ] = await Promise.all([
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
        [activeYear, effectiveMonth]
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
         WHERE ano = ? AND UPPER(TRIM(mes)) = ? AND fecha IS NOT NULL
         GROUP BY fecha, COALESCE(NULLIF(TRIM(medico), ''), 'SIN MÉDICO')
         ORDER BY fecha DESC, atenciones DESC
         LIMIT 12`,
        [activeYear, effectiveMonth]
      ),
      queryDatabase<{ medico: string; totalMesMedico: number }>(
        `SELECT
           COALESCE(NULLIF(TRIM(medico), ''), 'SIN MÉDICO') AS medico,
           COUNT(*) AS totalMesMedico
         FROM registros_globales
         WHERE ano = ? AND UPPER(TRIM(mes)) = ?
         GROUP BY COALESCE(NULLIF(TRIM(medico), ''), 'SIN MÉDICO')`,
        [activeYear, effectiveMonth]
      ),
      queryDatabase<{ fecha: unknown; total: number; nuevos: number; subsec: number }>(
        `SELECT fecha,
           COUNT(*) AS total,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'N' THEN 1 ELSE 0 END) AS nuevos,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'S' THEN 1 ELSE 0 END) AS subsec
         FROM registros_globales
         WHERE ano = ? AND UPPER(TRIM(mes)) = ? AND fecha IS NOT NULL
         GROUP BY fecha
         ORDER BY fecha DESC
         LIMIT 12`,
        [activeYear, effectiveMonth]
      ),
      queryDatabase<{ seNum: number; total: number; nuevos: number; subsec: number }>(
        `SELECT CAST(NULLIF(TRIM(se), '') AS UNSIGNED) AS seNum,
           COUNT(*) AS total,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'N' THEN 1 ELSE 0 END) AS nuevos,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'S' THEN 1 ELSE 0 END) AS subsec
         FROM registros_globales
         WHERE ano = ? AND NULLIF(TRIM(se), '') IS NOT NULL
         GROUP BY seNum
         ORDER BY seNum DESC
         LIMIT 12`,
        [activeYear]
      ),
      queryDatabase<{ mes: string; total: number; nuevos: number; subsec: number }>(
        `SELECT UPPER(TRIM(mes)) AS mes,
           COUNT(*) AS total,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'N' THEN 1 ELSE 0 END) AS nuevos,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'S' THEN 1 ELSE 0 END) AS subsec
         FROM registros_globales
         WHERE ano = ? AND mes IS NOT NULL AND mes != ''
         GROUP BY UPPER(TRIM(mes))`,
        [activeYear]
      ),
      queryDatabase<{ ano: string; total: number; nuevos: number; subsec: number }>(
        `SELECT TRIM(ano) AS ano,
           COUNT(*) AS total,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'N' THEN 1 ELSE 0 END) AS nuevos,
           SUM(CASE WHEN UPPER(TRIM(cond)) = 'S' THEN 1 ELSE 0 END) AS subsec
         FROM registros_globales
         WHERE ano IS NOT NULL AND ano != '' AND ano != '0'
         GROUP BY TRIM(ano)
         ORDER BY CAST(TRIM(ano) AS UNSIGNED) ASC`,
        []
      ),
    ]);

    const activeSe = monthRows[0]?.maxSe ? String(monthRows[0].maxSe) : '1';
    const weekRows = await queryDatabase<{ totalSemana: number }>(
      `SELECT COUNT(*) AS totalSemana
       FROM registros_globales
       WHERE ano = ? AND CAST(NULLIF(TRIM(se), '') AS UNSIGNED) = ?`,
      [activeYear, Number(activeSe) || 1]
    );

    const doctorMonthMap = new Map<string, number>();
    for (const r of doctorMonthRows) {
      doctorMonthMap.set(r.medico, Number(r.totalMesMedico || 0));
    }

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
        mes: doctorMonthMap.get(row.medico || 'SIN MÉDICO') || countDia,
      };
    });

    const dias: DashboardSeriesPoint[] = [...diasRows]
      .reverse()
      .map((r) => {
        const { fechaStr } = formatFechaDisplay(r.fecha);
        return {
          label: fechaStr.slice(0, 5),
          total: Number(r.total || 0),
          nuevos: Number(r.nuevos || 0),
          subsec: Number(r.subsec || 0),
        };
      });

    const semanas: DashboardSeriesPoint[] = [...semanasRows]
      .filter((r) => Number(r.seNum) > 0)
      .reverse()
      .map((r) => ({
        label: `SE ${String(r.seNum).padStart(2, '0')}`,
        total: Number(r.total || 0),
        nuevos: Number(r.nuevos || 0),
        subsec: Number(r.subsec || 0),
      }));

    const mesMap = new Map(mesesRows.map((r) => [String(r.mes).toUpperCase(), r]));
    const meses: DashboardSeriesPoint[] = MESES_ORDEN.filter((m) => mesMap.has(m)).map((m) => {
      const r = mesMap.get(m)!;
      return {
        label: MESES_SHORT[m] || m.slice(0, 3),
        total: Number(r.total || 0),
        nuevos: Number(r.nuevos || 0),
        subsec: Number(r.subsec || 0),
      };
    });

    const anios: DashboardSeriesPoint[] = aniosRows.map((r) => ({
      label: String(r.ano),
      total: Number(r.total || 0),
      nuevos: Number(r.nuevos || 0),
      subsec: Number(r.subsec || 0),
    }));

    return NextResponse.json({
      success: true,
      periodos: {
        availableYears: periodos.availableYears,
        monthsByYear: periodos.monthsByYear,
      },
      kpis: {
        se: activeSe,
        anio: activeYear,
        mesTexto: effectiveMonth,
        totalAnio,
        totalMes,
        totalSemana,
        nuevos,
        subsec,
        medicosActivos,
        totalLotes: medicosRecientes.length,
      },
      medicosRecientes,
      series: { dias, semanas, meses, anios },
    });
  } catch (error) {
    console.error('[Dashboard API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al consultar métricas del dashboard' },
      { status: 500 }
    );
  }
}
