import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../config/firebase.js";

const SESSION_KEY = "surfskate_session";

export function getCurrentUser() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

function getBasePrefix() {
  return window.location.pathname.includes("/pages/") ? ".." : ".";
}

export function renderNavbar() {
  const container = document.getElementById("navbar-container");
  if (!container) return;

  const prefix = getBasePrefix();
  const user = getCurrentUser();

  const adminLinks =
    user?.role === "admin"
      ? `
        <a href="${prefix}/pages/crud-boards.html">CRUD Tablas</a>
        <a href="${prefix}/pages/crud-apparel.html">CRUD Ropa/Calzado</a>
        <a href="${prefix}/pages/crud-brands.html">CRUD Marcas</a>
        <a href="${prefix}/pages/crud-users.html">Clientes</a>
        <a href="${prefix}/pages/reports.html">Reportes</a>
      `
      : "";

  const authLinks = user
    ? `
      <a href="${prefix}/pages/profile.html">${user.name || "Perfil"}</a>
      <button type="button" id="btn-logout">Salir</button>
    `
    : `
      <a href="${prefix}/pages/login.html">Iniciar sesión</a>
      <a href="${prefix}/pages/register.html">Registrarse</a>
    `;

  container.innerHTML = `
    <nav class="navbar">
      <div class="nav-links">
        <a href="${prefix}/index.html"><strong>Surf &amp; Skate Shop</strong></a>
        <a href="${prefix}/pages/cart.html">Carrito</a>
        ${adminLinks}
        <a href="${prefix}/pages/about.html">Acerca de</a>
      </div>
      <div class="nav-links">
        ${authLinks}
      </div>
    </nav>
  `;

  const logoutBtn = document.getElementById("btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await signOut(auth);
      setCurrentUser(null);
      window.location.href = `${prefix}/index.html`;
    });
  }
}

if (typeof document !== "undefined") renderNavbar();

// ---------------- Sesión: sincronización e inactividad ----------------
const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutos (para probar, pon 60 * 1000)
const ACTIVITY_KEY = "surfskate_last_activity";

function markActivity() {
  try {
    localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
  } catch {
    // almacenamiento no disponible: se ignora
  }
}

function lastActivity() {
  return Number(localStorage.getItem(ACTIVITY_KEY)) || 0;
}

async function logoutIfIdle() {
  if (!auth.currentUser) return;
  const last = lastActivity();
  if (last && Date.now() - last > IDLE_LIMIT_MS) {
    await signOut(auth);
    setCurrentUser(null);
    window.location.replace(`${getBasePrefix()}/pages/login.html`);
  }
}

// Si Firebase cierra la sesión (token vencido, otra pestaña, logout), limpia lo local.
onAuthStateChanged(auth, (fbUser) => {
  if (!fbUser) {
    localStorage.removeItem(ACTIVITY_KEY);
    if (getCurrentUser()) {
      setCurrentUser(null);
      renderNavbar();
    }
  }
});

if (typeof window !== "undefined") {
  // Al cargar la página: primero revisa si pasó demasiado tiempo, luego marca actividad.
  auth.authStateReady().then(async () => {
    await logoutIfIdle();
    if (auth.currentUser) markActivity();
  });

  // Actividad del usuario (se registra como máximo cada 15 segundos).
  let lastMark = 0;
  ["click", "keydown", "scroll", "touchstart", "mousemove"].forEach((eventName) => {
    window.addEventListener(
      eventName,
      () => {
        const now = Date.now();
        if (now - lastMark < 15000) return;
        lastMark = now;
        if (auth.currentUser) markActivity();
      },
      { passive: true }
    );
  });

  // Revisión periódica, por si la pestaña quedó abierta sin tocarla.
  setInterval(logoutIfIdle, 30000);
}