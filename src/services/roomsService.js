import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';
import { requireUid } from './authService.js';
import {
  mapFirebaseErrorToSpanish,
  normalizeRoomPayload,
} from './serviceHelpers.js';

function getUserRoomsCollection(uid) {
  return collection(db, 'users', uid, 'rooms');
}

function getUserRoomDoc(uid, roomId) {
  return doc(db, 'users', uid, 'rooms', roomId);
}

/**
 * Lista todas las habitaciones del usuario autenticado ordenadas por etiqueta.
 */
export async function listRooms() {
  try {
    const uid = requireUid();
    const snapshot = await getDocs(getUserRoomsCollection(uid));
    const rooms = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }));

    rooms.sort((a, b) =>
      String(a.label || '').localeCompare(String(b.label || ''), 'es', {
        numeric: true,
        sensitivity: 'base',
      })
    );
    return rooms;
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(
        error,
        'No se pudieron cargar las habitaciones.'
      )
    );
  }
}

/**
 * Obtiene una habitación específica del usuario autenticado.
 */
export async function getRoomById(roomId) {
  try {
    const uid = requireUid();
    const snapshot = await getDoc(getUserRoomDoc(uid, roomId));
    if (!snapshot.exists()) return null;
    return { id: snapshot.id, ...snapshot.data() };
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo cargar la habitación.')
    );
  }
}

/**
 * Crea una nueva habitación/contrato bajo users/{uid}/rooms.
 */
export async function createRoom(roomInput) {
  const payload = normalizeRoomPayload(roomInput);
  try {
    const uid = requireUid();
    const docRef = await addDoc(getUserRoomsCollection(uid), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, ...payload };
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo guardar la habitación.')
    );
  }
}

/**
 * Actualiza una habitación/contrato existente bajo users/{uid}/rooms/{roomId}.
 */
export async function updateRoom(roomId, roomInput) {
  if (!roomId) {
    throw new Error('No se especificó la habitación a actualizar.');
  }
  const payload = normalizeRoomPayload(roomInput);
  try {
    const uid = requireUid();
    await updateDoc(getUserRoomDoc(uid, roomId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { id: roomId, ...payload };
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo actualizar la habitación.')
    );
  }
}

/**
 * Elimina una habitación bajo users/{uid}/rooms/{roomId}.
 */
export async function deleteRoom(roomId) {
  if (!roomId) {
    throw new Error('No se especificó la habitación a eliminar.');
  }
  try {
    const uid = requireUid();
    await deleteDoc(getUserRoomDoc(uid, roomId));
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo eliminar la habitación.')
    );
  }
}
