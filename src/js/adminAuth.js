// src/js/adminAuth.js
// Protege las pantallas de administración y conecta el botón "Salir" del navbar.

import { logout, requireAdmin } from "../services/authService.js";

requireAdmin();

document.getElementById("btn-admin-logout")?.addEventListener("click", () => {
  logout();
  window.location.href = "./login.html";
});
