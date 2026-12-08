import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { querySnvsDaemon } from '@/lib/snvs-daemon';

function calcAgeYears(fechaNac: any): number | null {
  if (!fechaNac) return null;
  let d: Date;
  if (fechaNac instanceof Date) {
    d = fechaNac;
  } else {
    const s = String(fechaNac).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      d = new Date(s.slice(0, 10) + 'T12:00:00');
    } else if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
      const p = s.slice(0, 10).split('/');
      d = new Date(`${p[2]}-${p[1]}-${p[0]}T12:00:00`);
    } else {
      return null;
    }
  }
  if (isNaN(d.getTime()) || d.getFullYear() < 1900) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const mDiff = now.getMonth() - d.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age <= 125 ? age : null;
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const action = body?.action || 'resync';

    // 1. Recalcular todas las edades en tabla `pacientes` a partir de fecha_nacimiento
    if (action === 'recalcular_edades') {
      const rows = await queryDatabase<any>(
        'SELECT id, fecha_nacimiento, edad FROM pacientes WHERE fecha_nacimiento IS NOT NULL'
      );
      let updated = 0;
      for (const r of rows) {
        const age = calcAgeYears(r.fecha_nacimiento);
        if (age !== null && age !== Number(r.edad)) {
          await queryDatabase('UPDATE pacientes SET edad = ?, updated_at = NOW() WHERE id = ?', [age, r.id]);
          updated++;
        }
      }
      return NextResponse.json({
        success: true,
        updated,
        message: `Edades recalculadas (${updated} pacientes actualizados).`,
      });
    }

    // 2. Re-sincronizar un paciente individual desde SNVS / SESAL
    const id = Number(body?.id);
    const dniInput = String(body?.dni || '').trim();
    let dniClean = dniInput.replace(/\D/g, '');

    if (!dniClean && id) {
      const pRows = await queryDatabase<any>('SELECT dni, dni_limpio FROM pacientes WHERE id = ? LIMIT 1', [id]);
      if (pRows.length > 0) {
        dniClean = String(pRows[0].dni_limpio || pRows[0].dni || '').replace(/\D/g, '');
      }
    }

    if (dniClean.length < 8) {
      return NextResponse.json({ success: false, message: 'DNI inválido para consultar en SESAL/SNVS.' }, { status: 400 });
    }

    const snvs = await querySnvsDaemon(dniClean);
    if (!snvs.online) {
      return NextResponse.json(
        { success: false, message: 'El servicio SNVS (:9099) está iniciando o no disponible. Intente en unos segundos.' },
        { status: 503 }
      );
    }

    const d = snvs.data;
    const nombre = (d?.nombre_completo || `${d?.nombres || ''} ${d?.apellidos || ''}`.trim()).trim().toUpperCase();
    if (!nombre || nombre.startsWith('PACIENTE DE')) {
      return NextResponse.json({ success: false, message: 'No se encontraron datos en SESAL/SNVS para este DNI.' }, { status: 404 });
    }

    let isoNac: string | null = null;
    if (d.fecha_nacimiento) {
      const s = String(d.fecha_nacimiento).trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) isoNac = s.slice(0, 10);
      else if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
        const p = s.slice(0, 10).split('/');
        isoNac = `${p[2]}-${p[1]}-${p[0]}`;
      }
    }

    const age = calcAgeYears(isoNac) ?? (Number(d.edad) || null);
    const formattedDni = dniClean.length === 13
      ? `${dniClean.slice(0, 4)}-${dniClean.slice(4, 8)}-${dniClean.slice(8, 13)}`
      : dniClean;

    const rawSexo = String(d.sexo || d.genero || '').trim().toUpperCase();
    const normSexo = rawSexo.startsWith('H') || rawSexo.startsWith('MASC') ? 'H' : (rawSexo.startsWith('M') || rawSexo.startsWith('F') ? 'M' : null);

    if (id) {
      await queryDatabase(
        `UPDATE pacientes SET
          nombre_completo = ?,
          expediente = COALESCE(NULLIF(?, ''), expediente),
          fecha_nacimiento = COALESCE(?, fecha_nacimiento),
          edad = COALESCE(?, edad),
          sexo = COALESCE(?, sexo),
          colonia = COALESCE(NULLIF(?, ''), colonia),
          telefono = COALESCE(NULLIF(?, ''), telefono),
          updated_at = NOW()
         WHERE id = ?`,
        [nombre, d.expediente || null, isoNac, age, normSexo, d.colonia || d.direccion || null, d.telefono && d.telefono !== '-' ? d.telefono : null, id]
      );
    } else {
      await queryDatabase(
        `INSERT INTO pacientes (nombre_completo, dni, dni_limpio, expediente, fecha_nacimiento, edad, sexo, colonia, telefono, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
         ON DUPLICATE KEY UPDATE
           nombre_completo = COALESCE(NULLIF(VALUES(nombre_completo), ''), nombre_completo),
           expediente = COALESCE(NULLIF(VALUES(expediente), ''), expediente),
           fecha_nacimiento = COALESCE(VALUES(fecha_nacimiento), fecha_nacimiento),
           edad = COALESCE(VALUES(edad), edad),
           sexo = COALESCE(NULLIF(VALUES(sexo), ''), sexo),
           colonia = COALESCE(NULLIF(VALUES(colonia), ''), colonia),
           telefono = COALESCE(NULLIF(VALUES(telefono), ''), telefono),
           updated_at = NOW()`,
        [nombre, formattedDni, dniClean, d.expediente || null, isoNac, age, normSexo, d.colonia || d.direccion || null, d.telefono && d.telefono !== '-' ? d.telefono : null]
      );
    }

    return NextResponse.json({
      success: true,
      message: `Paciente ${nombre} sincronizado desde SNVS / SESAL.`,
      data: { nombre_completo: nombre, dni: formattedDni, fecha_nacimiento: isoNac, edad: age, sexo: d.sexo, colonia: d.colonia || d.direccion },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error en resync SESAL' }, { status: 500 });
  }
}
