// src/services/authService.js
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../config/firebase.js";
import { getCurrentUser, setCurrentUser } from "../js/navbar.js";
import { markWelcomePending } from "./notificationService.js";

const googleProvider = new GoogleAuthProvider();

const DEFAULT_REDIRECTS = {
  redirectAdmin: "./crud-boards.html",
  redirectClient: "../pages/profile.html",
};

const AUTH_ERRORS = {
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/user-not-found": "Correo o contraseña incorrectos.",
  "auth/wrong-password": "Correo o contraseña incorrectos.",
  "auth/email-already-in-use": "Ese correo ya está registrado.",
  "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  "auth/invalid-email": "El correo no es válido.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
  "auth/popup-closed-by-user": "Cerraste la ventana de Google antes de terminar.",
  "auth/network-request-failed": "Sin conexión. Revisa tu internet.",
};

function friendly(error) {
  return new Error(AUTH_ERRORS[error?.code] ?? error?.message ?? "Ocurrió un error.");
}

function toSession(uid, data) {
  return {
    id: uid,
    name: data.name,
    email: data.email,
    role: data.role,
    photoURL: data.photoURL ?? "",
  };
}

/** Lee el perfil de Firestore. Devuelve null si no existe. Bloquea cuentas inactivas. */
async function loadSession(fbUser) {
  const snap = await getDoc(doc(db, "users", fbUser.uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (data.active === false) {
    await signOut(auth);
    setCurrentUser(null);
    throw new Error("Tu cuenta está inactiva. Contacta al administrador.");
  }
  return toSession(fbUser.uid, data);
}

/** Lee el perfil o lo crea como "cliente" (primer ingreso, ej. con Google). */
async function ensureProfile(fbUser, extra = {}) {
  const existing = await loadSession(fbUser);
  if (existing) return existing;

  const data = {
    name: extra.name || fbUser.displayName || fbUser.email.split("@")[0],
    email: fbUser.email.toLowerCase(),
    role: "cliente",
    phone: extra.phone || "",
    address: extra.address || "",
    city: extra.city || "",
    photoURL: fbUser.photoURL || "",
    active: true,
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, "users", fbUser.uid), data);
  return toSession(fbUser.uid, data);
}

function finish(session, redirects) {
  markWelcomePending();
  setCurrentUser(session);
  const { redirectAdmin, redirectClient } = { ...DEFAULT_REDIRECTS, ...redirects };
  window.location.replace(session.role === "admin" ? redirectAdmin : redirectClient);
  return session;
}

export async function register({ name, email, password, address, phone, city }, redirects = {}) {
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  if (!String(name ?? "").trim()) throw new Error("Ingresa tu nombre.");
  if (!cleanEmail.includes("@")) throw new Error("Ingresa un correo válido.");
  if (String(password ?? "").length < 6) {
    throw new Error("La contraseña debe tener al menos 6 caracteres.");
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: name.trim() });
    const session = await ensureProfile(cred.user, {
      name: name.trim(),
      address: address?.trim(),
      phone: phone?.trim(),
      city: city?.trim(),
    });
    return session;;
  } catch (error) {
    throw friendly(error);
  }
}

export async function login(email, password, redirects = {}) {
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  if (!cleanEmail) throw new Error("Ingresa tu correo.");
  if (!cleanEmail.includes("@")) throw new Error("Ingresa un correo válido.");
  if (!String(password ?? "").trim()) throw new Error("Ingresa una contraseña.");

  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const session = await ensureProfile(cred.user);
    return finish(session, redirects);
  } catch (error) {
    throw friendly(error);
  }
}

/** Sirve para iniciar sesión y para registrarse con Google. */
export async function loginWithGoogle(redirects = {}) {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const session = await ensureProfile(cred.user);
    return finish(session, redirects);
  } catch (error) {
    throw friendly(error);
  }
}

export async function resetPassword(email) {
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  if (!cleanEmail.includes("@")) throw new Error("Escribe tu correo arriba primero.");
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (error) {
    throw friendly(error);
  }
}

export async function logout() {
  await signOut(auth);
  setCurrentUser(null);
}

export function isAdmin() {
  return getCurrentUser()?.role === "admin";
}

/** Espera a Firebase, confirma el perfil en Firestore y refresca la sesión local. */
export async function requireAuth(redirect = "./login.html") {
  await auth.authStateReady();
  const fbUser = auth.currentUser;

  if (!fbUser) {
    setCurrentUser(null);
    window.location.replace(redirect);
    return false;
  }

  try {
    const session = await loadSession(fbUser);
    if (!session) throw new Error("Perfil inexistente");
    setCurrentUser(session);
    return true;
  } catch {
    await signOut(auth);
    setCurrentUser(null);
    window.location.replace(redirect);
    return false;
  }
}

/** Solo administradores. Los clientes van a su perfil. */
export async function requireAdmin(redirect = "../pages/profile.html") {
  if (!(await requireAuth())) return false;
  if (isAdmin()) return true;
  window.location.replace(redirect);
  return false;
}