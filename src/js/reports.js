// src/js/reports.js
// Reportes de ventas a partir de las órdenes guardadas por orderService.
// Exporta el resumen a PDF con jsPDF + jspdf-autotable.

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { listOrders } from "../services/orderService.js";
import { escapeHtml, formatPrice } from "./productCard.js";

const ordersBody = document.getElementById("report-orders");
const productsBody = document.getElementById("report-products");
const emptyState = document.getElementById("report-empty");
const countLabel = document.getElementById("report-count");
const exportButton = document.getElementById("btn-export");

const kpis = {
  sales: document.getElementById("kpi-sales"),
  orders: document.getElementById("kpi-orders"),
  average: document.getElementById("kpi-average"),
  units: document.getElementById("kpi-units"),
};

/** @type {any[]} */
let orders = [];
/** @type {{ name: string, units: number, revenue: number }[]} */
let topProducts = [];
let totals = { sales: 0, orders: 0, average: 0, units: 0 };

function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("es-CR");
}

function summarize(list) {
  const paid = list.filter((order) => order.status !== "cancelada");
  const sales = paid.reduce((total, order) => total + order.total, 0);
  const units = paid.reduce(
    (total, order) => total + order.lines.reduce((sum, line) => sum + line.quantity, 0),
    0
  );

  const byProduct = new Map();
  paid.forEach((order) => {
    order.lines.forEach((line) => {
      const entry = byProduct.get(line.productName) ?? { name: line.productName, units: 0, revenue: 0 };
      entry.units += line.quantity;
      entry.revenue += line.unitPrice * line.quantity;
      byProduct.set(line.productName, entry);
    });
  });

  return {
    sales,
    orders: paid.length,
    average: paid.length ? sales / paid.length : 0,
    units,
    topProducts: Array.from(byProduct.values()).sort((a, b) => b.units - a.units),
  };
}

function render() {
  kpis.sales.textContent = formatPrice(totals.sales);
  kpis.orders.textContent = String(totals.orders);
  kpis.average.textContent = formatPrice(totals.average);
  kpis.units.textContent = String(totals.units);

  countLabel.textContent =
    orders.length === 1 ? "1 pedido registrado" : `${orders.length} pedidos registrados`;

  ordersBody.innerHTML = orders
    .map(
      (order) => `
      <tr>
        <td class="admin-name">
          <a href="./receipt.html?order=${encodeURIComponent(order.id)}" class="text-decoration-none text-dark">${escapeHtml(order.id)}</a>
        </td>
        <td class="admin-muted">${formatDate(order.createdAt)}</td>
        <td>${escapeHtml(order.customer?.name ?? "—")}</td>
        <td class="admin-muted">${escapeHtml(order.paymentMethod ?? "—")}</td>
        <td>${order.lines.reduce((total, line) => total + line.quantity, 0)}</td>
        <td>${formatPrice(order.total)}</td>
        <td>
          <span class="pill ${order.status === "cancelada" ? "pill--off" : "pill--ok"}">${escapeHtml(order.status)}</span>
        </td>
      </tr>`
    )
    .join("");

  productsBody.innerHTML = topProducts.length
    ? topProducts
        .map(
          (product) => `
          <tr>
            <td class="admin-name">${escapeHtml(product.name)}</td>
            <td>${product.units}</td>
            <td>${formatPrice(product.revenue)}</td>
          </tr>`
        )
        .join("")
    : '<tr><td colspan="3" class="admin-muted">Sin ventas registradas.</td></tr>';

  emptyState.hidden = orders.length > 0;
  exportButton.disabled = orders.length === 0;
}

function exportPDF() {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text("Surf & Skate Shop — Reporte de ventas", 14, 18);

  doc.setFontSize(10);
  doc.text(`Generado: ${new Date().toLocaleString("es-CR")}`, 14, 25);
  doc.text(
    `Vendido: ${formatPrice(totals.sales)}   Pedidos: ${totals.orders}   ` +
      `Ticket promedio: ${formatPrice(totals.average)}   Unidades: ${totals.units}`,
    14,
    31
  );

  autoTable(doc, {
    startY: 38,
    head: [["Pedido", "Fecha", "Cliente", "Pago", "Unidades", "Total", "Estado"]],
    body: orders.map((order) => [
      order.id,
      formatDate(order.createdAt),
      order.customer?.name ?? "—",
      order.paymentMethod ?? "—",
      String(order.lines.reduce((total, line) => total + line.quantity, 0)),
      formatPrice(order.total),
      order.status,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [0, 0, 0] },
  });

  if (topProducts.length) {
    autoTable(doc, {
      head: [["Producto más vendido", "Unidades", "Ingreso"]],
      body: topProducts.map((product) => [product.name, String(product.units), formatPrice(product.revenue)]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [0, 0, 0] },
    });
  }

  doc.save(`reporte-ventas-${new Date().toISOString().slice(0, 10)}.pdf`);
}

async function init() {
  try {
    orders = (await listOrders()).slice().reverse();
    const summary = summarize(orders);
    topProducts = summary.topProducts;
    totals = summary;
    render();
  } catch (error) {
    console.error("No se pudieron cargar los reportes:", error);
    countLabel.textContent = "No se pudieron cargar los pedidos";
    emptyState.hidden = false;
  }
}

exportButton.addEventListener("click", exportPDF);

init();
