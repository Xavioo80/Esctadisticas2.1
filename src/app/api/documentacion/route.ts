import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import path from 'path';
import fs from 'fs/promises';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'documentacion');

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const categorias = await queryDatabase<any>('SELECT * FROM categorias_documentacion ORDER BY nombre ASC');
    const documentos = await queryDatabase<any>('SELECT * FROM documentacions ORDER BY created_at DESC, id DESC');
    return NextResponse.json({ success: true, categorias, documentos });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error cargando documentación' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const categoriaId = formData.get('categoria_id') ? Number(formData.get('categoria_id')) : null;
      const descripcion = String(formData.get('descripcion') || '').trim();

      if (!file) {
        return NextResponse.json({ success: false, message: 'Archivo requerido' }, { status: 400 });
      }

      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      const origName = file.name.replace(/[^\w.\-\s()áéíóúÁÉÍÓÚñÑ]/g, '_');
      const ext = path.extname(origName).replace('.', '').toLowerCase() || 'bin';
      const safeFileName = `${Date.now()}_${origName.replace(/\s+/g, '_')}`;
      const fullPath = path.join(UPLOAD_DIR, safeFileName);
      const buf = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(fullPath, buf);

      const publicPath = `/uploads/documentacion/${safeFileName}`;
      const res: any = await queryDatabase(
        `INSERT INTO documentacions (nombre_original, nombre_archivo, ruta, extension, tamano, descripcion, categoria_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [origName, safeFileName, publicPath, ext, buf.length, descripcion, categoriaId]
      );
      return NextResponse.json({ success: true, id: res?.insertId, ruta: publicPath });
    }

    const b = await request.json();
    if (b?.entity === 'categoria') {
      const nombre = String(b?.nombre || '').trim();
      if (!nombre) return NextResponse.json({ success: false, message: 'Nombre de carpeta obligatorio' }, { status: 400 });
      const res: any = await queryDatabase(
        `INSERT INTO categorias_documentacion (parent_id, nombre, color, icono, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [b.parent_id ? Number(b.parent_id) : null, nombre, b.color || '#3b82f6', b.icono || 'folder']
      );
      return NextResponse.json({ success: true, id: res?.insertId });
    }

    return NextResponse.json({ success: false, message: 'Tipo de solicitud no soportado' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error guardando documentación' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    const entity = searchParams.get('entity') || 'documento';
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });

    if (entity === 'categoria') {
      await queryDatabase('UPDATE documentacions SET categoria_id = NULL WHERE categoria_id = ?', [id]);
      await queryDatabase('DELETE FROM categorias_documentacion WHERE id = ?', [id]);
      return NextResponse.json({ success: true });
    }

    const rows = await queryDatabase<any>('SELECT nombre_archivo FROM documentacions WHERE id = ? LIMIT 1', [id]);
    if (rows.length > 0 && rows[0].nombre_archivo) {
      try {
        await fs.unlink(path.join(UPLOAD_DIR, rows[0].nombre_archivo));
      } catch {
        // ignore missing file on disk
      }
    }
    await queryDatabase('DELETE FROM documentacions WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando' }, { status: 500 });
  }
}
