const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const numberFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function pad2(value) {
  return String(value).padStart(2, '0');
}

/**
 * Extrae año, mes (1-12) y día desde una fecha Date o cadena ISO ("YYYY-MM-DD" / "YYYY-MM").
 */
export function parseCalendarParts(input = new Date()) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
    };
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    const fullMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (fullMatch) {
      return {
        year: Number(fullMatch[1]),
        month: Number(fullMatch[2]),
        day: Number(fullMatch[3]),
      };
    }

    const periodMatch = /^(\d{4})-(\d{2})$/.exec(trimmed);
    if (periodMatch) {
      return {
        year: Number(periodMatch[1]),
        month: Number(periodMatch[2]),
        day: 1,
      };
    }
  }

  return null;
}

/**
 * Formatea un monto numérico en Soles peruanos: "S/ 450.00".
 */
export function formatCurrencyPEN(amount) {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return `S/ ${numberFormatter.format(safeValue)}`;
}

/**
 * Obtiene la clave de periodo mensual "YYYY-MM" a partir de una fecha.
 */
export function getPeriodKey(date = new Date()) {
  const parts = parseCalendarParts(date);
  if (!parts) return '';
  return `${parts.year}-${pad2(parts.month)}`;
}

/**
 * Obtiene la fecha local en formato ISO "YYYY-MM-DD".
 */
export function getTodayISO(date = new Date()) {
  const parts = parseCalendarParts(date);
  if (!parts) return '';
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

/**
 * Formatea un periodo ("YYYY-MM") o fecha como "Diciembre 2026".
 */
export function formatPeriodLabel(periodOrDate = new Date()) {
  const parts = parseCalendarParts(periodOrDate);
  if (!parts || parts.month < 1 || parts.month > 12) return '—';
  return `${MESES_ES[parts.month - 1]} ${parts.year}`;
}

/**
 * Formatea una fecha ISO o Date en formato peruano "dd/mm/aaaa".
 */
export function formatDateES(dateOrIso) {
  const parts = parseCalendarParts(dateOrIso);
  if (!parts) return '—';
  return `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`;
}
