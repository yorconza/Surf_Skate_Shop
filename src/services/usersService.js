// src/services/usersService.js
// CRUD de usuarios sobre Firestore (colección "users", id = UID de Firebase Auth).
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp,
} from "firebase/firestore";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { db, firebaseConfig } from "../config/firebase.js";
import { getCurrentUser } from "../js/navbar.js";

const USERS = "users";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLES = ["cliente", "admin"];

const isAdminSession = () => getCurrentUser()?.role === "admin";

function fromDoc(snap) {
  const { createdAt, ...data } = snap.data();
  return { id: snap.id, ...data };
}

async function readUsers() {
  const snap = await getDocs(collection(db, USERS));
  return snap.docs.map(fromDoc);
}

function activeAdmins(list) {
  return list.filter((user) => user.role === "admin" && user.active !== false);
}

/** App secundaria: permite al admin crear cuentas sin cerrar su propia sesión. */
function secondaryAuth() {
  const app = getApps().find((item) => item.name === "secondary")
    ?? initializeApp(firebaseConfig, "secondary");
  return getAuth(app);
}

export function validateUser(data = {}, list = [], id = null) {
  const errors = [];
  const email = String(data.email ?? "").trim().toLowerCase();

  if (!String(data.name ?? "").trim()) errors.push("El nombre es obligatorio.");
  if (!email) {
    errors.push("El correo es obligatorio.");
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.push("El correo no tiene un formato válido.");
  } else if (list.some((user) => String(user.email).toLowerCase() === email && user.id !== id)) {
    errors.push(`El correo "${email}" ya está registrado.`);
  }
  if (!ROLES.includes(data.role)) errors.push("El rol debe ser cliente o admin.");
  return errors;
}

export async function listUsers({ q = "", role = "" } = {}) {
  const text = String(q || "").trim().toLowerCase();
  return (await readUsers()).filter((user) => {
    const matchesText =
      !text ||
      String(user.name).toLowerCase().includes(text) ||
      String(user.email).toLowerCase().includes(text);
    return matchesText && (!role || user.role === role);
  });
}

export async function getUserById(id) {
  const snap = await getDoc(doc(db, USERS, id));
  return snap.exists() ? fromDoc(snap) : null;
}

/** Crea (solo admin) o actualiza un usuario. Para crear, `data.password` es obligatorio. */
export async function saveUser(data, id = null) {
  const admin = isAdminSession();
  const list = admin ? await readUsers() : [];
  const errors = validateUser(data, list, id);
  if (errors.length) throw new Error(errors.join(" "));

  const payload = {
    name: String(data.name).trim(),
    email: String(data.email).trim().toLowerCase(),
    role: data.role,
    phone: String(data.phone ?? "").trim(),
    address: String(data.address ?? "").trim(),
    city: String(data.city ?? "").trim(),
    active: data.active !== false,
  };
  if (data.photoURL !== undefined) payload.photoURL = String(data.photoURL ?? "");

  if (id) {
    const current = list.find((user) => user.id === id);
    if (current) {
      const wasAdmin = current.role === "admin" && current.active !== false;
      const willBeAdmin = payload.role === "admin" && payload.active;
      if (wasAdmin && !willBeAdmin && activeAdmins(list).length === 1) {
        throw new Error("Debe quedar al menos un administrador activo.");
      }
    }
    await updateDoc(doc(db, USERS, id), payload);
    return getUserById(id);
  }

  if (!admin) throw new Error("Solo un administrador puede crear cuentas.");
  const password = String(data.password ?? "");
  if (password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");

  const auth2 = secondaryAuth();
  let uid;
  try {
    const cred = await createUserWithEmailAndPassword(auth2, payload.email, password);
    uid = cred.user.uid;
    await signOut(auth2);
  } catch (error) {
    if (error.code === "auth/email-already-in-use") {
      throw new Error(`El correo "${payload.email}" ya está registrado.`);
    }
    throw error;
  }

  await setDoc(doc(db, USERS, uid), {
    ...payload,
    photoURL: payload.photoURL ?? "",
    createdAt: serverTimestamp(),
  });
  return { id: uid, ...payload };
}

/** Borra el perfil de Firestore. La cuenta de Auth sigue existiendo (ver nota). */
export async function deleteUser(id) {
  const list = await readUsers();
  const user = list.find((item) => item.id === id);
  if (!user) throw new Error("El usuario no existe.");

  if (user.role === "admin" && user.active !== false && activeAdmins(list).length === 1) {
    throw new Error("No se puede eliminar el único administrador.");
  }
  await deleteDoc(doc(db, USERS, id));
}