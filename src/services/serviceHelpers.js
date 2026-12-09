const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'El correo electrónico no tiene un formato válido.',
  'auth/user-disabled': 'Esta cuenta ha sido deshabilitada.',
  'auth/user-not-found': 'No existe una cuenta registrada con ese correo.',
  'auth/wrong-password': 'La contraseña ingresada es incorrecta.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta registrada con este correo.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/too-many-requests':
    'Demasiados intentos fallidos. Espera unos minutos e intenta de nuevo.',
  'auth/network-request-failed':
    'Sin conexión a internet. Verifica tu red e intenta nuevamente.',
  'auth/popup-closed-by-user':
    'Cerraste la ventana de Google antes de completar el inicio de sesión.',
  'auth/cancelled-popup-request':
    'Se canceló la solicitud de acceso con Google. Intenta nuevamente.',
  'auth/popup-blocked':
    'Tu navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes e intenta de nuevo.',
  'auth/account-exists-with-different-credential':
    'Ya existe una cuenta registrada con este correo usando otro método de acceso.',
  'auth/operation-not-allowed':
    'El inicio de sesión con Google aún no está habilitado en Firebase.',
  'auth/unauthorized-domain':
    'Este dominio no está autorizado para iniciar sesión con Google en Firebase.',
};

const FIRESTORE_ERROR_MESSAGES = {
  'permission-denied':
    'No tienes permisos para acceder o modificar esta información.',
  unauthenticated: 'Tu sesión expiró. Inicia sesión nuevamente.',
  unavailable:
    'El servicio de datos no está disponible temporalmente. Intenta de nuevo.',
  'not-found': 'No se encontró el registro solicitado.',
};

export const ALLOWED_PAYMENT_METHODS = Object.freeze([
  'Efectivo',
  'Yape/Plin',
  'Transferencia',
]);

/**
 * Traduce códigos de error de Firebase Auth y Firestore a mensajes claros en español.
 */
export function mapFirebaseErrorToSpanish(error, fallbackMessage) {
  const code = error?.code || '';
  if (AUTH_ERROR_MESSAGES[code]) return AUTH_ERROR_MESSAGES[code];
  if (FIRESTORE_ERROR_MESSAGES[code]) return FIRESTORE_ERROR_MESSAGES[code];
  if (error?.message && !String(error.message).includes('Firebase:')) {
    return error.message;
  }
  return fallbackMessage || 'Ocurrió un error inesperado. Intenta nuevamente.';
}

/**
 * Valida y normaliza los datos de habitación y contrato antes de guardar en Firestore.
 */
export function normalizeRoomPayload(input = {}) {
  const label = String(input.label ?? '').trim();
  if (!label) {
    throw new Error('Ingresa la etiqueta de la habitación o unidad.');
  }

  const isOccupied = Boolean(input.isOccupied);
  const rawRent = input.monthlyRent;
  const parsedRent =
    rawRent === '' || rawRent === null || rawRent === undefined
      ? 0
      : Number(rawRent);

  if (!Number.isFinite(parsedRent) || parsedRent < 0) {
    throw new Error('La renta mensual debe ser un número válido en S/.');
  }

  if (!isOccupied) {
    return {
      label,
      isOccupied: false,
      tenantName: null,
      tenantPhone: null,
      monthlyRent: parsedRent,
      dueDay: null,
      startDate: null,
    };
  }

  const tenantName = String(input.tenantName ?? '').trim();
  if (!tenantName) {
    throw new Error('Ingresa el nombre del inquilino.');
  }

  const tenantPhone = String(input.tenantPhone ?? '').trim();
  if (!/^\d{6,15}$/.test(tenantPhone.replace(/[\s+-]/g, ''))) {
    throw new Error('Ingresa un teléfono válido (entre 6 y 15 dígitos).');
  }

  if (parsedRent <= 0) {
    throw new Error('La renta mensual debe ser mayor a S/ 0.00.');
  }

  const dueDay = Number(input.dueDay);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    throw new Error('El día de vencimiento mensual debe estar entre 1 y 31.');
  }

  const startDate = String(input.startDate ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    throw new Error('Selecciona una fecha de inicio de contrato válida.');
  }

  return {
    label,
    isOccupied: true,
    tenantName,
    tenantPhone,
    monthlyRent: parsedRent,
    dueDay,
    startDate,
  };
}

/**
 * Valida y normaliza un registro de pago mensual antes de enviarlo a Firestore.
 */
export function normalizePaymentPayload(input = {}) {
  const roomId = String(input.roomId ?? '').trim();
  if (!roomId) {
    throw new Error('No se identificó la habitación del pago.');
  }

  const period = String(input.period ?? '').trim();
  if (!/^\d{4}-\d{2}$/.test(period)) {
    throw new Error('El periodo del pago debe tener formato YYYY-MM.');
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('El monto del pago debe ser mayor a S/ 0.00.');
  }

  const paidAt = String(input.paidAt ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidAt)) {
    throw new Error('Ingresa una fecha de pago válida.');
  }

  const method = String(input.method ?? '').trim();
  if (!ALLOWED_PAYMENT_METHODS.includes(method)) {
    throw new Error('Selecciona un método de pago válido.');
  }

  return {
    roomId,
    roomLabel: String(input.roomLabel ?? '').trim(),
    tenantName: String(input.tenantName ?? '').trim(),
    period,
    amount,
    paidAt,
    method,
    note: String(input.note ?? '').trim(),
  };
}

/**
 * Valida y normaliza el identificador de un pago antes de eliminarlo en Firestore.
 */
export function normalizePaymentId(paymentId) {
  const cleanId = String(paymentId ?? '').trim();
  if (!cleanId) {
    throw new Error('No se especificó el pago a eliminar.');
  }
  return cleanId;
}
