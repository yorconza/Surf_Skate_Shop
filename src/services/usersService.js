// src/services/usersService.js
// CRUD de clientes y administradores.
// Reglas: correo único y válido, rol permitido y siempre debe quedar al menos
// un administrador activo.

import { users as seedUsers } from "../data/mockData.js";
import { readCollection, writeCollection } from "./storageService.js";

const USERS_KEY = "surfskate_users";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLES = ["cliente", "admin"];

function readUsers() {
  return readCollection(USERS_KEY, seedUsers);
}

function writeUsers(list) {
  writeCollection(USERS_KEY, list);
}

function nextId(list) {
  const max = list.reduce(
    (highest, user) => Math.max(highest, Number(String(user.id).split("-")[1]) || 0),
    0
  );
  return `user-${String(max + 1).padStart(3, "0")}`;
}

function activeAdmins(list) {
  return list.filter((user) => user.role === "admin" && user.active !== false);
}

/**
 * @param {any} data
 * @param {Array} list
 * @param {string|null} id
 * @returns {string[]}
 */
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

/**
 * @param {{ q?: string, role?: string }} filters
 * @returns {Promise<Array>}
 */
export async function listUsers({ q = "", role = "" } = {}) {
  const text = String(q || "").trim().toLowerCase();

  return readUsers()
    .filter((user) => {
      const matchesText =
        !text ||
        String(user.name).toLowerCase().includes(text) ||
        String(user.email).toLowerCase().includes(text);
      const matchesRole = !role || user.role === role;
      return matchesText && matchesRole;
    })
    .map((user) => ({ ...user }));
}

/** @param {string} id */
export async function getUserById(id) {
  const user = readUsers().find((item) => item.id === id);
  return user ? { ...user } : null;
}

/**
 * Crea o actualiza un usuario.
 * @param {any} data
 * @param {string|null} id
 */
export async function saveUser(data, id = null) {
  const list = readUsers();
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

  if (id) {
    const index = list.findIndex((user) => user.id === id);
    if (index === -1) throw new Error("El usuario no existe.");

    const wasAdmin = list[index].role === "admin" && list[index].active !== false;
    const willBeAdmin = payload.role === "admin" && payload.active !== false;
    if (wasAdmin && !willBeAdmin && activeAdmins(list).length === 1) {
      throw new Error("Debe quedar al menos un administrador activo.");
    }

    list[index] = { ...list[index], ...payload };
    writeUsers(list);
    return { ...list[index] };
  }

  const user = { id: nextId(list), ...payload };
  list.push(user);
  writeUsers(list);
  return { ...user };
}

/** @param {string} id */
export async function deleteUser(id) {
  const list = readUsers();
  const user = list.find((item) => item.id === id);
  if (!user) throw new Error("El usuario no existe.");

  if (user.role === "admin" && user.active !== false && activeAdmins(list).length === 1) {
    throw new Error("No se puede eliminar el único administrador.");
  }

  writeUsers(list.filter((item) => item.id !== id));
}
