import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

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
              // Convertir DD/MM/YYYY o DD-MM-YYYY a YYYY-MM-DD
              if (typeof val === 'string' && val.includes('/')) {
                const p = val.split('/');
                if (p.length === 3) val = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
              } else if (typeof val === 'string' && val.includes('-') && val.split('-')[0].length === 2) {
                const p = val.split('-');
                if (p.length === 3) val = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
              }
            } else if (campo === 'fecha_nacimiento' && val) {
              if (typeof val === 'string' && val.includes('/')) {
                const p = val.split('/');
                if (p.length === 3) val = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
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

          // Sincronizar paciente si hay DNI
          if (row.identidad) {
            const cleanDni = String(row.identidad).replace(/\D/g, '');
            if (cleanDni.length >= 5 && row.nombre_paciente && !row.nombre_paciente.toUpperCase().startsWith('PACIENTE DE')) {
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
                  `INSERT INTO pacientes (nombre_completo, dni, dni_limpio, expediente, fecha_nacimiento, colonia, telefono, edad, sexo)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE 
                     nombre_completo = VALUES(nombre_completo),
                     expediente = COALESCE(VALUES(expediente), expediente),
                     fecha_nacimiento = COALESCE(VALUES(fecha_nacimiento), fecha_nacimiento),
                     colonia = COALESCE(VALUES(colonia), colonia),
                     telefono = COALESCE(VALUES(telefono), telefono)`,
                  [
                    row.nombre_paciente,
                    formattedDni,
                    cleanDni,
                    row.exp || null,
                    fnac,
                    row.colonia || null,
                    row.telefono || null,
                    Number(row.edad) || null,
                    row.sexo || null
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
