import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { requireSession } from '@/lib/auth';
import {
  getExcelSyncDir,
  listExcelSyncFiles,
  syncRegistrosGlobalesExcelNow,
} from '@/lib/excel-sync';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const download = searchParams.get('download');

    if (download) {
      const safeName = path.basename(download);
      const fullPath = path.join(getExcelSyncDir(), safeName);
      if (!safeName.toLowerCase().endsWith('.xlsx') || !fs.existsSync(fullPath)) {
        return NextResponse.json({ success: false, message: 'Archivo no encontrado' }, { status: 404 });
      }
      const buffer = fs.readFileSync(fullPath);
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${safeName}"`,
        },
      });
    }

    const dir = getExcelSyncDir();
    const files = listExcelSyncFiles();
    return NextResponse.json({ success: true, directory: dir, files });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Error al listar archivos Excel' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => ({}));
    const result = await syncRegistrosGlobalesExcelNow({
      ano: body.ano,
      mes: body.mes,
    });
    if (!result) {
      return NextResponse.json({
        success: false,
        message: 'No hay registros en registros_globales para sincronizar.',
      });
    }
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Error al sincronizar Excel' }, { status: 500 });
  }
}
