import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import * as XLSX from 'xlsx';
import { getDbPool, invalidateMetadataCache } from '@/lib/db';
import { requireSession } from '@/lib/auth';

const REGISTRO_COLUMNS = [
  'ano', 'mes', 'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
  'identidad', 'nombre_paciente', 'telefono', 'fecha_nacimiento', 'etnia',
  'sexo', 'edad', 'tipo', 'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5',
  'cond', 'cod_col', 'colonia',
  'cod_1', 'diagnostico_1', 'cond_1', 'sg',
  'cod_2', 'diagnostico_2', 'cond_2',
  'cod_3', 'diagnostico_3', 'cond_3',
  'cod_4', 'diagnostico_4', 'cond_4',
  'cod_5', 'diagnostico_5', 'cond_5',
  'cod_6', 'diagnostico_6', 'cond_6',
  'cod_7', 'diagnostico_7', 'cond_7',
  'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm', 'sg2',
];

function isDesktopInternalCall(req: NextRequest): boolean {
  const secret = process.env.AUTH_SECRET?.trim();
  const provided = req.headers.get('x-desktop-secret')?.trim();
  return Boolean(secret && provided && secret === provided);
}

function normalizeDateCell(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (!s || s === '-') return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 3 && /^\d{4}$/.test(parts[2].trim())) {
      return `${parts[2].trim()}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    if (!isDesktopInternalCall(request)) {
      const auth = await requireSession();
      if (!auth.ok) return auth.response;
    }

    const db = getDbPool();
    const { searchParams } = new URL(request.url);
    const ano = (searchParams.get('ano') || '').trim();
    const mes = (searchParams.get('mes') || '').trim().toUpperCase();

    const where: string[] = [];
    const params: any[] = [];
    if (ano && ano.toUpperCase() !== 'TODOS') {
      where.push('ano = ?');
      params.push(ano);
    }
    if (mes && mes !== 'TODOS') {
      where.push('UPPER(mes) = ?');
      params.push(mes);
    }
    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    const selectCols = REGISTRO_COLUMNS.map((c) =>
      c === 'fecha_nacimiento' ? `DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento` : c
    ).join(', ');

    const [rows] = await db.query<any[]>(
      `SELECT ${selectCols} FROM registros_globales ${whereSql} ORDER BY id ASC`,
      params
    );

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows || [], { header: REGISTRO_COLUMNS });
    XLSX.utils.book_append_sheet(wb, ws, 'Registros_Globales');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Registros_Globales_${stamp}.xlsx"`,
        'X-Row-Count': String((rows || []).length),
      },
    });
  } catch (error: any) {
    console.error('[API Excel Transfer GET]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al exportar registros globales a Excel' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const internal = isDesktopInternalCall(request);
    if (!internal) {
      const auth = await requireSession();
      if (!auth.ok) return auth.response;
    }

    let wb: XLSX.WorkBook;
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = await request.json();
      if (internal && body.filePath && fs.existsSync(body.filePath)) {
        const buf = fs.readFileSync(body.filePath);
        wb = XLSX.read(buf, { type: 'buffer', cellDates: true });
      } else if (body.fileBase64) {
        const buf = Buffer.from(body.fileBase64, 'base64');
        wb = XLSX.read(buf, { type: 'buffer', cellDates: true });
      } else {
        return NextResponse.json({ success: false, message: 'Archivo Excel no proporcionado.' }, { status: 400 });
      }
    } else {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ success: false, message: 'Archivo Excel requerido.' }, { status: 400 });
      }
      const ab = await file.arrayBuffer();
      wb = XLSX.read(Buffer.from(ab), { type: 'buffer', cellDates: true });
    }

    const firstSheetName = wb.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ success: false, message: 'El archivo Excel no contiene hojas.' }, { status: 400 });
    }

    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[firstSheetName], { defval: '' });
    if (!rawRows || rawRows.length === 0) {
      return NextResponse.json({ success: false, message: 'El archivo Excel no contiene registros.' }, { status: 400 });
    }

    const db = getDbPool();

    // Cargar llaves existentes para evitar duplicados exactos al alimentar otra PC
    const [existingRows] = await db.query<any[]>(
      `SELECT fecha, medico, identidad, nombre_paciente, cod_1, numero FROM registros_globales`
    );
    const existingSet = new Set<string>();
    for (const r of existingRows || []) {
      const key = [
        String(r.fecha || '').trim(),
        String(r.medico || '').trim().toUpperCase(),
        String(r.identidad || '').trim(),
        String(r.nombre_paciente || '').trim().toUpperCase(),
        String(r.cod_1 || '').trim().toUpperCase(),
        String(r.numero || '').trim(),
      ].join('|');
      existingSet.add(key);
    }

    let inserted = 0;
    let skipped = 0;

    const placeholders = `(${REGISTRO_COLUMNS.map(() => '?').join(', ')})`;
    const insertSqlBase = `INSERT INTO registros_globales (${REGISTRO_COLUMNS.join(', ')}) VALUES `;

    const batchValues: any[] = [];
    const batchPlaceholders: string[] = [];

    const flushBatch = async () => {
      if (batchPlaceholders.length === 0) return;
      await db.query(`${insertSqlBase}${batchPlaceholders.join(', ')}`, batchValues);
      batchPlaceholders.length = 0;
      batchValues.length = 0;
    };

    for (const raw of rawRows) {
      // Mapear claves ignorando mayúsculas/minúsculas
      const lowerMap: Record<string, any> = {};
      for (const k of Object.keys(raw)) {
        lowerMap[k.trim().toLowerCase()] = raw[k];
      }

      const fechaVal = normalizeDateCell(lowerMap.fecha);
      const fechaNacVal = normalizeDateCell(lowerMap.fecha_nacimiento);

      const dedupKey = [
        String(fechaVal || '').trim(),
        String(lowerMap.medico || '').trim().toUpperCase(),
        String(lowerMap.identidad || '').trim(),
        String(lowerMap.nombre_paciente || '').trim().toUpperCase(),
        String(lowerMap.cod_1 || '').trim().toUpperCase(),
        String(lowerMap.numero || '').trim(),
      ].join('|');

      if (existingSet.has(dedupKey)) {
        skipped++;
        continue;
      }
      existingSet.add(dedupKey);

      batchPlaceholders.push(placeholders);
      for (const col of REGISTRO_COLUMNS) {
        if (col === 'fecha') {
          batchValues.push(fechaVal);
        } else if (col === 'fecha_nacimiento') {
          batchValues.push(fechaNacVal);
        } else {
          const v = lowerMap[col];
          batchValues.push(v === undefined || v === null ? '' : String(v).trim());
        }
      }
      inserted++;

      if (batchPlaceholders.length >= 200) {
        await flushBatch();
      }
    }

    await flushBatch();
    invalidateMetadataCache();

    return NextResponse.json({
      success: true,
      inserted,
      skipped,
      total: rawRows.length,
      message: `Importación completada: ${inserted} registros nuevos agregados, ${skipped} duplicados omitidos.`,
    });
  } catch (error: any) {
    console.error('[API Excel Transfer POST]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al importar registros desde Excel' },
      { status: 500 }
    );
  }
}
