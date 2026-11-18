'use client';

import React, { useState, useEffect } from 'react';

export default function ImprimirObservacionesPage() {
  const [ano, setAno] = useState<number>(2026);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornada, setJornada] = useState<string>('MATUTINA');
  const [tab, setTab] = useState<string>('generales');

  const [data, setData] = useState<any[]>([]);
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
    if (!loading && data.length >= 0) {
      setTimeout(() => {
        window.print();
      }, 600);
    }
  }, [loading, data]);

  const minRows = Math.max(25, data.length);
  const emptyRows = minRows - data.length;

  if (loading) {
    return (
      <div className="p-8 text-center font-sans text-sm">
        Preparando formato de impresión de Observaciones...
      </div>
    );
  }

  return (
    <div className="bg-white text-black font-sans p-4 max-w-[800px] mx-auto text-xs print:p-0 print:max-w-none">
      <style jsx global>{`
        @page {
          size: portrait;
          margin: 10mm;
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            background: white !important;
            color: black !important;
          }
        }
      `}</style>

      {/* Floating print button for screen preview */}
      <div className="no-print mb-4 flex justify-end gap-2">
        <button
          onClick={() => window.print()}
          className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded shadow hover:bg-blue-700 text-xs flex items-center gap-1.5"
        >
          <span>Imprimir Ahora</span>
        </button>
      </div>

      {/* Official Header */}
      <div className="text-center font-bold uppercase mb-3 leading-tight">
        <h3 className="text-sm font-extrabold m-0">SECRETARIA DE SALUD</h3>
        <h4 className="text-xs font-bold m-0 mt-0.5">REGIÓN SANITARIA METROPOLITANA DEL DISTRITO CENTRAL</h4>
        <h5 className="text-[11px] font-semibold m-0 mt-0.5">UNIDAD DE PLANEAMIENTO / ÁREA DE GESTIÓN DE LA INFORMACIÓN</h5>
        <div className="inline-block border-b-2 border-black pb-0.5 px-4 mt-1">
          <h4 className="text-xs font-black tracking-wider m-0">RENDIMIENTO MEDICO</h4>
        </div>
      </div>

      {/* Metadata Bar */}
      <table className="w-full mb-3 text-xs font-bold uppercase border-collapse">
        <tbody>
          <tr>
            <td className="w-[35%] py-1">
              ESTABLECIMIENTO DE SALUD:{' '}
              <span className="border-b border-black px-2 text-blue-900 font-extrabold inline-block min-w-[140px]">
                {settings['nombre_establecimiento'] || 'CENTRO INTEGRAL DE SALUD SAN MIGUEL'}
              </span>
            </td>
            <td className="w-[25%] py-1">
              JORNADA:{' '}
              <span className="border-b border-black px-2 text-blue-900 font-extrabold inline-block min-w-[90px]">
                {jornada}
              </span>
            </td>
            <td className="w-[20%] py-1">
              MES:{' '}
              <span className="border-b border-black px-2 text-blue-900 font-extrabold inline-block min-w-[70px]">
                {mes}
              </span>
            </td>
            <td className="w-[20%] py-1 text-right">
              AÑO:{' '}
              <span className="border-b border-black px-2 text-blue-900 font-extrabold inline-block min-w-[50px]">
                {ano}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Table */}
      <table className="w-full border-collapse border-2 border-black text-xs mb-3">
        <thead>
          <tr className="bg-gray-100 font-bold uppercase text-center border-b-2 border-black">
            <th className="border border-black p-1 text-center w-[35px]">N°</th>
            <th className="border border-black p-1 text-left w-[280px]">NOMBRE COMPLETO DEL MEDICO</th>
            <th className="border border-black p-1 text-left">OBSERVACIONES</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => {
            const est = (row.observacionesEstatica || '').trim();
            const din = (row.hsc?.observaciones || '').trim();
            let obs = est && din ? `${est} | ${din}` : (est || din);

            return (
              <tr key={row.id} className="border-b border-black">
                <td className="border border-black p-1 text-center font-bold">{idx + 1}</td>
                <td className="border border-black p-1 text-left font-bold uppercase">{row.medico}</td>
                <td className="border border-black p-1 text-left">{obs}</td>
              </tr>
            );
          })}

          {Array.from({ length: Math.max(0, emptyRows) }).map((_, i) => (
            <tr key={`empty-${i}`} className="border-b border-black">
              <td className="border border-black p-1 text-center font-bold text-gray-400">
                {data.length + i + 1}
              </td>
              <td className="border border-black p-1">&nbsp;</td>
              <td className="border border-black p-1">&nbsp;</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Footnotes */}
      <div className="mt-4 pt-2 text-[9px] font-bold border-t border-black grid grid-cols-2 gap-x-6 gap-y-1 leading-snug">
        <div>*** ESTE INFORME DEBE COINCIDIR CON EL TOTAL DE ATENCIONES DEL AT2R.</div>
        <div>*** COLOCAR EL PERSONAL QUE ESTE DE VACACIONES O INCAPACITADO (DE LO CONTRARIO SE REPORTARA COMO FALTANTE).</div>
        <div>*** EL ORDEN DE LOS MEDICOS DEBE SER IGUAL AL DE LOS MESES ANTERIORES.</div>
        <div>*** COLOCAR FECHA DE INICIO Y DE FINAL DE CADA MEDICO EN SERVICIO SOCIAL.</div>
        <div>*** EN LA PRIMERA CASILLA COLOCAR SIEMPRE EL NOMBRE COMPLETO DEL DIRECTOR DEL ESTABLECIMIENTO DE SALUD.</div>
        <div>*** LLENAR UNA HOJA POR JORNADA (MATUTINA, VESPERTINA, FIN DE SEMANA Y SERVICIO SOCIAL).</div>
      </div>
    </div>
  );
}
