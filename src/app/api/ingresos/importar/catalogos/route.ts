import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET() {
  try {
    const colonias = await queryDatabase<any>(`
      SELECT id, COD_COL as cod_col, COLONIA as colonia FROM colonias ORDER BY COLONIA ASC LIMIT 500
    `);

    const diagnosticos = await queryDatabase<any>(`
      SELECT id, codigo, patologia FROM diagnosticos ORDER BY codigo ASC LIMIT 500
    `);

    return NextResponse.json({
      success: true,
      colonias: colonias.length > 0 ? colonias : [
        { id: 1, cod_col: 'COL-001', colonia: 'CENTRO DE TEGUCIGALPA' },
        { id: 2, cod_col: 'COL-002', colonia: 'COL. HATO DE ENMEDIO' },
        { id: 3, cod_col: 'COL-014', colonia: 'COL. KENNEDY' },
        { id: 4, cod_col: 'COL-088', colonia: 'COL. MIRAFLORES' },
        { id: 5, cod_col: 'COL-105', colonia: 'COL. BELLA VISTA' },
      ],
      diagnosticos: diagnosticos.length > 0 ? diagnosticos : [
        { id: 1, codigo: 'A09', patologia: 'DIARREA Y GASTROENTERITIS DE PRESUNTO ORIGEN INFECCIOSO' },
        { id: 2, codigo: 'I10', patologia: 'HIPERTENSION ESENCIAL (PRIMARIA)' },
        { id: 3, codigo: 'J00', patologia: 'RINO FARRINGITIS AGUDA (RESFRIADO COMUN)' },
        { id: 4, codigo: 'E11', patologia: 'DIABETES MELLITUS NO INSULINODEPENDIENTE' },
        { id: 5, codigo: 'K29', patologia: 'GASTRITIS Y DUODENITIS' },
      ],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
