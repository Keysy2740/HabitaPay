import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatCurrencyPEN,
  formatDateES,
  formatPeriodLabel,
  getPeriodKey,
} from '../src/domain/formatters.js';
import {
  calculateMonthlySummary,
  calculateRoomStatus,
  getEffectiveDueDate,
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
