import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET(request: NextRequest) {
  return handleSearch(request);
}

export async function POST(request: NextRequest) {
  return handleSearch(request);
}

async function handleSearch(request: NextRequest) {
  try {
    let identidadRaw = '';

    if (request.method === 'GET') {
      const { searchParams } = new URL(request.url);
      identidadRaw = (searchParams.get('identidad') || searchParams.get('dni') || searchParams.get('exp') || '').trim();
    } else {
      try {
        const body = await request.json();
        identidadRaw = (body.identidad || body.dni || body.exp || '').trim();
      } catch {
        identidadRaw = '';
      }
    }

    if (!identidadRaw) {
      return NextResponse.json(
        { success: false, message: 'DNI o Expediente requerido' },
        { status: 400 }
      );
    }

    const cleanDni = identidadRaw.replace(/\D/g, '');
    let formattedDni = identidadRaw;
    if (cleanDni.length === 13) {
      formattedDni = `${cleanDni.substring(0, 4)}-${cleanDni.substring(4, 8)}-${cleanDni.substring(8)}`;
    }

    // 1. Consultar tabla `pacientes`
    try {
      const sqlPacientes = `
        SELECT * FROM pacientes 
        WHERE dni = ? OR dni = ? OR dni_limpio = ? OR expediente = ? 
        ORDER BY id DESC LIMIT 1
      `;
      const pacientesRows = await queryDatabase<any>(sqlPacientes, [identidadRaw, formattedDni, cleanDni, identidadRaw]);
      if (pacientesRows.length > 0) {
        const p = pacientesRows[0];
        if (p.nombre_completo && !p.nombre_completo.toUpperCase().startsWith('PACIENTE DE')) {
          return NextResponse.json({
            success: true,
            no_documento: p.dni || formattedDni,
            expediente: p.expediente || identidadRaw,
            nombre_completo: p.nombre_completo,
            fecha_nacimiento: p.fecha_nacimiento ? String(p.fecha_nacimiento).substring(0, 10) : '',
            colonia: p.colonia || '-',
            direccion: p.colonia || '-',
            edad: p.edad || '-',
            sexo: p.sexo || '-',
            telefono: p.telefono || '-',
            departamento: p.departamento || 'FRANCISCO MORAZAN',
            municipio: p.municipio || 'DISTRITO CENTRAL',
            cod_municipio: p.cod_municipio || '0801',
            origen: 'tabla_pacientes_local',
          });
        }
      }
    } catch (e) {
      console.warn('Error querying pacientes table:', e);
    }

    // 2. Consultar `registros_globales`
    let rgMatch: any = null;
    try {
      const sqlRg = `
        SELECT * FROM registros_globales 
        WHERE exp = ? OR exp = ? OR identidad = ? OR identidad = ?
        ORDER BY id DESC LIMIT 1
      `;
      const rgRows = await queryDatabase<any>(sqlRg, [identidadRaw, cleanDni, identidadRaw, cleanDni]);
      if (rgRows.length > 0) {
        rgMatch = rgRows[0];
        if (rgMatch.nombre_paciente && !rgMatch.nombre_paciente.toUpperCase().startsWith('PACIENTE DE')) {
          const resObj = {
            success: true,
            no_documento: rgMatch.identidad || formattedDni,
            expediente: rgMatch.exp || identidadRaw,
            nombre_completo: rgMatch.nombre_paciente,
            fecha_nacimiento: rgMatch.fecha_nacimiento ? String(rgMatch.fecha_nacimiento).substring(0, 10) : '',
            edad: rgMatch.edad ?? '-',
            sexo: rgMatch.sexo ?? '-',
            telefono: rgMatch.telefono ?? '-',
            colonia: rgMatch.colonia || '-',
            direccion: rgMatch.colonia || '-',
            departamento: 'FRANCISCO MORAZAN',
            municipio: 'DISTRITO CENTRAL',
            origen: 'registros_globales',
          };
          autoSavePaciente(resObj, cleanDni);
          return NextResponse.json(resObj);
        }
      }
    } catch (e) {
      console.warn('Error querying registros_globales:', e);
    }

    // 3. Consultar `adolescentes`
    try {
      const sqlAd = `
        SELECT * FROM adolescentes 
        WHERE numero_identidad = ? OR numero_identidad = ? OR no_expediente = ?
        ORDER BY id DESC LIMIT 1
      `;
      const adRows = await queryDatabase<any>(sqlAd, [identidadRaw, cleanDni, identidadRaw]);
      if (adRows.length > 0) {
        const ad = adRows[0];
        if (ad.nombre_completo && !ad.nombre_completo.toUpperCase().startsWith('PACIENTE DE')) {
          const resObj = {
            success: true,
            no_documento: ad.numero_identidad || formattedDni,
            expediente: ad.no_expediente || identidadRaw,
            nombre_completo: ad.nombre_completo,
            fecha_nacimiento: ad.fecha_nacimiento ? String(ad.fecha_nacimiento).substring(0, 10) : '',
            edad: ad.edad ?? rgMatch?.edad ?? '-',
            sexo: ad.sexo ?? rgMatch?.sexo ?? '-',
            telefono: ad.numero_telefono ?? '-',
            colonia: ad.colonia || rgMatch?.colonia || '-',
            direccion: ad.direccion_completa || rgMatch?.colonia || '-',
            departamento: 'FRANCISCO MORAZAN',
            municipio: 'DISTRITO CENTRAL',
            origen: 'adolescentes',
          };
          autoSavePaciente(resObj, cleanDni);
          return NextResponse.json(resObj);
        }
      }
    } catch (e) {
      console.warn('Error querying adolescentes:', e);
    }

    // 4. Consultar `datos_adulto_mayor`
    try {
      const sqlAm = `
        SELECT id, expediente, nombre_completo, dni, edad, direccion, colonia, telefono
        FROM datos_adulto_mayor 
        WHERE dni IN (?, ?) OR expediente = ?
        ORDER BY id DESC LIMIT 1
      `;
      const amRows = await queryDatabase<any>(sqlAm, [identidadRaw, cleanDni, identidadRaw]);
      if (amRows.length > 0) {
        const am = amRows[0];
        if (am.nombre_completo && !am.nombre_completo.toUpperCase().startsWith('PACIENTE DE')) {
          const resObj = {
            success: true,
            no_documento: am.dni || formattedDni,
            expediente: am.expediente || identidadRaw,
            nombre_completo: am.nombre_completo,
            fecha_nacimiento: rgMatch?.fecha_nacimiento || '',
            edad: am.edad ?? rgMatch?.edad ?? '-',
            sexo: rgMatch?.sexo ?? '-',
            telefono: am.telefono ?? '-',
            colonia: am.colonia || am.direccion || rgMatch?.colonia || '-',
            direccion: am.direccion || am.colonia || rgMatch?.colonia || '-',
            departamento: 'FRANCISCO MORAZAN',
            municipio: 'DISTRITO CENTRAL',
            origen: 'datos_adulto_mayor',
          };
          autoSavePaciente(resObj, cleanDni);
          return NextResponse.json(resObj);
        }
      }
    } catch (e) {
      console.warn('Error querying datos_adulto_mayor:', e);
    }

    // 5. Intentar consultar Demonio Local SNVS/SESAL (http://127.0.0.1:9099/buscar)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1600);
      const sesalRes = await fetch(`http://127.0.0.1:9099/buscar?identidad=${encodeURIComponent(cleanDni || identidadRaw)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (sesalRes.ok) {
        const sesalJson = await sesalRes.json();
        const dataObj = sesalJson.data || sesalJson;
        if (dataObj && (dataObj.nombre_completo || dataObj.nombres)) {
          const nombreFinal = dataObj.nombre_completo || `${dataObj.nombres || ''} ${dataObj.apellidos || ''}`.trim();
          const resObj = {
            success: true,
            no_documento: dataObj.no_documento || formattedDni,
            expediente: dataObj.expediente || identidadRaw,
            nombre_completo: nombreFinal,
            fecha_nacimiento: dataObj.fecha_nacimiento || '',
            edad: dataObj.edad ?? rgMatch?.edad ?? '-',
            sexo: dataObj.sexo ?? rgMatch?.sexo ?? '-',
            telefono: dataObj.telefono || '-',
            colonia: dataObj.colonia || rgMatch?.colonia || '-',
            direccion: dataObj.direccion || rgMatch?.colonia || '-',
            departamento: dataObj.departamento || 'FRANCISCO MORAZAN',
            municipio: dataObj.municipio || 'DISTRITO CENTRAL',
            cod_municipio: dataObj.cod_municipio || '0801',
            origen: 'sesal_snvs_daemon',
          };
          autoSavePaciente(resObj, cleanDni);
          return NextResponse.json(resObj);
        }
      }
    } catch {
      // Daemon not listening or timeout, continue to fallback
    }

    // Fallback de consulta
    return NextResponse.json({
      success: true,
      no_documento: formattedDni,
      expediente: identidadRaw,
      nombre_completo: `PACIENTE DE CONSULTA (${formattedDni})`,
      fecha_nacimiento: '',
      edad: rgMatch?.edad ?? '-',
      sexo: rgMatch?.sexo ?? '-',
      telefono: rgMatch?.telefono ?? '-',
      colonia: rgMatch?.colonia ?? '-',
      direccion: rgMatch?.colonia ?? '-',
      departamento: 'FRANCISCO MORAZAN',
      municipio: 'DISTRITO CENTRAL',
      origen: 'fallback_local',
    });
  } catch (error: any) {
    console.error('Error in buscar-paciente:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function autoSavePaciente(data: any, cleanDni: string) {
  if (!data.nombre_completo || data.nombre_completo.toUpperCase().startsWith('PACIENTE DE')) return;
  try {
    const dniSave = data.no_documento || cleanDni;
    const cleanSave = cleanDni || dniSave.replace(/\D/g, '');
    const edadNum = parseInt(String(data.edad), 10) || null;

    const sql = `
      INSERT INTO pacientes (dni, dni_limpio, expediente, nombre_completo, fecha_nacimiento, edad, sexo, telefono, colonia, departamento, municipio, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      ON DUPLICATE KEY UPDATE 
        nombre_completo = VALUES(nombre_completo),
        fecha_nacimiento = COALESCE(VALUES(fecha_nacimiento), fecha_nacimiento),
        edad = COALESCE(VALUES(edad), edad),
        sexo = COALESCE(VALUES(sexo), sexo),
        telefono = COALESCE(VALUES(telefono), telefono),
        colonia = COALESCE(VALUES(colonia), colonia),
        updated_at = NOW()
    `;
    await queryDatabase(sql, [
      dniSave,
      cleanSave,
      data.expediente || null,
      data.nombre_completo,
      data.fecha_nacimiento || null,
      edadNum,
      data.sexo !== '-' ? data.sexo : null,
      data.telefono !== '-' ? data.telefono : null,
      data.colonia !== '-' ? data.colonia : null,
      data.departamento || 'FRANCISCO MORAZAN',
      data.municipio || 'DISTRITO CENTRAL',
    ]);
  } catch (err) {
    // Non-fatal if table schema varies slightly
    console.warn('AutoSave to pacientes table ignored:', err);
  }
}
