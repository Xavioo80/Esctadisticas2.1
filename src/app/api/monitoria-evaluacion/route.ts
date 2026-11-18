import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';
import { MONITORIA_CATALOG_2026, MonitoriaCategoria } from '@/lib/monitoriaCatalog';
import { requireSession } from '@/lib/auth';

export type { MonitoriaCategoria };

const VALID_CATEGORIES: MonitoriaCategoria[] = [
  'poblacion',
  'mujer',
  'menor5',
  'its',
  'tb',
  'cronicos',
  'esfam',
  'dengue',
  'covid',
  'malaria',
];

export interface MetaRow {
  id: number;
  ano: number;
  categoria: MonitoriaCategoria;
  seccion: string | null;
  concepto: string;
  meta_anual: number;
  auto_key: string | null;
  orden: number;
}

const MESES_MAP: Record<string, number> = {
  ENERO: 1,
  FEBRERO: 2,
  MARZO: 3,
  ABRIL: 4,
  MAYO: 5,
  JUNIO: 6,
  JULIO: 7,
  AGOSTO: 8,
  SEPTIEMBRE: 9,
  OCTUBRE: 10,
  NOVIEMBRE: 11,
  DICIEMBRE: 12,
};

async function ensureMonitoriaTables() {
  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS monitoria_metas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ano INT NOT NULL,
      categoria VARCHAR(60) NOT NULL,
      seccion VARCHAR(255) NULL,
      concepto VARCHAR(500) NOT NULL,
      meta_anual DECIMAL(12,2) NOT NULL DEFAULT 0,
      auto_key VARCHAR(80) NULL,
      orden INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_monitoria_ano_cat (ano, categoria, orden)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  try {
    await queryDatabase(`ALTER TABLE monitoria_metas ADD COLUMN IF NOT EXISTS seccion VARCHAR(255) NULL AFTER categoria`);
  } catch {
    // ignore if column already exists on older MySQL syntax
    try {
      const cols = await queryDatabase<any>(`SHOW COLUMNS FROM monitoria_metas LIKE 'seccion'`);
      if (cols.length === 0) {
        await queryDatabase(`ALTER TABLE monitoria_metas ADD COLUMN seccion VARCHAR(255) NULL AFTER categoria`);
      }
    } catch {
      // ignore
    }
  }

  try {
    await queryDatabase(`ALTER TABLE monitoria_metas MODIFY COLUMN concepto VARCHAR(500) NOT NULL`);
  } catch {
    // ignore
  }

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS monitoria_ejecutado (
      id INT AUTO_INCREMENT PRIMARY KEY,
      meta_id INT NOT NULL,
      ano INT NOT NULL,
      mes_num TINYINT NOT NULL,
      valor DECIMAL(12,2) NOT NULL DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_meta_mes (meta_id, ano, mes_num)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function seedCatalogForYear(ano: number) {
  let orderCounter = 1;
  for (const item of MONITORIA_CATALOG_2026) {
    const res: any = await queryDatabase(
      `INSERT INTO monitoria_metas (ano, categoria, seccion, concepto, meta_anual, auto_key, orden)
       VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      [ano, item.categoria, item.seccion, item.concepto, ano === 2026 ? item.meta_anual : 0, orderCounter++]
    );
    const insertedId = res?.insertId;
    if (insertedId && ano === 2026 && Array.isArray(item.meses)) {
      for (let mIdx = 0; mIdx < 12; mIdx++) {
        const val = Number(item.meses[mIdx]) || 0;
        if (val > 0) {
          await queryDatabase(
            `INSERT INTO monitoria_ejecutado (meta_id, ano, mes_num, valor)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE valor = VALUES(valor)`,
            [insertedId, ano, mIdx + 1, val]
          );
        }
      }
    }
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureMonitoriaTables();

    const periodos = await getCachedPeriodos();
    const { searchParams } = new URL(request.url);
    const defaultAno = Number(periodos.latestYear) || 2026;
    const ano = Number(searchParams.get('ano')) || defaultAno;

    let metas = await queryDatabase<MetaRow>(
      `SELECT id, ano, categoria, seccion, concepto, CAST(meta_anual AS DOUBLE) AS meta_anual, auto_key, orden
       FROM monitoria_metas
       WHERE ano = ?
       ORDER BY FIELD(categoria, 'poblacion', 'mujer', 'menor5', 'its', 'tb', 'cronicos', 'esfam', 'dengue', 'covid', 'malaria'), orden ASC, id ASC`,
      [ano]
    );

    // If empty OR only old 18-row uncategorized placeholder seed (seccion IS NULL on all rows), seed full Excel catalog
    const isOldPlaceholder = metas.length > 0 && metas.length <= 20 && metas.every((m) => !m.seccion);
    if (metas.length === 0 || isOldPlaceholder) {
      if (isOldPlaceholder) {
        await queryDatabase(`DELETE FROM monitoria_ejecutado WHERE ano = ?`, [ano]);
        await queryDatabase(`DELETE FROM monitoria_metas WHERE ano = ?`, [ano]);
      }
      await seedCatalogForYear(ano);
      metas = await queryDatabase<MetaRow>(
        `SELECT id, ano, categoria, seccion, concepto, CAST(meta_anual AS DOUBLE) AS meta_anual, auto_key, orden
         FROM monitoria_metas
         WHERE ano = ?
         ORDER BY FIELD(categoria, 'poblacion', 'mujer', 'menor5', 'its', 'tb', 'cronicos', 'esfam', 'dengue', 'covid', 'malaria'), orden ASC, id ASC`,
        [ano]
      );
    }

    const manualRows = await queryDatabase<{ meta_id: number; mes_num: number; valor: number }>(
      `SELECT meta_id, mes_num, CAST(valor AS DOUBLE) AS valor
       FROM monitoria_ejecutado
       WHERE ano = ?`,
      [ano]
    );

    const manualMap: Record<number, Record<number, number>> = {};
    for (const mr of manualRows) {
      if (!manualMap[mr.meta_id]) manualMap[mr.meta_id] = {};
      manualMap[mr.meta_id][mr.mes_num] = Number(mr.valor) || 0;
    }

    const enrichedMetas = metas.map((m) => {
      const meses: Record<number, number> = {};
      const manualMeses: Record<number, boolean> = {};
      for (let mes = 1; mes <= 12; mes++) {
        if (manualMap[m.id] && manualMap[m.id][mes] !== undefined) {
          meses[mes] = manualMap[m.id][mes];
          manualMeses[mes] = true;
        } else {
          meses[mes] = 0;
          manualMeses[mes] = false;
        }
      }
      return {
        ...m,
        meta_anual: Number(m.meta_anual) || 0,
        meses,
        manualMeses,
      };
    });

    const yearsSet = new Set<number>(
      (periodos.availableYears || []).map((y) => Number(y)).filter((n) => !Number.isNaN(n))
    );
    yearsSet.add(ano);
    yearsSet.add(2026);
    const availableYears = Array.from(yearsSet).sort((a, b) => b - a);

    return NextResponse.json({
      success: true,
      ano,
      availableYears,
      metas: enrichedMetas,
    });
  } catch (error: any) {
    console.error('Error in GET /api/monitoria-evaluacion:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    await ensureMonitoriaTables();
    const body = await request.json();

    if (body.action === 'set_ejecutado') {
      const metaId = Number(body.meta_id);
      const ano = Number(body.ano);
      const mesNum = Number(body.mes_num);
      const valor = Number(body.valor);

      if (!metaId || !ano || mesNum < 1 || mesNum > 12 || Number.isNaN(valor)) {
        return NextResponse.json({ success: false, error: 'Datos inválidos' }, { status: 400 });
      }

      if (body.clear) {
        await queryDatabase(
          `DELETE FROM monitoria_ejecutado WHERE meta_id = ? AND ano = ? AND mes_num = ?`,
          [metaId, ano, mesNum]
        );
      } else {
        await queryDatabase(
          `INSERT INTO monitoria_ejecutado (meta_id, ano, mes_num, valor)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE valor = VALUES(valor)`,
          [metaId, ano, mesNum, valor]
        );
      }
      return NextResponse.json({ success: true });
    }

    if (body.action === 'reset_catalog') {
      if (String(auth.session.role || '').toLowerCase() !== 'administrador') {
        return NextResponse.json(
          { success: false, error: 'Solo el Administrador puede restablecer el catálogo completo.' },
          { status: 403 }
        );
      }
      const ano = Number(body.ano) || 2026;
      await queryDatabase(`DELETE FROM monitoria_ejecutado WHERE ano = ?`, [ano]);
      await queryDatabase(`DELETE FROM monitoria_metas WHERE ano = ?`, [ano]);
      await seedCatalogForYear(ano);
      return NextResponse.json({ success: true });
    }

    const ano = Number(body.ano) || 2026;
    const categoria = String(body.categoria || '').trim() as MonitoriaCategoria;
    const seccion = String(body.seccion || '').trim() || 'OTROS';
    const concepto = String(body.concepto || '').trim();
    const metaAnual = Number(body.meta_anual) || 0;

    if (!VALID_CATEGORIES.includes(categoria) || !concepto) {
      return NextResponse.json(
        { success: false, error: 'Categoría y concepto son obligatorios' },
        { status: 400 }
      );
    }

    const maxOrdRes = await queryDatabase<{ max_ord: number }>(
      `SELECT COALESCE(MAX(orden), 0) AS max_ord FROM monitoria_metas WHERE ano = ? AND categoria = ?`,
      [ano, categoria]
    );
    const nextOrden = (Number(maxOrdRes[0]?.max_ord) || 0) + 1;

    await queryDatabase(
      `INSERT INTO monitoria_metas (ano, categoria, seccion, concepto, meta_anual, auto_key, orden)
       VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      [ano, categoria, seccion, concepto, metaAnual, nextOrden]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in POST /api/monitoria-evaluacion:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    await ensureMonitoriaTables();
    const body = await request.json();
    const id = Number(body.id);
    const concepto = String(body.concepto || '').trim();
    const categoria = String(body.categoria || '').trim() as MonitoriaCategoria;
    const seccion = body.seccion !== undefined ? String(body.seccion).trim() : null;
    const metaAnual = Number(body.meta_anual);

    if (!id || !concepto || !VALID_CATEGORIES.includes(categoria) || Number.isNaN(metaAnual)) {
      return NextResponse.json({ success: false, error: 'Datos inválidos para actualizar' }, { status: 400 });
    }

    if (seccion !== null) {
      await queryDatabase(
        `UPDATE monitoria_metas
         SET categoria = ?, seccion = ?, concepto = ?, meta_anual = ?
         WHERE id = ?`,
        [categoria, seccion, concepto, metaAnual, id]
      );
    } else {
      await queryDatabase(
        `UPDATE monitoria_metas
         SET categoria = ?, concepto = ?, meta_anual = ?
         WHERE id = ?`,
        [categoria, concepto, metaAnual, id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in PUT /api/monitoria-evaluacion:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    await ensureMonitoriaTables();
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });
    }

    await queryDatabase(`DELETE FROM monitoria_ejecutado WHERE meta_id = ?`, [id]);
    await queryDatabase(`DELETE FROM monitoria_metas WHERE id = ?`, [id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in DELETE /api/monitoria-evaluacion:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
