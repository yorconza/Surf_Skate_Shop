// src/js/reportsBase.js
// Reportes sobre datos base: inventario del catálogo y stock bajo.
// Pantalla + exportación a PDF (jsPDF + jspdf-autotable).
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { listBrands } from "../services/brandsService.js";
import { getInventoryReport, getLowStockReport, LOW_STOCK_DEFAULT } from "../services/reportService.js";
import { escapeHtml, formatPrice } from "./productCard.js";

const byId = (id) => document.getElementById(id);

const inv = {
  brand: byId("inv-brand"),
  sport: byId("inv-sport"),
  category: byId("inv-category"),
  q: byId("inv-q"),
  count: byId("inv-count"),
  body: byId("inv-body"),
  empty: byId("inv-empty"),
  exportButton: byId("inv-export"),
  kProducts: byId("inv-kpi-products"),
  kUnits: byId("inv-kpi-units"),
  kValue: byId("inv-kpi-value"),
};

const low = {
  threshold: byId("low-threshold"),
  count: byId("low-count"),
  body: byId("low-body"),
  empty: byId("low-empty"),
  exportButton: byId("low-export"),
};

let inventory = { rows: [], totals: { products: 0, units: 0, value: 0 } };
let lowRows = [];

// ----------------------------- Inventario -----------------------------

function inventoryFilters() {
  return {
    brand: inv.brand.value,
    sport: inv.sport.value,
    category: inv.category.value,
    q: inv.q.value.trim(),
  };
}

function renderInventory() {
  const { rows, totals } = inventory;

  inv.kProducts.textContent = String(totals.products);
  inv.kUnits.textContent = String(totals.units);
  inv.kValue.textContent = formatPrice(totals.value);
  inv.count.textContent = rows.length === 1 ? "1 producto" : `${rows.length} productos`;

  inv.body.innerHTML = rows
    .map(
      (row) => `
      <tr>
        <td>
          <p class="admin-name mb-0">${escapeHtml(row.name)}</p>
          <p class="admin-muted mb-0">${escapeHtml(row.id)}</p>
        </td>
        <td>${escapeHtml(row.brand)}</td>
        <td>${escapeHtml(row.sport)}</td>
        <td>${escapeHtml(row.category)}</td>
        <td>${formatPrice(row.price)}</td>
        <td>${
          row.stock > 0
            ? `<span class="pill pill--ok">${row.stock}</span>`
            : '<span class="pill pill--off">Agotado</span>'
        }</td>
        <td>${formatPrice(row.value)}</td>
      </tr>`
    )
    .join("");

  inv.empty.hidden = rows.length > 0;
  inv.exportButton.disabled = rows.length === 0;
}

async function loadInventory() {
  inventory = await getInventoryReport(inventoryFilters());
  renderInventory();
}

// ----------------------------- Stock bajo -----------------------------

function currentThreshold() {
  const value = Number(low.threshold.value);
  return Number.isFinite(value) && value >= 0 ? value : LOW_STOCK_DEFAULT;
}

function renderLow() {
  low.count.textContent =
    lowRows.length === 1 ? "1 producto con stock bajo" : `${lowRows.length} productos con stock bajo`;

  low.body.innerHTML = lowRows
    .map(
      (row) => `
      <tr>
        <td>
          <p class="admin-name mb-0">${escapeHtml(row.name)}</p>
          <p class="admin-muted mb-0">${escapeHtml(row.id)}</p>
        </td>
        <td>${escapeHtml(row.brand)}</td>
        <td>${escapeHtml(row.category)}</td>
        <td>${row.stock}</td>
        <td class="admin-muted">${row.detail ? escapeHtml(row.detail) : "—"}</td>
        <td>${
          row.stock === 0
            ? '<span class="pill pill--off">Agotado</span>'
            : '<span class="pill">Stock bajo</span>'
        }</td>
      </tr>`
    )
    .join("");

  low.empty.hidden = lowRows.length > 0;
  low.exportButton.disabled = lowRows.length === 0;
}

async function loadLowStock() {
  lowRows = await getLowStockReport(currentThreshold());
  renderLow();
}

// ----------------------------- PDF -----------------------------

function exportPdf({ title, subtitle, head, body, file }) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(title, 14, 18);

  doc.setFontSize(10);
  doc.text(`Generado: ${new Date().toLocaleString("es-CR")}`, 14, 25);
  doc.text(subtitle, 14, 31);

  autoTable(doc, {
    startY: 38,
    head: [head],
    body,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [0, 0, 0] },
  });

  doc.save(`${file}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

inv.exportButton.addEventListener("click", () => {
  const filters = inventoryFilters();
  const applied = Object.entries(filters)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");

  exportPdf({
    title: "Surf & Skate Shop - Inventario del catálogo",
    subtitle:
      `Productos: ${inventory.totals.products}   Unidades: ${inventory.totals.units}   ` +
      `Valor: ${formatPrice(inventory.totals.value)}` +
      (applied ? `   Filtros: ${applied}` : ""),
    head: ["Producto", "Marca", "Deporte", "Categoría", "Precio", "Stock", "Valor"],
    body: inventory.rows.map((row) => [
      row.name,
      row.brand,
      row.sport,
      row.category,
      formatPrice(row.price),
      String(row.stock),
      formatPrice(row.value),
    ]),
    file: "reporte-inventario",
  });
});

low.exportButton.addEventListener("click", () => {
  exportPdf({
    title: "Surf & Skate Shop - Productos con stock bajo",
    subtitle: `Límite: stock <= ${currentThreshold()}   Productos: ${lowRows.length}`,
    head: ["Producto", "Marca", "Categoría", "Stock total", "Tallas con poco stock", "Estado"],
    body: lowRows.map((row) => [
      row.name,
      row.brand,
      row.category,
      String(row.stock),
      row.detail || "-",
      row.stock === 0 ? "Agotado" : "Stock bajo",
    ]),
    file: "reporte-stock-bajo",
  });
});

// ----------------------------- Eventos y arranque -----------------------------

let debounce;
function debounced(fn, delay = 250) {
  clearTimeout(debounce);
  debounce = setTimeout(fn, delay);
}

[inv.brand, inv.sport, inv.category].forEach((select) =>
  select.addEventListener("change", loadInventory)
);
inv.q.addEventListener("input", () => debounced(loadInventory));
low.threshold.addEventListener("input", () => debounced(loadLowStock));

async function init() {
  try {
    const brands = await listBrands();
    inv.brand.insertAdjacentHTML(
      "beforeend",
      brands
        .map((brand) => `<option value="${escapeHtml(brand.name)}">${escapeHtml(brand.name)}</option>`)
        .join("")
    );
    await Promise.all([loadInventory(), loadLowStock()]);
  } catch (error) {
    console.error("No se pudieron cargar los reportes de datos base:", error);
    inv.count.textContent = "No se pudo cargar el inventario";
    low.count.textContent = "No se pudo cargar el reporte";
  }
}

init();