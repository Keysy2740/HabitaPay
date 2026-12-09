import { getPeriodKey, parseCalendarParts } from './formatters.js';

const MS_PER_DAY = 86_400_000;
export const UPCOMING_ALERT_DAYS = 3;

export const ROOM_STATUS = Object.freeze({
  UP_TO_DATE: 'Al día',
  PENDING: 'Pendiente',
  OVERDUE: 'Vencido',
  VACANT: 'Libre',
});

function pad2(value) {
  return String(value).padStart(2, '0');
}

function toUtcDayIndex(parts) {
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY);
}

/**
 * Cantidad de días que tiene un mes específico (1-12).
 */
export function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

/**
 * Calcula la fecha de vencimiento efectiva dentro del mes de referencia,
 * ajustando días mayores al último día del mes (ej. día 31 en febrero -> 28 o 29).
 */
export function getEffectiveDueDate(dueDay, referenceDate = new Date()) {
  const ref = parseCalendarParts(referenceDate);
  if (!ref) return null;

  const parsedDueDay = Number(dueDay);
  const clampedInput = Number.isFinite(parsedDueDay)
    ? Math.min(31, Math.max(1, Math.trunc(parsedDueDay)))
    : 1;

  const maxDay = getDaysInMonth(ref.year, ref.month);
  const effectiveDay = Math.min(clampedInput, maxDay);

  return {
    year: ref.year,
    month: ref.month,
    day: effectiveDay,
    iso: `${ref.year}-${pad2(ref.month)}-${pad2(effectiveDay)}`,
  };
}

/**
 * Calcula el estado de pago mensual de una habitación y sus metadatos de alerta.
 */
export function calculateRoomStatus(room, payments = [], referenceDate = new Date()) {
  const today = parseCalendarParts(referenceDate);
  const currentPeriod = getPeriodKey(referenceDate);

  if (!room || !room.isOccupied || !today) {
    return {
      status: ROOM_STATUS.VACANT,
      isOccupied: false,
      period: currentPeriod,
      dueDateISO: null,
      daysUntilDue: null,
      isDueSoon: false,
      isAlert: false,
      paidInCurrentPeriod: false,
    };
  }

  const roomPayments = Array.isArray(payments)
    ? payments.filter((payment) =>
        room.id && payment.roomId !== undefined ? payment.roomId === room.id : true
      )
    : [];

  const paidInCurrentPeriod = roomPayments.some(
    (payment) => payment.period === currentPeriod
  );

  const effectiveDue = getEffectiveDueDate(room.dueDay ?? 1, referenceDate);
  const daysUntilDue = toUtcDayIndex(effectiveDue) - toUtcDayIndex(today);

  const startParts = parseCalendarParts(room.startDate);
  let isFutureOrPartialStart = false;
  if (startParts) {
    const startsInFutureMonth =
      startParts.year > today.year ||
      (startParts.year === today.year && startParts.month > today.month);
    const startedThisMonthAfterDue =
      startParts.year === today.year &&
      startParts.month === today.month &&
      startParts.day > effectiveDue.day;

    isFutureOrPartialStart = startsInFutureMonth || startedThisMonthAfterDue;
  }

  let status;
  if (paidInCurrentPeriod || isFutureOrPartialStart) {
    status = ROOM_STATUS.UP_TO_DATE;
  } else if (daysUntilDue >= 0) {
    status = ROOM_STATUS.PENDING;
  } else {
    status = ROOM_STATUS.OVERDUE;
  }

  const isDueSoon =
    status === ROOM_STATUS.PENDING &&
    daysUntilDue >= 0 &&
    daysUntilDue <= UPCOMING_ALERT_DAYS;

  const isAlert = status === ROOM_STATUS.OVERDUE || isDueSoon;

  return {
    status,
    isOccupied: true,
    period: currentPeriod,
    dueDateISO: effectiveDue.iso,
    daysUntilDue,
    isDueSoon,
    isAlert,
    paidInCurrentPeriod,
  };
}

/**
 * Calcula métricas del mes actual en S/ y lista de alertas ordenadas por urgencia.
 */
export function calculateMonthlySummary(rooms = [], payments = [], referenceDate = new Date()) {
  const currentPeriod = getPeriodKey(referenceDate);
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const safePayments = Array.isArray(payments) ? payments : [];

  const totalCobrado = safePayments
    .filter((payment) => payment.period === currentPeriod)
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

  let totalPendiente = 0;
  let ocupadas = 0;
  let libres = 0;

  const counts = {
    alDia: 0,
    pendiente: 0,
    vencido: 0,
    libres: 0,
    total: safeRooms.length,
  };

  const alertas = [];
  const roomsWithStatus = [];

  for (const room of safeRooms) {
    const statusInfo = calculateRoomStatus(room, safePayments, referenceDate);
    roomsWithStatus.push({ room, ...statusInfo });

    if (!statusInfo.isOccupied) {
      libres += 1;
      counts.libres += 1;
      continue;
    }

    ocupadas += 1;

    if (statusInfo.status === ROOM_STATUS.UP_TO_DATE) {
      counts.alDia += 1;
    } else if (statusInfo.status === ROOM_STATUS.PENDING) {
      counts.pendiente += 1;
      totalPendiente += Number(room.monthlyRent) || 0;
    } else if (statusInfo.status === ROOM_STATUS.OVERDUE) {
      counts.vencido += 1;
      totalPendiente += Number(room.monthlyRent) || 0;
    }

    if (statusInfo.isAlert) {
      alertas.push({ room, ...statusInfo });
    }
  }

  alertas.sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  return {
    period: currentPeriod,
    totalCobrado,
    totalPendiente,
    ocupadas,
    libres,
    counts,
    alertas,
    roomsWithStatus,
  };
}

/**
 * Obtiene una fecha de referencia consistente para evaluar un periodo "YYYY-MM"
 * (hoy si es el mes actual, fin de mes si es pasado, inicio de mes si es futuro).
 */
export function getReferenceDateForPeriod(periodKey, today = new Date()) {
  const parts = parseCalendarParts(periodKey);
  const currentPeriod = getPeriodKey(today);
  if (!parts || !currentPeriod || periodKey === currentPeriod) {
    return today;
  }

  if (periodKey < currentPeriod) {
    const lastDay = getDaysInMonth(parts.year, parts.month);
    return `${parts.year}-${pad2(parts.month)}-${pad2(lastDay)}`;
  }

  return `${parts.year}-${pad2(parts.month)}-01`;
}

/**
 * Calcula el resumen/reporte mensual en S/ para un periodo específico seleccionado.
 */
export function calculatePeriodReport(
  rooms = [],
  payments = [],
  periodKey,
  today = new Date()
) {
  const targetPeriod =
    typeof periodKey === 'string' && /^\d{4}-\d{2}$/.test(periodKey.trim())
      ? periodKey.trim()
      : getPeriodKey(today);

  const refDate = getReferenceDateForPeriod(targetPeriod, today);
  const summary = calculateMonthlySummary(rooms, payments, refDate);
  const safePayments = Array.isArray(payments) ? payments : [];
  const paymentsCount = safePayments.filter(
    (payment) => payment.period === summary.period
  ).length;

  return {
    ...summary,
    paymentsCount,
  };
}
