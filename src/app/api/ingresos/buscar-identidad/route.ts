import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

function calcularEdadYTipo(fechaNacStr: string | null | undefined): { edad: string; tipo: string; fechaFmt: string } {
  if (!fechaNacStr) return { edad: '', tipo: 'A', fechaFmt: '' };

  let d = 0, m = 0, y = 0;
  const s = String(fechaNacStr).trim();

  // Caso YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const parts = s.substring(0, 10).split('-');
    y = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10) - 1;
    d = parseInt(parts[2], 10);
  } else if (/^\d{2}[\/\-]\d{2}[\/\-]\d{4}/.test(s)) {
    // Caso DD/MM/YYYY
    const parts = s.split(/[\/\-]/);
    d = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10) - 1;
    y = parseInt(parts[2], 10);
  } else {
    return { edad: '', tipo: 'A', fechaFmt: s };
  }

  if (isNaN(y) || y < 1900) return { edad: '', tipo: 'A', fechaFmt: s };

  const fechaNac = new Date(y, m, d);
  const now = new Date();
  if (isNaN(fechaNac.getTime())) return { edad: '', tipo: 'A', fechaFmt: s };

  const diffTime = now.getTime() - fechaNac.getTime();
  const diffDias = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  let edad = '';
  let tipo = 'A';

  if (diffDias < 30) {
    edad = String(Math.max(0, diffDias));
    tipo = 'D';
  } else {
    let months = (now.getFullYear() - fechaNac.getFullYear()) * 12 + (now.getMonth() - fechaNac.getMonth());
    if (now.getDate() < fechaNac.getDate()) months--;

    if (months < 12) {
      edad = String(Math.max(1, months));
      tipo = 'M';
    } else {
      let years = now.getFullYear() - fechaNac.getFullYear();
      const mDiff = now.getMonth() - fechaNac.getMonth();
      if (mDiff < 0 || (mDiff === 0 && now.getDate() < fechaNac.getDate())) {
        years--;
      }
      edad = String(Math.max(1, years));
      tipo = 'A';
    }
  }

  const fechaFmt = `${String(d).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${y}`;
  return { edad, tipo, fechaFmt };
}

function normalizarSexo(rawSexo: any): 'H' | 'M' | '' {
  if (!rawSexo) return '';
  const s = String(rawSexo).trim().toUpperCase();
  if (s === 'H' || s === 'MASCULINO' || s === 'HOMBRE' || s === 'MASC' || s === 'V') return 'H';
  if (s === 'M' || s === 'FEMENINO' || s === 'MUJER' || s === 'FEM' || s === 'F') return 'M';
  return '';
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const identidadRaw = searchParams.get('identidad') || searchParams.get('q') || '';
    const cleanDni = identidadRaw.replace(/\D/g, '');

    if (!cleanDni || cleanDni.length < 8) {
      return NextResponse.json({
        success: false,
        encontrado: false,
        message: 'DNI inválido o demasiado corto',
      });
    }

    const formattedDni =
      cleanDni.length === 13
        ? `${cleanDni.slice(0, 4)}-${cleanDni.slice(4, 8)}-${cleanDni.slice(8, 13)}`
        : identidadRaw;

    // 1. Buscar en tabla local `pacientes` (usando índices dni y dni_limpio)
    try {
      const pacientesRows = await queryDatabase<any>(
        `SELECT * FROM pacientes 
         WHERE dni IN (?, ?, ?) OR dni_limpio = ?
         LIMIT 1`,
        [identidadRaw, formattedDni, cleanDni, cleanDni]
      );

      if (pacientesRows.length > 0) {
        const p = pacientesRows[0];
        const nombre = p.nombre_completo || p.nombre_paciente || p.nombres || '';
        if (nombre && !nombre.toUpperCase().startsWith('PACIENTE DE')) {
          const calc = calcularEdadYTipo(p.fecha_nacimiento);
          const edad = calc.edad || (p.edad !== null && p.edad !== undefined ? String(p.edad) : '');
          const tipo = calc.tipo || (p.tipo ? String(p.tipo).toUpperCase() : 'A');
          const sexo = normalizarSexo(p.sexo);
          const telefono = p.telefono && p.telefono !== '-' ? String(p.telefono) : '';

          const payload = {
            exp: p.expediente ? String(p.expediente).trim() : '',
            nombre_paciente: nombre.toUpperCase().trim(),
            fecha_nacimiento: calc.fechaFmt || (p.fecha_nacimiento ? String(p.fecha_nacimiento) : ''),
            telefono,
            etnia: p.etnia ? String(p.etnia).toUpperCase().trim() : 'MESTIZO',
            edad,
            tipo,
            sexo,
            colonia: p.colonia ? String(p.colonia).toUpperCase().trim() : '',
            cod_col: p.cod_col ? String(p.cod_col).toUpperCase().trim() : '',
          };

          return NextResponse.json({
            success: true,
            encontrado: true,
            origen: 'pacientes',
            data: payload,
            paciente: payload,
            ...payload,
          });
        }
      }
    } catch (e) {
      console.warn('[buscar-identidad] Error buscando en tabla pacientes:', e);
    }

    // 2. Buscar en tabla `notificaciones_svs` (usando índice no_documento)
    try {
      const svsRows = await queryDatabase<any>(
        `SELECT * FROM notificaciones_svs 
         WHERE no_documento IN (?, ?, ?)
         ORDER BY id DESC LIMIT 1`,
        [identidadRaw, formattedDni, cleanDni]
      );

      if (svsRows.length > 0) {
        const n = svsRows[0];
        const nombre = `${n.nombres || ''} ${n.apellidos || ''}`.trim();
        if (nombre && !nombre.toUpperCase().startsWith('PACIENTE')) {
          const calc = calcularEdadYTipo(n.fecha_nacimiento);
          const edad = calc.edad || (n.edad !== null && n.edad !== undefined ? String(n.edad) : '');
          const tipo = calc.tipo || 'A';
          const sexo = normalizarSexo(n.sexo);
          const telefono = n.telefono && n.telefono !== '-' ? String(n.telefono) : '';

          const payload = {
            exp: n.expediente ? String(n.expediente).trim() : '',
            nombre_paciente: nombre.toUpperCase(),
            fecha_nacimiento: calc.fechaFmt || (n.fecha_nacimiento ? String(n.fecha_nacimiento) : ''),
            telefono,
            etnia: n.etnia ? String(n.etnia).toUpperCase().trim() : 'MESTIZO',
            edad,
            tipo,
            sexo,
            colonia: n.colonia ? String(n.colonia).toUpperCase().trim() : '',
            cod_col: n.cod_col ? String(n.cod_col).toUpperCase().trim() : '',
          };

          return NextResponse.json({
            success: true,
            encontrado: true,
            origen: 'notificaciones_svs',
            data: payload,
            paciente: payload,
            ...payload,
          });
        }
      }
    } catch (e) {
      console.warn('[buscar-identidad] Error buscando en notificaciones_svs:', e);
    }

    // 3. Buscar en tabla `registros_globales` (usando índice identidad, ~1ms en 1.22M filas)
    try {
      const rgRows = await queryDatabase<any>(
        `SELECT * FROM registros_globales 
         WHERE identidad IN (?, ?, ?)
         ORDER BY id DESC LIMIT 1`,
        [identidadRaw, formattedDni, cleanDni]
      );

      if (rgRows.length > 0) {
        const r = rgRows[0];
        const nombre = r.nombre_paciente ? String(r.nombre_paciente).trim() : '';
        if (nombre && !nombre.toUpperCase().startsWith('PACIENTE DE')) {
          const calc = calcularEdadYTipo(r.fecha_nacimiento);
          const edad = calc.edad || (r.edad !== null && r.edad !== undefined ? String(r.edad) : '');
          const tipo = calc.tipo || (r.tipo ? String(r.tipo).toUpperCase() : 'A');
          const sexo = normalizarSexo(r.sexo);
          const telefono = r.telefono && r.telefono !== '-' ? String(r.telefono) : '';

          const payload = {
            exp: r.exp ? String(r.exp).trim() : '',
            nombre_paciente: nombre.toUpperCase(),
            fecha_nacimiento: calc.fechaFmt || (r.fecha_nacimiento ? String(r.fecha_nacimiento) : ''),
            telefono,
            etnia: r.etnia ? String(r.etnia).toUpperCase().trim() : 'MESTIZO',
            edad,
            tipo,
            sexo,
            colonia: r.colonia ? String(r.colonia).toUpperCase().trim() : '',
            cod_col: r.cod_col ? String(r.cod_col).toUpperCase().trim() : '',
          };

          return NextResponse.json({
            success: true,
            encontrado: true,
            origen: 'registros_globales',
            data: payload,
            paciente: payload,
            ...payload,
          });
        }
      }
    } catch (e) {
      console.warn('[buscar-identidad] Error buscando en registros_globales:', e);
    }

    return NextResponse.json({
      success: false,
      encontrado: false,
      message: 'Paciente no encontrado en las bases de datos locales.',
    });
  } catch (error: any) {
    console.error('[buscar-identidad API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error en búsqueda por identidad' },
      { status: 500 }
    );
  }
}
