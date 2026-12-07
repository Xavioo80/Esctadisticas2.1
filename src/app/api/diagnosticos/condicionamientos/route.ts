import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { getFallbackDiagnosticosStore } from '@/lib/diagnosticos-seed';
import { requireSession } from '@/lib/auth';
import { ensureCondicionDefectoColumn } from '@/lib/sync-informes';

export async function GET(request: NextRequest) {
  try {
    await ensureCondicionDefectoColumn();
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const categoria = (searchParams.get('categoria') || '').trim();

    let sql = `
      SELECT id, codigo, patologia, auxiliar, secundario, categoria,
             COALESCE(edad_minima, 0) as edad_minima,
             COALESCE(edad_maxima, 150) as edad_maxima,
             COALESCE(tipo_edad, 'A') as tipo_edad,
             COALESCE(sexo_permitido, 'ambos') as sexo_permitido,
             COALESCE(requiere_embarazo, 0) as requiere_embarazo,
             COALESCE(es_pediatrico, 0) as es_pediatrico,
             COALESCE(es_adulto, 0) as es_adulto,
             COALESCE(condicion_defecto, '') as condicion_defecto,
             COALESCE(notas_validacion, '') as notas_validacion
      FROM diagnosticos
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      sql += ` AND (codigo LIKE ? OR patologia LIKE ? OR auxiliar LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (categoria && categoria !== 'TODAS') {
      sql += ` AND categoria = ?`;
      params.push(categoria);
    }

    sql += ` ORDER BY codigo ASC`;

    const rows = await queryDatabase<any>(sql, params);

    if (rows.length > 0) {
      const catRows = await queryDatabase<{ categoria: string }>(
        `SELECT DISTINCT categoria FROM diagnosticos WHERE categoria IS NOT NULL AND categoria != '' ORDER BY categoria ASC`
      );
      const categorias = catRows.map(r => r.categoria);

      return NextResponse.json({
        success: true,
        diagnosticos: rows,
        categorias,
        total: rows.length,
      });
    }

    // Fallback store when MySQL is offline or table is empty
    const store = getFallbackDiagnosticosStore();
    const categoriasSet = new Set<string>();
    for (const item of store) {
      if (item.categoria && item.categoria.trim() !== '') {
        categoriasSet.add(item.categoria.trim());
      }
    }
    const categorias = Array.from(categoriasSet).sort((a, b) => a.localeCompare(b));
    const q = search.toLowerCase();

    const filtered = store
      .filter(d => {
        if (q) {
          const mCod = (d.codigo || '').toLowerCase().includes(q);
          const mPat = (d.patologia || '').toLowerCase().includes(q);
          const mAux = (d.auxiliar || '').toLowerCase().includes(q);
          if (!mCod && !mPat && !mAux) return false;
        }
        if (categoria && categoria !== 'TODAS') {
          if (d.categoria !== categoria) return false;
        }
        return true;
      })
      .map(d => ({
        ...d,
        edad_minima: d.edad_minima ?? 0,
        edad_maxima: d.edad_maxima ?? 150,
        tipo_edad: d.tipo_edad || 'A',
        sexo_permitido: d.sexo_permitido || 'ambos',
        requiere_embarazo: d.requiere_embarazo ? 1 : 0,
        es_pediatrico: d.es_pediatrico ? 1 : 0,
        es_adulto: d.es_adulto ? 1 : 0,
        notas_validacion: d.notas_validacion || '',
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));

    return NextResponse.json({
      success: true,
      diagnosticos: filtered,
      categorias,
      total: filtered.length,
    });
  } catch (error: any) {
    console.error('Error fetching condicionamientos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al obtener condicionamientos' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    await ensureCondicionDefectoColumn();
    const body = await request.json();
    const {
      id,
      edad_minima,
      edad_maxima,
      tipo_edad,
      sexo_permitido,
      requiere_embarazo,
      es_pediatrico,
      es_adulto,
      condicion_defecto,
      notas_validacion,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID es requerido' }, { status: 400 });
    }

    const eMin = edad_minima !== '' && edad_minima !== null && edad_minima !== undefined ? Number(edad_minima) : null;
    const eMax = edad_maxima !== '' && edad_maxima !== null && edad_maxima !== undefined ? Number(edad_maxima) : null;
    const tEdad = tipo_edad || 'A';
    const sPerm = sexo_permitido || 'ambos';
    const rEmb = requiere_embarazo ? 1 : 0;
    const esPed = es_pediatrico ? 1 : 0;
    const esAd = es_adulto ? 1 : 0;
    const condDefRaw = String(condicion_defecto || '').trim().toUpperCase();
    const condDef = condDefRaw === 'N' || condDefRaw === 'S' ? condDefRaw : '';
    const notas = notas_validacion || null;

    await queryDatabase(
      `UPDATE diagnosticos SET
        edad_minima = ?,
        edad_maxima = ?,
        tipo_edad = ?,
        sexo_permitido = ?,
        requiere_embarazo = ?,
        es_pediatrico = ?,
        es_adulto = ?,
        condicion_defecto = ?,
        notas_validacion = ?,
        validaciones_actualizadas_en = NOW()
       WHERE id = ?`,
      [eMin, eMax, tEdad, sPerm, rEmb, esPed, esAd, condDef, notas, id]
    );

    // Sync fallback store
    const store = getFallbackDiagnosticosStore();
    const idx = store.findIndex(d => d.id === Number(id));
    if (idx !== -1) {
      store[idx] = {
        ...store[idx],
        edad_minima: eMin,
        edad_maxima: eMax,
        tipo_edad: tEdad,
        sexo_permitido: sPerm,
        requiere_embarazo: rEmb,
        es_pediatrico: esPed,
        es_adulto: esAd,
        notas_validacion: notas,
      };
    }

    return NextResponse.json({
      success: true,
      message: 'Condicionamiento actualizado correctamente en catálogo y tabla de reglas',
    });
  } catch (error: any) {
    console.error('Error updating condicionamiento:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al actualizar condicionamiento' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const condicionamientos = body.condicionamientos || [];

    if (!Array.isArray(condicionamientos) || condicionamientos.length === 0) {
      return NextResponse.json({ success: false, message: 'No se recibieron condicionamientos' }, { status: 400 });
    }

    const store = getFallbackDiagnosticosStore();
    let guardados = 0;

    for (const c of condicionamientos) {
      if (!c.id) continue;
      const eMin = c.edad_minima !== '' && c.edad_minima !== null && c.edad_minima !== undefined ? Number(c.edad_minima) : null;
      const eMax = c.edad_maxima !== '' && c.edad_maxima !== null && c.edad_maxima !== undefined ? Number(c.edad_maxima) : null;
      const tEdad = c.tipo_edad || 'A';
      const sPerm = c.sexo_permitido || 'ambos';
      const rEmb = c.requiere_embarazo ? 1 : 0;
      const esPed = c.es_pediatrico ? 1 : 0;
      const esAd = c.es_adulto ? 1 : 0;
      const condDefRaw = String(c.condicion_defecto || '').trim().toUpperCase();
      const condDef = condDefRaw === 'N' || condDefRaw === 'S' ? condDefRaw : '';
      const notas = c.notas_validacion || null;

      await queryDatabase(
        `UPDATE diagnosticos SET
          edad_minima = ?,
          edad_maxima = ?,
          tipo_edad = ?,
          sexo_permitido = ?,
          requiere_embarazo = ?,
          es_pediatrico = ?,
          es_adulto = ?,
          condicion_defecto = ?,
          notas_validacion = ?,
          validaciones_actualizadas_en = NOW()
         WHERE id = ?`,
        [eMin, eMax, tEdad, sPerm, rEmb, esPed, esAd, condDef, notas, c.id]
      );

      const idx = store.findIndex(d => d.id === Number(c.id));
      if (idx !== -1) {
        store[idx] = {
          ...store[idx],
          edad_minima: eMin,
          edad_maxima: eMax,
          tipo_edad: tEdad,
          sexo_permitido: sPerm,
          requiere_embarazo: rEmb,
          es_pediatrico: esPed,
          es_adulto: esAd,
          notas_validacion: notas,
        };
      }
      guardados++;
    }

    return NextResponse.json({
      success: true,
      guardados,
      message: `Se guardaron ${guardados} condicionamientos correctamente`,
    });
  } catch (error: any) {
    console.error('Error batch updating condicionamientos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al guardar condicionamientos en lote' },
      { status: 500 }
    );
  }
}
