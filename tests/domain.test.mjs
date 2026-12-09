import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMonthlyReportText,
  buildPaymentReceiptText,
  buildPeriodOptions,
  buildWhatsAppShareUrl,
  extractFirstName,
  formatCurrencyPEN,
  formatDateES,
  formatPeriodLabel,
  formatUserGreeting,
  getPeriodKey,
  normalizeWhatsAppPhone,
  suggestNextUnpaidPeriod,
} from '../src/domain/formatters.js';
import {
  calculateMonthlySummary,
  calculatePeriodReport,
  calculateRoomStatus,
  getEffectiveDueDate,
  getReferenceDateForPeriod,
  ROOM_STATUS,
} from '../src/domain/statusCalculator.js';

test('formatters: formatea Soles (S/), periodos y fechas en español', () => {
  assert.equal(formatCurrencyPEN(450), 'S/ 450.00');
  assert.equal(formatCurrencyPEN(1850.5), 'S/ 1,850.50');
  assert.equal(formatCurrencyPEN(null), 'S/ 0.00');

  assert.equal(getPeriodKey('2026-12-07'), '2026-12');
  assert.equal(formatPeriodLabel('2026-12'), 'Diciembre 2026');
  assert.equal(formatPeriodLabel('2026-02-15'), 'Febrero 2026');
  assert.equal(formatDateES('2026-12-07'), '07/12/2026');
  assert.equal(formatDateES(''), '—');
});

test('mes corto: día de vencimiento 31 en febrero se ajusta al día 28 o 29', () => {
  const febNoBisiesto = getEffectiveDueDate(31, '2026-02-10');
  assert.equal(febNoBisiesto.iso, '2026-02-28');

  const febBisiesto = getEffectiveDueDate(31, '2024-02-10');
  assert.equal(febBisiesto.iso, '2024-02-29');

  const abril30 = getEffectiveDueDate(31, '2026-04-05');
  assert.equal(abril30.iso, '2026-04-30');
});

test('estados: Al día con pago, Pendiente con alerta 0-3 días y Vencido después del vencimiento', () => {
  const room = {
    id: 'r1',
    label: 'Habitación 101',
    isOccupied: true,
    monthlyRent: 450,
    dueDay: 10,
    startDate: '2026-01-01',
  };

  // 3 días antes del vencimiento -> Pendiente + isDueSoon + isAlert
  const tresDiasAntes = calculateRoomStatus(room, [], '2026-12-07');
  assert.equal(tresDiasAntes.status, ROOM_STATUS.PENDING);
  assert.equal(tresDiasAntes.daysUntilDue, 3);
  assert.equal(tresDiasAntes.isDueSoon, true);
  assert.equal(tresDiasAntes.isAlert, true);

  // 5 días antes -> Pendiente sin alerta próxima
  const cincoDiasAntes = calculateRoomStatus(room, [], '2026-12-05');
  assert.equal(cincoDiasAntes.status, ROOM_STATUS.PENDING);
  assert.equal(cincoDiasAntes.isDueSoon, false);
  assert.equal(cincoDiasAntes.isAlert, false);

  // Día siguiente al vencimiento sin pago -> Vencido + alerta
  const vencido = calculateRoomStatus(room, [], '2026-12-11');
  assert.equal(vencido.status, ROOM_STATUS.OVERDUE);
  assert.equal(vencido.daysUntilDue, -1);
  assert.equal(vencido.isAlert, true);

  // Con pago del periodo actual -> Al día sin alerta
  const pagos = [{ roomId: 'r1', period: '2026-12', amount: 450 }];
  const alDia = calculateRoomStatus(room, pagos, '2026-12-15');
  assert.equal(alDia.status, ROOM_STATUS.UP_TO_DATE);
  assert.equal(alDia.isAlert, false);
  assert.equal(alDia.paidInCurrentPeriod, true);
});

test('caso borde: cambio de mes reinicia evaluación sin alterar historial previo', () => {
  const room = {
    id: 'r1',
    label: 'Habitación 102',
    isOccupied: true,
    monthlyRent: 500,
    dueDay: 5,
    startDate: '2026-10-01',
  };
  const pagosNoviembre = [{ roomId: 'r1', period: '2026-11', amount: 500 }];

  const enNoviembre = calculateRoomStatus(room, pagosNoviembre, '2026-11-20');
  assert.equal(enNoviembre.status, ROOM_STATUS.UP_TO_DATE);

  const enDiciembreDia3 = calculateRoomStatus(room, pagosNoviembre, '2026-12-03');
  assert.equal(enDiciembreDia3.status, ROOM_STATUS.PENDING);

  const enDiciembreDia6 = calculateRoomStatus(room, pagosNoviembre, '2026-12-06');
  assert.equal(enDiciembreDia6.status, ROOM_STATUS.OVERDUE);
});

test('caso borde: contrato iniciado en el mes actual después del vencimiento o en mes futuro', () => {
  const roomInicioDespues = {
    id: 'r2',
    label: 'Habitación 201',
    isOccupied: true,
    monthlyRent: 600,
    dueDay: 5,
    startDate: '2026-12-20',
  };

  const primerMesParcial = calculateRoomStatus(roomInicioDespues, [], '2026-12-22');
  assert.equal(primerMesParcial.status, ROOM_STATUS.UP_TO_DATE);

  // En enero sin pago, ya aplica normalmente
  const segundoMesVencido = calculateRoomStatus(roomInicioDespues, [], '2027-01-06');
  assert.equal(segundoMesVencido.status, ROOM_STATUS.OVERDUE);

  // Contrato que inicia el próximo mes -> Al día
  const futuro = calculateRoomStatus(roomInicioDespues, [], '2026-11-28');
  assert.equal(futuro.status, ROOM_STATUS.UP_TO_DATE);
});

test('caso borde: habitación libre y resumen mensual completo', () => {
  const rooms = [
    { id: 'r1', label: '101', isOccupied: true, monthlyRent: 450, dueDay: 10, startDate: '2026-01-01' },
    { id: 'r2', label: '102', isOccupied: true, monthlyRent: 500, dueDay: 8, startDate: '2026-01-01' },
    { id: 'r3', label: '103', isOccupied: true, monthlyRent: 400, dueDay: 5, startDate: '2026-01-01' },
    { id: 'r4', label: '104', isOccupied: false, monthlyRent: 350, dueDay: null, startDate: null },
  ];

  const payments = [
    { roomId: 'r1', period: '2026-12', amount: 450 },
    { roomId: 'r1', period: '2026-11', amount: 450 }, // mes anterior no suma al cobrado de diciembre
  ];

  const summary = calculateMonthlySummary(rooms, payments, '2026-12-07');

  assert.equal(summary.totalCobrado, 450);
  assert.equal(summary.totalPendiente, 900); // r2 (Pendiente 500) + r3 (Vencido 400); r4 Libre no suma
  assert.equal(summary.ocupadas, 3);
  assert.equal(summary.libres, 1);
  assert.deepEqual(summary.counts, {
    alDia: 1,
    pendiente: 1,
    vencido: 1,
    libres: 1,
    total: 4,
  });

  // Alertas ordenadas: primero r3 (Vencido, -2 días), luego r2 (Pendiente, +1 día)
  assert.equal(summary.alertas.length, 2);
  assert.equal(summary.alertas[0].room.id, 'r3');
  assert.equal(summary.alertas[1].room.id, 'r2');
});

test('formatUserGreeting: extrae primer nombre de perfil o correo con respaldo Hola', () => {
  // Prioriza el primer nombre del perfil (displayName)
  assert.equal(
    formatUserGreeting({
      displayName: '  maría josé Pérez ',
      email: 'mperez@habitapay.pe',
    }),
    'Hola, María'
  );
  assert.equal(
    formatUserGreeting({
      displayName: 'CARLOS',
      email: 'otro@correo.pe',
    }),
    'Hola, Carlos'
  );
  assert.equal(
    formatUserGreeting({
      displayName: null,
      email: 'j.perez@gmail.com',
      providerData: [{ providerId: 'google.com', displayName: 'Óscar Núñez' }],
    }),
    'Hola, Óscar'
  );
  // Prioriza el nombre del perfil de Google incluso si el correo tiene prefijo genérico
  assert.equal(
    formatUserGreeting({
      displayName: 'Lucía Paredes',
      email: 'admin@gmail.com',
      providerData: [{ providerId: 'google.com', displayName: 'Lucía Paredes' }],
    }),
    'Hola, Lucía'
  );

  // Correo y contraseña sin displayName: toma primer segmento antes del @ capitalizado
  assert.equal(
    formatUserGreeting({ displayName: null, email: 'carlos.mendoza@habitapay.pe' }),
    'Hola, Carlos'
  );
  assert.equal(
    formatUserGreeting({ displayName: '', email: 'lucia_flores@gmail.com' }),
    'Hola, Lucia'
  );
  assert.equal(
    formatUserGreeting({ email: 'ana2026@correo.pe' }),
    'Hola, Ana'
  );

  // Si no es claro, responde exactamente "Hola"
  assert.equal(formatUserGreeting({ email: 'j.perez@correo.pe' }), 'Hola');
  assert.equal(formatUserGreeting({ email: '123456@correo.pe' }), 'Hola');
  assert.equal(formatUserGreeting({ email: 'a1b2c3@correo.pe' }), 'Hola');
  assert.equal(formatUserGreeting({ email: 'admin@habitapay.pe' }), 'Hola');
  assert.equal(formatUserGreeting({ email: 'test1@habitapay.pe' }), 'Hola');
  assert.equal(formatUserGreeting(null), 'Hola');
  assert.equal(extractFirstName({}), '');
});

test('boucher WhatsApp: genera comprobante en español y enlace https://wa.me/', () => {
  const payment = {
    id: 'p1',
    roomId: 'r1',
    roomLabel: 'Habitación 101',
    tenantName: 'Carlos Mendoza',
    period: '2026-12',
    amount: 450,
    paidAt: '2026-12-09',
    method: 'Yape/Plin',
    note: 'Pago puntual',
  };

  const receipt = buildPaymentReceiptText(payment);
  assert.match(receipt, /Comprobante de Pago — HabitaPay/);
  assert.match(receipt, /Inquilino: Carlos Mendoza/);
  assert.match(receipt, /Habitación: Habitación 101/);
  assert.match(receipt, /Periodo: Diciembre 2026/);
  assert.match(receipt, /Monto: S\/ 450\.00/);
  assert.match(receipt, /Fecha: 09\/12\/2026/);
  assert.match(receipt, /Método: Yape\/Plin/);
  assert.match(receipt, /Nota: Pago puntual/);

  assert.equal(normalizeWhatsAppPhone('987654321'), '51987654321');
  assert.equal(normalizeWhatsAppPhone('+51 987 654 321'), '51987654321');

  const urlWithPhone = buildWhatsAppShareUrl(receipt, '987654321');
  assert.ok(urlWithPhone.startsWith('https://wa.me/51987654321?text='));
  assert.ok(decodeURIComponent(urlWithPhone).includes('S/ 450.00'));

  const urlNoPhone = buildWhatsAppShareUrl(receipt, '');
  assert.ok(urlNoPhone.startsWith('https://wa.me/?text='));
});

test('reporte mensual y recálculo al eliminar pago: evalúa mes seleccionado en S/', () => {
  const rooms = [
    { id: 'r1', label: '101', isOccupied: true, monthlyRent: 450, dueDay: 10, startDate: '2026-10-01' },
    { id: 'r2', label: '102', isOccupied: true, monthlyRent: 500, dueDay: 8, startDate: '2026-12-01' },
    { id: 'r3', label: '103', isOccupied: false, monthlyRent: 350, dueDay: null, startDate: null },
  ];
  const payments = [
    { id: 'p-nov', roomId: 'r1', period: '2026-11', amount: 450 },
    { id: 'p-dic', roomId: 'r1', period: '2026-12', amount: 450 },
  ];

  // Opciones incluyen meses históricos antiguos
  const options = buildPeriodOptions('2026-12-09', ['2025-08', '2026-11']);
  assert.ok(options.some((opt) => opt.key === '2025-08'));
  assert.equal(getReferenceDateForPeriod('2026-11', '2026-12-09'), '2026-11-30');

  // En noviembre 2026: r2 aún no iniciaba contrato -> pendiente S/ 0.00, cobrado S/ 450.00
  const novReport = calculatePeriodReport(rooms, payments, '2026-11', '2026-12-09');
  assert.equal(novReport.totalCobrado, 450);
  assert.equal(novReport.totalPendiente, 0);
  assert.equal(novReport.paymentsCount, 1);

  // En diciembre 2026: r1 pagó (450), r2 está vencida (500)
  const dicReport = calculatePeriodReport(rooms, payments, '2026-12', '2026-12-09');
  assert.equal(dicReport.totalCobrado, 450);
  assert.equal(dicReport.totalPendiente, 500);
  assert.equal(dicReport.paymentsCount, 1);

  const reportText = buildMonthlyReportText(dicReport);
  assert.match(reportText, /Periodo: Diciembre 2026/);
  assert.match(reportText, /Total cobrado: S\/ 450\.00/);
  assert.match(reportText, /Total pendiente: S\/ 500\.00/);
  assert.match(reportText, /HabitaPay — Programación Móvil EPISeI - UTEA/);

  // Simular eliminación de pago de diciembre -> r1 vuelve a Pendiente y totales se recalculan al instante
  const afterDeletePayments = payments.filter((p) => p.id !== 'p-dic');
  const statusAfterDelete = calculateRoomStatus(rooms[0], afterDeletePayments, '2026-12-09');
  assert.equal(statusAfterDelete.status, ROOM_STATUS.PENDING);

  const dicReportAfterDelete = calculatePeriodReport(
    rooms,
    afterDeletePayments,
    '2026-12',
    '2026-12-09'
  );
  assert.equal(dicReportAfterDelete.totalCobrado, 0);
  assert.equal(dicReportAfterDelete.totalPendiente, 950);
  assert.equal(dicReportAfterDelete.paymentsCount, 0);
});

test('selector de periodo: rango ampliado con startDate y avance automático al siguiente mes sin pago', () => {
  // Rango base cubre 25 meses (-12 a +12) e incluye startDate y meses intermedios
  const options = buildPeriodOptions('2026-12-09', ['2024-11'], '2025-05-15');
  assert.ok(options.length >= 25);
  assert.ok(options.some((opt) => opt.key === '2025-05'));
  assert.ok(options.some((opt) => opt.key === '2025-08'));
  assert.ok(options.some((opt) => opt.key === '2027-12'));
  assert.ok(options.some((opt) => opt.key === '2024-11'));

  // Sin pago en 2026-12: sugiere 2026-12
  assert.equal(
    suggestNextUnpaidPeriod(options, [{ period: '2026-11' }], '2026-12-09'),
    '2026-12'
  );

  // Tras registrar 2026-12: avanza automáticamente a 2027-01 (sin aviso duplicado)
  assert.equal(
    suggestNextUnpaidPeriod(
      options,
      [{ period: '2026-11' }, { period: '2026-12' }],
      '2026-12-09',
      '2026-12'
    ),
    '2027-01'
  );

  // Si 2027-01 también ya está cobrado: avanza a 2027-02
  assert.equal(
    suggestNextUnpaidPeriod(
      options,
      [{ period: '2026-12' }, { period: '2027-01' }],
      '2026-12-09',
      '2027-01'
    ),
    '2027-02'
  );

  // Al registrar un mes pasado (2026-10), sugiere el siguiente mes sin pago (2026-11)
  assert.equal(
    suggestNextUnpaidPeriod(options, [{ period: '2026-10' }], '2026-12-09', '2026-10'),
    '2026-11'
  );

  // Al eliminar el pago de 2026-12 (anchor null): vuelve a sugerir 2026-12
  assert.equal(
    suggestNextUnpaidPeriod(options, [{ period: '2026-11' }], '2026-12-09', null),
    '2026-12'
  );
});
