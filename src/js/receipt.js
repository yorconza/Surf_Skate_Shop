// src/js/receipt.js
// Recibo de la compra seleccionada (?order=ID, o la más reciente) y historial
// de todos los recibos. Un cliente ve solo los suyos; el admin ve todos.

import { listOrders } from "../services/orderService.js";
import { requireAuth } from "../services/authService.js";
import { escapeHtml, formatPrice } from "./productCard.js";

const loading = document.getElementById("receipt-loading");
const view = document.getElementById("receipt-view");
const empty = document.getElementById("receipt-empty");
const history = document.getElementById("receipt-history");
const historyBody = document.getElementById("receipt-history-body");

const els = {
  id: document.getElementById("receipt-id"),
  date: document.getElementById("receipt-date"),
  lines: document.getElementById("receipt-lines"),
  subtotal: document.getElementById("receipt-subtotal"),
  shipping: document.getElementById("receipt-shipping"),
  total: document.getElementById("receipt-total"),
  customer: document.getElementById("receipt-customer"),
  status: document.getElementById("receipt-status"),
};

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-CR", { dateStyle: "long", timeStyle: "short" });
}

function formatShortDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("es-CR");
}

function unitsOf(order) {
  return (order.lines ?? []).reduce((total, line) => total + line.quantity, 0);
}

function showEmpty() {
  loading.hidden = true;
  view.hidden = true;
  history.hidden = true;
  empty.hidden = false;
}

/** @param {any} order */
function paint(order) {
  document.title = `Recibo ${order.id} — Surf & Skate Shop`;

  els.id.textContent = `Pedido ${order.id}`;
  els.date.textContent = `${formatDate(order.createdAt)} · ${order.paymentMethod ?? ""}`;

  els.lines.innerHTML = order.lines
    .map(
      (line) => `
      <tr>
        <td class="admin-name">${escapeHtml(line.productName)}</td>
        <td class="admin-muted">${line.size ? escapeHtml(line.size) : "—"}</td>
        <td>${line.quantity}</td>
        <td>${formatPrice(line.unitPrice)}</td>
        <td>${formatPrice(line.unitPrice * line.quantity)}</td>
      </tr>`
    )
    .join("");

  els.subtotal.textContent = formatPrice(order.subtotal);
  els.shipping.textContent = formatPrice(order.shipping);
  els.total.textContent = formatPrice(order.total);

  const c = order.customer ?? {};
  els.customer.innerHTML = `
    <strong>${escapeHtml(c.name || "Sin nombre")}</strong><br>
    ${escapeHtml(c.address || "")}<br>
    ${escapeHtml(c.phone || "")}<br>
    ${escapeHtml(c.email || "")}
  `;

  els.status.textContent = order.status;
  els.status.className = order.status === "cancelada" ? "pill pill--off" : "pill pill--ok";

  loading.hidden = true;
  empty.hidden = true;
  view.hidden = false;
}

/**
 * Historial: del pedido más reciente al más antiguo.
 * @param {any[]} orders  orden cronológico ascendente
 * @param {string} selectedId
 */
function paintHistory(orders, selectedId) {
  historyBody.innerHTML = [...orders]
    .reverse()
    .map((order) => {
      const selected = order.id === selectedId;
      return `
      <tr>
        <td class="admin-name">${escapeHtml(order.id)}</td>
        <td class="admin-muted">${formatShortDate(order.createdAt)}</td>
        <td>${escapeHtml(order.customer?.name ?? "—")}</td>
        <td>${unitsOf(order)}</td>
        <td>${formatPrice(order.total)}</td>
        <td>
          <span class="pill ${order.status === "cancelada" ? "pill--off" : "pill--ok"}">${escapeHtml(order.status)}</span>
        </td>
        <td>
          ${
            selected
              ? '<span class="pill">Viendo</span>'
              : `<a class="btn-icon text-decoration-none" href="./receipt.html?order=${encodeURIComponent(order.id)}">Ver recibo</a>`
          }
        </td>
      </tr>`;
    })
    .join("");

  history.hidden = false;
}

async function init() {
  if (!(await requireAuth())) return; // sin sesión → login

  try {
    const orders = await listOrders(); // ascendente por fecha
    if (!orders.length) return showEmpty();

    const id = new URLSearchParams(window.location.search).get("order");
    const selected = orders.find((order) => order.id === id) ?? orders.at(-1);

    paint(selected);
    paintHistory(orders, selected.id);
  } catch (error) {
    console.error("No se pudieron cargar los recibos:", error);
    showEmpty();
  }
}

document.getElementById("btn-print").addEventListener("click", () => window.print());

init();