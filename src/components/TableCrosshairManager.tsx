'use client';

import { useEffect } from 'react';
import { useGlobalConfig } from '@/context/GlobalConfigContext';

/**
 * TableCrosshairManager
 * High-performance 0ms instantaneous event delegation on tables with .table-crosshair
 * Tracks active elements via direct memory references (O(1)) with zero DOM querySelectorAll lag.
 */
export default function TableCrosshairManager() {
  const { config } = useGlobalConfig();

  // Floating instant tooltip for truncated cells (hover or click/focus)
  useEffect(() => {
    let tooltipEl = document.getElementById('cis-table-cell-tooltip') as HTMLDivElement | null;
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.id = 'cis-table-cell-tooltip';
      tooltipEl.setAttribute('role', 'tooltip');
      tooltipEl.style.position = 'fixed';
      tooltipEl.style.zIndex = '99999';
      tooltipEl.style.pointerEvents = 'none';
      tooltipEl.style.maxWidth = '420px';
      tooltipEl.style.padding = '8px 12px';
      tooltipEl.style.borderRadius = '10px';
      tooltipEl.style.fontSize = '12.5px';
      tooltipEl.style.lineHeight = '1.4';
      tooltipEl.style.wordBreak = 'break-word';
      tooltipEl.style.boxShadow = '0 14px 32px rgba(2, 6, 23, 0.35)';
      tooltipEl.style.transition = 'opacity 100ms ease, transform 100ms ease';
      tooltipEl.style.opacity = '0';
      tooltipEl.style.display = 'none';
      document.body.appendChild(tooltipEl);
    }

    let pinnedByClickTd: HTMLTableCellElement | null = null;
    let activeHoverTd: HTMLTableCellElement | null = null;

    const applyThemeColors = () => {
      if (!tooltipEl) return;
      const isDark =
        document.documentElement.getAttribute('data-theme') === 'dark' ||
        document.documentElement.classList.contains('dark');
      if (isDark) {
        tooltipEl.style.backgroundColor = '#0f172a';
        tooltipEl.style.color = '#f8fafc';
        tooltipEl.style.border = '1px solid rgba(96, 165, 250, 0.45)';
      } else {
        tooltipEl.style.backgroundColor = '#1e293b';
        tooltipEl.style.color = '#ffffff';
        tooltipEl.style.border = '1px solid rgba(148, 163, 184, 0.35)';
      }
    };

    const hideTooltip = () => {
      if (!tooltipEl) return;
      tooltipEl.style.opacity = '0';
      tooltipEl.style.display = 'none';
      activeHoverTd = null;
    };

    const extractCellInfo = (td: HTMLTableCellElement): { label: string; text: string; isTruncated: boolean } | null => {
      if (td.classList.contains('sticky-col-actions')) return null;

      const explicitEl = (td.hasAttribute('data-full-text')
        ? td
        : td.querySelector('[data-full-text]')) as HTMLElement | null;
      const inputEl = td.querySelector('input:not([type="checkbox"]):not([type="hidden"])') as HTMLInputElement | null;
      const truncateEl = (td.querySelector('.truncate') || explicitEl || inputEl || td) as HTMLElement;

      const fullText = (
        explicitEl?.getAttribute('data-full-text') ||
        (inputEl ? inputEl.value : '') ||
        truncateEl.textContent ||
        td.textContent ||
        ''
      ).trim();

      if (!fullText) return null;

      const widthEl = inputEl || truncateEl;
      const approxClipped =
        Boolean(explicitEl) &&
        widthEl.clientWidth > 0 &&
        fullText.length * 6.5 > widthEl.clientWidth - 8;

      const isTruncated =
        widthEl.scrollWidth > widthEl.clientWidth + 1 ||
        td.scrollWidth > td.clientWidth + 1 ||
        truncateEl.scrollWidth > truncateEl.clientWidth + 1 ||
        approxClipped;

      if (!isTruncated) return null;

      const table = td.closest('table');
      let label = '';
      if (table && table.tHead && table.tHead.rows.length > 0) {
        const th = table.tHead.rows[0].cells[td.cellIndex];
        if (th) {
          label = (th.getAttribute('data-col-label') || th.textContent || '').trim();
        }
      }

      return { label, text: fullText, isTruncated };
    };

    const showForTd = (td: HTMLTableCellElement) => {
      if (!tooltipEl) return;
      const info = extractCellInfo(td);
      if (!info) {
        if (pinnedByClickTd !== td) hideTooltip();
        return;
      }

      applyThemeColors();
      tooltipEl.replaceChildren();

      if (info.label) {
        const cap = document.createElement('div');
        cap.style.fontSize = '10px';
        cap.style.fontWeight = '800';
        cap.style.letterSpacing = '0.06em';
        cap.style.textTransform = 'uppercase';
        cap.style.color = '#93c5fd';
        cap.style.marginBottom = '2px';
        cap.textContent = info.label;
        tooltipEl.appendChild(cap);
      }

      const val = document.createElement('div');
      val.style.fontWeight = '600';
      val.textContent = info.text;
      tooltipEl.appendChild(val);

      tooltipEl.style.display = 'block';
      tooltipEl.style.opacity = '1';

      const tdRect = td.getBoundingClientRect();
      const tipRect = tooltipEl.getBoundingClientRect();
      const margin = 10;

      let left = tdRect.left + Math.max(0, (tdRect.width - tipRect.width) / 2);
      if (left + tipRect.width > window.innerWidth - margin) {
        left = window.innerWidth - tipRect.width - margin;
      }
      if (left < margin) left = margin;

      let top = tdRect.top - tipRect.height - 8;
      if (top < margin) {
        top = tdRect.bottom + 8;
      }
      if (top + tipRect.height > window.innerHeight - margin) {
        top = Math.max(margin, window.innerHeight - tipRect.height - margin);
      }

      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    };

    const handleTipMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const td = target?.closest('table.table-crosshair td, table.cis-table td') as HTMLTableCellElement | null;
      if (!td) return;
      activeHoverTd = td;
      showForTd(td);
    };

    const handleTipMouseOut = (e: MouseEvent) => {
      if (!activeHoverTd) return;
      const related = e.relatedTarget as HTMLElement | null;
      if (related && activeHoverTd.contains(related)) return;
      if (pinnedByClickTd && pinnedByClickTd === activeHoverTd) return;
      hideTooltip();
    };

    const handleTipClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const td = target?.closest('table.table-crosshair td, table.cis-table td') as HTMLTableCellElement | null;
      if (!td) {
        pinnedByClickTd = null;
        hideTooltip();
        return;
      }
      const info = extractCellInfo(td);
      if (info) {
        pinnedByClickTd = td;
        showForTd(td);
      } else {
        pinnedByClickTd = null;
        hideTooltip();
      }
    };

    const handleTipFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      const td = target?.closest('table.table-crosshair td, table.cis-table td') as HTMLTableCellElement | null;
      if (!td) return;
      if (extractCellInfo(td)) {
        pinnedByClickTd = td;
        showForTd(td);
      }
    };

    const handleTipFocusOut = () => {
      pinnedByClickTd = null;
      if (!activeHoverTd) hideTooltip();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        pinnedByClickTd = null;
        hideTooltip();
      }
    };

    const handleScroll = () => {
      if (pinnedByClickTd) {
        showForTd(pinnedByClickTd);
      } else if (activeHoverTd) {
        showForTd(activeHoverTd);
      }
    };

    document.addEventListener('mouseover', handleTipMouseOver, { passive: true });
    document.addEventListener('mouseout', handleTipMouseOut, { passive: true });
    document.addEventListener('click', handleTipClick, { passive: true });
    document.addEventListener('focusin', handleTipFocusIn, { passive: true });
    document.addEventListener('focusout', handleTipFocusOut, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mouseover', handleTipMouseOver);
      document.removeEventListener('mouseout', handleTipMouseOut);
      document.removeEventListener('click', handleTipClick);
      document.removeEventListener('focusin', handleTipFocusIn);
      document.removeEventListener('focusout', handleTipFocusOut);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      hideTooltip();
    };
  }, []);

  useEffect(() => {
    if (!config.tableCrosshairEnabled) return;

    let activeTable: HTMLTableElement | null = null;
    let currentColIdx = -1;
    let currentTr: HTMLTableRowElement | null = null;
    let currentTd: HTMLTableCellElement | null = null;
    let activeColCells: HTMLTableCellElement[] = [];

    const clearHighlights = () => {
      if (currentTr) {
        currentTr.classList.remove('hover-row');
        currentTr = null;
      }
      if (currentTd) {
        currentTd.classList.remove('hover-cell');
        currentTd = null;
      }
      for (let i = 0; i < activeColCells.length; i++) {
        activeColCells[i].classList.remove('hover-col');
      }
      activeColCells = [];
      currentColIdx = -1;
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const td = target.closest('td');
      if (!td) return;

      const table = td.closest('table.table-crosshair') as HTMLTableElement;
      if (!table) return;

      activeTable = table;
      const tr = td.parentElement as HTMLTableRowElement;
      if (!tr) return;

      const colIdx = td.cellIndex;

      const isStickyAction = td.classList.contains('sticky-col-actions') || td.classList.contains('sticky');

      // 1. Instant Cell Highlight (Excluding sticky action buttons)
      if (!isStickyAction) {
        if (currentTd !== td) {
          if (currentTd) currentTd.classList.remove('hover-cell');
          td.classList.add('hover-cell');
          currentTd = td;
        }
      } else if (currentTd) {
        currentTd.classList.remove('hover-cell');
        currentTd = null;
      }

      // 2. Instant Row Highlight (O(1))
      if (currentTr !== tr) {
        if (currentTr) currentTr.classList.remove('hover-row');
        tr.classList.add('hover-row');
        currentTr = tr;
      }

      // 3. Instant Column Highlight (Cached array instead of querySelectorAll)
      if (isStickyAction) {
        for (let i = 0; i < activeColCells.length; i++) {
          activeColCells[i].classList.remove('hover-col');
        }
        activeColCells = [];
        currentColIdx = -1;
      } else if (colIdx !== currentColIdx) {
        for (let i = 0; i < activeColCells.length; i++) {
          activeColCells[i].classList.remove('hover-col');
        }
        activeColCells = [];
        currentColIdx = colIdx;

        const rows = table.rows;
        const totalRows = rows.length;
        for (let i = 0; i < totalRows; i++) {
          const c = rows[i].cells[colIdx];
          if (c && !c.classList.contains('sticky-col-first') && !c.classList.contains('sticky-frozen-left') && !c.classList.contains('sticky-col-actions') && !c.classList.contains('sticky')) {
            c.classList.add('hover-col');
            activeColCells.push(c);
          }
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const related = e.relatedTarget as HTMLElement;
      if (!related || !activeTable || !activeTable.contains(related)) {
        clearHighlights();
        activeTable = null;
      }
    };

    document.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseout', handleMouseOut, { passive: true });

    return () => {
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      clearHighlights();
    };
  }, [config.tableCrosshairEnabled]);

  return null;
}
