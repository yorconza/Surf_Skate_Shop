// src/js/adminNotifications.js
// Notificaciones para el administrador: bienvenida, stock bajo (una vez por
// sesión) y nuevos pedidos en tiempo real mientras tenga una página abierta.
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { getCurrentUser } from "./navbar.js";
import { getLowStockReport } from "../services/reportService.js";
import {
  enableNotifications,
  notificationsAllowed,
  notify,
  welcomeIfPending,
} from "../services/notificationService.js";

const LOW_STOCK_KEY = "surfskate_lowstock_pending";
const LOW_STOCK_LIMIT = 5;

/** Botón "Activar notificaciones" dentro del menú del admin (sin tocar los HTML). */
function addEnableButton(user) {
  if (notificationsAllowed()) return;
  if ("Notification" in window && Notification.permission === "denied") return;

  const list = document.querySelector("#navbarNav .navbar-nav");
  if (!list) return;

  list.insertAdjacentHTML(
    "afterbegin",
    `<li class="nav-item" id="admin-notif-item">
       <button type="button" class="nav-link text-uppercase small fw-semibold" id="btn-admin-notifications">
         Activar notificaciones
       </button>
     </li>`
  );

  document.getElementById("btn-admin-notifications").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    const result = await enableNotifications(user.id);
    if (result.ok) {
      document.getElementById("admin-notif-item")?.remove();
      notify("Notificaciones activadas", "Recibirás avisos de pedidos nuevos y stock bajo.", {
        tag: "admin-enabled",
      });
      lowStockAlert();
    } else {
      button.disabled = false;
      alert(result.message);
    }
  });
}

/** Aviso de stock bajo: una vez por inicio de sesión. */
async function lowStockAlert() {
  try {
    // Solo si se acaba de iniciar sesión y las notificaciones están permitidas.
    if (!sessionStorage.getItem(LOW_STOCK_KEY)) return;
    if (!notificationsAllowed()) return; // se conserva la marca para cuando las active

    sessionStorage.removeItem(LOW_STOCK_KEY);

    const rows = await getLowStockReport(LOW_STOCK_LIMIT);
    if (!rows.length) return;

    const soldOut = rows.filter((row) => row.stock === 0).length;
    const extra = soldOut ? ` (${soldOut} agotado${soldOut === 1 ? "" : "s"})` : "";
    notify(
      "Stock bajo",
      `${rows.length} producto${rows.length === 1 ? "" : "s"} con ${LOW_STOCK_LIMIT} unidades o menos${extra}.`,
      { url: "/pages/reports.html", tag: "low-stock" }
    );
  } catch (error) {
    console.warn("No se pudo revisar el stock bajo:", error);
  }
}

/** Escucha el pedido más reciente; avisa cuando aparece uno nuevo. */
function watchNewOrders() {
  let ready = false;
  let knownId = null;

  const latest = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(1));

  onSnapshot(
    latest,
    (snapshot) => {
      const doc = snapshot.docs[0];

      // La primera lectura es el estado actual: no se notifica.
      if (!ready) {
        ready = true;
        knownId = doc?.id ?? null;
        return;
      }

      if (!doc || doc.id === knownId) return;
      knownId = doc.id;

      const order = doc.data();
      const customer = order.customer?.name || "un cliente";
      notify("Nuevo pedido", `Pedido de ${customer} por $${order.total}.`, {
        url: `/pages/receipt.html?order=${encodeURIComponent(doc.id)}`,
        tag: doc.id,
      });
    },
    (error) => console.warn("No se pudo escuchar los pedidos:", error)
  );
}

export function startAdminNotifications() {
  const user = getCurrentUser();
  if (!user) return;

  welcomeIfPending(user.name);
  addEnableButton(user);
  lowStockAlert();
  watchNewOrders();
}