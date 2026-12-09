import test from 'node:test';
import assert from 'node:assert/strict';

import {
  mapFirebaseErrorToSpanish,
  normalizePaymentId,
  normalizePaymentPayload,
  normalizeRoomPayload,
} from '../src/services/serviceHelpers.js';

test('mapFirebaseErrorToSpanish traduce errores conocidos al español', () => {
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/invalid-credential' }),
    'Correo o contraseña incorrectos.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/popup-closed-by-user' }),
    'Cerraste la ventana de Google antes de completar el inicio de sesión.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/popup-blocked' }),
    'Tu navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes e intenta de nuevo.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({
      code: 'auth/account-exists-with-different-credential',
    }),
    'Ya existe una cuenta registrada con este correo usando otro método de acceso.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/cancelled-popup-request' }),
    'Se canceló la solicitud de acceso con Google. Intenta nuevamente.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/operation-not-allowed' }),
    'El inicio de sesión con Google aún no está habilitado en Firebase.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'auth/unauthorized-domain' }),
    'Este dominio no está autorizado para iniciar sesión con Google en Firebase.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'permission-denied' }),
    'No tienes permisos para acceder o modificar esta información.'
  );
  assert.equal(
    mapFirebaseErrorToSpanish({ code: 'unknown' }, 'Error por defecto'),
    'Error por defecto'
  );
});

test('normalizeRoomPayload valida habitación ocupada y libre', () => {
  const ocupada = normalizeRoomPayload({
    label: '  Habitación 101 ',
    isOccupied: true,
    tenantName: ' Carlos Ruiz ',
    tenantPhone: '987654321',
    monthlyRent: '450',
    dueDay: '10',
    startDate: '2026-12-01',
  });

  assert.equal(ocupada.label, 'Habitación 101');
  assert.equal(ocupada.isOccupied, true);
  assert.equal(ocupada.monthlyRent, 450);
  assert.equal(ocupada.dueDay, 10);

  const libre = normalizeRoomPayload({
    label: 'Habitación 104',
    isOccupied: false,
    monthlyRent: '',
  });

  assert.equal(libre.isOccupied, false);
  assert.equal(libre.tenantName, null);
  assert.equal(libre.monthlyRent, 0);

  assert.throws(
    () =>
      normalizeRoomPayload({
        label: '105',
        isOccupied: true,
        tenantName: 'Ana',
        tenantPhone: '123',
        monthlyRent: 400,
        dueDay: 10,
        startDate: '2026-12-01',
      }),
    /teléfono válido/
  );
});

test('normalizePaymentPayload valida monto, método y periodo', () => {
  const pago = normalizePaymentPayload({
    roomId: 'r1',
    roomLabel: 'Habitación 101',
    tenantName: 'Carlos Ruiz',
    period: '2026-12',
    amount: '450',
    paidAt: '2026-12-07',
    method: 'Yape/Plin',
    note: ' Pago puntual ',
  });

  assert.equal(pago.amount, 450);
  assert.equal(pago.method, 'Yape/Plin');
  assert.equal(pago.note, 'Pago puntual');

  assert.throws(
    () =>
      normalizePaymentPayload({
        roomId: 'r1',
        period: '2026-12',
        amount: 0,
        paidAt: '2026-12-07',
        method: 'Efectivo',
      }),
    /mayor a S\/ 0\.00/
  );
});

test('normalizePaymentId valida identificador antes de eliminar pago', () => {
  assert.equal(normalizePaymentId('  pay_123  '), 'pay_123');
  assert.throws(() => normalizePaymentId(''), /No se especificó el pago a eliminar/);
  assert.throws(() => normalizePaymentId(null), /No se especificó el pago a eliminar/);
});
