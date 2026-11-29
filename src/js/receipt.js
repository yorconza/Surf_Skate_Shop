// src/js/receipt.js
// Recibo de la compra: lee ?order= de la URL (o la última orden guardada) y
// pinta el detalle. Las órdenes viven en orderService, que luego apuntará a Firestore.

import { listOrders, getOrderById } from "../services/orderService.js";
import { escapeHtml, formatPrice } from "./productCard.js";

const loading = document.getElementById("receipt-loading");
const view = document.getElementById("receipt-view");
const empty = document.getElementById("receipt-empty");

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

function showEmpty() {
  loading.hidden = true;
  view.hidden = true;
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

async function init() {
  const id = new URLSearchParams(window.location.search).get("order");

  const order = id ? await getOrderById(id) : (await listOrders()).at(-1);
  if (!order) return showEmpty();

  paint(order);
}

document.getElementById("btn-print").addEventListener("click", () => window.print());

init();
