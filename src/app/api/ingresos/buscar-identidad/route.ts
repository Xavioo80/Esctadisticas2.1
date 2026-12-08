import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { querySnvsDaemon } from '@/lib/snvs-daemon';

function calcularEdadYTipo(fechaNacStr: string | Date | null | undefined): { edad: string; tipo: string; fechaFmt: string } {
  if (!fechaNacStr) return { edad: '', tipo: 'A', fechaFmt: '' };

  let d = 0, m = 0, y = 0;
  const s = fechaNacStr instanceof Date ? '' : String(fechaNacStr).trim();

  if (fechaNacStr instanceof Date && !isNaN(fechaNacStr.getTime())) {
    y = fechaNacStr.getFullYear();
    m = fechaNacStr.getMonth();
    d = fechaNacStr.getDate();
  } else {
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
         ORDER BY id DESC LIMIT 1`,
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

    // 4. Buscar en `adolescentes`
    try {
      const adRows = await queryDatabase<any>(
        `SELECT * FROM adolescentes
         WHERE numero_identidad IN (?, ?, ?) OR no_expediente = ?
         ORDER BY id DESC LIMIT 1`,
        [identidadRaw, formattedDni, cleanDni, identidadRaw]
      );
      if (adRows.length > 0) {
        const a = adRows[0];
        const nombre = a.nombre_completo ? String(a.nombre_completo).trim() : '';
        if (nombre && !nombre.toUpperCase().startsWith('PACIENTE DE')) {
          const calc = calcularEdadYTipo(a.fecha_nacimiento);
          const payload = {
            exp: a.no_expediente ? String(a.no_expediente).trim() : '',
            nombre_paciente: nombre.toUpperCase(),
            fecha_nacimiento: calc.fechaFmt || (a.fecha_nacimiento ? String(a.fecha_nacimiento) : ''),
            telefono: a.numero_telefono && a.numero_telefono !== '-' ? String(a.numero_telefono) : '',
            etnia: 'MESTIZO',
            edad: calc.edad || (a.edad !== null && a.edad !== undefined ? String(a.edad) : ''),
            tipo: calc.tipo || 'A',
            sexo: normalizarSexo(a.sexo),
            colonia: a.colonia ? String(a.colonia).toUpperCase().trim() : '',
            cod_col: '',
          };
          return NextResponse.json({ success: true, encontrado: true, origen: 'adolescentes', data: payload, paciente: payload, ...payload });
        }
      }
    } catch (e) {
      console.warn('[buscar-identidad] Error buscando en adolescentes:', e);
    }

    // 5. Buscar en `datos_adulto_mayor`
    try {
      const amRows = await queryDatabase<any>(
        `SELECT * FROM datos_adulto_mayor
         WHERE dni IN (?, ?, ?) OR expediente = ?
         ORDER BY id DESC LIMIT 1`,
        [identidadRaw, formattedDni, cleanDni, identidadRaw]
      );
      if (amRows.length > 0) {
        const am = amRows[0];
        const nombre = am.nombre_completo ? String(am.nombre_completo).trim() : '';
        if (nombre && !nombre.toUpperCase().startsWith('PACIENTE DE')) {
          const payload = {
            exp: am.expediente ? String(am.expediente).trim() : '',
            nombre_paciente: nombre.toUpperCase(),
            fecha_nacimiento: '',
            telefono: am.telefono && am.telefono !== '-' ? String(am.telefono) : '',
            etnia: 'MESTIZO',
            edad: am.edad !== null && am.edad !== undefined ? String(am.edad) : '',
            tipo: 'A',
            sexo: normalizarSexo(am.sexo),
            colonia: (am.colonia || am.direccion || '').toString().toUpperCase().trim(),
            cod_col: '',
          };
          return NextResponse.json({ success: true, encontrado: true, origen: 'datos_adulto_mayor', data: payload, paciente: payload, ...payload });
        }
      }
    } catch (e) {
      console.warn('[buscar-identidad] Error buscando en datos_adulto_mayor:', e);
    }

    // 6. Consultar Demonio Local SNVS / SESAL (auto-arranca scripts/snvs/sesal_daemon.cjs en :9099)
    let snvsOnline = false;
    try {
      const snvsResult = await querySnvsDaemon(cleanDni || identidadRaw);
      snvsOnline = snvsResult.online;
      const dataObj = snvsResult.data;

      if (dataObj) {
        const nombreFinal = (
          dataObj?.nombre_completo ||
          `${dataObj?.nombres || ''} ${dataObj?.apellidos || ''}`.trim()
        ).trim();

        if (nombreFinal && !nombreFinal.toUpperCase().startsWith('PACIENTE DE')) {
          const calc = calcularEdadYTipo(dataObj.fecha_nacimiento);
          const payload = {
            exp: dataObj.expediente ? String(dataObj.expediente).trim() : '',
            nombre_paciente: nombreFinal.toUpperCase(),
            fecha_nacimiento: calc.fechaFmt || (dataObj.fecha_nacimiento ? String(dataObj.fecha_nacimiento) : ''),
            telefono: dataObj.telefono && dataObj.telefono !== '-' ? String(dataObj.telefono) : '',
            etnia: dataObj.etnia ? String(dataObj.etnia).toUpperCase().trim() : 'MESTIZO',
            edad: calc.edad || (dataObj.edad !== null && dataObj.edad !== undefined && dataObj.edad !== '-' ? String(dataObj.edad) : ''),
            tipo: calc.tipo || 'A',
            sexo: normalizarSexo(dataObj.sexo || dataObj.genero),
            colonia: (dataObj.colonia || dataObj.direccion || '').toString().toUpperCase().trim(),
            cod_col: '',
          };

          // Cachear automáticamente en tabla `pacientes` para futuras consultas instantáneas
          try {
            const isoNac =
              payload.fecha_nacimiento && payload.fecha_nacimiento.includes('/')
                ? payload.fecha_nacimiento.split('/').reverse().join('-')
                : null;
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
                payload.nombre_paciente,
                formattedDni,
                cleanDni,
                payload.exp || null,
                isoNac,
                payload.colonia || null,
                payload.telefono || null,
                Number(payload.edad) > 0 ? Number(payload.edad) : null,
                payload.sexo || null,
              ]
            );
          } catch {
            // non-fatal
          }

          return NextResponse.json({
            success: true,
            encontrado: true,
            origen: 'snvs_daemon',
            snvsOnline: true,
            data: payload,
            paciente: payload,
            ...payload,
          });
        }
      }
    } catch {
      // Demonio SNVS no disponible o timeout
    }

    return NextResponse.json({
      success: false,
      encontrado: false,
      snvsOnline,
      message: snvsOnline
        ? 'Paciente no encontrado en las bases de datos locales ni en SNVS.'
        : 'Paciente no encontrado en las bases de datos locales (servicio SNVS :9099 no activo).',
    });
  } catch (error: any) {
    console.error('[buscar-identidad API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error en búsqueda por identidad' },
      { status: 500 }
    );
  }
}
