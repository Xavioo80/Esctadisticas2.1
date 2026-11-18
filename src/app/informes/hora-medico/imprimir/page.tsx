'use client';

import React, { useState, useEffect } from 'react';

export default function ImprimirHoraMedicoPage() {
  const [ano, setAno] = useState<number>(2026);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornada, setJornada] = useState<string>('MATUTINA');
  const [tab, setTab] = useState<string>('generales');

  const [data, setData] = useState<any[]>([]);
  const [dataByJornada, setDataByJornada] = useState<Record<string, any[]>>({});
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlAno = parseInt(p.get('ano') || '', 10) || new Date().getFullYear();
      const urlMes = (p.get('mes') || 'ENERO').toUpperCase();
      const urlJornada = (p.get('jornada') || 'MATUTINA').toUpperCase();
      const urlTab = p.get('tab') || (urlJornada === 'SERVICIO SOCIAL' ? 'sociales' : 'generales');
      setAno(urlAno);
      setMes(urlMes);
      setJornada(urlJornada);
      setTab(urlTab);
    }
  }, []);

  useEffect(() => {
    async function fetchReport() {
      try {
        const res = await fetch(`/api/informes/hora-medico?ano=${ano}&mes=${mes}&jornada=${jornada}&tab=${tab}`);
        if (res.ok) {
          const json = await res.json();
          setData(json.data || []);
          setDataByJornada(json.dataByJornada || {});
          setSettings(json.settings || {});
        }
      } catch (err) {
        console.error('Error fetching print data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchReport();
  }, [ano, mes, jornada, tab]);

  useEffect(() => {
    if (!loading) {
      setTimeout(() => {
        window.print();
      }, 700);
    }
  }, [loading]);

  if (loading) {
    return (
      <div className="p-8 text-center font-sans text-sm">
        Preparando formato oficial de impresión Hora Médico...
      </div>
    );
  }

  // Calculate totals
  const calcTotals = (rows: any[]) => {
    const t = {
      acuerdo: 0,
      contrato: 0,
      m_general: 0,
      m_especialista: 0,
      hrs_tadas: 0,
      dia_cont: 0,
      dia_cump: 0,
      hr_cont: 0,
      hr_cump: 0,
      prog: 0,
      repr: 0,
      atend: 0,
      hsc_comp: 0,
      hsc_esfam: 0,
      hsc_prom: 0,
      hsc_cong: 0,
      hsc_campo: 0,
      hsc_asam: 0,
      hsc_citas: 0,
      hsc_ord: 0,
      hsc_profil: 0,
      hsc_pers: 0,
    };

    rows.forEach(r => {
      if (r.isAcuerdo) t.acuerdo++;
      if (r.isContrato) t.contrato++;
      if (r.isGeneral) t.m_general++;
      if (r.isEspecialista) t.m_especialista++;

      t.hrs_tadas += r.horasPorDia || 0;
      t.dia_cont += r.diasContratados || 0;
      t.dia_cump += r.diasCumplidos || 0;
      t.hr_cont += r.horasContratadasMes || 0;
      t.hr_cump += r.horasCumplidas || 0;
      t.prog += r.prog || 0;
      t.repr += r.repr || 0;
      t.atend += r.atenciones || 0;

      const h = r.hsc || {};
      t.hsc_comp += Math.round(h.hsc_comp || 0);
      t.hsc_esfam += Math.round(h.hsc_esfam || 0);
      t.hsc_prom += Math.round(h.hsc_prom || 0);
      t.hsc_cong += Math.round(h.hsc_cong || 0);
      t.hsc_campo += Math.round(h.hsc_campo || 0);
      t.hsc_asam += Math.round(h.hsc_asam || 0);
      t.hsc_citas += Math.round(h.hsc_citas || 0);
      t.hsc_ord += Math.round(h.hsc_ord || 0);
      t.hsc_profil += Math.round(h.hsc_profil || 0);
      t.hsc_pers += Math.round(h.hsc_pers || 0);
    });

    return t;
  };

  const isTotalJornadas = jornada === 'TOTAL JORNADAS' || jornada === 'TODAS LAS JORNADAS';

  return (
    <div className="bg-white text-black font-sans p-2 text-[10px] print:p-0">
      <style jsx global>{`
        @page {
          size: landscape;
          margin: 6mm 6mm;
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
        .vertical-text {
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          text-align: center;
          vertical-align: middle !important;
          padding: 2px 1px !important;
          font-size: 8px;
          line-height: 1.2 !important;
          white-space: nowrap;
        }
        table {
          border-collapse: collapse !important;
          width: 100%;
          border: 1.2px solid black !important;
        }
        th, td {
          border: 1px solid black !important;
          padding: 1px 2px !important;
          text-align: center;
          vertical-align: middle !important;
          color: black !important;
        }
        th {
          background-color: #f1f5f9 !important;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 8px !important;
        }
        td {
          font-size: 9px !important;
        }
      `}</style>

      {/* Screen button */}
      <div className="no-print mb-2 flex justify-end gap-2">
        <button
          onClick={() => window.print()}
          className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded shadow hover:bg-blue-700 text-xs"
        >
          Imprimir Ahora
        </button>
      </div>

      {/* Official Header with logos */}
      <div className="flex items-center justify-between mb-2 px-2">
        <div className="w-[180px] text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/logos/logo_izquierdo.png"
            alt="Logo Izquierdo"
            style={{
              width: settings['logo_izquierdo_width'] || '140px',
              height: settings['logo_izquierdo_height'] || '50px',
              objectFit: 'contain',
            }}
          />
        </div>
        <div className="text-center flex-1">
          <h4 className="font-bold text-xs uppercase m-0 leading-tight">
            REGION SANITARIA METROPOLITANA DISTRITO CENTRAL
          </h4>
          <h5 className="font-bold text-xs uppercase m-0 leading-tight">
            AREA DE GESTION A LA INFORMACION
          </h5>
          <h5 className="font-extrabold text-xs uppercase m-0 leading-tight text-blue-900">
            INFORME DE CONSULTAS BRINDADAS POR MEDICO {tab === 'sociales' ? '- SERVICIO SOCIAL' : ''}
          </h5>
        </div>
        <div className="w-[180px] text-right">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/logos/logo_derecho.png"
            alt="Logo Derecho"
            style={{
              width: settings['logo_derecho_width'] || '110px',
              height: settings['logo_derecho_height'] || '35px',
              objectFit: 'contain',
            }}
          />
        </div>
      </div>

      {/* Metadata bar */}
      <div className="flex justify-between items-end font-bold text-[10px] mb-1 px-1 uppercase">
        <div>
          <div>JORNADA: {jornada}</div>
          <div>{settings['nombre_establecimiento'] || 'CENTRO INTEGRAL DE SALUD SAN MIGUEL'}</div>
        </div>
        <div>MES: {mes}</div>
        <div>AÑO: {ano}</div>
        <div className="text-right text-xs font-black">Hora Medico</div>
      </div>

      {/* Official Table */}
      <table>
        <thead>
          <tr>
            <th rowSpan={2} style={{ width: '25px' }}>N°</th>
            <th rowSpan={2} style={{ width: '190px' }} className="text-left pl-1">NOMBRE</th>
            <th rowSpan={2} className="vertical-text" style={{ width: '22px' }}>ACUERDO</th>
            <th rowSpan={2} className="vertical-text" style={{ width: '22px' }}>CONTRATO</th>
            <th colSpan={2}>CATEGORIA</th>
            <th rowSpan={2} style={{ width: '38px', lineHeight: '1' }}>HRS CONT.<br/><span style={{ fontSize: '7px' }}>X DIA</span></th>
            <th colSpan={2}>DIA MES</th>
            <th colSpan={2}>HORAS MES</th>
            <th colSpan={3}>CONSULTAS</th>
            <th rowSpan={2} style={{ width: '35px' }}>%</th>
            <th colSpan={7}>TOTAL DE HORAS OFICIALES</th>
            <th colSpan={2}>VACACIONES</th>
            <th rowSpan={2} className="vertical-text" style={{ width: '26px' }}>PERMISOS<br/>PERSONALES</th>
          </tr>
          <tr>
            <th className="vertical-text" style={{ width: '26px' }}>MEDICO<br/>GENERAL</th>
            <th className="vertical-text" style={{ width: '26px' }}>MEDICO<br/>ESPECIALISTA</th>
            <th style={{ width: '32px' }}>CONT.</th>
            <th style={{ width: '32px' }}>CUMP.</th>
            <th style={{ width: '36px' }}>CONT.</th>
            <th style={{ width: '36px' }}>CUMP.</th>
            <th style={{ width: '36px' }}>PROG.</th>
            <th style={{ width: '36px' }}>REPR.</th>
            <th style={{ width: '36px' }}>ATEND</th>
            <th className="vertical-text" style={{ width: '26px' }}>FERIADOS /<br/>COMPENSATORIOS</th>
            <th className="vertical-text" style={{ width: '26px' }}>ESFAM.</th>
            <th className="vertical-text" style={{ width: '26px' }}>ACTIVIDADES DE<br/>PROMOCION.</th>
            <th className="vertical-text" style={{ width: '26px' }}>CONGRESOS /<br/>TALLERES.</th>
            <th className="vertical-text" style={{ width: '26px' }}>INVESTIGACION<br/>DE CAMPO.</th>
            <th className="vertical-text" style={{ width: '26px' }}>ASAMBLEAS,<br/>COLEGIO MEDICO.</th>
            <th className="vertical-text" style={{ width: '26px' }}>CITAS, INCAPACIDADES<br/>IHSS / PRIVADA.</th>
            <th className="vertical-text" style={{ width: '26px' }}>ORDINARIAS.</th>
            <th className="vertical-text" style={{ width: '26px' }}>PROFILACTICAS.</th>
          </tr>
        </thead>
        <tbody>
          {isTotalJornadas ? (
            Object.entries(dataByJornada).map(([jName, docs], jIdx) => {
              const jTotals = calcTotals(docs);
              const rend = jTotals.repr > 0 ? (jTotals.atend / jTotals.repr) * 100 : 0;

              return (
                <tr key={jName} className="font-bold bg-gray-50">
                  <td className="font-bold">{jIdx + 1}</td>
                  <td className="text-left pl-1 font-bold">TOTAL JORNADA {jName}</td>
                  <td>{Math.round(jTotals.acuerdo)}</td>
                  <td>{Math.round(jTotals.contrato)}</td>
                  <td>{Math.round(jTotals.m_general)}</td>
                  <td>{Math.round(jTotals.m_especialista)}</td>
                  <td>{Math.round(jTotals.hrs_tadas)}</td>
                  <td>{Math.round(jTotals.dia_cont)}</td>
                  <td className="font-bold">{Math.round(jTotals.dia_cump)}</td>
                  <td>{Math.round(jTotals.hr_cont)}</td>
                  <td className="font-bold">{Math.round(jTotals.hr_cump)}</td>
                  <td>{Math.round(jTotals.prog)}</td>
                  <td className="font-bold">{Math.round(jTotals.repr)}</td>
                  <td className="font-bold text-blue-900">{Math.round(jTotals.atend)}</td>
                  <td className="font-bold">{Math.round(rend)}%</td>
                  <td>{jTotals.hsc_comp || '0'}</td>
                  <td>{jTotals.hsc_esfam || '0'}</td>
                  <td>{jTotals.hsc_prom || '0'}</td>
                  <td>{jTotals.hsc_cong || '0'}</td>
                  <td>{jTotals.hsc_campo || '0'}</td>
                  <td>{jTotals.hsc_asam || '0'}</td>
                  <td>{jTotals.hsc_citas || '0'}</td>
                  <td>{jTotals.hsc_ord || '0'}</td>
                  <td>{jTotals.hsc_profil || '0'}</td>
                  <td>{jTotals.hsc_pers || '0'}</td>
                </tr>
              );
            })
          ) : (
            data.map((r, idx) => (
              <tr key={r.id}>
                <td>{idx + 1}</td>
                <td className="text-left pl-1 font-bold">{r.nombreLimpio || r.medico}</td>
                <td>{r.isAcuerdo ? 'X' : '-'}</td>
                <td>{r.isContrato ? (r.isSS ? 'SS' : 'X') : '-'}</td>
                <td>{r.isGeneral ? (r.isSS ? 'SS' : 'X') : '-'}</td>
                <td>{r.isEspecialista ? 'X' : '-'}</td>
                <td>{r.isONG ? '-' : (r.horasPorDia > 0 ? (r.horasPorDia % 1 === 0 ? r.horasPorDia : r.horasPorDia.toFixed(1)) : '0')}</td>
                <td>{r.isONG ? '-' : Math.round(r.diasContratados)}</td>
                <td>{r.isONG ? '-' : Math.round(r.diasCumplidos)}</td>
                <td>{r.isONG ? '-' : Math.round(r.horasContratadasMes)}</td>
                <td>{r.isONG ? '-' : Math.round(r.horasCumplidas)}</td>
                <td>{r.isONG ? '-' : Math.round(r.prog)}</td>
                <td className="font-bold">{r.isONG ? '-' : Math.round(r.repr)}</td>
                <td className="font-bold text-blue-900">{Math.round(r.atenciones)}</td>
                <td className="font-bold">{r.isONG ? '-' : `${Math.round(r.rendimiento)}%`}</td>
                <td>{r.hsc?.hsc_comp > 0 ? r.hsc.hsc_comp : '0'}</td>
                <td>{r.hsc?.hsc_esfam > 0 ? r.hsc.hsc_esfam : '0'}</td>
                <td>{r.hsc?.hsc_prom > 0 ? r.hsc.hsc_prom : '0'}</td>
                <td>{r.hsc?.hsc_cong > 0 ? r.hsc.hsc_cong : '0'}</td>
                <td>{r.hsc?.hsc_campo > 0 ? r.hsc.hsc_campo : '0'}</td>
                <td>{r.hsc?.hsc_asam > 0 ? r.hsc.hsc_asam : '0'}</td>
                <td>{r.hsc?.hsc_citas > 0 ? r.hsc.hsc_citas : '0'}</td>
                <td>{r.hsc?.hsc_ord > 0 ? r.hsc.hsc_ord : '0'}</td>
                <td>{r.hsc?.hsc_profil > 0 ? r.hsc.hsc_profil : '0'}</td>
                <td>{r.hsc?.hsc_pers > 0 ? r.hsc.hsc_pers : '0'}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          {(() => {
            const allRows = isTotalJornadas
              ? Object.values(dataByJornada).flat()
              : data;
            const grand = calcTotals(allRows);
            const grandRend = grand.repr > 0 ? (grand.atend / grand.repr) * 100 : 0;

            return (
              <tr className="font-bold bg-gray-200 border-t-2 border-black">
                <td colSpan={2} className="text-right pr-2">
                  {isTotalJornadas ? 'TOTAL REGIONAL (TODAS LAS JORNADAS)' : `TOTAL JORNADA ${jornada}`}
                </td>
                <td>{Math.round(grand.acuerdo)}</td>
                <td>{Math.round(grand.contrato)}</td>
                <td>{Math.round(grand.m_general)}</td>
                <td>{Math.round(grand.m_especialista)}</td>
                <td>{Math.round(grand.hrs_tadas)}</td>
                <td>{Math.round(grand.dia_cont)}</td>
                <td className="text-emerald-700">{Math.round(grand.dia_cump)}</td>
                <td>{Math.round(grand.hr_cont)}</td>
                <td className="text-emerald-700">{Math.round(grand.hr_cump)}</td>
                <td>{Math.round(grand.prog)}</td>
                <td className="font-black">{Math.round(grand.repr)}</td>
                <td className="font-black text-blue-900">{Math.round(grand.atend)}</td>
                <td className="font-black">{Math.round(grandRend)}%</td>
                <td>{grand.hsc_comp || '0'}</td>
                <td>{grand.hsc_esfam || '0'}</td>
                <td>{grand.hsc_prom || '0'}</td>
                <td>{grand.hsc_cong || '0'}</td>
                <td>{grand.hsc_campo || '0'}</td>
                <td>{grand.hsc_asam || '0'}</td>
                <td>{grand.hsc_citas || '0'}</td>
                <td>{grand.hsc_ord || '0'}</td>
                <td>{grand.hsc_profil || '0'}</td>
                <td>{grand.hsc_pers || '0'}</td>
              </tr>
            );
          })()}
        </tfoot>
      </table>

      {/* Official Signatures Footer */}
      <div className="mt-8 pt-4 flex justify-between px-12 text-[10px] font-bold uppercase">
        <div className="text-center w-64 border-t border-black pt-1">
          JEFE DE SERVICIO / ESTADÍSTICA
        </div>
        <div className="text-center w-64 border-t border-black pt-1">
          DIRECTOR DEL ESTABLECIMIENTO
        </div>
      </div>
    </div>
  );
}
