import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { getFallbackDiagnosticosStore, DiagnosticoRecord } from '@/lib/diagnosticos-seed';
import { requireSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const categoria = (searchParams.get('categoria') || '').trim();
    const idParam = searchParams.get('id');

    // Check if DB has records
    const countRows = await queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM diagnosticos');
    const dbAvailableAndPopulated = countRows.length > 0 && Number(countRows[0].total) > 0;

    if (idParam) {
      const id = Number(idParam);
      if (dbAvailableAndPopulated) {
        const rows = await queryDatabase<DiagnosticoRecord>(
          `SELECT id, codigo, patologia, auxiliar, secundario, categoria,
                  edad_minima, edad_maxima, COALESCE(tipo_edad, 'A') as tipo_edad,
                  COALESCE(sexo_permitido, 'ambos') as sexo_permitido,
                  COALESCE(requiere_embarazo, 0) as requiere_embarazo,
                  COALESCE(es_pediatrico, 0) as es_pediatrico,
                  COALESCE(es_adulto, 0) as es_adulto,
                  COALESCE(notas_validacion, '') as notas_validacion
           FROM diagnosticos WHERE id = ? LIMIT 1`,
          [id]
        );
        if (rows.length > 0) {
          return NextResponse.json({ success: true, diagnostico: rows[0] });
        }
      }
      const fallback = getFallbackDiagnosticosStore().find(d => d.id === id);
      if (fallback) {
        return NextResponse.json({ success: true, diagnostico: fallback });
      }
      return NextResponse.json({ success: false, message: 'Diagnóstico no encontrado' }, { status: 404 });
    }

    if (dbAvailableAndPopulated) {
      let whereSql = ` WHERE 1=1`;
      const params: any[] = [];

      if (search) {
        whereSql += ` AND (patologia LIKE ? OR codigo LIKE ? OR auxiliar LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }

      if (categoria && categoria !== 'TODAS') {
        whereSql += ` AND categoria = ?`;
        params.push(categoria);
      }

      const totalRows = await queryDatabase<{ total: number }>(
        `SELECT COUNT(*) as total FROM diagnosticos ${whereSql}`,
        params
      );
      const total = totalRows[0]?.total ?? 0;

      const rows = await queryDatabase<DiagnosticoRecord>(
        `SELECT id, codigo, patologia, auxiliar, secundario, categoria,
                edad_minima, edad_maxima, COALESCE(tipo_edad, 'A') as tipo_edad,
                COALESCE(sexo_permitido, 'ambos') as sexo_permitido,
                COALESCE(requiere_embarazo, 0) as requiere_embarazo,
                COALESCE(es_pediatrico, 0) as es_pediatrico,
                COALESCE(es_adulto, 0) as es_adulto,
                COALESCE(notas_validacion, '') as notas_validacion
         FROM diagnosticos
         ${whereSql}
         ORDER BY codigo ASC`,
        params
      );

      const catRows = await queryDatabase<{ categoria: string }>(
        `SELECT DISTINCT categoria FROM diagnosticos WHERE categoria IS NOT NULL AND categoria != '' ORDER BY categoria ASC`
      );
      const categorias = catRows.map(r => r.categoria);

      const maxCodeRow = await queryDatabase<{ max_code: number }>(
        `SELECT MAX(CAST(codigo AS UNSIGNED)) as max_code FROM diagnosticos`
      );
      const ultimoCodigo = Number(maxCodeRow[0]?.max_code || 0);
      const siguienteCodigo = String(ultimoCodigo + 1);

      return NextResponse.json({
        success: true,
        diagnosticos: rows,
        total,
        categorias,
        ultimoCodigo,
        siguienteCodigo,
      });
    }

    // Fallback store when MySQL is offline or table is empty
    const store = getFallbackDiagnosticosStore();
    const categoriasSet = new Set<string>();
    let ultimoCodigo = 0;

    for (const item of store) {
      if (item.categoria && item.categoria.trim() !== '') {
        categoriasSet.add(item.categoria.trim());
      }
      const num = parseInt(item.codigo, 10);
      if (!isNaN(num) && num > ultimoCodigo) {
        ultimoCodigo = num;
      }
    }

    const categorias = Array.from(categoriasSet).sort((a, b) => a.localeCompare(b));
    const q = search.toLowerCase();

    const filtered = store
      .filter(d => {
        if (q) {
          const mPat = (d.patologia || '').toLowerCase().includes(q);
          const mCod = (d.codigo || '').toLowerCase().includes(q);
          const mAux = (d.auxiliar || '').toLowerCase().includes(q);
          if (!mPat && !mCod && !mAux) return false;
        }
        if (categoria && categoria !== 'TODAS') {
          if (d.categoria !== categoria) return false;
        }
        return true;
      })
      .sort((a, b) => a.codigo.localeCompare(b.codigo));

    return NextResponse.json({
      success: true,
      diagnosticos: filtered,
      total: filtered.length,
      categorias,
      ultimoCodigo,
      siguienteCodigo: String(ultimoCodigo + 1),
    });
  } catch (error: any) {
    console.error('Error in GET /api/diagnosticos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al obtener diagnósticos' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const codigo = String(body.codigo || '').trim();
    const patologia = String(body.patologia || '').trim();
    const auxiliar = body.auxiliar ? String(body.auxiliar).trim() : null;
    const secundario = body.secundario ? String(body.secundario).trim() : null;
    const categoria = String(body.categoria || '').trim();

    if (!codigo || !patologia || !categoria) {
      return NextResponse.json(
        { success: false, message: 'Código, Patología y Categoría son obligatorios.' },
        { status: 422 }
      );
    }

    const countRows = await queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM diagnosticos');
    const dbOnline = countRows.length > 0;

    if (dbOnline) {
      const existing = await queryDatabase<{ id: number }>(
        'SELECT id FROM diagnosticos WHERE codigo = ? LIMIT 1',
        [codigo]
      );
      if (existing.length > 0) {
        return NextResponse.json(
          { success: false, message: `El código "${codigo}" ya existe en el catálogo.` },
          { status: 422 }
        );
      }

      await queryDatabase(
        `INSERT INTO diagnosticos (codigo, patologia, auxiliar, secundario, categoria, tipo_edad, sexo_permitido, requiere_embarazo, es_pediatrico, es_adulto, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'A', 'ambos', 0, 0, 0, NOW(), NOW())`,
        [codigo, patologia, auxiliar, secundario, categoria]
      );

      const inserted = await queryDatabase<DiagnosticoRecord>(
        'SELECT * FROM diagnosticos WHERE codigo = ? LIMIT 1',
        [codigo]
      );

      return NextResponse.json({
        success: true,
        message: 'Diagnóstico agregado correctamente',
        diagnostico: inserted[0] || { codigo, patologia, auxiliar, secundario, categoria },
      });
    }

    // Fallback store
    const store = getFallbackDiagnosticosStore();
    if (store.some(d => d.codigo.toLowerCase() === codigo.toLowerCase())) {
      return NextResponse.json(
        { success: false, message: `El código "${codigo}" ya existe en el catálogo.` },
        { status: 422 }
      );
    }

    const nextId = store.reduce((max, d) => (d.id > max ? d.id : max), 0) + 1;
    const newDiag: DiagnosticoRecord = {
      id: nextId,
      codigo,
      patologia,
      auxiliar,
      secundario,
      categoria,
      edad_minima: 0,
      edad_maxima: 150,
      tipo_edad: 'A',
      sexo_permitido: 'ambos',
      requiere_embarazo: 0,
      es_pediatrico: 0,
      es_adulto: 0,
      notas_validacion: '',
    };
    store.push(newDiag);

    return NextResponse.json({
      success: true,
      message: 'Diagnóstico agregado correctamente',
      diagnostico: newDiag,
    });
  } catch (error: any) {
    console.error('Error in POST /api/diagnosticos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al guardar el diagnóstico' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = Number(body.id);
    const codigo = String(body.codigo || '').trim();
    const patologia = String(body.patologia || '').trim();
    const auxiliar = body.auxiliar ? String(body.auxiliar).trim() : null;
    const secundario = body.secundario ? String(body.secundario).trim() : null;
    const categoria = String(body.categoria || '').trim();

    if (!id || !codigo || !patologia || !categoria) {
      return NextResponse.json(
        { success: false, message: 'ID, Código, Patología y Categoría son obligatorios.' },
        { status: 422 }
      );
    }

    const countRows = await queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM diagnosticos');
    const dbOnline = countRows.length > 0;

    if (dbOnline) {
      await queryDatabase(
        `UPDATE diagnosticos
         SET codigo = ?, patologia = ?, auxiliar = ?, secundario = ?, categoria = ?, updated_at = NOW()
         WHERE id = ?`,
        [codigo, patologia, auxiliar, secundario, categoria, id]
      );
    }

    const store = getFallbackDiagnosticosStore();
    const idx = store.findIndex(d => d.id === id);
    if (idx !== -1) {
      store[idx] = {
        ...store[idx],
        codigo,
        patologia,
        auxiliar,
        secundario,
        categoria,
      };
    }

    return NextResponse.json({
      success: true,
      message: 'Diagnóstico actualizado correctamente',
    });
  } catch (error: any) {
    console.error('Error in PUT /api/diagnosticos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al actualizar el diagnóstico' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    let id = Number(searchParams.get('id'));
    if (!id) {
      try {
        const body = await request.json();
        id = Number(body.id);
      } catch {
        // ignore
      }
    }

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID del diagnóstico es requerido' },
        { status: 400 }
      );
    }

    const countRows = await queryDatabase<{ total: number }>('SELECT COUNT(*) as total FROM diagnosticos');
    const dbOnline = countRows.length > 0;

    if (dbOnline) {
      await queryDatabase('DELETE FROM diagnosticos WHERE id = ?', [id]);
    }

    const store = getFallbackDiagnosticosStore();
    const idx = store.findIndex(d => d.id === id);
    if (idx !== -1) {
      store.splice(idx, 1);
    }

    return NextResponse.json({
      success: true,
      message: 'Diagnóstico eliminado correctamente',
    });
  } catch (error: any) {
    console.error('Error in DELETE /api/diagnosticos:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al eliminar el diagnóstico' },
      { status: 500 }
    );
  }
}

