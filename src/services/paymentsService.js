import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';
import { requireUid } from './authService.js';
import {
  mapFirebaseErrorToSpanish,
  normalizePaymentId,
  normalizePaymentPayload,
} from './serviceHelpers.js';

function getUserPaymentsCollection(uid) {
  return collection(db, 'users', uid, 'payments');
}

function sortPaymentsDescending(payments) {
  return [...payments].sort((a, b) => {
    const dateCompare = String(b.paidAt || '').localeCompare(
      String(a.paidAt || '')
    );
    if (dateCompare !== 0) return dateCompare;
    const aSec = a.createdAt?.seconds ?? 0;
    const bSec = b.createdAt?.seconds ?? 0;
    return bSec - aSec;
  });
}

/**
 * Lista todos los pagos registrados del usuario autenticado (ordenados del más reciente al más antiguo).
 */
export async function listUserPayments() {
  try {
    const uid = requireUid();
    const snapshot = await getDocs(getUserPaymentsCollection(uid));
    const payments = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }));
    return sortPaymentsDescending(payments);
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudieron cargar los pagos.')
    );
  }
}

/**
 * Lista el historial de pagos de una habitación específica bajo users/{uid}/payments.
 */
export async function listRoomPayments(roomId) {
  if (!roomId) return [];
  try {
    const uid = requireUid();
    const q = query(
      getUserPaymentsCollection(uid),
      where('roomId', '==', roomId)
    );
    const snapshot = await getDocs(q);
    const payments = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }));
    return sortPaymentsDescending(payments);
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(
        error,
        'No se pudo cargar el historial de pagos.'
      )
    );
  }
}

/**
 * Registra un nuevo pago mensual bajo users/{uid}/payments.
 */
export async function createPayment(paymentInput) {
  const payload = normalizePaymentPayload(paymentInput);
  try {
    const uid = requireUid();
    const docRef = await addDoc(getUserPaymentsCollection(uid), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { id: docRef.id, ...payload };
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo registrar el pago.')
    );
  }
}

/**
 * Elimina un pago específico bajo users/{uid}/payments/{paymentId}.
 */
export async function deletePayment(paymentId) {
  const cleanId = normalizePaymentId(paymentId);
  try {
    const uid = requireUid();
    await deleteDoc(doc(db, 'users', uid, 'payments', cleanId));
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo eliminar el pago.')
    );
  }
}
