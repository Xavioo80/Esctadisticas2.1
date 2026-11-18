'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CellDatePickerPopoverProps {
  isOpen: boolean;
  anchorRect: DOMRect | null;
  initialDate?: string; // DD/MM/YYYY or YYYY-MM-DD
  onSelectDate: (formattedDate: string) => void;
  onClear: () => void;
  onClose: () => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const WEEKDAY_NAMES = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];

export default function CellDatePickerPopover({
  isOpen,
  anchorRect,
  initialDate = '',
  onSelectDate,
  onClear,
  onClose,
}: CellDatePickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  // States initialized without calling new Date() during SSR / prerender
  const [viewDate, setViewDate] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [todayDate, setTodayDate] = useState<Date | null>(null);

  // Initialize and synchronize dates only on client inside useEffect
  useEffect(() => {
    if (isOpen) {
      const now = new Date();
      setTodayDate(now);

      let parsed: Date | null = null;
      if (initialDate) {
        if (initialDate.includes('/')) {
          const parts = initialDate.split('/');
          if (parts.length === 3) {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const y = parseInt(parts[2], 10);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
              parsed = new Date(y, m, d);
            }
          }
        } else if (initialDate.includes('-')) {
          const parts = initialDate.split('-');
          if (parts.length === 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const d = parseInt(parts[2], 10);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
              parsed = new Date(y, m, d);
            }
          }
        }
      }

      setViewDate(parsed ? new Date(parsed.getFullYear(), parsed.getMonth(), 1) : new Date(now.getFullYear(), now.getMonth(), 1));
      setSelectedDate(parsed);
    } else {
      setViewDate(null);
      setSelectedDate(null);
    }
  }, [isOpen, initialDate]);

  // Click outside listener
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, onClose]);

  // If not open or not yet initialized in client, render nothing
  if (!isOpen || !anchorRect || !viewDate) return null;

  // Calculate position right below the cell
  const popoverWidth = 270;
  const popoverHeight = 310;
  let top = anchorRect.bottom + 4;
  let left = anchorRect.left;

  // Prevent horizontal overflow
  if (left + popoverWidth > window.innerWidth - 12) {
    left = window.innerWidth - popoverWidth - 12;
  }
  if (left < 10) left = 10;

  // Prevent vertical overflow: flip above if needed
  if (top + popoverHeight > window.innerHeight - 10) {
    top = Math.max(10, anchorRect.top - popoverHeight - 4);
  }

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  // Navigation handlers
  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleMonthChange = (newMonth: number) => {
    setViewDate(new Date(currentYear, newMonth, 1));
  };

  const handleYearChange = (newYear: number) => {
    setViewDate(new Date(newYear, currentMonth, 1));
  };

  // Day calculations
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  const handleDaySelect = (day: number) => {
    const d = String(day).padStart(2, '0');
    const m = String(currentMonth + 1).padStart(2, '0');
    const y = currentYear;
    const formatted = `${d}/${m}/${y}`;
    onSelectDate(formatted);
  };

  const handleTodayClick = () => {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    const formatted = `${d}/${m}/${y}`;
    onSelectDate(formatted);
  };

  // Generate Year options (1920 to 2030)
  const years: number[] = [];
  for (let y = 2030; y >= 1920; y--) {
    years.push(y);
  }

  const isToday = (day: number) =>
    todayDate !== null &&
    todayDate.getDate() === day &&
    todayDate.getMonth() === currentMonth &&
    todayDate.getFullYear() === currentYear;

  const isSelected = (day: number) =>
    selectedDate !== null &&
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === currentMonth &&
    selectedDate.getFullYear() === currentYear;

  return (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        top: `${top}px`,
        left: `${left}px`,
        width: `${popoverWidth}px`,
        zIndex: 99999,
        animation: 'scaleInPopover 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="bg-white dark:bg-[#131d35] text-slate-800 dark:text-slate-100 rounded-md shadow-2xl border border-slate-200 dark:border-slate-700/80 p-3 select-none text-xs"
    >
      {/* Header Month / Year Selectors */}
      <div className="flex items-center justify-between gap-1 mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          title="Mes Anterior"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="flex items-center gap-1.5 flex-1 justify-center">
          {/* Month Selector */}
          <select
            value={currentMonth}
            onChange={(e) => handleMonthChange(parseInt(e.target.value, 10))}
            className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={idx} value={idx}>
                {name}
              </option>
            ))}
          </select>

          {/* Year Selector */}
          <select
            value={currentYear}
            onChange={(e) => handleYearChange(parseInt(e.target.value, 10))}
            className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          title="Mes Siguiente"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] text-slate-400 dark:text-slate-500 mb-1">
        {WEEKDAY_NAMES.map((w, idx) => (
          <span key={idx} className={idx === 0 || idx === 6 ? 'text-amber-500/80' : ''}>
            {w}
          </span>
        ))}
      </div>

      {/* Calendar Days Matrix */}
      <div className="grid grid-cols-7 gap-1 text-center font-medium text-xs mb-3">
        {/* Days from previous month */}
        {Array.from({ length: firstDayOfMonth }).map((_, idx) => {
          const prevMonthDay = daysInPrevMonth - firstDayOfMonth + idx + 1;
          return (
            <span
              key={`prev-${idx}`}
              className="py-1 text-slate-300 dark:text-slate-600 text-[11px] cursor-default"
            >
              {prevMonthDay}
            </span>
          );
        })}

        {/* Days of current month */}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const selected = isSelected(day);
          const current = isToday(day);

          return (
            <button
              key={`day-${day}`}
              type="button"
              onClick={() => handleDaySelect(day)}
              className={`py-1 rounded text-[11px] transition-all cursor-pointer font-semibold ${
                selected
                  ? 'bg-blue-600 text-white shadow-xs font-bold'
                  : current
                  ? 'border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Footer Quick Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
        <button
          type="button"
          onClick={onClear}
          className="px-2 py-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition-colors cursor-pointer"
        >
          Limpiar
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTodayClick}
            className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-300 font-semibold transition-colors cursor-pointer"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
