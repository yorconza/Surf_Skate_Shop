// src/services/authService.js
import { getCurrentUser, setCurrentUser } from "../js/navbar.js";

const ADMIN_DOMAIN = "@admin.com";

export function login(
  email,
  password,
  { redirectAdmin = "./crud-boards.html", redirectClient = "../pages/profile.html" } = {}
) {
  const cleanEmail = String(email ?? "").trim().toLowerCase();

  if (!cleanEmail) throw new Error("Ingresa tu correo.");
  if (!cleanEmail.includes("@")) throw new Error("Ingresa un correo válido.");
  if (!String(password ?? "").trim()) throw new Error("Ingresa una contraseña.");

  const isAdmin = cleanEmail.endsWith(ADMIN_DOMAIN);
  const user = {
    id: isAdmin ? "admin-001" : `user-${cleanEmail.split("@")[0]}`,
    name: isAdmin ? "Administrador" : cleanEmail.split("@")[0],
    email: cleanEmail,
    role: isAdmin ? "admin" : "client",
  };

  setCurrentUser(user);
  window.location.replace(isAdmin ? redirectAdmin : redirectClient);
  return user;
}

export function logout() {
  setCurrentUser(null);
}

export function isAdmin() {
  return getCurrentUser()?.role === "admin";
}

/**
 * Cierra el paso a las pantallas de admin si no hay sesión de administrador.
 * Manda al perfil del cliente (pages/profile.html) por defecto.
 * No llames a esta función desde profile.html o se produce un bucle.
 */
export function requireAdmin(redirect = "../pages/profile.html") {
  if (isAdmin()) return true;
  window.location.replace(redirect);
  return false;
}
