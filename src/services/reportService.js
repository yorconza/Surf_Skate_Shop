// src/services/reportService.js
// Datos de los reportes sobre los datos base (productos). El reporte de ventas
// vive en reports.js y usa orderService.
import { getAllProducts } from "./productsService.js";

export const LOW_STOCK_DEFAULT = 5;

/**
 * Reporte 1: inventario del catálogo con filtros.
 * @param {{ brand?: string, sport?: string, category?: string, q?: string }} filters
 */
export async function getInventoryReport({ brand = "", sport = "", category = "", q = "" } = {}) {
  let products = await getAllProducts({ sport, category, q });
  if (brand) {
    products = products.filter((p) => String(p.brand).toLowerCase() === brand.toLowerCase());
  }

  const rows = products
    .map((p) => {
      const price = Number(p.price) || 0;
      const stock = Number(p.stock) || 0;
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        sport: p.sport,
        category: p.category,
        price,
        stock,
        value: price * stock,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const totals = {
    products: rows.length,
    units: rows.reduce((sum, row) => sum + row.stock, 0),
    value: rows.reduce((sum, row) => sum + row.value, 0),
  };

  return { rows, totals };
}

/**
 * Reporte 2: productos con stock bajo. Marca un producto si su stock total o el
 * de alguna talla es menor o igual al umbral.
 * @param {number} threshold
 */
export async function getLowStockReport(threshold = LOW_STOCK_DEFAULT) {
  const parsed = Number(threshold);
  const limit = Number.isFinite(parsed) && parsed >= 0 ? parsed : LOW_STOCK_DEFAULT;

  const products = await getAllProducts();

  return products
    .map((p) => {
      const lowSizes = Array.isArray(p.sizes)
        ? p.sizes.filter((size) => Number(size.stock) <= limit)
        : [];
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        sport: p.sport,
        category: p.category,
        stock: Number(p.stock) || 0,
        lowSizes: lowSizes.length,
        detail: lowSizes.map((size) => `${size.label}: ${size.stock}`).join(" · "),
      };
    })
    .filter((row) => row.stock <= limit || row.lowSizes > 0)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
}