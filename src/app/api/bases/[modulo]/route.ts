import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { ensureEpiBasesSchema, normalizeSqlDate, extractPeriodo } from '@/lib/bases-epi-schema';

type ModuloKey = 'puerperas' | 'embarazadas' | 'uta' | 'cronicos';

const TABLE_CONFIG: Record<
  ModuloKey,
  {
    table: string;
    dateField: string;
    fields: string[];
    dateFields: string[];
    intFields: string[];
    filterField?: string;
  }
> = {
  puerperas: {
    table: 'puerperas',
    dateField: 'fecha_control',
    fields: [
      'expediente', 'identidad', 'nombre_completo', 'fecha_nacimiento', 'edad',
      'telefono', 'colonia', 'fecha_parto', 'tipo_parto', 'lugar_parto',
      'fecha_control', 'complicaciones', 'planificacion_familiar', 'medico', 'observaciones',
    ],
    dateFields: ['fecha_nacimiento', 'fecha_parto', 'fecha_control'],
    intFields: ['edad'],
  },
  embarazadas: {
    table: 'embarazadas',
    dateField: 'fecha_control',
    fields: [
      'expediente', 'identidad', 'nombre_completo', 'fecha_nacimiento', 'edad',
      'telefono', 'colonia', 'fum', 'fpp', 'semanas_gestacion', 'riesgo_obstetrico',
      'numero_control', 'fecha_control', 'diagnostico', 'medico', 'observaciones',
    ],
    dateFields: ['fecha_nacimiento', 'fum', 'fpp', 'fecha_control'],
    intFields: ['edad', 'semanas_gestacion', 'numero_control'],
    filterField: 'riesgo_obstetrico',
  },
  uta: {
    table: 'uta_vigilancia',
    dateField: 'fecha_notificacion',
    fields: [
      'categoria', 'subtipo', 'expediente', 'identidad', 'nombre_completo',
      'fecha_nacimiento', 'edad', 'tipo_edad', 'sexo', 'telefono', 'colonia',
      'fecha_notificacion', 'semana_epi', 'cod_cie', 'diagnostico',
      'clasificacion', 'estado_caso', 'medico', 'observaciones',
    ],
    dateFields: ['fecha_nacimiento', 'fecha_notificacion'],
    intFields: ['edad', 'semana_epi'],
    filterField: 'subtipo',
  },
  cronicos: {
    table: 'cronicos',
    dateField: 'fecha_ultimo_control',
    fields: [
      'expediente', 'identidad', 'nombre_completo', 'fecha_nacimiento', 'edad',
      'sexo', 'telefono', 'colonia', 'patologia_cronica', 'cod_cie',
      'fecha_ingreso', 'fecha_ultimo_control', 'tratamiento', 'estado_control',
      'medico', 'observaciones',
    ],
    dateFields: ['fecha_nacimiento', 'fecha_ingreso', 'fecha_ultimo_control'],
    intFields: ['edad'],
    filterField: 'patologia_cronica',
  },
};

function getConfig(modulo: string) {
  if (modulo in TABLE_CONFIG) {
    return TABLE_CONFIG[modulo as ModuloKey];
  }
  return null;
}

function formatSqlDateOut(val: any): string {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return s;
}

const UTA_KEYWORDS: Record<string, string[]> = {
  arbovirosis: ['DENGUE', 'ZIKA', 'CHIKUNGUNYA', 'CHICUNGUNYA', 'DSSA', 'DCSA'],
  zoonosis: ['LEPTOSPIROSIS', 'RABIA', 'LEISHMANIASIS', 'BRUCELOSIS', 'CHAGAS', 'TOXOPLASMOSIS'],
  mordeduras: ['MORDEDURA', 'AGRESION ANIMAL'],
  diarreas: ['DIARREA', 'DISENTERIA', 'COLERA'],
  neumonias: ['NEUMONIA', 'BRONCONEUMONIA', 'IRAG'],
};

const CRONICOS_KEYWORDS = ['DIABETES', 'DM2', 'HIPERTENSION', 'HTA', 'RENAL CRONICA', 'ERC', 'ASMA', 'EPILEPSIA', 'EPOC'];
const PUERPERAS_KEYWORDS = ['PUERPER', 'POSTPARTO', 'POSPARTO'];
const EMBARAZADAS_KEYWORDS = ['PRENATAL', 'EMBARAZ', 'GESTACION', 'PARTO'];

async function queryRegistrosGlobalesForModulo(
  modulo: ModuloKey,
  opts: { ano: string; mes: string; categoria: string; subtipo: string; patologia: string; search: string }
): Promise<any[]> {
  const keywords =
    modulo === 'uta'
      ? (opts.categoria && opts.categoria !== 'todas'
          ? UTA_KEYWORDS[opts.categoria] || []
          : Object.values(UTA_KEYWORDS).flat())
      : modulo === 'cronicos'
      ? CRONICOS_KEYWORDS
      : modulo === 'puerperas'
      ? PUERPERAS_KEYWORDS
      : EMBARAZADAS_KEYWORDS;

  if (keywords.length === 0) return [];

  const diagCols = ['diagnostico_1', 'diagnostico_2', 'diagnostico_3', 'diagnostico_4', 'diagnostico_5', 'diagnostico_6', 'diagnostico_7'];
  const kwOrClauses: string[] = [];
  const params: any[] = [];

  for (const col of diagCols) {
    for (const kw of keywords) {
      kwOrClauses.push(`UPPER(COALESCE(${col}, '')) LIKE ?`);
      params.push(`%${kw}%`);
    }
  }
  if (modulo === 'embarazadas') {
    kwOrClauses.push(`UPPER(COALESCE(pg_emb, '')) LIKE '%EMBARAZ%'`);
  }

  const where: string[] = [`(${kwOrClauses.join(' OR ')})`];

  if (opts.ano && opts.ano !== 'Todos') {
    where.push('ano = ?');
    params.push(Number(opts.ano));
  }
  if (opts.mes && opts.mes !== 'Todos') {
    where.push('UPPER(mes) = UPPER(?)');
    params.push(opts.mes.trim());
  }
  if (opts.search) {
    where.push('(nombre_paciente LIKE ? OR identidad LIKE ? OR exp LIKE ? OR colonia LIKE ?)');
    const like = `%${opts.search}%`;
    params.push(like, like, like, like);
  }

  const rgRows = await queryDatabase<any>(
    `SELECT * FROM registros_globales WHERE ${where.join(' AND ')} ORDER BY fecha DESC, id DESC LIMIT 500`,
    params
  );

  const mapped: any[] = [];
  for (const r of rgRows) {
    let matchedDiag = '';
    let matchedCod = '';
    for (let i = 1; i <= 7; i++) {
      const dg = String(r[`diagnostico_${i}`] || '').trim();
      if (!dg) continue;
      const upper = dg.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (keywords.some((kw) => upper.includes(kw))) {
        matchedDiag = dg;
        matchedCod = String(r[`cod_${i}`] || '').trim();
        break;
      }
    }
    if (!matchedDiag && modulo === 'embarazadas') {
      matchedDiag = String(r.diagnostico_1 || 'CONTROL PRENATAL').trim();
      matchedCod = String(r.cod_1 || '').trim();
    }
    if (!matchedDiag) continue;

    if (modulo === 'uta' && opts.subtipo && opts.subtipo !== 'Todos') {
      const sNorm = opts.subtipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      const dNorm = matchedDiag.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (!dNorm.includes(sNorm) && !sNorm.includes(dNorm)) continue;
    }

    if (modulo === 'cronicos' && opts.patologia && opts.patologia !== 'Todas') {
      const pNorm = opts.patologia.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      const dNorm = matchedDiag.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (!dNorm.includes(pNorm) && !pNorm.includes(dNorm)) continue;
    }

    const fechaIso = formatSqlDateOut(r.fecha);
    const fnIso = formatSqlDateOut(r.fecha_nacimiento);

    if (modulo === 'uta') {
      mapped.push({
        id: -Number(r.id),
        registro_id: r.id,
        origen: 'AT-1',
        categoria: opts.categoria || 'diarreas',
        subtipo: matchedDiag,
        expediente: r.exp || '',
        identidad: r.identidad || '',
        nombre_completo: r.nombre_paciente || 'SIN NOMBRE',
        fecha_nacimiento: fnIso,
        edad: r.edad ?? '',
        tipo_edad: r.tipo || 'A',
        sexo: r.sexo || '',
        telefono: r.telefono || '',
        colonia: r.colonia || '',
        fecha_notificacion: fechaIso,
        semana_epi: r.se || '',
        cod_cie: matchedCod,
        diagnostico: matchedDiag,
        clasificacion: 'REGISTRO AT-1',
        estado_caso: 'ACTIVO',
        medico: r.medico || '',
        observaciones: 'Sincronizado en tiempo real desde registros_globales',
        ano: r.ano,
        mes: r.mes,
      });
    } else if (modulo === 'cronicos') {
      mapped.push({
        id: -Number(r.id),
        registro_id: r.id,
        origen: 'AT-1',
        expediente: r.exp || '',
        identidad: r.identidad || '',
        nombre_completo: r.nombre_paciente || 'SIN NOMBRE',
        fecha_nacimiento: fnIso,
        edad: r.edad ?? '',
        sexo: r.sexo || '',
        telefono: r.telefono || '',
        colonia: r.colonia || '',
        patologia_cronica: matchedDiag,
        cod_cie: matchedCod,
        fecha_ingreso: fechaIso,
        fecha_ultimo_control: fechaIso,
        tratamiento: '',
        estado_control: 'ACTIVO (AT-1)',
        medico: r.medico || '',
        observaciones: '',
        ano: r.ano,
        mes: r.mes,
      });
    } else if (modulo === 'embarazadas') {
      mapped.push({
        id: -Number(r.id),
        registro_id: r.id,
        origen: 'AT-1',
        expediente: r.exp || '',
        identidad: r.identidad || '',
        nombre_completo: r.nombre_paciente || 'SIN NOMBRE',
        fecha_nacimiento: fnIso,
        edad: r.edad ?? '',
        telefono: r.telefono || '',
        colonia: r.colonia || '',
        fum: '',
        fpp: '',
        semanas_gestacion: Number(r.sg) || '',
        riesgo_obstetrico: 'CONTROL AT-1',
        numero_control: '',
        fecha_control: fechaIso,
        diagnostico: matchedDiag,
        medico: r.medico || '',
        observaciones: '',
        ano: r.ano,
        mes: r.mes,
      });
    } else if (modulo === 'puerperas') {
      mapped.push({
        id: -Number(r.id),
        registro_id: r.id,
        origen: 'AT-1',
        expediente: r.exp || '',
        identidad: r.identidad || '',
        nombre_completo: r.nombre_paciente || 'SIN NOMBRE',
        fecha_nacimiento: fnIso,
        edad: r.edad ?? '',
        telefono: r.telefono || '',
        colonia: r.colonia || '',
        fecha_parto: '',
        tipo_parto: '',
        lugar_parto: '',
        fecha_control: fechaIso,
        complicaciones: matchedDiag,
        planificacion_familiar: '',
        medico: r.medico || '',
        observaciones: '',
        ano: r.ano,
        mes: r.mes,
      });
    }
  }
  return mapped;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ modulo: string }> }
) {
  try {
    await ensureEpiBasesSchema();
    const { modulo } = await context.params;
    const cfg = getConfig(modulo);
    if (!cfg) {
      return NextResponse.json({ success: false, message: 'Módulo no válido' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const ano = searchParams.get('ano') || '';
    const mes = searchParams.get('mes') || '';
    const categoria = searchParams.get('categoria') || '';
    const subtipo = searchParams.get('subtipo') || '';
    const patologia = searchParams.get('patologia') || '';
    const search = (searchParams.get('search') || '').trim();

    const where: string[] = ['1=1'];
    const params: any[] = [];

    if (ano && ano !== 'Todos') {
      where.push('ano = ?');
      params.push(Number(ano));
    }
    if (mes && mes !== 'Todos') {
      where.push('UPPER(mes) = UPPER(?)');
      params.push(mes.trim());
    }
    if (modulo === 'uta' && categoria && categoria !== 'todas') {
      where.push('categoria = ?');
      params.push(categoria);
    }
    if (modulo === 'uta' && subtipo && subtipo !== 'Todos') {
      where.push('subtipo = ?');
      params.push(subtipo);
    }
    if (modulo === 'cronicos' && patologia && patologia !== 'Todas') {
      where.push('patologia_cronica = ?');
      params.push(patologia);
    }
    if (search) {
      where.push('(nombre_completo LIKE ? OR identidad LIKE ? OR expediente LIKE ? OR colonia LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const manualRows = await queryDatabase<any>(
      `SELECT * FROM ${cfg.table} WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT 1000`,
      params
    );

    // Consultar también registros_globales en tiempo real para que aparezcan automáticamente
    let liveRows: any[] = [];
    try {
      liveRows = await queryRegistrosGlobalesForModulo(modulo as ModuloKey, {
        ano,
        mes,
        categoria,
        subtipo,
        patologia,
        search,
      });
    } catch (liveErr) {
      console.warn('[Bases Live Sync Warning]:', liveErr);
    }

    const rows = [...manualRows, ...liveRows];

    const yearsRows = await queryDatabase<{ ano: number }>(
      `SELECT DISTINCT ano FROM ${cfg.table} WHERE ano IS NOT NULL UNION SELECT DISTINCT ano FROM registros_globales WHERE ano IS NOT NULL ORDER BY ano DESC`
    );
    const currentYear = new Date().getFullYear();
    const yearsSet = new Set<number>([currentYear, ...yearsRows.map((r) => Number(r.ano)).filter(Boolean)]);

    let extraFilterValues: string[] = [];
    if (cfg.filterField) {
      const fRows = await queryDatabase<any>(
        `SELECT DISTINCT ${cfg.filterField} AS val FROM ${cfg.table} WHERE ${cfg.filterField} IS NOT NULL AND ${cfg.filterField} != '' ORDER BY val ASC`
      );
      const valSet = new Set<string>(fRows.map((r) => String(r.val)));
      for (const lr of liveRows) {
        const v = lr[cfg.filterField];
        if (v) valSet.add(String(v));
      }
      extraFilterValues = Array.from(valSet).sort();
    }

    return NextResponse.json({
      success: true,
      rows,
      total: rows.length,
      availableYears: Array.from(yearsSet).sort((a, b) => b - a).map(String),
      extraFilterValues,
    });
  } catch (error: any) {
    console.error('[Bases GET Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error consultando base' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ modulo: string }> }
) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();
    const { modulo } = await context.params;
    const cfg = getConfig(modulo);
    if (!cfg) {
      return NextResponse.json({ success: false, message: 'Módulo no válido' }, { status: 400 });
    }

    const body = await request.json();
    if (!body.nombre_completo || !String(body.nombre_completo).trim()) {
      return NextResponse.json({ success: false, message: 'El nombre completo es obligatorio' }, { status: 400 });
    }

    const cols: string[] = [];
    const vals: any[] = [];

    for (const f of cfg.fields) {
      cols.push(f);
      let v = body[f];
      if (cfg.dateFields.includes(f)) {
        v = normalizeSqlDate(v);
      } else if (cfg.intFields.includes(f)) {
        v = v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v);
      } else if (typeof v === 'string') {
        v = v.trim();
      } else if (v === undefined) {
        v = null;
      }
      vals.push(v);
    }

    const refDate = normalizeSqlDate(body[cfg.dateField]);
    const periodo = extractPeriodo(refDate);
    cols.push('ano', 'mes');
    vals.push(periodo.ano, periodo.mes);

    await queryDatabase(
      `INSERT INTO ${cfg.table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      vals
    );

    return NextResponse.json({ success: true, message: 'Registro creado correctamente' });
  } catch (error: any) {
    console.error('[Bases POST Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error guardando registro' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ modulo: string }> }
) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();
    const { modulo } = await context.params;
    const cfg = getConfig(modulo);
    if (!cfg) {
      return NextResponse.json({ success: false, message: 'Módulo no válido' }, { status: 400 });
    }

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }

    const sets: string[] = [];
    const vals: any[] = [];

    for (const f of cfg.fields) {
      if (f in body) {
        let v = body[f];
        if (cfg.dateFields.includes(f)) {
          v = normalizeSqlDate(v);
        } else if (cfg.intFields.includes(f)) {
          v = v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v);
        } else if (typeof v === 'string') {
          v = v.trim();
        }
        sets.push(`${f} = ?`);
        vals.push(v);
      }
    }

    const refDate = normalizeSqlDate(body[cfg.dateField]);
    if (refDate) {
      const periodo = extractPeriodo(refDate);
      sets.push('ano = ?', 'mes = ?');
      vals.push(periodo.ano, periodo.mes);
    }

    vals.push(body.id);
    await queryDatabase(`UPDATE ${cfg.table} SET ${sets.join(', ')} WHERE id = ?`, vals);

    return NextResponse.json({ success: true, message: 'Registro actualizado correctamente' });
  } catch (error: any) {
    console.error('[Bases PUT Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando registro' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ modulo: string }> }
) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();
    const { modulo } = await context.params;
    const cfg = getConfig(modulo);
    if (!cfg) {
      return NextResponse.json({ success: false, message: 'Módulo no válido' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }

    await queryDatabase(`DELETE FROM ${cfg.table} WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, message: 'Registro eliminado correctamente' });
  } catch (error: any) {
    console.error('[Bases DELETE Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando registro' }, { status: 500 });
  }
}
