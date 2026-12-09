import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase.js';
import { mapFirebaseErrorToSpanish } from './serviceHelpers.js';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Retorna el uid del usuario autenticado o lanza un error si no hay sesión activa.
 */
export function requireUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Debes iniciar sesión para realizar esta operación.');
  }
  return uid;
}

export function getCurrentUser() {
  return auth.currentUser;
}

export function subscribeToAuthChanges(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Registra un nuevo arrendador con correo/contraseña y crea su documento base users/{uid}.
 */
export async function registerUser(email, password) {
  try {
    const cleanEmail = String(email ?? '').trim();
    const credential = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );
    const { user } = credential;

    await setDoc(
      doc(db, 'users', user.uid),
      {
        email: user.email || cleanEmail,
        role: 'admin',
        authProvider: 'password',
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );

    return user;
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo crear la cuenta.')
    );
  }
}

/**
 * Inicia sesión con Google para el rol administrador y sincroniza su perfil base users/{uid}.
 */
export async function loginWithGoogle() {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    const { user } = credential;

    await setDoc(
      doc(db, 'users', user.uid),
      {
        email: user.email || null,
        displayName: user.displayName || null,
        role: 'admin',
        authProvider: 'google',
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );

    return user;
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(
        error,
        'No se pudo iniciar sesión con Google.'
      )
    );
  }
}

/**
 * Inicia sesión con correo y contraseña.
 */
export async function loginUser(email, password) {
  try {
    const cleanEmail = String(email ?? '').trim();
    const credential = await signInWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );
    return credential.user;
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo iniciar sesión.')
    );
  }
}

/**
 * Cierra la sesión actual del arrendador.
 */
export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(
      mapFirebaseErrorToSpanish(error, 'No se pudo cerrar la sesión.')
    );
  }
}
