export function buildColumnFilterSql(
  colFiltersRaw: string | null,
  allowedCols: Set<string>
): { clauses: string[]; params: (string | number)[] } {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (!colFiltersRaw) return { clauses, params };

  try {
    const parsed = JSON.parse(colFiltersRaw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return { clauses, params };

    for (const [colKey, rawVals] of Object.entries(parsed)) {
      if (!allowedCols.has(colKey) || !Array.isArray(rawVals) || rawVals.length === 0) {
        continue;
      }

      const values = rawVals.map((v) => String(v ?? '').trim());

      const multiColMap: Record<string, string[]> = {
        any_cod: ['cod_1', 'cod_2', 'cod_3', 'cod_4', 'cod_5', 'cod_6', 'cod_7'],
        any_diagnostico: [
          'diagnostico_1',
          'diagnostico_2',
          'diagnostico_3',
          'diagnostico_4',
          'diagnostico_5',
          'diagnostico_6',
          'diagnostico_7',
        ],
        any_cond: ['cond_1', 'cond_2', 'cond_3', 'cond_4', 'cond_5', 'cond_6', 'cond_7'],
      };

      if (multiColMap[colKey]) {
        const targetCols = multiColMap[colKey];
        const nonEmpty = values.filter((v) => v !== '');
        if (nonEmpty.length > 0) {
          const placeholders = nonEmpty.map(() => '?').join(',');
          const orParts = targetCols.map((c) => {
            params.push(...nonEmpty);
            return `TRIM(CAST(${c} AS CHAR)) IN (${placeholders})`;
          });
          clauses.push(`(${orParts.join(' OR ')})`);
        }
        continue;
      }

      if (colKey === 'num_diag') {
        const nums = values
          .map((v) => Number(v.replace(/^D/i, '')))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
        if (nums.length > 0) {
          clauses.push(`diag_index IN (${nums.map(() => '?').join(',')})`);
          params.push(...nums);
        }
        continue;
      }

      if (colKey === 'fecha' || colKey === 'fecha_nacimiento') {
        const hasEmpty = values.some((v) => v === '' || v === '-');
        const dates = values
          .filter((v) => v !== '' && v !== '-')
          .map((v) => {
            const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            return m ? `${m[3]}-${m[2]}-${m[1]}` : v.slice(0, 10);
          });

        const parts: string[] = [];
        if (dates.length > 0) {
          parts.push(`${colKey} IN (${dates.map(() => '?').join(',')})`);
          params.push(...dates);
        }
        if (hasEmpty) {
          parts.push(`(${colKey} IS NULL OR ${colKey} = '')`);
        }
        if (parts.length > 0) {
          clauses.push(`(${parts.join(' OR ')})`);
        }
        continue;
      }

      const hasEmpty = values.some((v) => v === '');
      const nonEmpty = values.filter((v) => v !== '');
      const parts: string[] = [];

      if (nonEmpty.length > 0) {
        parts.push(`TRIM(CAST(${colKey} AS CHAR)) IN (${nonEmpty.map(() => '?').join(',')})`);
        params.push(...nonEmpty);
      }
      if (hasEmpty) {
        parts.push(`(${colKey} IS NULL OR TRIM(CAST(${colKey} AS CHAR)) = '')`);
      }
      if (parts.length > 0) {
        clauses.push(`(${parts.join(' OR ')})`);
      }
    }
  } catch {
    // Ignorar JSON inválido en colFilters
  }

  return { clauses, params };
}

export function getDistinctColumnExpr(colKey: string, allowedCols: Set<string>): string | null {
  if (!allowedCols.has(colKey)) return null;
  if (colKey === 'num_diag') {
    return "CONCAT('D', COALESCE(diag_index, 1))";
  }
  if (colKey === 'fecha' || colKey === 'fecha_nacimiento') {
    return `IF(${colKey} IS NULL, '-', DATE_FORMAT(${colKey}, '%d/%m/%Y'))`;
  }
  if (colKey === 'mes') {
    return `COALESCE(UPPER(TRIM(CAST(${colKey} AS CHAR))), '')`;
  }
  return `COALESCE(TRIM(CAST(${colKey} AS CHAR)), '')`;
}

const MONTH_ORDER_MAP: Record<string, number> = {
  ENERO: 1,
  FEBRERO: 2,
  MARZO: 3,
  ABRIL: 4,
  MAYO: 5,
  JUNIO: 6,
  JULIO: 7,
  AGOSTO: 8,
  SEPTIEMBRE: 9,
  OCTUBRE: 10,
  NOVIEMBRE: 11,
  DICIEMBRE: 12,
};

export function sortMonthFilterItems<T extends { val: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const va = (a.val || '').trim().toUpperCase();
    const vb = (b.val || '').trim().toUpperCase();
    if (!va && !vb) return 0;
    if (!va) return 1;
    if (!vb) return -1;
    const oa = MONTH_ORDER_MAP[va] ?? 99;
    const ob = MONTH_ORDER_MAP[vb] ?? 99;
    if (oa !== ob) return oa - ob;
    return va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' });
  });
}

export function buildAt2rnProfSql(
  profFilter: string,
  whereConditions: string[],
  queryParams: unknown[]
): void {
  if (!profFilter || profFilter === 'TODAS') return;

  if (profFilter === 'SOLO_AT2RN') {
    whereConditions.push(`(
      UPPER(COALESCE(prof, '')) LIKE '%AUXILIAR%'
      OR UPPER(COALESCE(prof, '')) LIKE '%ENFERMER%'
      OR UPPER(COALESCE(prof, '')) LIKE '%MEDICO GENERAL%'
      OR UPPER(COALESCE(prof, '')) LIKE '%ESPECIALISTA%'
      OR UPPER(COALESCE(prof, '')) LIKE '%GINECOL%'
      OR UPPER(COALESCE(prof, '')) LIKE '%PEDIATR%'
      OR UPPER(COALESCE(prof, '')) LIKE '%PSIQUIATR%'
      OR UPPER(COALESCE(medico, '')) LIKE '%GINECOL%'
      OR UPPER(COALESCE(medico, '')) LIKE '%PEDIATR%'
      OR UPPER(COALESCE(medico, '')) LIKE '%PSIQUIAT%'
      OR UPPER(COALESCE(medico, '')) LIKE '%ESPECIALISTA%'
    )`);
    return;
  }

  whereConditions.push('prof = ?');
  queryParams.push(profFilter);
}

function normalizeFilterDate(raw: string): string {
  const s = raw.trim();
  if (!s || s === '-') return '';
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}`;
  return s.toLowerCase();
}

export function matchesClientColumnFilter(
  colKey: string,
  cellVal: unknown,
  allowed: string[]
): boolean {
  if (!allowed || allowed.length === 0) return true;
  const rawStr = cellVal !== undefined && cellVal !== null ? String(cellVal).trim() : '';

  if (colKey === 'fecha' || colKey === 'fecha_nacimiento') {
    const normCell = normalizeFilterDate(rawStr);
    return allowed.some((a) => normalizeFilterDate(String(a ?? '')) === normCell);
  }

  const lowerCell = rawStr.toLowerCase();
  return allowed.some((a) => String(a ?? '').trim().toLowerCase() === lowerCell);
}

