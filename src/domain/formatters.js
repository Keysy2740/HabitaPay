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

const NON_NAME_EMAIL_PREFIXES = new Set([
  'admin',
  'administrador',
  'administracion',
  'contacto',
  'demo',
  'habitapay',
  'info',
  'invitado',
  'mail',
  'no-reply',
  'noreply',
  'prueba',
  'root',
  'soporte',
  'support',
  'system',
  'test',
  'user',
  'usuario',
  'ventas',
]);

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

function capitalizeFirstName(raw) {
  const cleaned = String(raw ?? '').trim();
  if (!cleaned) return '';
  return (
    cleaned.charAt(0).toLocaleUpperCase('es-PE') +
    cleaned.slice(1).toLocaleLowerCase('es-PE')
  );
}

function extractNameFromDisplayName(displayName) {
  const trimmed = String(displayName ?? '').trim();
  if (!trimmed) return '';
  const firstToken = trimmed.split(/[\s._+\-]+/).find(Boolean) || '';
  const match = /^([\p{L}]{2,})$/u.exec(firstToken);
  return match ? capitalizeFirstName(match[1]) : '';
}

function extractNameFromEmail(email) {
  const trimmed = String(email ?? '').trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '';

  const localPart = trimmed.slice(0, atIndex).trim();
  if (!localPart) return '';

  if (NON_NAME_EMAIL_PREFIXES.has(localPart.toLocaleLowerCase('es-PE'))) {
    return '';
  }

  const firstToken = localPart.split(/[._+\-\s]+/).find(Boolean) || '';
  const match = /^([\p{L}]{2,})\d*$/u.exec(firstToken);
  if (!match) return '';

  const candidate = match[1];
  if (NON_NAME_EMAIL_PREFIXES.has(candidate.toLocaleLowerCase('es-PE'))) {
    return '';
  }

  return capitalizeFirstName(candidate);
}

/**
 * Extrae el primer nombre claro del usuario autenticado (perfil o correo).
 */
export function extractFirstName(user) {
  if (!user || typeof user !== 'object') return '';

  const fromProfile = extractNameFromDisplayName(user.displayName);
  if (fromProfile) return fromProfile;

  if (Array.isArray(user.providerData)) {
    for (const provider of user.providerData) {
      const fromProvider = extractNameFromDisplayName(provider?.displayName);
      if (fromProvider) return fromProvider;
    }
  }

  return extractNameFromEmail(user.email);
}

/**
 * Construye el saludo de cabecera: "Hola, [Nombre]" o "Hola" si no es claro.
 */
export function formatUserGreeting(user) {
  const firstName = extractFirstName(user);
  return firstName ? `Hola, ${firstName}` : 'Hola';
}

/**
 * Construye la lista ordenada (más reciente primero) de periodos mensuales ("YYYY-MM"),
 * cubriendo un rango amplio de meses pasados y próximos, el inicio del contrato y pagos previos.
 */
export function buildPeriodOptions(
  referenceDate = new Date(),
  existingPeriods = [],
  startDate = null
) {
  const parts = parseCalendarParts(referenceDate) || parseCalendarParts(new Date());
  const keys = new Set();

  for (let offset = -12; offset <= 12; offset += 1) {
    const d = new Date(parts.year, parts.month - 1 + offset, 1);
    keys.add(getPeriodKey(d));
  }

  const startParts = parseCalendarParts(startDate);
  if (startParts) {
    const startKey = `${startParts.year}-${pad2(startParts.month)}`;
    keys.add(startKey);

    const monthDiff =
      (parts.year - startParts.year) * 12 + (parts.month - startParts.month);
    if (monthDiff > 12 && monthDiff <= 60) {
      for (let i = 0; i <= monthDiff; i += 1) {
        const d = new Date(startParts.year, startParts.month - 1 + i, 1);
        keys.add(getPeriodKey(d));
      }
    }
  }

  if (Array.isArray(existingPeriods)) {
    for (const item of existingPeriods) {
      const candidate = typeof item === 'string' ? item.trim() : '';
      if (/^\d{4}-\d{2}$/.test(candidate)) {
        keys.add(candidate);
      }
    }
  }

  return [...keys]
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({ key, label: formatPeriodLabel(key) }));
}

/**
 * Sugiere el siguiente periodo ("YYYY-MM") sin pago registrado a partir del periodo base
 * (o del periodo recién cobrado), evitando mostrar avisos duplicados innecesarios.
 */
export function suggestNextUnpaidPeriod(
  periodOptions = [],
  payments = [],
  referenceDate = new Date(),
  anchorPeriod = null
) {
  const currentPeriod = getPeriodKey(referenceDate);
  const basePeriod =
    typeof anchorPeriod === 'string' && /^\d{4}-\d{2}$/.test(anchorPeriod.trim())
      ? anchorPeriod.trim()
      : currentPeriod;

  const paidPeriods = new Set(
    Array.isArray(payments)
      ? payments
          .map((payment) => String(payment?.period ?? '').trim())
          .filter((period) => /^\d{4}-\d{2}$/.test(period))
      : []
  );

  const sortedAsc = [...periodOptions]
    .map((opt) => (typeof opt === 'string' ? opt : opt?.key))
    .filter((key) => typeof key === 'string' && /^\d{4}-\d{2}$/.test(key))
    .sort((a, b) => a.localeCompare(b));

  const nextForward = sortedAsc.find(
    (key) => key >= basePeriod && !paidPeriods.has(key)
  );
  if (nextForward) return nextForward;

  const anyUnpaid = sortedAsc.find((key) => !paidPeriods.has(key));
  if (anyUnpaid) return anyUnpaid;

  return basePeriod || sortedAsc[0] || currentPeriod;
}

/**
 * Normaliza un teléfono para enlaces wa.me (asume código de país +51 en celulares peruanos de 9 dígitos).
 */
export function normalizeWhatsAppPhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (/^9\d{8}$/.test(digits)) return `51${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return '';
}

/**
 * Genera el boucher/comprobante limpio en español para copiar o compartir por WhatsApp.
 */
export function buildPaymentReceiptText(payment = {}, room = null) {
  const tenantName =
    String(payment.tenantName || room?.tenantName || 'Inquilino').trim() ||
    'Inquilino';
  const roomLabel =
    String(payment.roomLabel || room?.label || 'Habitación').trim() ||
    'Habitación';
  const periodLabel = formatPeriodLabel(payment.period);
  const amountLabel = formatCurrencyPEN(payment.amount);
  const dateLabel = formatDateES(payment.paidAt);
  const method = String(payment.method ?? '').trim();
  const note = String(payment.note ?? '').trim();

  const lines = [
    'Comprobante de Pago — HabitaPay',
    `Inquilino: ${tenantName}`,
    `Habitación: ${roomLabel}`,
    `Periodo: ${periodLabel}`,
    `Monto: ${amountLabel}`,
    `Fecha: ${dateLabel}`,
  ];

  if (method) lines.push(`Método: ${method}`);
  if (note) lines.push(`Nota: ${note}`);

  return lines.join('\n');
}

/**
 * Construye el enlace oficial https://wa.me/... con el texto del boucher codificado.
 */
export function buildWhatsAppShareUrl(message, phone = '') {
  const normalizedPhone = normalizeWhatsAppPhone(phone);
  const encodedText = encodeURIComponent(String(message ?? ''));
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

/**
 * Genera el resumen mensual en texto limpio en español con montos en S/.
 */
export function buildMonthlyReportText(report = {}) {
  const periodLabel = formatPeriodLabel(report.period || new Date());
  const counts = report.counts || {};

  return [
    'Resumen Mensual — HabitaPay',
    `Periodo: ${periodLabel}`,
    `Total cobrado: ${formatCurrencyPEN(report.totalCobrado)}`,
    `Total pendiente: ${formatCurrencyPEN(report.totalPendiente)}`,
    `Habitaciones ocupadas: ${report.ocupadas ?? 0} | Libres: ${report.libres ?? 0}`,
    `Estados: ${counts.alDia ?? 0} al día, ${counts.pendiente ?? 0} pendiente, ${counts.vencido ?? 0} vencido`,
    `Pagos registrados: ${report.paymentsCount ?? 0}`,
    'HabitaPay — Programación Móvil EPISeI - UTEA',
  ].join('\n');
}
