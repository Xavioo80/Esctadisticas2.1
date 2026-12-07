import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { getFallbackDiagnosticosStore } from '@/lib/diagnosticos-seed';
import { ensureCondicionDefectoColumn } from '@/lib/sync-informes';

export async function GET() {
  try {
    await ensureCondicionDefectoColumn();
    // 1. Médicos activos (deduplicados por nombre normalizado)
    const rawMedicos = await queryDatabase<{
      COD_MED: string;
      NOM_MED: string;
      ESPECIALIDAD: string;
      JORNADA: string;
    }>(
      `SELECT COD_MED, NOM_MED, ESPECIALIDAD, JORNADA 
       FROM medicos 
       WHERE estado = 'activo' OR estado = 'ACTIVO' OR estado IS NULL OR estado = '1'
       ORDER BY NOM_MED ASC, id ASC`
    );
    const seenMedKeys = new Set<string>();
    const medicos = rawMedicos.filter((m) => {
      const key = String(m.NOM_MED || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/^(DR\.?|DRA\.?|LIC\.?|MSS\.?|GO\.?|G\.O\.?)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!key) return true;
      if (seenMedKeys.has(key)) return false;
      seenMedKeys.add(key);
      return true;
    });

    // 2. Colonias
    const colonias = await queryDatabase<{
      COD_COL: string;
      COLONIA: string;
    }>(
      `SELECT COD_COL, COLONIA FROM colonias ORDER BY COLONIA ASC`
    );

    // 3. Diagnósticos CIE-10
    let diagnosticos = await queryDatabase<{
      codigo: string;
      auxiliar: string | null;
      patologia: string;
      categoria: string | null;
      requiere_embarazo: number | boolean | null;
      condicion_defecto?: string | null;
    }>(
      `SELECT codigo, auxiliar, patologia, categoria, requiere_embarazo, COALESCE(condicion_defecto, '') AS condicion_defecto
       FROM diagnosticos 
       ORDER BY codigo ASC`
    );

    if (diagnosticos.length === 0) {
      diagnosticos = getFallbackDiagnosticosStore().map(d => ({
        codigo: d.codigo,
        auxiliar: d.auxiliar,
        patologia: d.patologia,
        categoria: d.categoria,
        requiere_embarazo: d.requiere_embarazo,
        condicion_defecto: '',
      }));
    }

    // 4. Referencias hospitalarias
    const referencias = await queryDatabase<{
      nombre: string;
    }>(
      `SELECT DISTINCT nombre FROM referencias WHERE estado = 1 OR estado = 'activo' OR estado IS NULL ORDER BY nombre ASC`
    );

    // 5. Validaciones / Condicionamientos de Diagnósticos
    const validacionesDiagnosticos = await queryDatabase<{
      codigo: string;
      patologia: string;
      edad_minima: number | null;
      edad_maxima: number | null;
      tipo_edad: string | null;
      sexo_permitido: string | null;
      requiere_embarazo: number | boolean | null;
      es_pediatrico: number | boolean | null;
      es_adulto: number | boolean | null;
      condicion_defecto: string | null;
      notas_validacion: string | null;
    }>(
      `SELECT codigo, patologia, edad_minima, edad_maxima, tipo_edad,
              sexo_permitido, requiere_embarazo, es_pediatrico, es_adulto,
              COALESCE(condicion_defecto, '') AS condicion_defecto, notas_validacion
       FROM diagnosticos 
       WHERE edad_minima IS NOT NULL 
          OR edad_maxima IS NOT NULL 
          OR (sexo_permitido IS NOT NULL AND sexo_permitido != 'ambos' AND sexo_permitido != 'AMBOS')
          OR requiere_embarazo = 1
          OR es_pediatrico = 1
          OR es_adulto = 1
          OR (condicion_defecto IS NOT NULL AND condicion_defecto != '')`
    );

    return NextResponse.json({
      success: true,
      medicos,
      colonias,
      diagnosticos,
      referencias: referencias.map(r => r.nombre),
      validacionesDiagnosticos
    });
  } catch (error: any) {
    console.error('[Catalogo GET Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error cargando catálogos de ingresos' },
      { status: 500 }
    );
  }
}
