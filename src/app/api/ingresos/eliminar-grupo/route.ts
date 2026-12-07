import { NextResponse } from 'next/server';
import { withTransaction } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const { fecha, medico, ids } = body;

    if (ids && Array.isArray(ids) && ids.length > 0) {
      const idList = ids.map((i: any) => Number(i)).filter((n: number) => !isNaN(n) && n > 0);
      if (idList.length > 0) {
        const deletedCount = await withTransaction(async (conn) => {
          const placeholders = idList.map(() => '?').join(',');
          await conn.query(`DELETE FROM informes WHERE registro_id IN (${placeholders})`, idList);
          const [res]: any = await conn.query(
            `DELETE FROM registros_globales WHERE id IN (${placeholders})`,
            idList
          );
          return Number(res?.affectedRows || idList.length);
        });

        return NextResponse.json({
          success: true,
          message: `Se eliminaron ${deletedCount} registros correctamente`,
          deletedCount,
        });
      }
    }

    if (!fecha || !medico) {
      return NextResponse.json(
        { success: false, message: 'Se requiere fecha y médico o una lista de IDs' },
        { status: 400 }
      );
    }

    let fechaFormatted = String(fecha);
    if (fechaFormatted.includes(' ')) fechaFormatted = fechaFormatted.split(' ')[0];
    if (fechaFormatted.includes('/')) {
      const p = fechaFormatted.split('/');
      if (p.length === 3) fechaFormatted = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
    }

    const deletedCount = await withTransaction(async (conn) => {
      await conn.query('DELETE FROM informes WHERE fecha = ? AND medico = ?', [fechaFormatted, medico]);
      const [res]: any = await conn.query(
        'DELETE FROM registros_globales WHERE fecha = ? AND medico = ?',
        [fechaFormatted, medico]
      );
      return Number(res?.affectedRows || 0);
    });

    return NextResponse.json({
      success: true,
      message: `Se eliminaron ${deletedCount} registros correctamente`,
      deletedCount,
    });
  } catch (error: any) {
    console.error('[Eliminar Grupo Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al eliminar grupo de registros' },
      { status: 500 }
    );
  }
}
