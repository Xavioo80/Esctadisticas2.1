'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useRef } from 'react';
import { FileSpreadsheet, Upload, X, Check, AlertTriangle, Eye, ArrowRight } from 'lucide-react';
import * as XLSX from 'xlsx';
import { RowData, MedicoItem, DiagnosticoItem, ColoniaItem } from './types';
import {
  parseDateString,
  buscarMedicoPorTexto,
  resolverTextoDiagnostico,
  calcularConversionEdad,
  calcularRangos,
  calcularPgEmbYSm,
} from './utils';

interface ModalImportarExcelProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (rows: RowData[]) => void;
  medicosList: MedicoItem[];
  coloniasList: ColoniaItem[];
  diagnosticosList: DiagnosticoItem[];
}

export default function ModalImportarExcel({
  isOpen,
  onClose,
  onImportComplete,
  medicosList,
  coloniasList,
  diagnosticosList,
}: ModalImportarExcelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    processFile(selectedFile);
  };

  const processFile = async (f: File) => {
    setFile(f);
    setLoading(true);
    try {
      const data = await f.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array', cellDates: true });
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      const firstSheet = wb.SheetNames[0];
      setSelectedSheet(firstSheet);
      readSheetData(wb, firstSheet);
    } catch (err: any) {
      showAlert('Error leyendo archivo Excel: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const readSheetData = (wb: XLSX.WorkBook, sheetName: string) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const json: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
    setPreviewRows(json.slice(0, 10)); // preview first 10
  };

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet);
    if (workbook) {
      readSheetData(workbook, sheet);
    }
  };

  // Convert Excel sheet json into official RowData[]
  const handleConfirmImport = () => {
    if (!workbook || !selectedSheet) return;
    setLoading(true);

    try {
      const ws = workbook.Sheets[selectedSheet];
      const rawRows: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

      const mappedRows: RowData[] = rawRows.map((raw, idx) => {
        // Normalize column keys to lowercase without underscores or accents
        const normalized: Record<string, any> = {};
        for (const k of Object.keys(raw)) {
          const cleanK = k.toString().toLowerCase().trim().replace(/[\s\-_]/g, '');
          normalized[cleanK] = raw[k];
        }

        const fechaRaw = raw['FECHA'] || raw['fecha'] || normalized['fecha'] || '';
        let fechaFormatted = '';
        if (fechaRaw instanceof Date) {
          const d = String(fechaRaw.getDate()).padStart(2, '0');
          const m = String(fechaRaw.getMonth() + 1).padStart(2, '0');
          const y = fechaRaw.getFullYear();
          fechaFormatted = `${d}/${m}/${y}`;
        } else if (fechaRaw) {
          const p = parseDateString(String(fechaRaw));
          if (p) fechaFormatted = p.formatted;
          else fechaFormatted = String(fechaRaw);
        }

        const dateParsed = parseDateString(fechaFormatted);

        // Medico resolution
        const rawMed = raw['MEDICO'] || raw['medico'] || raw['NOMBRE MEDICO'] || normalized['medico'] || normalized['nombremedico'] || '';
        const rawCm = raw['CM'] || raw['cm'] || normalized['cm'] || '';
        let finalMedico = String(rawMed).toUpperCase();
        let finalCm = String(rawCm).toUpperCase();
        let finalProf = 'MÉDICO GENERAL';
        let finalJornada = 'MATUTINA';

        const foundMed = buscarMedicoPorTexto(rawMed || rawCm, medicosList);
        if (foundMed) {
          finalMedico = foundMed.NOM_MED;
          finalCm = foundMed.COD_MED;
          finalProf = foundMed.ESPECIALIDAD;
          finalJornada = foundMed.JORNADA || 'MATUTINA';
        }

        // Colonia resolution
        const rawCol = raw['COLONIA'] || raw['colonia'] || normalized['colonia'] || '';
        const rawCodCol = raw['COD_COL'] || raw['cod_col'] || normalized['codcol'] || '';
        let finalCol = String(rawCol).toUpperCase();
        let finalCodCol = String(rawCodCol).toUpperCase();
        if (finalCodCol && !finalCol) {
          const c = coloniasList.find((item) => item.COD_COL.toString().trim() === finalCodCol);
          if (c) finalCol = c.COLONIA;
        }

        // Row construction
        const row: any = {
          numero: idx + 1,
          ano: dateParsed ? dateParsed.ano : (raw['AÑO'] || raw['ano'] || 2026),
          mes: dateParsed ? dateParsed.mes : (raw['MES'] || raw['mes'] || 'OCTUBRE'),
          fecha: fechaFormatted,
          se: dateParsed ? dateParsed.se : (raw['SE'] || raw['se'] || ''),
          cm: finalCm,
          medico: finalMedico,
          prof: finalProf,
          jornada: finalJornada,
          exp: String(raw['EXP'] || raw['exp'] || normalized['exp'] || '').toUpperCase(),
          identidad: String(raw['DNI'] || raw['IDENTIDAD'] || raw['identidad'] || normalized['dni'] || normalized['identidad'] || ''),
          nombre_paciente: String(raw['NOMBRE PACIENTE'] || raw['PACIENTE'] || raw['nombre_paciente'] || normalized['nombrepaciente'] || '').toUpperCase(),
          telefono: String(raw['TELEFONO'] || raw['telefono'] || normalized['telefono'] || ''),
          fecha_nacimiento: String(raw['F. NACIMIENTO'] || raw['fecha_nacimiento'] || normalized['fechanacimiento'] || ''),
          etnia: String(raw['ETNIA'] || raw['etnia'] || normalized['etnia'] || 'MESTIZO').toUpperCase() || 'MESTIZO',
          sexo: String(raw['SEXO'] || raw['sexo'] || normalized['sexo'] || 'M').toUpperCase().startsWith('H') ? 'H' : 'M',
          edad: String(raw['EDAD'] || raw['edad'] || normalized['edad'] || ''),
          tipo: String(raw['TIPO'] || raw['tipo'] || normalized['tipo'] || 'A').toUpperCase(),
          cond: String(raw['COND'] || raw['cond'] || normalized['cond'] || 'N').toUpperCase(),
          cod_col: finalCodCol,
          colonia: finalCol,
          referido_a: String(raw['REFERIDO A'] || raw['referido_a'] || normalized['referidoa'] || '').toUpperCase(),
          referido_de: String(raw['REFERIDO DE'] || raw['referido_de'] || normalized['referidode'] || '').toUpperCase(),
          sg: String(raw['SG'] || raw['sg'] || normalized['sg'] || ''),
          pg_emb: 'POBLACIONGENERAL',
          sm: '',
        };

        // Diagnósticos 1 a 7
        for (let k = 1; k <= 7; k++) {
          const codRaw = raw[`COD_${k}`] || raw[`cod_${k}`] || raw[`COD ${k}`] || normalized[`cod${k}`] || '';
          const diagRaw = raw[`DIAGNOSTICO_${k}`] || raw[`diagnostico_${k}`] || raw[`DIAGNOSTICO ${k}`] || normalized[`diagnostico${k}`] || '';
          const condRaw = raw[`COND_${k}`] || raw[`cond_${k}`] || raw[`COND ${k}`] || normalized[`cond${k}`] || '';

          const upperCod = String(codRaw).toUpperCase().trim();
          row[`cod_${k}`] = upperCod;
          row[`diagnostico_${k}`] = upperCod
            ? (resolverTextoDiagnostico(upperCod, diagnosticosList) || String(diagRaw).toUpperCase().trim())
            : String(diagRaw).toUpperCase().trim();
          row[`cond_${k}`] = String(condRaw).toUpperCase().trim() || (upperCod ? 'N' : '');
        }

        // Slots 8 to 20
        for (let k = 8; k <= 20; k++) {
          row[`cod_${k}`] = '';
          row[`diagnostico_${k}`] = '';
          row[`cond_${k}`] = '';
        }

        calcularConversionEdad(row);
        calcularRangos(row);
        calcularPgEmbYSm(row, diagnosticosList);

        return row as RowData;
      });

      onImportComplete(mappedRows);
      onClose();
    } catch (err: any) {
      showAlert('Error importando registros: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2500] flex items-center justify-center p-3 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div className="w-full max-w-4xl bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-[4px] border border-[var(--border-color)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[4px] bg-white/20 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Importación Profesional de Excel</h3>
              <p className="text-[11px] text-emerald-100">Cargue y mapee atenciones clínicas desde libros de Excel (.xlsx, .xls)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded text-white/80 hover:text-white hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--bg-body)]">
          {/* File Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 rounded-[4px] p-6 text-center cursor-pointer bg-[var(--bg-surface)] transition-all hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {file ? file.name : 'Haga clic para seleccionar o arrastre el archivo de Excel aquí'}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1">
              Compatible con formatos oficiales AT-1 y tablas dinámicas de SESAL
            </p>
          </div>

          {/* Sheet Selector */}
          {sheetNames.length > 0 && (
            <div className="flex items-center gap-3 bg-[var(--bg-surface)] p-2.5 rounded-[4px] border border-[var(--border-color)]">
              <span className="text-xs font-bold text-[var(--text-primary)]">Hoja de trabajo:</span>
              <div className="flex flex-wrap gap-1.5">
                {sheetNames.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSheetChange(s)}
                    className={`px-3 py-1 text-xs font-semibold rounded-[3px] border transition-colors ${
                      selectedSheet === s
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Data Preview */}
          {previewRows.length > 0 && (
            <div className="bg-[var(--bg-surface)] rounded-[4px] border border-[var(--border-color)] overflow-hidden">
              <div className="px-3 py-2 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-blue-500" /> Previsualización de Datos (primeras filas)
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">Los nombres y códigos se auto-validarán</span>
              </div>
              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-[11px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)]">
                      {Object.keys(previewRows[0] || {})
                        .slice(0, 10)
                        .map((k) => (
                          <th key={k} className="p-1.5 font-bold uppercase text-[10px] text-[var(--text-secondary)]">
                            {k}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {previewRows.map((r, i) => (
                      <tr key={i} className="hover:bg-[var(--bg-surface-hover)]">
                        {Object.keys(previewRows[0] || {})
                          .slice(0, 10)
                          .map((k) => (
                            <td key={k} className="p-1.5 text-[var(--text-primary)] whitespace-nowrap truncate max-w-[120px]">
                              {String(r[k])}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--text-secondary)]">
            {previewRows.length > 0 && 'Al confirmar, los datos se inyectarán directamente en la cuadrícula'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={!file || loading}
              className="px-5 py-1.5 text-xs font-bold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
            >
              {loading ? (
                'Procesando...'
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Confirmar e Importar a Tabla
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
