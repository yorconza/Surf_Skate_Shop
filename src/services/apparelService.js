// src/services/apparelService.js
// Reglas de negocio del mantenimiento de Ropa y Calzado.
// El stock del producto siempre se calcula sumando el stock de sus tallas.

import { createProduct, deleteProduct, getProductsByType, updateProduct } from "./productsService.js";

const TYPE = "apparel";
const SPORTS = ["Surf", "Skate"];
const CATEGORIES = ["Ropa", "Calzado"];

/**
 * Limpia y normaliza las tallas recibidas del formulario.
 * @param {Array<{ label: any, stock: any }>|undefined} sizes
 * @returns {{ label: string, stock: number }[]}
 */
export function normalizeSizes(sizes) {
  if (!Array.isArray(sizes)) return [];
  return sizes
    .map((size) => ({ label: String(size?.label ?? "").trim(), stock: Number(size?.stock) }))
    .filter((size) => size.label);
}

/**
 * @param {any} data
 * @returns {string[]}
 */
export function validateApparel(data = {}) {
  const errors = [];
  const sizes = normalizeSizes(data.sizes);

  if (!String(data.name ?? "").trim()) errors.push("El nombre es obligatorio.");
  if (!String(data.brand ?? "").trim()) errors.push("La marca es obligatoria.");
  if (!SPORTS.includes(data.sport)) errors.push("El deporte debe ser Surf o Skate.");
  if (!CATEGORIES.includes(data.category)) errors.push("La categoría debe ser Ropa o Calzado.");
  if (!String(data.category ?? "").trim()) errors.push("La categoría es obligatoria.");
  if (!(Number(data.price) > 0)) errors.push("El precio debe ser mayor que cero.");
  if (!String(data.imageUrl ?? "").trim()) errors.push("La imagen es obligatoria.");

  if (!sizes.length) errors.push("Agrega al menos una talla.");
  if (new Set(sizes.map((size) => size.label.toLowerCase())).size !== sizes.length) {
    errors.push("No puede haber tallas repetidas.");
  }
  if (sizes.some((size) => !Number.isInteger(size.stock) || size.stock < 0)) {
    errors.push("El stock de cada talla debe ser un entero mayor o igual a cero.");
  }

  return errors;
}

/** @returns {Promise<import("../data/mockData.js").Product[]>} */
export async function listApparel() {
  return getProductsByType(TYPE);
}

/**
 * Crea o actualiza una prenda. El stock total se recalcula desde las tallas.
 * @param {any} data
 * @param {string|null} id
 * @returns {Promise<import("../data/mockData.js").Product>}
 */
export async function saveApparel(data, id = null) {
  const errors = validateApparel(data);
  if (errors.length) throw new Error(errors.join(" "));

  const sizes = normalizeSizes(data.sizes);
  const payload = {
    ...data,
    type: TYPE,
    price: Number(data.price),
    stock: sizes.reduce((total, size) => total + size.stock, 0),
    sizes,
  };

  return id ? updateProduct(id, payload) : createProduct(payload);
}

/** @param {string} id */
export async function deleteApparel(id) {
  return deleteProduct(id);
}

export { SPORTS as APPAREL_SPORTS, CATEGORIES as APPAREL_CATEGORIES };
