import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const { fecha, medico, ids } = body;

    if (ids && Array.isArray(ids) && ids.length > 0) {
      const idList = ids.map((i: any) => Number(i)).filter((n: number) => !isNaN(n));
      if (idList.length > 0) {
        try {
          await queryDatabase(
            `DELETE FROM informes WHERE registro_id IN (${idList.map(() => '?').join(',')})`,
            idList
          );
        } catch {}

        const res: any = await queryDatabase(
          `DELETE FROM registros_globales WHERE id IN (${idList.map(() => '?').join(',')})`,
          idList
        );

        return NextResponse.json({
          success: true,
          message: `Se eliminaron ${res?.affectedRows || idList.length} registros correctamente`,
          deletedCount: res?.affectedRows || idList.length,
        });
      }
    }

    if (!fecha || !medico) {
      return NextResponse.json(
        { success: false, message: 'Se requiere fecha y médico o una lista de IDs' },
        { status: 400 }
      );
    }

    // Normalizar fecha YYYY-MM-DD
    let fechaFormatted = fecha;
    if (fechaFormatted.includes(' ')) fechaFormatted = fechaFormatted.split(' ')[0];
    if (fechaFormatted.includes('/')) {
      const p = fechaFormatted.split('/');
      if (p.length === 3) fechaFormatted = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
    }

    try {
      await queryDatabase('DELETE FROM informes WHERE fecha = ? AND medico = ?', [fechaFormatted, medico]);
    } catch {}

    const res: any = await queryDatabase(
      'DELETE FROM registros_globales WHERE fecha = ? AND medico = ?',
      [fechaFormatted, medico]
    );

    return NextResponse.json({
      success: true,
      message: `Se eliminaron ${res?.affectedRows || 0} registros correctamente`,
      deletedCount: res?.affectedRows || 0,
    });
  } catch (error: any) {
    console.error('[Eliminar Grupo Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al eliminar grupo de registros' },
      { status: 500 }
    );
  }
}
