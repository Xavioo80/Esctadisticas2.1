import { NextResponse } from 'next/server';
import { queryDatabase, invalidateMetadataCache } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { syncRegistroToInformes } from '@/lib/sync-informes';
import { finalizeDateMask, parseDateString } from '@/app/ingresos/create/utils';

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const rows = body.rows || [];

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No se recibieron registros para actualizar' },
        { status: 400 }
      );
    }

    const camposPermitidos = [
      'ano', 'mes', 'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
      'identidad', 'nombre_paciente', 'telefono', 'fecha_nacimiento', 'etnia',
      'sexo', 'edad', 'tipo', 'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5',
      'cond', 'cod_col', 'colonia',
      'cod_1', 'diagnostico_1', 'cond_1',
      'cod_2', 'diagnostico_2', 'cond_2',
      'cod_3', 'diagnostico_3', 'cond_3',
      'cod_4', 'diagnostico_4', 'cond_4',
      'cod_5', 'diagnostico_5', 'cond_5',
      'cod_6', 'diagnostico_6', 'cond_6',
      'cod_7', 'diagnostico_7', 'cond_7',
      'sg', 'sg2', 'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm'
    ];

    let updatedCount = 0;
    const errors: string[] = [];

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const id = row.id;

      if (!id) {
        errors.push(`Fila ${index + 1}: ID no especificado`);
        continue;
      }

      try {
        const updateFields: string[] = [];
        const updateParams: any[] = [];

        for (const campo of camposPermitidos) {
          if (campo in row) {
            let val = row[campo];

            if (campo === 'fecha' && val) {
              const norm = finalizeDateMask(String(val), { isBirthDate: false });
              if (norm.includes('/')) {
                const p = norm.split('/');
                if (p.length === 3) val = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
              } else if (/^\d{4}-\d{2}-\d{2}/.test(norm)) {
                val = norm.slice(0, 10);
              } else {
                const dObj = new Date(String(val));
                if (!isNaN(dObj.getTime()) && dObj.getFullYear() >= 1900) {
                  val = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
                } else {
                  continue; // Nunca sobrescribir fecha con valor inválido (evita 0000-00-00)
                }
              }
              const parsed = parseDateString(norm);
              if (parsed) {
                if (!('ano' in row)) {
                  updateFields.push('ano = ?');
                  updateParams.push(parsed.ano);
                }
                if (!('mes' in row)) {
                  updateFields.push('mes = ?');
                  updateParams.push(parsed.mes);
                }
                if (!('se' in row)) {
                  updateFields.push('se = ?');
                  updateParams.push(parsed.se);
                }
              }
            } else if (campo === 'fecha_nacimiento' && val) {
              const norm = finalizeDateMask(String(val), { isBirthDate: true });
              if (norm.includes('/')) {
                const p = norm.split('/');
                if (p.length === 3) val = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
              } else if (/^\d{4}-\d{2}-\d{2}/.test(norm)) {
                val = norm.slice(0, 10);
              } else {
                const dObj = new Date(String(val));
                if (!isNaN(dObj.getTime()) && dObj.getFullYear() >= 1900) {
                  val = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
                } else {
                  val = null;
                }
              }
            } else if (['edad', 'se', 'ano', 'numero'].includes(campo)) {
              val = val === '' || val === null || isNaN(Number(val)) ? null : Number(val);
            } else if (val === '') {
              val = null;
            }

            updateFields.push(`${campo} = ?`);
            updateParams.push(val);
          }
        }

        if (updateFields.length > 0) {
          updateParams.push(id);
          const updateSql = `UPDATE registros_globales SET ${updateFields.join(', ')} WHERE id = ?`;
          await queryDatabase(updateSql, updateParams);
          updatedCount++;

          // Sincronizar hacia tabla `informes` (Informes AT1)
          try {
            const freshRows = await queryDatabase<any>('SELECT * FROM registros_globales WHERE id = ? LIMIT 1', [id]);
            if (freshRows.length > 0) {
              await syncRegistroToInformes(Number(id), freshRows[0]);
            }
          } catch (syncInfErr) {
            console.warn('[Sync Informes Warning in UpdateBatch]:', syncInfErr);
          }

          // Sincronizar paciente si hay DNI
          if (row.identidad) {
            const cleanDni = String(row.identidad).replace(/\D/g, '');
            const upperNom = String(row.nombre_paciente || '').toUpperCase().trim();
            if (cleanDni.length >= 5 && upperNom && !upperNom.startsWith('PACIENTE DE') && !upperNom.includes('SIN REGISTRO EN BASE DE DATOS') && !upperNom.includes('PACIENTE NO ENCONTRADO')) {
              const formattedDni = cleanDni.length === 13
                ? `${cleanDni.substring(0, 4)}-${cleanDni.substring(4, 8)}-${cleanDni.substring(8)}`
                : row.identidad;

              let fnac = row.fecha_nacimiento || null;
              if (typeof fnac === 'string' && fnac.includes('/')) {
                const p = fnac.split('/');
                if (p.length === 3) fnac = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
              }

              try {
                await queryDatabase(
                  `INSERT INTO pacientes (nombre_completo, dni, dni_limpio, expediente, fecha_nacimiento, colonia, telefono, edad, sexo, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                   ON DUPLICATE KEY UPDATE
                     nombre_completo = COALESCE(NULLIF(VALUES(nombre_completo), ''), nombre_completo),
                     dni = COALESCE(NULLIF(VALUES(dni), ''), dni),
                     expediente = COALESCE(NULLIF(VALUES(expediente), ''), expediente),
                     fecha_nacimiento = COALESCE(VALUES(fecha_nacimiento), fecha_nacimiento),
                     colonia = COALESCE(NULLIF(VALUES(colonia), ''), colonia),
                     telefono = COALESCE(NULLIF(VALUES(telefono), ''), telefono),
                     edad = COALESCE(VALUES(edad), edad),
                     sexo = COALESCE(NULLIF(VALUES(sexo), ''), sexo),
                     updated_at = NOW()`,
                  [
                    upperNom,
                    formattedDni,
                    cleanDni,
                    String(row.exp || '').trim().toUpperCase() || null,
                    fnac,
                    String(row.colonia || '').trim().toUpperCase() || null,
                    String(row.telefono || '').trim() || null,
                    Number(row.edad) > 0 ? Number(row.edad) : null,
                    String(row.sexo || '').trim().toUpperCase() || null,
                  ]
                );
              } catch (syncErr) {
                console.warn('[Sync Paciente Warning in UpdateBatch]:', syncErr);
              }
            }
          }
        }
      } catch (rowErr: any) {
        errors.push(`Fila ${index + 1} (ID ${id}): ${rowErr?.message || 'Error al actualizar'}`);
      }
    }

    if (errors.length > 0 && updatedCount === 0) {
      return NextResponse.json({
        success: false,
        message: 'No se pudieron actualizar los registros',
        errors,
      }, { status: 400 });
    }

    if (updatedCount > 0) {
      invalidateMetadataCache();
    }

    return NextResponse.json({
      success: true,
      message: `Se actualizaron ${updatedCount} registros correctamente${errors.length > 0 ? ` (con ${errors.length} advertencias)` : ''}`,
      updated_count: updatedCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: any) {
    console.error('[UpdateBatch Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error interno al actualizar registros' },
      { status: 500 }
    );
  }
}
