import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { id } = await params;
    const regId = Number(id);

    if (!regId || isNaN(regId)) {
      return NextResponse.json(
        { success: false, message: 'ID de registro inválido' },
        { status: 400 }
      );
    }

    // Eliminar de informes y notificaciones_svs relacionados si existieran
    try {
      await queryDatabase('DELETE FROM informes WHERE registro_id = ?', [regId]);
    } catch {
      // Ignorar si la tabla no existe o no tiene relación
    }
    try {
      await queryDatabase('DELETE FROM notificaciones_svs WHERE registro_id = ?', [regId]);
    } catch {
      // Ignorar si no existe
    }

    const result: any = await queryDatabase(
      'DELETE FROM registros_globales WHERE id = ?',
      [regId]
    );

    if (result && result.affectedRows > 0) {
      return NextResponse.json({
        success: true,
        message: 'Registro eliminado permanentemente',
      });
    } else {
      return NextResponse.json(
        { success: false, message: 'No se encontró el registro para eliminar' },
        { status: 404 }
      );
    }
  } catch (error: any) {
    console.error('[Delete Registro Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al eliminar registro' },
      { status: 500 }
    );
  }
}
