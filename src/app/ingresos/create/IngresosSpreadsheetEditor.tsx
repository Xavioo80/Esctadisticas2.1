'use client';
import { showAlert, showConfirm, showToast } from '@/lib/swal';
import { invalidateClientCache } from '@/lib/client-cache';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { saveFilters } from '@/hooks/usePersistedFilters';
import {
  ArrowLeft,
  UserCheck,
  Calendar,
  Plus,
  Layers,
  FileSpreadsheet,
  Trash2,
  Save,
  Check,
  Stethoscope,
  MapPin,
  ArrowLeftRight,
  ShieldAlert,
  Search,
  AlertTriangle,
} from 'lucide-react';
import {
  RowData,
  MedicoItem,
  DiagnosticoItem,
  ColoniaItem,
  ValidacionDiagnostico,
  ModalIngresoState,
} from './types';
import {
  COLUMNS,
  createEmptyRow,
  parseDateString,
  formatDateMaskLive,
  finalizeDateMask,
  applyFechaNacimientoToRow,
  buscarMedicoPorTexto,
  resolverTextoDiagnostico,
  calcularConversionEdad,
  calcularRangos,
  calcularPgEmbYSm,
  isRowNotEmpty,
} from './utils';
import ModalBuscadores from './ModalBuscadores';
import ModalDiagnosticosExtra from './ModalDiagnosticosExtra';
import ModalIngresoMasivo from './ModalIngresoMasivo';
import ModalImportarExcel from './ModalImportarExcel';
import ModalObservacionesValidacion, { ObservacionItem } from './ModalObservacionesValidacion';
import CellDatePickerPopover from '@/components/CellDatePickerPopover';

export interface IngresosSpreadsheetEditorProps {
  mode?: 'create' | 'edit-fecha' | 'edit-medico';
  initialFecha?: string;
  initialMedico?: string;
}

function formatAnyDateToDisplay(val: any): string {
  if (!val) return '';
  const s = String(val).trim();
  if (!s) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
  }
  return s;
}

export default function IngresosSpreadsheetEditor({
  mode = 'create',
  initialFecha = '',
  initialMedico = '',
}: IngresosSpreadsheetEditorProps) {
  const isEditMode = mode === 'edit-fecha' || mode === 'edit-medico';
  const [loadingDetails, setLoadingDetails] = useState<boolean>(isEditMode);
  // Catálogos
  const [medicosList, setMedicosList] = useState<MedicoItem[]>([]);
  const [coloniasList, setColoniasList] = useState<ColoniaItem[]>([]);
  const [diagnosticosList, setDiagnosticosList] = useState<DiagnosticoItem[]>([]);
  const [referenciasList, setReferenciasList] = useState<string[]>([]);
  const [validacionesDiagnosticos, setValidacionesDiagnosticos] = useState<ValidacionDiagnostico[]>([]);

  // Estado de hidratación
  const [mounted, setMounted] = useState<boolean>(false);

  // Estado de la tabla
  const [rows, setRows] = useState<RowData[]>([]);
  const [selectedRowIndex, setSelectedRowIndex] = useState<number>(-1);
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  // Modales
  const [buscadorType, setBuscadorType] = useState<'medicos' | 'diagnosticos' | 'colonias' | 'referencias' | null>(null);
  const [buscadorContext, setBuscadorContext] = useState<{ rowIdx?: number; field?: string; slotNum?: number; colIndex?: number } | null>(null);
  const [isModalMasivoOpen, setIsModalMasivoOpen] = useState(false);
  const [isModalExcelOpen, setIsModalExcelOpen] = useState(false);
  const [modalExtraRowIndex, setModalExtraRowIndex] = useState<number | null>(null);
  const [observacionesValidacion, setObservacionesValidacion] = useState<ObservacionItem[]>([]);
  const [isModalObsOpen, setIsModalObsOpen] = useState(false);

  // Notificación flotante (toast)
  const [toastNotification, setToastNotification] = useState<{
    message: string;
    type?: 'success' | 'info' | 'error';
  } | null>(null);

  const identidadTimerRef = useRef<NodeJS.Timeout | null>(null);
  const dniOnFocusRef = useRef<Record<number, string>>({});
  const lastQueriedDniRef = useRef<Record<number, string>>({});

  useEffect(() => {
    if (toastNotification) {
      const timer = setTimeout(() => {
        setToastNotification(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toastNotification]);

  // Selector de calendario personalizado anclado a la casilla
  const [datePopoverState, setDatePopoverState] = useState<{
    rowIndex: number;
    field: 'fecha' | 'fecha_nacimiento';
    anchorRect: DOMRect;
    initialDate: string;
  } | null>(null);

  const handleOpenDatePicker = (
    e: React.MouseEvent<HTMLElement>,
    rowIndex: number,
    field: 'fecha' | 'fecha_nacimiento'
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const currentVal = rows[rowIndex]?.[field] || '';
    setDatePopoverState({
      rowIndex,
      field,
      anchorRect: rect,
      initialDate: currentVal,
    });
  };

  const tableContainerRef = useRef<HTMLDivElement>(null);

  const loadEditRows = useCallback(async () => {
    if (!isEditMode || !initialFecha) return;
    setLoadingDetails(true);
    try {
      const p = new URLSearchParams();
      p.set('fecha', initialFecha);
      if (mode === 'edit-medico' && initialMedico) {
        p.set('medico', initialMedico);
      }
      if (typeof window !== 'undefined') {
        const currentIds = new URLSearchParams(window.location.search).get('ids');
        if (currentIds) p.set('ids', currentIds);
      }
      const res = await fetch(`/api/ingresos/detalles?${p.toString()}`);
      const json = await res.json();
      const fetchedRows = Array.isArray(json.registros)
        ? json.registros
        : Array.isArray(json.rows)
        ? json.rows
        : [];
      if (json.success && fetchedRows.length > 0) {
        const mapped: RowData[] = fetchedRows.map((r: any, idx: number) => {
          const base = createEmptyRow(r.numero || idx + 1);
          const merged: RowData = {
            ...base,
            ...r,
            id: r.id,
            numero: r.numero || idx + 1,
            fecha: formatAnyDateToDisplay(r.fecha),
            fecha_nacimiento: formatAnyDateToDisplay(r.fecha_nacimiento),
            edad: r.edad !== null && r.edad !== undefined ? String(r.edad) : '',
            se: r.se !== null && r.se !== undefined ? String(r.se) : '',
          };
          return merged;
        });
        setRows(mapped);
        setIsSaved(true);
      } else {
        const empty = createEmptyRow(1);
        if (initialFecha) empty.fecha = formatAnyDateToDisplay(initialFecha);
        if (initialMedico) empty.medico = initialMedico;
        setRows([empty]);
      }
    } catch (err) {
      console.error('Error cargando detalles de ingresos:', err);
    } finally {
      setLoadingDetails(false);
    }
  }, [isEditMode, initialFecha, initialMedico, mode]);

  // Cargar catálogos y filas (desde BD en modo edición o LocalStorage en modo create)
  useEffect(() => {
    setMounted(true);
    async function loadCatalogs() {
      try {
        const res = await fetch('/api/ingresos/catalogo');
        const json = await res.json();
        if (json.success) {
          setMedicosList(json.medicos || []);
          setColoniasList(json.colonias || []);
          setDiagnosticosList(json.diagnosticos || []);
          setReferenciasList(json.referencias || []);
          setValidacionesDiagnosticos(json.validacionesDiagnosticos || []);
        }
      } catch (err) {
        console.error('Error cargando catálogos:', err);
      }
    }

    loadCatalogs();

    if (isEditMode) {
      loadEditRows();
      return;
    }

    const urlParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlFecha = urlParams?.get('fecha') || '';
    const urlMedico = urlParams?.get('medico') || '';

    try {
      const saved = localStorage.getItem('tablaIngresoData');
      if (saved && !urlFecha && !urlMedico) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRows(parsed);
          return;
        }
      }
    } catch { }

    // Iniciar con 1 fila vacía por defecto (con fecha/médico si vienen de la URL)
    const initialRow = createEmptyRow(1);
    if (urlFecha) initialRow.fecha = formatAnyDateToDisplay(urlFecha);
    if (urlMedico) initialRow.medico = urlMedico;
    setRows([initialRow]);
  }, [isEditMode, loadEditRows]);

  // Guardar en LocalStorage cada vez que cambian las filas (solo en modo create)
  useEffect(() => {
    if (!isEditMode && rows.length > 0) {
      try {
        localStorage.setItem('tablaIngresoData', JSON.stringify(rows));
      } catch { }
    }
  }, [rows, isEditMode]);

  // Abrir buscador asegurando contexto de fila y columna activa
  const openBuscador = useCallback((type: 'medicos' | 'diagnosticos' | 'colonias' | 'referencias') => {
    const row = activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
    if (type === 'medicos') {
      const col = activeCell?.col === 4 ? 4 : 3;
      setBuscadorType('medicos');
      setBuscadorContext({ rowIdx: row, field: col === 4 ? 'medico' : 'cm', colIndex: col });
    } else if (type === 'diagnosticos') {
      let col = 20;
      let slotNum = 1;
      let field = 'cod_1';
      if (activeCell?.col !== undefined && activeCell.col >= 20 && activeCell.col <= 41) {
        col = activeCell.col;
        if (col === 20) { field = 'cod_1'; slotNum = 1; }
        else if (col === 21) { field = 'diagnostico_1'; slotNum = 1; }
        else if (col >= 24) {
          const offset = col - 24;
          const num = Math.floor(offset / 3) + 2;
          const rem = offset % 3;
          slotNum = num;
          field = rem === 0 ? `cod_${num}` : rem === 1 ? `diagnostico_${num}` : `cond_${num}`;
        }
      }
      setBuscadorType('diagnosticos');
      setBuscadorContext({ rowIdx: row, field, slotNum, colIndex: col });
    } else if (type === 'colonias') {
      const col = activeCell?.col === 19 ? 19 : 18;
      setBuscadorType('colonias');
      setBuscadorContext({ rowIdx: row, field: col === 19 ? 'colonia' : 'cod_col', colIndex: col });
    } else if (type === 'referencias') {
      const col = activeCell?.col === 43 ? 43 : 42;
      setBuscadorType('referencias');
      setBuscadorContext({ rowIdx: row, field: col === 43 ? 'referido_de' : 'referido_a', colIndex: col });
    }
  }, [activeCell, selectedRowIndex]);

  // Atajos de teclado globales (Alt+M, Alt+D, Alt+C, Alt+R)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        const key = e.key.toUpperCase();
        if (key === 'M') {
          e.preventDefault();
          openBuscador('medicos');
        } else if (key === 'D') {
          e.preventDefault();
          openBuscador('diagnosticos');
        } else if (key === 'C') {
          e.preventDefault();
          openBuscador('colonias');
        } else if (key === 'R') {
          e.preventDefault();
          openBuscador('referencias');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openBuscador]);

  // Resumen Dinámico de Médicos
  const getResumenMedicos = () => {
    const medicosMap: Record<string, number> = {};
    rows.forEach((r) => {
      const m = (r.medico || '').trim();
      if (m && m !== 'SIN ASIGNAR' && m !== 'MEDICO NO EXISTE') {
        medicosMap[m] = (medicosMap[m] || 0) + 1;
      }
    });

    const nombres = Object.keys(medicosMap);
    if (nombres.length === 0) {
      const primerFila = rows[0]?.medico || 'SIN ASIGNAR';
      return {
        label: 'MÉDICO',
        valor: primerFila,
        count: rows.length,
      };
    }

    if (nombres.length === 1) {
      return {
        label: 'MÉDICO RESPONSABLE',
        valor: nombres[0],
        count: rows.length,
      };
    }

    return {
      label: `MÉDICOS (${nombres.length})`,
      valor: `VARIOS MÉDICOS (${nombres.length})`,
      count: rows.length,
    };
  };

  // Resumen Dinámico de Fechas
  const getResumenFechas = () => {
    const fechasMap: Record<string, number> = {};
    rows.forEach((r) => {
      const f = (r.fecha || '').trim();
      if (f && f !== '00/00/0000') {
        fechasMap[f] = (fechasMap[f] || 0) + 1;
      }
    });

    const fechas = Object.keys(fechasMap);
    if (fechas.length === 0) {
      const primerFecha = rows[0]?.fecha || '00/00/0000';
      return {
        label: 'FECHA DE CARGA',
        valor: primerFecha,
      };
    }

    if (fechas.length === 1) {
      return {
        label: 'FECHA DE CARGA',
        valor: fechas[0],
      };
    }

    return {
      label: `FECHAS (${fechas.length})`,
      valor: `VARIAS FECHAS (${fechas.length})`,
    };
  };

  // Limpiar datos del paciente al borrar el DNI (idéntico al proyecto anterior)
  const handleLimpiarPacienteFila = useCallback((index: number) => {
    setRows((prev) => {
      const next = [...prev];
      if (!next[index]) return prev;
      next[index] = {
        ...next[index],
        identidad: '',
        nombre_paciente: '',
        fecha_nacimiento: '',
        telefono: '',
        etnia: 'MESTIZO',
        sexo: '',
        edad: '',
        tipo: '',
        rango: '',
        rango_2: '',
        rango_3: '',
        rango_4: '',
        rango_5: '',
        colonia: '',
        cod_col: '',
      };
      return next;
    });
    setIsSaved(false);
  }, []);

  // Búsqueda de Identidad por DNI (API /api/ingresos/buscar-identidad)
  const handleBuscarIdentidad = useCallback(
    async (index: number, dniValue: string, autoTrigger = false) => {
      if (!dniValue) return;
      const clean = dniValue.replace(/\D/g, '');
      if (clean.length < 8) return;

      lastQueriedDniRef.current[index] = clean;

      try {
        const res = await fetch(
          `/api/ingresos/buscar-identidad?identidad=${encodeURIComponent(dniValue.trim())}`
        );
        const json = await res.json();
        if (json.success && json.encontrado && json.data) {
          const p = json.data;
          setRows((prev) => {
            const next = [...prev];
            if (!next[index]) return prev;
            const row = {
              ...next[index],
              exp: p.exp || '',
              nombre_paciente: (p.nombre_paciente || '').toUpperCase(),
              telefono: p.telefono || '',
              fecha_nacimiento: p.fecha_nacimiento || '',
              sexo: p.sexo
                ? p.sexo.toUpperCase().startsWith('H')
                  ? 'H'
                  : 'M'
                : '',
              edad:
                p.edad !== undefined && p.edad !== null && p.edad !== ''
                  ? String(p.edad)
                  : '',
              tipo: (p.tipo || 'A').toUpperCase(),
              etnia: (p.etnia || 'MESTIZO').toUpperCase(),
              colonia: (p.colonia || '').toUpperCase(),
              cod_col: '',
              rango: '',
              rango_2: '',
              rango_3: '',
              rango_4: '',
              rango_5: '',
            };
            if (p.cod_col) {
              row.cod_col = String(p.cod_col).toUpperCase();
            } else if (p.colonia) {
              const foundCol = coloniasList.find(
                (c) => c.COLONIA.toUpperCase() === p.colonia.toUpperCase()
              );
              if (foundCol) row.cod_col = foundCol.COD_COL;
            }
            calcularConversionEdad(row);
            calcularRangos(row);
            calcularPgEmbYSm(row, diagnosticosList);
            next[index] = row;
            return next;
          });
          setIsSaved(false);

          setToastNotification({
            message: `✅ Paciente encontrado: ${p.nombre_paciente} (${json.origen || 'BD'})`,
            type: 'success',
          });
        } else {
          setRows((prev) => {
            const next = [...prev];
            if (!next[index]) return prev;
            next[index] = {
              ...next[index],
              exp: '',
              nombre_paciente: 'PACIENTE NO ENCONTRADO',
              telefono: '',
              fecha_nacimiento: '',
              etnia: 'MESTIZO',
              sexo: '',
              edad: '',
              tipo: '',
              rango: '',
              rango_2: '',
              rango_3: '',
              rango_4: '',
              rango_5: '',
              colonia: '',
              cod_col: '',
            };
            return next;
          });
          setIsSaved(false);

          if (!autoTrigger || clean.length === 13) {
            setToastNotification({
              message: json.snvsOnline === false
                ? `ℹ️ DNI ${dniValue.trim()}: PACIENTE NO ENCONTRADO (SNVS :9099 no activo)`
                : `ℹ️ DNI ${dniValue.trim()}: PACIENTE NO ENCONTRADO`,
              type: 'info',
            });
          }
        }
      } catch (err) {
        console.warn('Error buscando identidad:', err);
      }
    },
    [coloniasList, diagnosticosList]
  );

  // Manejador de cambio de celdas con autocompletados y condicionamientos
  const handleCellChange = useCallback(
    (index: number, field: string, value: string) => {
      setRows((prev) => {
        const next = [...prev];
        const prevFieldVal = String((next[index] as any)?.[field] ?? '');
        const effectiveValue =
          field === 'fecha' || field === 'fecha_nacimiento'
            ? formatDateMaskLive(value, prevFieldVal)
            : value;
        const row = { ...next[index], [field]: effectiveValue };
        setIsSaved(false);

        // 1. FECHA -> Año, Mes, SE (solo al completar los 8 dígitos dd/mm/aaaa)
        if (field === 'fecha') {
          const digits = effectiveValue.replace(/\D/g, '');
          if (digits.length === 8) {
            const parsed = parseDateString(effectiveValue);
            if (parsed) {
              row.fecha = parsed.formatted;
              row.ano = parsed.ano;
              row.mes = parsed.mes;
              row.se = parsed.se;
            }
          } else if (digits.length === 0) {
            row.ano = '';
            row.mes = '';
            row.se = '';
          }
        }

        // 1b. FECHA NACIMIENTO -> Auto-cálculo de Edad y Rangos
        if (field === 'fecha_nacimiento' && effectiveValue) {
          const clean = effectiveValue.replace(/\D/g, '');
          if (clean.length === 8) {
            const d = parseInt(clean.substring(0, 2), 10);
            const m = parseInt(clean.substring(2, 4), 10) - 1;
            const y = parseInt(clean.substring(4, 8), 10);
            if (y > 1900 && m >= 0 && m <= 11 && d >= 1 && d <= 31) {
              const birthDate = new Date(y, m, d);
              const today = new Date();
              let age = today.getFullYear() - birthDate.getFullYear();
              const mDiff = today.getMonth() - birthDate.getMonth();
              if (mDiff < 0 || (mDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
              }
              if (age >= 1 && age <= 120) {
                row.edad = age.toString();
                row.tipo = 'A';
                calcularConversionEdad(row);
                calcularRangos(row);
              } else if (age === 0) {
                const diffDays = Math.floor((today.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
                if (diffDays >= 30) {
                  row.edad = String(Math.min(11, Math.floor(diffDays / 30)));
                  row.tipo = 'M';
                  calcularConversionEdad(row);
                  calcularRangos(row);
                } else if (diffDays >= 1) {
                  row.edad = String(diffDays);
                  row.tipo = 'D';
                  calcularConversionEdad(row);
                  calcularRangos(row);
                } else {
                  row.edad = '';
                  calcularRangos(row);
                }
              }
            }
          }
        }

        // 2. CM -> Medico, Prof, Jornada
        if (field === 'cm' && value) {
          const found = buscarMedicoPorTexto(value, medicosList);
          if (found) {
            row.cm = found.COD_MED;
            row.medico = found.NOM_MED;
            row.prof = found.ESPECIALIDAD;
            row.jornada = found.JORNADA || row.jornada;
          }
        }

        // 3. MEDICO -> CM, Prof, Jornada
        if (field === 'medico' && value) {
          const found = buscarMedicoPorTexto(value, medicosList);
          if (found) {
            row.cm = found.COD_MED;
            row.medico = found.NOM_MED;
            row.prof = found.ESPECIALIDAD;
            row.jornada = found.JORNADA || row.jornada;
          }
        }

        // DNI: Si se borra un DNI existente, limpia todos los datos del paciente de esa fila; al completar 13 dígitos consulta BD local -> SNVS
        if (field === 'identidad') {
          const clean = value.replace(/\D/g, '');
          if (!value.trim()) {
            row.identidad = '';
            if (prevFieldVal.trim() !== '') {
              lastQueriedDniRef.current[index] = '';
              row.exp = '';
              row.nombre_paciente = '';
              row.fecha_nacimiento = '';
              row.telefono = '';
              row.etnia = 'MESTIZO';
              row.sexo = '';
              row.edad = '';
              row.tipo = '';
              row.rango = '';
              row.rango_2 = '';
              row.rango_3 = '';
              row.rango_4 = '';
              row.rango_5 = '';
              row.colonia = '';
              row.cod_col = '';
            }
          } else if (clean.length === 13) {
            const formatted = `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 13)}`;
            row.identidad = formatted;
            if (identidadTimerRef.current) clearTimeout(identidadTimerRef.current);
            identidadTimerRef.current = setTimeout(() => {
              handleBuscarIdentidad(index, formatted, true);
            }, 150);
          } else {
            row.identidad = value;
          }
        }

        // SEXO: Solo acepta H o M
        if (field === 'sexo') {
          const s = value.toUpperCase();
          if (s === 'H' || s === 'M' || s === '') {
            row.sexo = s;
            if (s && validacionesDiagnosticos.length > 0) {
              for (let k = 1; k <= 7; k++) {
                const c = row[`cod_${k}`];
                if (c) {
                  const regla = validacionesDiagnosticos.find((v) => v.codigo === c);
                  if (regla && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
                    if (regla.sexo_permitido === 'M' && s === 'H') {
                      setToastNotification({
                        message: `⚠️ Conflicto: Dx ${c} (${regla.patologia || ''}) es exclusivo para MUJERES`,
                        type: 'error',
                      });
                      break;
                    } else if (regla.sexo_permitido === 'H' && s === 'M') {
                      setToastNotification({
                        message: `⚠️ Conflicto: Dx ${c} (${regla.patologia || ''}) es exclusivo para HOMBRES`,
                        type: 'error',
                      });
                      break;
                    }
                  }
                }
              }
            }
          } else {
            return prev;
          }
        }

        // TIPO: Solo acepta A, M, D
        if (field === 'tipo') {
          const t = value.toUpperCase();
          if (t === 'A' || t === 'M' || t === 'D' || t === '') {
            row.tipo = t;
          } else {
            return prev;
          }
        }

        // COND y COND_1..7: Solo acepta N o S
        if (field === 'cond' || field.startsWith('cond_')) {
          const c = value.toUpperCase();
          if (c === 'N' || c === 'S' || c === '') {
            row[field] = c;
          } else {
            return prev;
          }
        }

        // SE y EDAD: Solo números
        if (field === 'se') {
          row.se = value.replace(/\D/g, '');
        }
        if (field === 'edad') {
          row.edad = value.replace(/\D/g, '');
        }

        // 4. COD_COL -> Colonia
        if (field === 'cod_col' && value) {
          const found = coloniasList.find((c) => c.COD_COL.toString().trim() === value.toString().trim());
          if (found) row.colonia = found.COLONIA;
        }

        // 5. COLONIA -> COD_COL
        if (field === 'colonia' && value) {
          const found = coloniasList.find((c) => c.COLONIA.toUpperCase() === value.toString().trim().toUpperCase());
          if (found) row.cod_col = found.COD_COL;
        }

        // 6. COD_1..7 -> Diagnostico patologia
        if (field.startsWith('cod_') && !field.includes('cod_col')) {
          const num = field.replace('cod_', '');
          const diagKey = `diagnostico_${num}`;
          const condKey = `cond_${num}`;
          if (value) {
            const upper = value.toUpperCase();
            row[field] = upper;
            const pat = resolverTextoDiagnostico(upper, diagnosticosList);
            row[diagKey] = pat || 'DIAGNOSTICO NO EXISTE';

            // Asignar cond_k SOLO si la tabla de condicionamientos define condicion_defecto ('N' o 'S')
            const regla = validacionesDiagnosticos.find((v) => v.codigo.toUpperCase() === upper);
            const dxItem = diagnosticosList.find((d) => d.codigo.toUpperCase() === upper);
            const condDef = String(regla?.condicion_defecto || dxItem?.condicion_defecto || '').trim().toUpperCase();
            if ((condDef === 'N' || condDef === 'S') && !row[condKey]) {
              row[condKey] = condDef;
            }

            if (regla) {
              const nomDx = regla.patologia || pat || `Dx ${upper}`;
              if (row.sexo && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
                if (regla.sexo_permitido === 'M' && row.sexo === 'H') {
                  setToastNotification({
                    message: `⚠️ Inconsistencia: ${nomDx} es exclusivo para PACIENTES MUJERES`,
                    type: 'error',
                  });
                } else if (regla.sexo_permitido === 'H' && row.sexo === 'M') {
                  setToastNotification({
                    message: `⚠️ Inconsistencia: ${nomDx} es exclusivo para PACIENTES HOMBRES`,
                    type: 'error',
                  });
                }
              }
              if (regla.requiere_embarazo && row.pg_emb !== 'EMBARAZADA') {
                setToastNotification({
                  message: `⚠️ ${nomDx} requiere condición de EMBARAZADA`,
                  type: 'error',
                });
              }
            }
          } else {
            row[diagKey] = '';
            row[condKey] = '';
          }
        }

        // 7. Cascada de edad y rangos
        if (field === 'edad' || field === 'tipo') {
          calcularConversionEdad(row);
          calcularRangos(row);
        }

        // 8. PG_EMB y SM
        calcularPgEmbYSm(row, diagnosticosList);

        next[index] = row;
        return next;
      });
    },
    [medicosList, coloniasList, diagnosticosList, validacionesDiagnosticos, handleBuscarIdentidad]
  );

  // Búsqueda de Identidad por DNI en blur de la celda
  const handleDniBlur = (index: number, dniValue: string) => {
    const prevOnFocus = dniOnFocusRef.current[index] ?? '';
    const prevQueried = lastQueriedDniRef.current[index] ?? '';

    if (!dniValue || !dniValue.trim()) {
      // Si el DNI quedó vacío tras haber tenido un DNI (o haber consultado uno), limpiar todos los datos del paciente de esta fila
      if (prevOnFocus !== '' || prevQueried !== '') {
        lastQueriedDniRef.current[index] = '';
        dniOnFocusRef.current[index] = '';
        handleLimpiarPacienteFila(index);
      }
      return;
    }
    const clean = dniValue.replace(/\D/g, '');
    if (clean.length < 8) return;

    const formatted =
      clean.length === 13
        ? `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 13)}`
        : dniValue.trim();

    if (clean.length === 13 && dniValue.trim() !== formatted) {
      setRows((prev) => {
        const next = [...prev];
        if (next[index]) next[index] = { ...next[index], identidad: formatted };
        return next;
      });
    }

    const changedSinceFocus = clean !== prevOnFocus;
    const needsLookup = (changedSinceFocus && clean !== prevQueried) || (!rows[index]?.nombre_paciente?.trim() && clean !== prevQueried);

    if (needsLookup) {
      if (identidadTimerRef.current) clearTimeout(identidadTimerRef.current);
      handleBuscarIdentidad(index, formatted, false);
    }
  };

  // Botón Agregar Fila
  const handleAgregarFila = useCallback(() => {
    setRows((prev) => {
      const nextNum = prev.length + 1;
      const newRow = createEmptyRow(nextNum);

      // Heredar médico y fecha de la fila anterior si existen
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        if (last.fecha) {
          newRow.fecha = last.fecha;
          newRow.ano = last.ano;
          newRow.mes = last.mes;
          newRow.se = last.se;
        }
        if (last.medico) {
          newRow.medico = last.medico;
          newRow.cm = last.cm;
          newRow.prof = last.prof;
          newRow.jornada = last.jornada;
        }
      }

      return [...prev, newRow];
    });
    setIsSaved(false);

    setTimeout(() => {
      if (tableContainerRef.current) {
        tableContainerRef.current.scrollTop = tableContainerRef.current.scrollHeight;
      }
    }, 80);
  }, []);

  // Resolver índice de columna según campo o slot
  const resolveColIndexByField = useCallback((field?: string, slotNum?: number): number => {
    if (!field) return 3;
    if (field === 'cm') return 3;
    if (field === 'medico') return 4;
    if (field === 'prof') return 5;
    if (field === 'fecha') return 6;
    if (field === 'se') return 7;
    if (field === 'exp') return 8;
    if (field === 'identidad') return 9;
    if (field === 'nombre_paciente') return 10;
    if (field === 'telefono') return 11;
    if (field === 'fn') return 12;
    if (field === 'fn_ano') return 13;
    if (field === 'sexo') return 14;
    if (field === 'edad') return 15;
    if (field === 'tipo') return 16;
    if (field === 'cond') return 17;
    if (field === 'cod_col') return 18;
    if (field === 'colonia') return 19;
    if (field === 'cod_1') return 20;
    if (field === 'diagnostico_1') return 21;
    if (field === 'cond_1') return 22;
    if (field === 'sg') return 23;

    if (slotNum !== undefined && slotNum >= 2 && slotNum <= 7) {
      const colBase = 24 + (slotNum - 2) * 3;
      if (field.startsWith('cod_')) return colBase;
      if (field.startsWith('diagnostico_')) return colBase + 1;
      if (field.startsWith('cond_')) return colBase + 2;
    }

    const matchCod = field.match(/^cod_(\d+)$/);
    if (matchCod) {
      const num = parseInt(matchCod[1], 10);
      if (num === 1) return 20;
      if (num >= 2 && num <= 7) return 24 + (num - 2) * 3;
    }
    const matchDiag = field.match(/^diagnostico_(\d+)$/);
    if (matchDiag) {
      const num = parseInt(matchDiag[1], 10);
      if (num === 1) return 21;
      if (num >= 2 && num <= 7) return 24 + (num - 2) * 3 + 1;
    }
    const matchCond = field.match(/^cond_(\d+)$/);
    if (matchCond) {
      const num = parseInt(matchCond[1], 10);
      if (num === 1) return 22;
      if (num >= 2 && num <= 7) return 24 + (num - 2) * 3 + 2;
    }

    if (field === 'referido_a') return 42;
    if (field === 'referido_de') return 43;
    if (field === 'jornada') return 44;

    return 3;
  }, []);

  // Enfocar celda específica en modo Excel con refuerzo de selección
  const focusCell = useCallback((rowIndex: number, colIndex: number, colDir: -1 | 1 = 1) => {
    if (!tableContainerRef.current) return;
    let c = colIndex;
    let target: HTMLInputElement | null = null;
    while (c >= 0 && c <= 44) {
      const candidate = tableContainerRef.current.querySelector<HTMLInputElement>(
        `input[data-row='${rowIndex}'][data-col='${c}']`
      );
      if (candidate && !candidate.disabled && !candidate.readOnly) {
        target = candidate;
        colIndex = c;
        break;
      }
      c += colDir;
    }
    if (target) {
      target.focus();
      try {
        target.select();
        target.setSelectionRange(0, target.value.length);
        target.dataset.justSelected = 'true';
      } catch { }
      requestAnimationFrame(() => {
        try {
          target.focus();
          target.select();
          target.setSelectionRange(0, target.value.length);
          target.dataset.justSelected = 'true';
        } catch { }
      });
      setTimeout(() => {
        try {
          target.focus();
          target.select();
          target.setSelectionRange(0, target.value.length);
          target.dataset.justSelected = 'true';
        } catch { }
      }, 50);
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      setSelectedRowIndex(rowIndex);
      setActiveCell({ row: rowIndex, col: colIndex });
    }
  }, []);

  // Manejador central de teclas: Flechas direccionales, Enter, Tab y Bloqueo de caracteres
  const handleCellKeyDown = useCallback(
    (
      e: React.KeyboardEvent<HTMLInputElement>,
      rowIndex: number,
      colIndex: number,
      field: string
    ) => {
      const key = e.key;

      // --- 1. NAVEGACIÓN DIRECCIONAL ---
      if (key === 'ArrowUp') {
        e.preventDefault();
        e.currentTarget.dataset.justSelected = '';
        if (rowIndex > 0) {
          focusCell(rowIndex - 1, colIndex);
        }
        return;
      }

      if (key === 'ArrowDown') {
        e.preventDefault();
        e.currentTarget.dataset.justSelected = '';
        // No agregar más filas después de la última al desplazarse hacia abajo
        if (rowIndex < rows.length - 1) {
          focusCell(rowIndex + 1, colIndex);
        }
        return;
      }

      if (key === 'ArrowLeft') {
        const input = e.currentTarget;
        const isJustSelected = input.dataset.justSelected === 'true';
        const isAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
        const isAllSelected = input.selectionStart === 0 && input.selectionEnd === input.value.length;
        if (isJustSelected || isAtStart || isAllSelected || e.ctrlKey || input.value === '') {
          e.preventDefault();
          input.dataset.justSelected = '';
          if (colIndex > 0) {
            focusCell(rowIndex, colIndex - 1, -1);
          } else if (rowIndex > 0) {
            focusCell(rowIndex - 1, 44, -1);
          }
        }
        return;
      }

      if (key === 'ArrowRight') {
        const input = e.currentTarget;
        const isJustSelected = input.dataset.justSelected === 'true';
        const isAtEnd =
          input.selectionStart === input.value.length &&
          input.selectionEnd === input.value.length;
        const isAllSelected = input.selectionStart === 0 && input.selectionEnd === input.value.length;
        if (isJustSelected || isAtEnd || isAllSelected || e.ctrlKey || input.value === '') {
          e.preventDefault();
          input.dataset.justSelected = '';
          if (colIndex < 44) {
            focusCell(rowIndex, colIndex + 1, 1);
          } else if (rowIndex < rows.length - 1) {
            focusCell(rowIndex + 1, 0, 1);
          }
        }
        return;
      }

      if (key === 'Enter') {
        e.preventDefault();
        e.currentTarget.dataset.justSelected = '';
        // En Enter bajar a la siguiente fila sin agregar automáticamente si es la última
        if (rowIndex < rows.length - 1) {
          focusCell(rowIndex + 1, colIndex);
        }
        return;
      }

      if (key === 'Tab' && !e.shiftKey) {
        if (colIndex === 44 && rowIndex === rows.length - 1) {
          e.preventDefault();
          return;
        }
      }

      // --- 2. TECLAS DE CONTROL PERMITIDAS ---
      if (key === 'Delete' || key === 'Backspace') {
        const input = e.currentTarget;
        const isJustSelected = input.dataset.justSelected === 'true';
        const isAllSelected = input.selectionStart === 0 && input.selectionEnd === input.value.length;
        if ((isJustSelected || isAllSelected) && input.value !== '') {
          e.preventDefault();
          input.dataset.justSelected = '';
          handleCellChange(rowIndex, field, '');
          return;
        }
        input.dataset.justSelected = '';
        return;
      }

      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        [
          'Tab',
          'Escape',
          'Home',
          'End',
          'PageUp',
          'PageDown',
        ].includes(key)
      ) {
        return;
      }

      // Al escribir, remover el indicador de recién seleccionado
      e.currentTarget.dataset.justSelected = '';

      // --- 3. BLOQUEO DE TECLAS SEGÚN CAMPO (Validación en tiempo real) ---
      const char = key.toUpperCase();

      // Bloqueo de SEXO: Solo acepta H y M
      if (field === 'sexo') {
        if (char !== 'H' && char !== 'M') {
          e.preventDefault();
          return;
        }
      }

      // Bloqueo de COND y COND_1..7: Solo acepta N y S
      if (field === 'cond' || field.startsWith('cond_')) {
        if (char !== 'N' && char !== 'S') {
          e.preventDefault();
          return;
        }
      }

      // Bloqueo de TIPO: Solo acepta A, M y D
      if (field === 'tipo') {
        if (char !== 'A' && char !== 'M' && char !== 'D') {
          e.preventDefault();
          return;
        }
      }

      // Bloqueo de SE y EDAD: Solo dígitos 0-9
      if (field === 'se' || field === 'edad') {
        if (!/^[0-9]$/.test(key)) {
          e.preventDefault();
          return;
        }
      }
    },
    [rows.length, focusCell]
  );

  // Fallback global de navegación con flechas si el foco no está en un input
  useEffect(() => {
    const handleGlobalArrowNav = (e: KeyboardEvent) => {
      if (
        buscadorType ||
        isModalMasivoOpen ||
        isModalExcelOpen ||
        modalExtraRowIndex !== null ||
        isModalObsOpen ||
        datePopoverState !== null
      ) {
        return;
      }

      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        return;
      }

      if (!activeCell) return;

      const { row, col } = activeCell;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (row > 0) focusCell(row - 1, col);
        else focusCell(row, col);
      } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        if (row < rows.length - 1) focusCell(row + 1, col);
        else focusCell(row, col);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (col > 0) focusCell(row, col - 1);
        else if (row > 0) focusCell(row - 1, 44);
        else focusCell(row, col);
      } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
        e.preventDefault();
        if (col < 44) focusCell(row, col + 1);
        else if (row < rows.length - 1) focusCell(row + 1, 0);
        else focusCell(row, col);
      }
    };

    window.addEventListener('keydown', handleGlobalArrowNav);
    return () => window.removeEventListener('keydown', handleGlobalArrowNav);
  }, [
    activeCell,
    rows.length,
    focusCell,
    buscadorType,
    isModalMasivoOpen,
    isModalExcelOpen,
    modalExtraRowIndex,
    isModalObsOpen,
    datePopoverState,
  ]);

  // Botón Eliminar Fila (elimina también en BD si el registro ya existe)
  const handleEliminarFila = async (index: number) => {
    const targetRow = rows[index];
    if (!targetRow) return;

    if (targetRow.id) {
      const ok = await showConfirm(
        `¿Eliminar permanentemente el registro #${targetRow.numero || index + 1} (${targetRow.nombre_paciente || 'Sin nombre'}) de la base de datos?`
      );
      if (!ok) return;
      try {
        const res = await fetch(`/api/ingresos/${targetRow.id}`, { method: 'DELETE' });
        const json = await res.json();
        if (!json.success) {
          showAlert(json.message || 'No se pudo eliminar el registro');
          return;
        }
      } catch (err: any) {
        showAlert('Error de conexión al eliminar: ' + err.message);
        return;
      }
    } else if (rows.length <= 1) {
      showAlert('Debe haber al menos una fila en la tabla.');
      return;
    }

    setRows((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length === 0) return [createEmptyRow(1)];
      return filtered.map((r, i) => ({ ...r, numero: i + 1 }));
    });
    setIsSaved(false);
  };

  // Limpiar Tabla
  const handleLimpiarTabla = async () => {
    if ((await showConfirm('¿Está seguro de que desea limpiar toda la tabla? Se perderán las filas actuales.'))) {
      setRows([createEmptyRow(1)]);
      setIsSaved(false);
      try {
        localStorage.removeItem('tablaIngresoData');
      } catch { }
    }
  };

  // Aplicar datos de Ingreso Masivo
  const handleApplyMasivo = (data: ModalIngresoState) => {
    const qty = data.cantidad || 1;
    const parsedDate = parseDateString(data.fecha);

    const newRows: RowData[] = [];
    for (let k = 0; k < qty; k++) {
      const row = createEmptyRow(k + 1);
      row.fecha = data.fecha;
      if (parsedDate) {
        row.ano = parsedDate.ano;
        row.mes = parsedDate.mes;
        row.se = parsedDate.se;
      }
      row.cm = data.cm;
      row.medico = data.medico;
      row.prof = data.prof || 'MÉDICO GENERAL';
      row.jornada = data.jornada || 'MATUTINA';
      row.identidad = data.identidad;
      row.nombre_paciente = data.nombre_paciente;
      row.telefono = data.telefono;
      row.fecha_nacimiento = data.fecha_nacimiento;
      row.etnia = data.etnia || 'MESTIZO';
      row.sexo = data.sexo || 'M';
      row.edad = data.edad;
      row.tipo = data.tipo || '';
      row.cond = data.cond || '';
      row.cod_col = data.cod_col;
      row.colonia = data.colonia;
      row.referido_a = data.referido_a;
      row.referido_de = data.referido_de;
      row.pg_emb = data.pg_emb || 'POBLACIONGENERAL';

      for (let d = 1; d <= 7; d++) {
        row[`cod_${d}`] = (data as any)[`cod_${d}`] || '';
        row[`diagnostico_${d}`] = (data as any)[`diagnostico_${d}`] || '';
        row[`cond_${d}`] = (data as any)[`cond_${d}`] || '';
      }

      calcularConversionEdad(row);
      calcularRangos(row);
      calcularPgEmbYSm(row, diagnosticosList);

      newRows.push(row);
    }

    setRows(newRows);
    setIsSaved(false);
  };

  // Normalizar fecha manual (acepta d-m-yy, d/m/yy, ddmmyy, dd/mm/aaaa) al salir del campo
  const handleDateBlur = useCallback((index: number, field: 'fecha' | 'fecha_nacimiento') => {
    setRows((prev) => {
      const current = prev[index];
      if (!current) return prev;
      const rawVal = String(current[field] || '').trim();
      if (!rawVal) return prev;
      const normalized = finalizeDateMask(rawVal, { isBirthDate: field === 'fecha_nacimiento' });
      if (normalized === rawVal && rawVal.length === 10) return prev;
      const next = [...prev];
      const row = { ...current, [field]: normalized };
      if (field === 'fecha') {
        const parsed = parseDateString(normalized);
        if (parsed) {
          row.fecha = parsed.formatted;
          row.ano = parsed.ano;
          row.mes = parsed.mes;
          row.se = parsed.se;
        }
        if (row.fecha_nacimiento) {
          applyFechaNacimientoToRow(row, String(row.fecha_nacimiento));
        }
      } else if (field === 'fecha_nacimiento') {
        applyFechaNacimientoToRow(row, normalized);
      }
      next[index] = row;
      return next;
    });
  }, []);

  // Validaciones antes de guardar
  const validarFilas = (): ObservacionItem[] => {
    const observaciones: ObservacionItem[] = [];

    rows.forEach((fila, index) => {
      if (!isRowNotEmpty(fila)) return;
      const errores: { msg: string; field: string }[] = [];

      if (!fila.fecha) errores.push({ msg: 'Falta la <b>FECHA</b> en esta atención', field: 'fecha' });
      if (!fila.medico && !fila.cm) errores.push({ msg: 'Falta asignar el <b>MÉDICO</b> responsable', field: 'medico' });

      const tieneEdad = fila.edad !== undefined && fila.edad !== null && String(fila.edad).trim() !== '';
      const tieneAlgunDiag = Array.from({ length: 20 }, (_, i) => i + 1).some(
        (k) => String(fila[`cod_${k}`] || '').trim() !== '' || String(fila[`diagnostico_${k}`] || '').trim() !== ''
      );

      // Condicionamiento básico obligatorio: si hay edad, obligatoriamente debe haber TIPO, COND y DIAGNÓSTICO
      if (tieneEdad) {
        if (!fila.tipo || !['A', 'M', 'D'].includes(String(fila.tipo).trim().toUpperCase())) {
          errores.push({ msg: 'Si hay <b>EDAD</b>, el campo <b>TIPO</b> (A, M o D) es obligatorio', field: 'tipo' });
        }
        if (!fila.cond || !['N', 'S'].includes(String(fila.cond).trim().toUpperCase())) {
          errores.push({ msg: 'Si hay <b>EDAD</b>, el campo <b>COND</b> (N o S) es obligatorio', field: 'cond' });
        }
        if (!tieneAlgunDiag) {
          errores.push({ msg: 'Si hay <b>EDAD</b>, debe ingresar obligatoriamente al menos un <b>DIAGNÓSTICO (COD_1)</b>', field: 'cod_1' });
        }
      } else if (!fila.cond) {
        errores.push({ msg: 'El campo <b>COND</b> es obligatorio (N o S)', field: 'cond' });
      }

      // Validar diagnósticos 1 a 20
      for (let k = 1; k <= 20; k++) {
        const cod = fila[`cod_${k}`];
        const cond = fila[`cond_${k}`];

        if (cod && !cond) {
          errores.push({ msg: `El Dx <b>${cod}</b> no tiene Condición (COND_${k}) asignada (N o S)`, field: `cond_${k}` });
        }

        if (cod && validacionesDiagnosticos.length > 0) {
          const regla = validacionesDiagnosticos.find((v) => v.codigo.toUpperCase() === String(cod).toUpperCase());
          if (regla) {
            const nomDx = regla.patologia || `Dx ${cod}`;

            // Sexo
            if (fila.sexo && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
              const reglaSoloHombres = regla.sexo_permitido === 'H';
              const reglaSoloMujeres = regla.sexo_permitido === 'M' || regla.sexo_permitido === 'F';
              if (reglaSoloHombres && fila.sexo !== 'H') {
                errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PACIENTES HOMBRES`, field: `cod_${k}` });
              }
              if (reglaSoloMujeres && fila.sexo !== 'M') {
                errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PACIENTES MUJERES`, field: `cod_${k}` });
              }
            }

            // Embarazo
            if (regla.requiere_embarazo && fila.pg_emb !== 'EMBARAZADA') {
              errores.push({ msg: `<b>${nomDx}</b> requiere la condición de EMBARAZADA (PG_EMB)`, field: `cod_${k}` });
            }

            // Pediátrico / Adulto y Límites de Edad (respetando regla.tipo_edad A/M/D)
            if (tieneEdad) {
              const edadNum = parseFloat(String(fila.edad || '0'));
              const tipoEdad = (fila.tipo || 'A').toUpperCase();
              const edadAnios = tipoEdad === 'A' ? edadNum : (tipoEdad === 'M' ? edadNum / 12 : edadNum / 365);

              const reglaTipo = (regla.tipo_edad || 'A').toUpperCase();
              const toYears = (val: number) => (reglaTipo === 'M' ? val / 12 : reglaTipo === 'D' ? val / 365 : val);
              const unidadLabel = reglaTipo === 'M' ? 'meses' : reglaTipo === 'D' ? 'días' : 'años';

              if (regla.es_pediatrico && edadAnios >= 15) {
                errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PEDIÁTRICOS (menores de 15 años). Paciente tiene ${fila.edad} ${tipoEdad}`, field: `cod_${k}` });
              }
              if (regla.es_adulto && edadAnios < 15) {
                errores.push({ msg: `<b>${nomDx}</b> es exclusivo para ADULTOS (15 años o más). Paciente tiene ${fila.edad} ${tipoEdad}`, field: `cod_${k}` });
              }
              if (regla.edad_minima && regla.edad_minima > 0 && edadAnios < toYears(regla.edad_minima)) {
                errores.push({ msg: `<b>${nomDx}</b> requiere edad mínima de ${regla.edad_minima} ${unidadLabel}`, field: `cod_${k}` });
              }
              if (regla.edad_maxima && regla.edad_maxima < 150 && edadAnios > toYears(regla.edad_maxima)) {
                errores.push({ msg: `<b>${nomDx}</b> excede la edad máxima de ${regla.edad_maxima} ${unidadLabel}`, field: `cod_${k}` });
              }
            }
          }
        }
      }

      if (errores.length > 0) {
        observaciones.push({ fila: fila.numero || index + 1, index, errores });
      }
    });

    return observaciones;
  };

  // Guardar datos en el servidor
  const handleGuardarDatos = async (forzar: boolean = false) => {
    const filasValidas = rows.filter((r) => isRowNotEmpty(r));
    if (filasValidas.length === 0) {
      showAlert('La tabla está vacía o no tiene datos válidos para guardar.');
      return;
    }

    if (!forzar) {
      const obs = validarFilas();
      if (obs.length > 0) {
        setObservacionesValidacion(obs);
        setIsModalObsOpen(true);
        return;
      }
    }

    setSaving(true);
    try {
      if (isEditMode) {
        const existingRows = filasValidas.filter((r) => Boolean(r.id));
        const newRows = filasValidas.filter((r) => !r.id);
        let updatedCount = 0;
        let insertedCount = 0;

        if (existingRows.length > 0) {
          const resUp = await fetch('/api/ingresos/update-batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows: existingRows }),
          });
          const jsonUp = await resUp.json();
          if (!jsonUp.success) {
            showAlert('Error al actualizar: ' + (jsonUp.message || 'Verifique los datos'));
            return;
          }
          updatedCount = jsonUp.updated_count || existingRows.length;
        }

        if (newRows.length > 0) {
          const resNew = await fetch('/api/ingresos/store-massive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows: newRows }),
          });
          const jsonNew = await resNew.json();
          if (!jsonNew.success) {
            showAlert('Error al guardar nuevas filas: ' + (jsonNew.message || 'Verifique los datos'));
            return;
          }
          insertedCount = jsonNew.count || newRows.length;
        }

        setIsSaved(true);
        setIsModalObsOpen(false);
        invalidateClientCache();
        const parts: string[] = [];
        if (updatedCount > 0) parts.push(`${updatedCount} actualizados`);
        if (insertedCount > 0) parts.push(`${insertedCount} nuevos agregados`);
        showToast(`Cambios guardados (${parts.join(', ')})`, 'success');
        // Solo recargar si se insertaron filas nuevas (para obtener sus IDs); nunca limpiar la vista actual
        if (insertedCount > 0) {
          await loadEditRows();
        }
      } else {
        const res = await fetch('/api/ingresos/store-massive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows: filasValidas }),
        });

        const json = await res.json();
        if (json.success) {
          // Sincronizar filtros de /ingresos al período recién guardado para que aparezca inmediatamente al volver
          if (json.savedPeriod?.ano && json.savedPeriod?.mes) {
            const mesTitle =
              json.savedPeriod.mes.charAt(0).toUpperCase() +
              json.savedPeriod.mes.slice(1).toLowerCase();
            saveFilters('cis_filters_ingresos', {
              ano: String(json.savedPeriod.ano),
              mes: mesTitle,
              fechaEspecifica: '',
              medico: 'Todos los médicos',
              jornada: 'Todas las jornadas',
              busquedaMedico: '',
            });
            if (json.savedPeriod.fecha) {
              try {
                const rawExpanded = localStorage.getItem('ingresos_expanded_dates');
                const parsedExpanded: string[] = rawExpanded ? JSON.parse(rawExpanded) : [];
                if (!parsedExpanded.includes(json.savedPeriod.fecha)) {
                  localStorage.setItem(
                    'ingresos_expanded_dates',
                    JSON.stringify([json.savedPeriod.fecha, ...parsedExpanded])
                  );
                }
              } catch {
                // ignore localStorage errors
              }
            }
          }
          setIsSaved(true);
          setIsModalObsOpen(false);
          invalidateClientCache();
          showToast(`Se registraron ${json.count || filasValidas.length} atenciones correctamente`, 'success');
        } else {
          showAlert('Error al guardar: ' + (json.message || 'Verifique los datos'));
        }
      }
    } catch (err: any) {
      showAlert('Error de conexión al servidor: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Contar diagnósticos extras de una fila (slots 8 a 20)
  const contarDiagnosticosExtra = (r: RowData) => {
    let count = 0;
    for (let i = 8; i <= 20; i++) {
      if ((r[`cod_${i}`] && String(r[`cod_${i}`]).trim() !== '') || (r[`diagnostico_${i}`] && String(r[`diagnostico_${i}`]).trim() !== '')) {
        count++;
      }
    }
    return count;
  };

  const resumenMedicos = getResumenMedicos();
  const resumenFechas = getResumenFechas();

  if (!mounted || loadingDetails) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs text-[var(--text-primary)] font-sans select-none animate-overlay-fade">
        <div className="flex items-center gap-3 px-5 py-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-2xl text-sm font-semibold text-[var(--text-primary)] animate-modal-enter">
          <span className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
          <span>{isEditMode ? 'Cargando registros guardados...' : 'Cargando tabla de ingresos AT-1...'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-body)] text-[var(--text-primary)] rounded-lg border border-[var(--border-color)] overflow-hidden font-sans select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-color)] bg-[var(--bg-surface)] shrink-0 gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/ingresos"
            title="Volver al control de ingresos"
            className="w-8 h-8 rounded-[4px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-blue-500 flex items-center justify-center text-[var(--text-secondary)] hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
              {mode === 'edit-medico'
                ? `Detalles Médico: ${initialMedico}`
                : mode === 'edit-fecha'
                ? `Detalles Fecha: ${formatAnyDateToDisplay(initialFecha)}`
                : 'Ingresos AT-1'}
            </h1>
          </div>
        </div>

        {/* Dynamic Stat Cards - Replica exacta del diseño original */}
        <div className="flex items-center gap-3">
          {/* Card Médico Responsable */}
          <div
            className="flex items-center justify-between px-3.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] border-l-[5px] border-l-[#28a745] shadow-[0_3px_6px_rgba(0,0,0,0.06)] min-w-[260px] max-w-[380px] transition-all hover:-translate-y-0.5"
            title={resumenMedicos.valor}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-700 shadow-sm text-[#28a745] flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4 text-[#28a745]" />
              </div>
              <div className="truncate">
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none mb-0.5">
                  {resumenMedicos.label}
                </div>
                <div className="text-[0.95rem] font-extrabold text-[var(--text-primary)] uppercase truncate leading-tight">
                  {resumenMedicos.valor}
                </div>
              </div>
            </div>
            <div
              className="text-2xl font-black text-[#28a745] font-sans tracking-tight pl-3 shrink-0 leading-none"
              title="Total de filas en la tabla"
            >
              {rows.length}
            </div>
          </div>

          {/* Card Fecha de Carga */}
          <div
            className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] border-l-[5px] border-l-[#28a745] shadow-[0_3px_6px_rgba(0,0,0,0.06)] min-w-[190px] transition-all hover:-translate-y-0.5"
            title={resumenFechas.valor}
          >
            <div className="w-8 h-8 rounded-md bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-700 shadow-sm text-[#28a745] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-[#28a745]" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-none mb-0.5">
                {resumenFechas.label}
              </div>
              <div className="text-[0.95rem] font-extrabold text-[var(--text-primary)] font-mono leading-tight">
                {resumenFechas.valor}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Spreadsheet Grid Container */}
      <div
        ref={tableContainerRef}
        className="flex-1 overflow-auto bg-[var(--bg-surface)] relative border-b border-[var(--border-color)] table-responsive-container"
        style={{ cursor: 'cell' }}
      >
        <table
          className="table-ingresos spreadsheet-table table-custom-font text-left border-collapse"
          style={{
            tableLayout: 'fixed',
            width: '4696px',
            minWidth: '4696px',
            cursor: 'cell',
          }}
        >
          <colgroup>
            <col style={{ width: '34px', minWidth: '34px', maxWidth: '34px' }} />
            <col style={{ width: '48px', minWidth: '48px', maxWidth: '48px' }} />
            <col style={{ width: '75px', minWidth: '75px', maxWidth: '75px' }} />
            <col style={{ width: '52px', minWidth: '52px', maxWidth: '52px' }} />
            <col style={{ width: '42px', minWidth: '42px', maxWidth: '42px' }} />
            <col style={{ width: '240px', minWidth: '240px', maxWidth: '240px' }} />
            <col style={{ width: '135px', minWidth: '135px', maxWidth: '135px' }} />
            <col style={{ width: '110px', minWidth: '110px', maxWidth: '110px' }} />
            <col style={{ width: '36px', minWidth: '36px', maxWidth: '36px' }} />
            <col style={{ width: '65px', minWidth: '65px', maxWidth: '65px' }} />
            <col style={{ width: '140px', minWidth: '140px', maxWidth: '140px' }} />
            <col style={{ width: '250px', minWidth: '250px', maxWidth: '250px' }} />
            <col style={{ width: '85px', minWidth: '85px', maxWidth: '85px' }} />
            <col style={{ width: '100px', minWidth: '100px', maxWidth: '100px' }} />
            <col style={{ width: '80px', minWidth: '80px', maxWidth: '80px' }} />
            <col style={{ width: '42px', minWidth: '42px', maxWidth: '42px' }} />
            <col style={{ width: '42px', minWidth: '42px', maxWidth: '42px' }} />
            <col style={{ width: '42px', minWidth: '42px', maxWidth: '42px' }} />
            <col style={{ width: '135px', minWidth: '135px', maxWidth: '135px' }} />
            <col style={{ width: '45px', minWidth: '45px', maxWidth: '45px' }} />
            <col style={{ width: '60px', minWidth: '60px', maxWidth: '60px' }} />
            <col style={{ width: '160px', minWidth: '160px', maxWidth: '160px' }} />
            {/* DIAGNOSTICO 1 */}
            <col style={{ width: '50px', minWidth: '50px', maxWidth: '50px' }} />
            <col style={{ width: '210px', minWidth: '210px', maxWidth: '210px' }} />
            <col style={{ width: '45px', minWidth: '45px', maxWidth: '45px' }} />
            {/* SG (va después de COND 1) */}
            <col style={{ width: '38px', minWidth: '38px', maxWidth: '38px' }} />
            {/* DIAGNOSTICOS 2 a 7 */}
            {[2, 3, 4, 5, 6, 7].map((num) => (
              <React.Fragment key={num}>
                <col style={{ width: '50px', minWidth: '50px', maxWidth: '50px' }} />
                <col style={{ width: '210px', minWidth: '210px', maxWidth: '210px' }} />
                <col style={{ width: '45px', minWidth: '45px', maxWidth: '45px' }} />
              </React.Fragment>
            ))}
            {/* COLUMNAS AL FINAL ("VAN DE ULTIMO") */}
            <col style={{ width: '110px', minWidth: '110px', maxWidth: '110px' }} />
            <col style={{ width: '110px', minWidth: '110px', maxWidth: '110px' }} />
            <col style={{ width: '170px', minWidth: '170px', maxWidth: '170px' }} />
            <col style={{ width: '95px', minWidth: '95px', maxWidth: '95px' }} />
            <col style={{ width: '42px', minWidth: '42px', maxWidth: '42px' }} />
            {/* ACCIONES (NO ESTÁTICA) */}
            <col style={{ width: '58px', minWidth: '58px', maxWidth: '58px' }} />
          </colgroup>

          {/* Header Row */}
          <thead className="sticky top-0 z-20 bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100 font-bold text-[11px] shadow-sm select-none border-b border-[#cbd5e1] dark:border-slate-700">
            <tr className="h-[24px]">
              <th className="sticky left-0 z-30 bg-[#f8f9fa] dark:bg-slate-900 border-r border-[#cbd5e1] dark:border-slate-700 text-center px-0.5 font-mono text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                #
              </th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">AÑO</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">MES</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis" title="NUMERO">NUME...</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">CM</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">MEDICO</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">PROF</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">FECHA</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">SE</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">EXP</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">DNI</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">NOMBRE PACIENTE</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">TELÉFONO</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">F. NACIMIENTO</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">ETNIA</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">SEXO</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">EDAD</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">TIPO</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">RANGO</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">COND</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">COD COL</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">COLONIA</th>

              {/* Diagnóstico 1 */}
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                COD 1
              </th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                DIAGNOSTICO 1
              </th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                COND 1
              </th>

              {/* SG (después de COND 1) */}
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                SG
              </th>

              {/* Diagnósticos 2 a 7 */}
              {[2, 3, 4, 5, 6, 7].map((num) => (
                <React.Fragment key={num}>
                  <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                    COD {num}
                  </th>
                  <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                    DIAGNOSTICO {num}
                  </th>
                  <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                    COND {num}
                  </th>
                </React.Fragment>
              ))}

              {/* Columnas Finales ("VAN DE ULTIMO") */}
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">REFERIDO A</th>
              <th className="text-left px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">REFERIDO DE</th>
              <th className="text-center px-2 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis" title="POBLACION GENERAL">POBLACION GENERAL</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">JORNADA</th>
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">SM</th>

              {/* Acciones (NO ESTÁTICA) */}
              <th className="text-center px-1 border-r border-[#cbd5e1] dark:border-slate-700 text-[11px] h-[24px] leading-[24px] whitespace-nowrap overflow-hidden text-ellipsis">
                Acc.
              </th>
            </tr>
          </thead>

          {/* Table Body - Filas compactas de 20px con cursor cruz de Excel y marcado activo */}
          <tbody>
            {rows.map((row, index) => {
              const extraCount = contarDiagnosticosExtra(row);

              return (
                <tr
                  key={index}
                  className="h-[20px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  {/* Sticky Row # */}
                  <td className="sticky left-0 z-10 border-r border-b border-[#cbd5e1] dark:border-slate-800 text-center font-semibold font-mono text-[11px] h-[20px] leading-[20px] bg-[#f8f9fa] dark:bg-slate-900 text-slate-700 dark:text-slate-300 select-none">
                    {index + 1}
                  </td>

                  {/* AÑO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 0 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={0}
                      value={row.ano || ''}
                      onChange={(e) => handleCellChange(index, 'ano', e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 0, 'ano')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 0 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* MES */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 1 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={1}
                      value={row.mes || ''}
                      onChange={(e) => handleCellChange(index, 'mes', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 1, 'mes')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 1 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent uppercase text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* NUMERO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 2 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={2}
                      value={row.numero || index + 1}
                      onChange={(e) => handleCellChange(index, 'numero', e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 2, 'numero')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 2 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* CM */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 3 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={3}
                      value={row.cm || ''}
                      onChange={(e) => handleCellChange(index, 'cm', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 3, 'cm')}
                      onDoubleClick={() => {
                        setBuscadorType('medicos');
                        setBuscadorContext({ rowIdx: index, field: 'cm', colIndex: 3 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 3 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar médico"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[12px] font-bold leading-[20px] bg-transparent text-blue-600 dark:text-blue-400 border-none outline-none"
                    />
                  </td>

                  {/* MEDICO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 4 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={4}
                      value={row.medico || ''}
                      onChange={(e) => handleCellChange(index, 'medico', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 4, 'medico')}
                      onDoubleClick={() => {
                        setBuscadorType('medicos');
                        setBuscadorContext({ rowIdx: index, field: 'medico', colIndex: 4 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 4 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar médico"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 bg-transparent uppercase font-medium text-[12px] leading-[20px] text-[var(--text-primary)] border-none outline-none truncate"
                    />
                  </td>

                  {/* PROF */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 5 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={5}
                      value={row.prof || ''}
                      onChange={(e) => handleCellChange(index, 'prof', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 5, 'prof')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 5 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 bg-transparent uppercase text-[12px] leading-[20px] text-slate-700 dark:text-slate-300 border-none outline-none truncate"
                    />
                  </td>

                  {/* FECHA */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative group ${activeCell?.row === index && activeCell?.col === 6 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <div className="flex items-center w-full h-[20px]">
                      <input
                        type="text"
                        data-row={index}
                        data-col={6}
                        value={row.fecha || ''}
                        onChange={(e) => handleCellChange(index, 'fecha', e.target.value)}
                        onBlur={() => handleDateBlur(index, 'fecha')}
                        onKeyDown={(e) => handleCellKeyDown(e, index, 6, 'fecha')}
                        onDoubleClick={(e) => handleOpenDatePicker(e, index, 'fecha')}
                        onFocus={() => {
                          setSelectedRowIndex(index);
                          setActiveCell({ row: index, col: 6 });
                        }}
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                        title="Doble clic o icono para abrir calendario"
                        autoComplete="off"
                        spellCheck={false}
                        style={{ cursor: 'cell' }}
                        className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleOpenDatePicker(e, index, 'fecha')}
                        className="opacity-0 group-hover:opacity-100 hover:text-blue-500 p-0.5 transition-opacity cursor-pointer shrink-0 mr-0.5 text-slate-400"
                        title="Abrir calendario"
                      >
                        <Calendar size={11} />
                      </button>
                    </div>
                  </td>

                  {/* SE */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 7 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={7}
                      value={row.se || ''}
                      onChange={(e) => handleCellChange(index, 'se', e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 7, 'se')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 7 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-slate-700 dark:text-slate-300 border-none outline-none"
                    />
                  </td>

                  {/* EXP */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 8 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={8}
                      value={row.exp || ''}
                      onChange={(e) => handleCellChange(index, 'exp', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 8, 'exp')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 8 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* DNI */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 9 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={9}
                      value={row.identidad || ''}
                      onChange={(e) => handleCellChange(index, 'identidad', e.target.value)}
                      onBlur={(e) => handleDniBlur(index, e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 9, 'identidad')}
                      onFocus={() => {
                        dniOnFocusRef.current[index] = String(row.identidad || '').replace(/\D/g, '');
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 9 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Ingrese DNI (13 dígitos para consulta automática)"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] leading-[20px] bg-transparent border-none outline-none font-semibold text-[var(--text-primary)]"
                    />
                  </td>

                  {/* NOMBRE PACIENTE */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 10 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={10}
                      value={row.nombre_paciente || ''}
                      onChange={(e) => handleCellChange(index, 'nombre_paciente', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 10, 'nombre_paciente')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 10 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 uppercase font-medium text-[12px] leading-[20px] bg-transparent border-none outline-none truncate text-[var(--text-primary)]"
                    />
                  </td>

                  {/* TELÉFONO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 11 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={11}
                      value={row.telefono || ''}
                      onChange={(e) => handleCellChange(index, 'telefono', e.target.value)}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 11, 'telefono')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 11 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-slate-700 dark:text-slate-300 border-none outline-none"
                    />
                  </td>

                  {/* F. NACIMIENTO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative group ${activeCell?.row === index && activeCell?.col === 12 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <div className="flex items-center w-full h-[20px]">
                      <input
                        type="text"
                        data-row={index}
                        data-col={12}
                        value={row.fecha_nacimiento || ''}
                        onChange={(e) => handleCellChange(index, 'fecha_nacimiento', e.target.value)}
                        onBlur={() => handleDateBlur(index, 'fecha_nacimiento')}
                        onKeyDown={(e) => handleCellKeyDown(e, index, 12, 'fecha_nacimiento')}
                        onDoubleClick={(e) => handleOpenDatePicker(e, index, 'fecha_nacimiento')}
                        onFocus={() => {
                          setSelectedRowIndex(index);
                          setActiveCell({ row: index, col: 12 });
                        }}
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                        title="Doble clic o icono para abrir calendario"
                        autoComplete="off"
                        spellCheck={false}
                        style={{ cursor: 'cell' }}
                        className="w-full h-[20px] px-1 text-center text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleOpenDatePicker(e, index, 'fecha_nacimiento')}
                        className="opacity-0 group-hover:opacity-100 hover:text-blue-500 p-0.5 transition-opacity cursor-pointer shrink-0 mr-0.5 text-slate-400"
                        title="Abrir calendario"
                      >
                        <Calendar size={11} />
                      </button>
                    </div>
                  </td>

                  {/* ETNIA */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 13 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={13}
                      value={row.etnia || 'MESTIZO'}
                      onChange={(e) => handleCellChange(index, 'etnia', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 13, 'etnia')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 13 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[12px] font-medium leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* SEXO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 14 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      maxLength={1}
                      data-row={index}
                      data-col={14}
                      value={row.sexo || ''}
                      onChange={(e) => {
                        const s = e.target.value.toUpperCase();
                        if (s === 'M' || s === 'H' || s === '') handleCellChange(index, 'sexo', s);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 14, 'sexo')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 14 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Solo se acepta H o M"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center font-bold uppercase text-[12px] leading-[20px] bg-transparent text-blue-600 dark:text-blue-400 border-none outline-none"
                    />
                  </td>

                  {/* EDAD */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono font-bold relative ${activeCell?.row === index && activeCell?.col === 15 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={15}
                      value={row.edad !== undefined ? row.edad : ''}
                      onChange={(e) => handleCellChange(index, 'edad', e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 15, 'edad')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 15 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Solo números"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* TIPO */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 16 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      maxLength={1}
                      data-row={index}
                      data-col={16}
                      value={row.tipo || ''}
                      onChange={(e) => {
                        const t = e.target.value.toUpperCase();
                        if (t === 'A' || t === 'M' || t === 'D' || t === '') handleCellChange(index, 'tipo', t);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 16, 'tipo')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 16 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="A = Años, M = Meses, D = Días"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center font-bold uppercase text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* RANGO */}
                  <td className="p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300">
                    <input
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={row.rango || ''}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 text-left text-[11px] leading-[20px] bg-transparent border-none outline-none truncate cursor-default select-none opacity-90 text-slate-700 dark:text-slate-300"
                    />
                  </td>

                  {/* COND */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 17 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      maxLength={1}
                      data-row={index}
                      data-col={17}
                      value={row.cond || ''}
                      onChange={(e) => {
                        const c = e.target.value.toUpperCase();
                        if (c === 'N' || c === 'S' || c === '') handleCellChange(index, 'cond', c);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 17, 'cond')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 17 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="N = Nuevo, S = Seguimiento (solo N o S)"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center font-bold uppercase text-[12px] leading-[20px] bg-transparent text-emerald-600 dark:text-emerald-400 border-none outline-none"
                    />
                  </td>

                  {/* COD COL */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 18 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={18}
                      value={row.cod_col || ''}
                      onChange={(e) => handleCellChange(index, 'cod_col', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 18, 'cod_col')}
                      onDoubleClick={() => {
                        setBuscadorType('colonias');
                        setBuscadorContext({ rowIdx: index, field: 'cod_col', colIndex: 18 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 18 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar colonia"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* COLONIA */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 19 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={19}
                      value={row.colonia || ''}
                      onChange={(e) => handleCellChange(index, 'colonia', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 19, 'colonia')}
                      onDoubleClick={() => {
                        setBuscadorType('colonias');
                        setBuscadorContext({ rowIdx: index, field: 'colonia', colIndex: 19 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 19 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar colonia"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 uppercase text-[12px] leading-[20px] bg-transparent border-none outline-none truncate text-[var(--text-primary)]"
                    />
                  </td>

                  {/* DIAGNOSTICO 1 */}
                  {/* COD 1 */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 20 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={20}
                      value={row.cod_1 || ''}
                      onChange={(e) => handleCellChange(index, 'cod_1', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 20, 'cod_1')}
                      onDoubleClick={() => {
                        setBuscadorType('diagnosticos');
                        setBuscadorContext({ rowIdx: index, field: 'cod_1', slotNum: 1, colIndex: 20 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 20 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar CIE-10 (Diag 1)"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase font-bold text-[12px] leading-[20px] bg-transparent text-teal-600 dark:text-teal-400 border-none outline-none"
                    />
                  </td>
                  {/* DIAGNOSTICO 1 */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 21 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={21}
                      value={row.diagnostico_1 || ''}
                      onChange={(e) => handleCellChange(index, 'diagnostico_1', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 21, 'diagnostico_1')}
                      onDoubleClick={() => {
                        setBuscadorType('diagnosticos');
                        setBuscadorContext({ rowIdx: index, field: 'diagnostico_1', slotNum: 1, colIndex: 21 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 21 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar patología 1"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 uppercase text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none truncate"
                    />
                  </td>
                  {/* COND 1 */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 22 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      maxLength={1}
                      data-row={index}
                      data-col={22}
                      value={row.cond_1 || ''}
                      onChange={(e) => {
                        const c = e.target.value.toUpperCase();
                        if (c === 'N' || c === 'S' || c === '') handleCellChange(index, 'cond_1', c);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 22, 'cond_1')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 22 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Solo se acepta N o S"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center font-bold uppercase text-[12px] leading-[20px] bg-transparent text-emerald-600 dark:text-emerald-400 border-none outline-none"
                    />
                  </td>

                  {/* SG (después de COND 1) */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === 23 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={23}
                      value={row.sg || ''}
                      onChange={(e) => handleCellChange(index, 'sg', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 23, 'sg')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 23 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* Diagnósticos 2 a 7 Celdas */}
                  {[2, 3, 4, 5, 6, 7].map((num) => {
                    const colBase = 24 + (num - 2) * 3;
                    return (
                      <React.Fragment key={num}>
                        <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono relative ${activeCell?.row === index && activeCell?.col === colBase ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                          }`}>
                          <input
                            type="text"
                            data-row={index}
                            data-col={colBase}
                            value={row[`cod_${num}`] || ''}
                            onChange={(e) => handleCellChange(index, `cod_${num}`, e.target.value.toUpperCase())}
                            onKeyDown={(e) => handleCellKeyDown(e, index, colBase, `cod_${num}`)}
                            onDoubleClick={() => {
                              setBuscadorType('diagnosticos');
                              setBuscadorContext({ rowIdx: index, field: `cod_${num}`, slotNum: num, colIndex: colBase });
                            }}
                            onFocus={() => {
                              setSelectedRowIndex(index);
                              setActiveCell({ row: index, col: colBase });
                            }}
                            onClick={(e) => (e.target as HTMLInputElement).select()}
                            title={`Doble clic para buscar CIE-10 (Diag ${num})`}
                            autoComplete="off"
                            spellCheck={false}
                            style={{ cursor: 'cell' }}
                            className="w-full h-[20px] px-1 text-center uppercase font-bold text-[12px] leading-[20px] bg-transparent text-teal-600 dark:text-teal-400 border-none outline-none"
                          />
                        </td>
                        <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === colBase + 1 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                          }`}>
                          <input
                            type="text"
                            data-row={index}
                            data-col={colBase + 1}
                            value={row[`diagnostico_${num}`] || ''}
                            onChange={(e) => handleCellChange(index, `diagnostico_${num}`, e.target.value.toUpperCase())}
                            onKeyDown={(e) => handleCellKeyDown(e, index, colBase + 1, `diagnostico_${num}`)}
                            onDoubleClick={() => {
                              setBuscadorType('diagnosticos');
                              setBuscadorContext({ rowIdx: index, field: `diagnostico_${num}`, slotNum: num, colIndex: colBase + 1 });
                            }}
                            onFocus={() => {
                              setSelectedRowIndex(index);
                              setActiveCell({ row: index, col: colBase + 1 });
                            }}
                            onClick={(e) => (e.target as HTMLInputElement).select()}
                            title={`Doble clic para buscar patología ${num}`}
                            autoComplete="off"
                            spellCheck={false}
                            style={{ cursor: 'cell' }}
                            className="w-full h-[20px] px-1.5 uppercase text-[12px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none truncate"
                          />
                        </td>
                        <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === colBase + 2 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                          }`}>
                          <input
                            type="text"
                            maxLength={1}
                            data-row={index}
                            data-col={colBase + 2}
                            value={row[`cond_${num}`] || ''}
                            onChange={(e) => {
                              const c = e.target.value.toUpperCase();
                              if (c === 'N' || c === 'S' || c === '') handleCellChange(index, `cond_${num}`, c);
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, index, colBase + 2, `cond_${num}`)}
                            onFocus={() => {
                              setSelectedRowIndex(index);
                              setActiveCell({ row: index, col: colBase + 2 });
                            }}
                            onClick={(e) => (e.target as HTMLInputElement).select()}
                            title="Solo se acepta N o S"
                            autoComplete="off"
                            spellCheck={false}
                            style={{ cursor: 'cell' }}
                            className="w-full h-[20px] px-1 text-center font-bold uppercase text-[12px] leading-[20px] bg-transparent text-emerald-600 dark:text-emerald-400 border-none outline-none"
                          />
                        </td>
                      </React.Fragment>
                    );
                  })}

                  {/* COLUMNAS AL FINAL ("VAN DE ULTIMO") */}
                  {/* REFERIDO A */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 42 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={42}
                      value={row.referido_a || ''}
                      onChange={(e) => handleCellChange(index, 'referido_a', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 42, 'referido_a')}
                      onDoubleClick={() => {
                        setBuscadorType('referencias');
                        setBuscadorContext({ rowIdx: index, field: 'referido_a', colIndex: 42 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 42 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar referencia"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 uppercase text-[12px] leading-[20px] bg-transparent border-none outline-none truncate text-[var(--text-primary)]"
                    />
                  </td>

                  {/* REFERIDO DE */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 relative ${activeCell?.row === index && activeCell?.col === 43 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={43}
                      value={row.referido_de || ''}
                      onChange={(e) => handleCellChange(index, 'referido_de', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 43, 'referido_de')}
                      onDoubleClick={() => {
                        setBuscadorType('referencias');
                        setBuscadorContext({ rowIdx: index, field: 'referido_de', colIndex: 43 });
                      }}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 43 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      title="Doble clic para buscar referencia"
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1.5 uppercase text-[12px] leading-[20px] bg-transparent border-none outline-none truncate text-[var(--text-primary)]"
                    />
                  </td>

                  {/* POBLACION GENERAL (Adaptada al ancho del texto: 170px) */}
                  <td className="p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-bold text-[10px] h-[20px] leading-[20px] whitespace-nowrap overflow-hidden">
                    {row.pg_emb ? (
                      <span
                        className={`inline-block px-2 py-0 rounded-[2px] leading-[18px] text-[10px] font-bold ${row.pg_emb === 'EMBARAZADA'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'text-slate-600 dark:text-slate-300'
                          }`}
                      >
                        {row.pg_emb}
                      </span>
                    ) : null}
                  </td>

                  {/* JORNADA */}
                  <td className={`p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center relative ${activeCell?.row === index && activeCell?.col === 44 ? 'z-20 outline outline-2 outline-blue-600 -outline-offset-1' : ''
                    }`}>
                    <input
                      type="text"
                      data-row={index}
                      data-col={44}
                      value={row.jornada || ''}
                      onChange={(e) => handleCellChange(index, 'jornada', e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleCellKeyDown(e, index, 44, 'jornada')}
                      onFocus={() => {
                        setSelectedRowIndex(index);
                        setActiveCell({ row: index, col: 44 });
                      }}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      autoComplete="off"
                      spellCheck={false}
                      style={{ cursor: 'cell' }}
                      className="w-full h-[20px] px-1 text-center uppercase text-[10px] leading-[20px] bg-transparent text-[var(--text-primary)] border-none outline-none"
                    />
                  </td>

                  {/* SM */}
                  <td className="p-0 border-r border-b border-[#e2e8f0] dark:border-slate-800 text-center font-mono font-bold text-purple-600 dark:text-purple-400 text-[11px] h-[20px] leading-[20px]">
                    {row.sm || ''}
                  </td>

                  {/* Acciones por Fila (NO ESTÁTICA) */}
                  <td
                    style={{ width: '58px', minWidth: '58px', maxWidth: '58px' }}
                    className="p-0 text-center bg-white dark:bg-slate-900 border-l border-b border-[#cbd5e1] dark:border-slate-800"
                  >
                    <div className="flex items-center justify-center gap-1 h-[20px] px-1">
                      {/* Botón Diagnósticos Extras 8 a 20 */}
                      <button
                        type="button"
                        onClick={() => setModalExtraRowIndex(index)}
                        title="Diagnósticos adicionales (8 a 20)"
                        className={`relative p-0.5 rounded-[2px] border transition-colors ${extraCount > 0
                            ? 'bg-cyan-600 text-white border-cyan-600'
                            : 'border-slate-300 dark:border-slate-700 text-slate-500 hover:text-cyan-600 hover:border-cyan-500'
                          }`}
                      >
                        <Stethoscope className="w-3 h-3" />
                        {extraCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-500 text-slate-900 rounded-full text-[8px] font-bold flex items-center justify-center leading-none">
                            {extraCount}
                          </span>
                        )}
                      </button>

                      {/* Botón Eliminar Fila */}
                      <button
                        type="button"
                        onClick={() => handleEliminarFila(index)}
                        title="Eliminar fila"
                        className="p-0.5 rounded-[2px] border border-transparent text-red-500 hover:text-red-700 hover:border-red-500/40 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Action Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-[var(--border-color)] bg-[var(--bg-surface)] shrink-0 overflow-x-auto gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* + Agregar Fila */}
          <button
            type="button"
            onClick={handleAgregarFila}
            className="px-3 py-1.5 text-xs font-bold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar Fila
          </button>

          {!isEditMode && (
            <>
              {/* Ingresar Datos */}
              <button
                type="button"
                onClick={() => setIsModalMasivoOpen(true)}
                className="px-3 py-1.5 text-xs font-bold rounded-[3px] bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center gap-1 shadow-sm transition-all"
              >
                <Layers className="w-3.5 h-3.5" /> Ingresar Datos
              </button>

              {/* Importar Excel */}
              <button
                type="button"
                onClick={() => setIsModalExcelOpen(true)}
                className="px-3 py-1.5 text-xs font-bold rounded-[3px] bg-cyan-600 hover:bg-cyan-700 text-white flex items-center gap-1 shadow-sm transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Importar Excel
              </button>

              {/* Limpiar Tabla */}
              <button
                type="button"
                onClick={handleLimpiarTabla}
                className="px-3 py-1.5 text-xs font-bold rounded-[3px] bg-red-600 hover:bg-red-700 text-white flex items-center gap-1 shadow-sm transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" /> Limpiar Tabla
              </button>
            </>
          )}

          {/* Guardar / Datos Guardados */}
          <button
            type="button"
            onClick={() => handleGuardarDatos(false)}
            disabled={saving || isSaved}
            className={`px-4 py-1.5 text-xs font-bold rounded-[3px] text-white flex items-center gap-1 shadow-sm transition-all ${isSaved
                ? 'bg-emerald-600 cursor-default'
                : 'bg-blue-600 hover:bg-blue-700'
              }`}
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {isSaved ? (isEditMode ? 'Cambios Guardados' : 'Datos Guardados') : saving ? 'Guardando...' : (isEditMode ? 'Guardar Ediciones' : 'Guardar')}
          </button>
        </div>

        {/* Catalog Modals & Badges */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Médicos */}
          <button
            type="button"
            onClick={() => openBuscador('medicos')}
            className="px-2 py-1 text-xs font-medium rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] flex items-center gap-1"
            title="Buscar Médico (Alt+M)"
          >
            <UserCheck className="w-3.5 h-3.5 text-blue-500" />
            <span>Médicos</span>
          </button>

          {/* Diagnósticos */}
          <button
            type="button"
            onClick={() => openBuscador('diagnosticos')}
            className="px-2 py-1 text-xs font-medium rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] flex items-center gap-1"
            title="Buscar Diagnóstico (Alt+D)"
          >
            <Stethoscope className="w-3.5 h-3.5 text-emerald-500" />
            <span>Diagnósticos</span>
          </button>

          {/* Colonias */}
          <button
            type="button"
            onClick={() => openBuscador('colonias')}
            className="px-2 py-1 text-xs font-medium rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] flex items-center gap-1"
            title="Buscar Colonia (Alt+C)"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-500" />
            <span>Colonias</span>
          </button>

          {/* Referencias */}
          <button
            type="button"
            onClick={() => openBuscador('referencias')}
            className="px-2 py-1 text-xs font-medium rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] flex items-center gap-1"
            title="Buscar Referencia (Alt+R)"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-purple-500" />
            <span>Referencias</span>
          </button>

          {/* Condicionamientos */}
          <Link
            href="/diagnosticos/condicionamientos"
            target="_blank"
            className="px-2.5 py-1 text-xs font-bold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm"
            title="Configurar validaciones de diagnósticos (Condicionamientos)"
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Condicionamientos
          </Link>
        </div>
      </div>

      {/* Modal Buscadores (Alt+M, Alt+D, Alt+C, Alt+R) */}
      <ModalBuscadores
        type={buscadorType}
        onClose={() => {
          const row = buscadorContext?.rowIdx ?? activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
          const col = buscadorContext?.colIndex ?? resolveColIndexByField(buscadorContext?.field, buscadorContext?.slotNum) ?? activeCell?.col ?? 3;
          setBuscadorType(null);
          setBuscadorContext(null);
          setTimeout(() => {
            focusCell(row, col);
          }, 60);
        }}
        medicosList={medicosList}
        diagnosticosList={diagnosticosList}
        coloniasList={coloniasList}
        referenciasList={referenciasList}
        onSelectMedico={(m) => {
          const row = buscadorContext?.rowIdx ?? activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
          const col = buscadorContext?.colIndex ?? (buscadorContext?.field === 'medico' ? 4 : 3);
          handleCellChange(row, 'cm', m.COD_MED);
          handleCellChange(row, 'medico', m.NOM_MED);
          handleCellChange(row, 'prof', m.ESPECIALIDAD);
          handleCellChange(row, 'jornada', m.JORNADA || 'MATUTINA');
          setTimeout(() => {
            focusCell(row, col);
          }, 60);
        }}
        onSelectDiagnostico={(d) => {
          if (buscadorContext?.slotNum !== undefined && modalExtraRowIndex !== null) {
            // Callback handled in extra slots
            return;
          }
          const row = buscadorContext?.rowIdx ?? activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
          const f = buscadorContext?.field || 'cod_1';
          const col = buscadorContext?.colIndex ?? resolveColIndexByField(f, buscadorContext?.slotNum);
          handleCellChange(row, f, d.codigo);
          setTimeout(() => {
            focusCell(row, col);
          }, 60);
        }}
        onSelectColonia={(c) => {
          const row = buscadorContext?.rowIdx ?? activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
          const col = buscadorContext?.colIndex ?? (buscadorContext?.field === 'colonia' ? 19 : 18);
          handleCellChange(row, 'cod_col', c.COD_COL);
          handleCellChange(row, 'colonia', c.COLONIA);
          setTimeout(() => {
            focusCell(row, col);
          }, 60);
        }}
        onSelectReferencia={(r) => {
          const row = buscadorContext?.rowIdx ?? activeCell?.row ?? (selectedRowIndex >= 0 ? selectedRowIndex : 0);
          const f = buscadorContext?.field || 'referido_a';
          const col = buscadorContext?.colIndex ?? (f === 'referido_de' ? 43 : 42);
          handleCellChange(row, f, r);
          setTimeout(() => {
            focusCell(row, col);
          }, 60);
        }}
      />

      {/* Modal Diagnósticos Extra (Slots 8 a 20) */}
      <ModalDiagnosticosExtra
        isOpen={modalExtraRowIndex !== null}
        onClose={() => setModalExtraRowIndex(null)}
        rowIndex={modalExtraRowIndex ?? 0}
        row={modalExtraRowIndex !== null ? rows[modalExtraRowIndex] : null}
        diagnosticosList={diagnosticosList}
        onSave={(slots) => {
          if (modalExtraRowIndex !== null) {
            setRows((prev) => {
              const next = [...prev];
              const row = { ...next[modalExtraRowIndex] };
              slots.forEach((s) => {
                row[`cod_${s.num}`] = s.cod;
                row[`diagnostico_${s.num}`] = s.diagnostico;
                row[`cond_${s.num}`] = s.cond;
              });
              calcularPgEmbYSm(row, diagnosticosList);
              next[modalExtraRowIndex] = row;
              return next;
            });
            setIsSaved(false);
          }
        }}
        onOpenSearchForSlot={(slotNum) => {
          setBuscadorType('diagnosticos');
          setBuscadorContext({ rowIdx: modalExtraRowIndex ?? undefined, slotNum });
        }}
      />

      {/* Modal Ingreso Masivo */}
      <ModalIngresoMasivo
        isOpen={isModalMasivoOpen}
        onClose={() => setIsModalMasivoOpen(false)}
        onApply={handleApplyMasivo}
        medicosList={medicosList}
        coloniasList={coloniasList}
        diagnosticosList={diagnosticosList}
        referenciasList={referenciasList}
        onOpenBuscador={(type, cb) => {
          setBuscadorType(type);
          setBuscadorContext(null);
        }}
      />

      {/* Modal Importar Excel */}
      <ModalImportarExcel
        isOpen={isModalExcelOpen}
        onClose={() => setIsModalExcelOpen(false)}
        onImportComplete={(importedRows) => {
          setRows(importedRows);
          setIsSaved(false);
        }}
        medicosList={medicosList}
        coloniasList={coloniasList}
        diagnosticosList={diagnosticosList}
      />

      {/* Modal Observaciones de Validación */}
      <ModalObservacionesValidacion
        isOpen={isModalObsOpen}
        observaciones={observacionesValidacion}
        onClose={() => setIsModalObsOpen(false)}
        onConfirmForceSave={() => handleGuardarDatos(true)}
        onFocusCell={(rowIndex, field) => {
          setSelectedRowIndex(rowIndex);
        }}
        onClearFieldError={(rowIndex, field) => {
          handleCellChange(rowIndex, field, '');
        }}
      />

      {/* Selector de Fecha Emergente Anclado a la Casilla */}
      <CellDatePickerPopover
        isOpen={!!datePopoverState}
        anchorRect={datePopoverState?.anchorRect || null}
        initialDate={datePopoverState?.initialDate || ''}
        onSelectDate={(formatted) => {
          if (datePopoverState) {
            handleCellChange(datePopoverState.rowIndex, datePopoverState.field, formatted);
          }
          setDatePopoverState(null);
        }}
        onClear={() => {
          if (datePopoverState) {
            handleCellChange(datePopoverState.rowIndex, datePopoverState.field, '');
          }
          setDatePopoverState(null);
        }}
        onClose={() => setDatePopoverState(null)}
      />

      {/* Notificación Flotante (Toast de Búsqueda y Alertas de Validación) */}
      {toastNotification && (
        <div className={`fixed top-5 right-5 z-[9999] flex items-center gap-2.5 px-4 py-2.5 rounded-[6px] shadow-2xl border text-xs font-semibold animate-in slide-in-from-top-3 duration-200 ${toastNotification.type === 'error'
            ? 'bg-rose-950/95 border-rose-500 text-rose-200'
            : toastNotification.type === 'info'
              ? 'bg-blue-950/95 border-blue-500 text-blue-200'
              : 'bg-slate-900 border-slate-700 text-white'
          }`}>
          {toastNotification.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastNotification.message}</span>
        </div>
      )}
    </div>
  );
}
