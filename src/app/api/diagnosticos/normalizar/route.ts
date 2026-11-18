import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { getFallbackDiagnosticosStore } from '@/lib/diagnosticos-seed';
import { requireSession } from '@/lib/auth';

export async function POST() {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    // 1. Obtener catálogo maestro para búsqueda rápida
    let catalogo = await queryDatabase<{ codigo: string; patologia: string }>(
      'SELECT codigo, patologia FROM diagnosticos'
    );
    if (catalogo.length === 0) {
      catalogo = getFallbackDiagnosticosStore();
    }

    const mapaPorNombreUpper: Record<string, string> = {};
    for (const diag of catalogo) {
      const nombre = (diag.patologia || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (nombre) {
        mapaPorNombreUpper[nombre] = String(diag.codigo);
      }
    }

    let totalActualizados = 0;
    const detalles: string[] = [];

    const registros = await queryDatabase<any>(
      `SELECT id, sg, numero,
              cod_1, diagnostico_1,
              cod_2, diagnostico_2,
              cod_3, diagnostico_3,
              cod_4, diagnostico_4,
              cod_5, diagnostico_5,
              cod_6, diagnostico_6,
              cod_7, diagnostico_7
       FROM registros_globales
       ORDER BY id ASC`
    );

    const actividadesGrupales = new Set([24, 26, 28, 31, 33, 36]);

    for (const r of registros) {
      const updates: Record<string, any> = {};
      let filaCambio = false;

      // A. Normalizar campos de diagnóstico (1 a 7)
      for (let i = 1; i <= 7; i++) {
        const codKey = `cod_${i}`;
        const diagKey = `diagnostico_${i}`;

        const codActual = r[codKey] != null ? String(r[codKey]).trim() : '';
        const nombreRaw = r[diagKey] != null ? String(r[diagKey]) : '';
        const nombreActual = nombreRaw.trim().replace(/\s+/g, ' ').toUpperCase();

        if (!nombreActual) continue;

        const nuevoCod = mapaPorNombreUpper[nombreActual];
        if (nuevoCod !== undefined) {
          if (nuevoCod !== codActual) {
            updates[codKey] = nuevoCod;
            filaCambio = true;
            if (detalles.length < 50) {
              detalles.push(`ID ${r.id}: ${nombreActual} (COD_${i}: '${codActual}' -> '${nuevoCod}')`);
            }
          }
        }
      }

      // B. Detección inteligente de participantes en SG (Especial para reversa SM1-07)
      const diag1 = r.diagnostico_1 != null
        ? String(r.diagnostico_1).trim().replace(/\s+/g, ' ').toUpperCase()
        : '';
      const codOficial = diag1 ? mapaPorNombreUpper[diag1] : undefined;

      if (codOficial !== undefined) {
        const valCod = parseInt(codOficial, 10);
        const esGrupal = actividadesGrupales.has(valCod);

        if (esGrupal) {
          const sgActual = r.sg != null ? String(r.sg).trim() : '';
          const numActual = Number(r.numero || 0);

          if (sgActual !== '' && !isNaN(Number(sgActual)) && sgActual !== codOficial) {
            if (numActual <= 1) {
              updates['numero'] = parseInt(sgActual, 10);
              updates['sg'] = codOficial;
              filaCambio = true;
              if (detalles.length < 50) {
                detalles.push(
                  `ID ${r.id}: Detectados participantes en SG ('${sgActual}' -> NUMERO, SG: '${codOficial}')`
                );
              }
            }
          }
        } else if (valCod >= 19 && valCod <= 43) {
          if (r.sg != null && String(r.sg).trim() !== codOficial) {
            updates['sg'] = codOficial;
            filaCambio = true;
          }
        }
      }

      if (filaCambio) {
        const keys = Object.keys(updates);
        const setClause = keys.map(k => `${k} = ?`).join(', ');
        const values = keys.map(k => updates[k]);
        values.push(r.id);

        await queryDatabase(`UPDATE registros_globales SET ${setClause} WHERE id = ?`, values);
        totalActualizados++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Normalización completada. Se actualizaron ${totalActualizados} registros.`,
      total: totalActualizados,
      detalles: detalles.slice(0, 50),
    });
  } catch (error: any) {
    console.error('Error en normalización:', error);
    return NextResponse.json(
      { success: false, message: 'Error durante el proceso: ' + (error?.message || 'Error desconocido') },
      { status: 500 }
    );
  }
}

