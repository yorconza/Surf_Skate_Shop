// src/js/adminAuth.js
import { logout, requireAdmin } from "../services/authService.js";
import { startAdminNotifications } from "./adminNotifications.js";

// Oculta la pantalla hasta confirmar que es administrador.
document.documentElement.style.visibility = "hidden";
requireAdmin().then((ok) => {
  if (!ok) return;
  document.documentElement.style.visibility = "";
  startAdminNotifications();
});

document.getElementById("btn-admin-logout")?.addEventListener("click", async () => {
  await logout();
  window.location.href = "./login.html";
});