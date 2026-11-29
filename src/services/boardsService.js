// src/services/boardsService.js
// Reglas de negocio del mantenimiento de Tablas (surf y skate).
// Delega el acceso a datos en productsService.

import { createProduct, deleteProduct, getProductsByType, updateProduct } from "./productsService.js";

const TYPE = "board";
const SPORTS = ["Surf", "Skate"];
const CATEGORY = "Tablas";

/**
 * @param {any} data
 * @returns {string[]} lista de errores; vacía si todo está bien
 */
export function validateBoard(data = {}) {
  const errors = [];

  if (!String(data.name ?? "").trim()) errors.push("El nombre es obligatorio.");
  if (!String(data.brand ?? "").trim()) errors.push("La marca es obligatoria.");
  if (!SPORTS.includes(data.sport)) errors.push("El deporte debe ser Surf o Skate.");
  if (!(Number(data.price) > 0)) errors.push("El precio debe ser mayor que cero.");
  if (!Number.isInteger(Number(data.stock)) || Number(data.stock) < 0) {
    errors.push("El stock debe ser un número entero mayor o igual a cero.");
  }
  if (!String(data.imageUrl ?? "").trim()) errors.push("La imagen es obligatoria.");

  return errors;
}

/** @returns {Promise<import("../data/mockData.js").Product[]>} */
export async function listBoards() {
  return getProductsByType(TYPE);
}

/**
 * Crea o actualiza una tabla. Las tablas no usan tallas.
 * @param {any} data
 * @param {string|null} id
 * @returns {Promise<import("../data/mockData.js").Product>}
 */
export async function saveBoard(data, id = null) {
  const errors = validateBoard(data);
  if (errors.length) throw new Error(errors.join(" "));

  const { sizes, ...rest } = data;
  const payload = {
    ...rest,
    type: TYPE,
    category: CATEGORY,
    price: Number(data.price),
    stock: Number(data.stock),
  };

  return id ? updateProduct(id, payload) : createProduct(payload);
}

/** @param {string} id */
export async function deleteBoard(id) {
  return deleteProduct(id);
}

export { SPORTS as BOARD_SPORTS, CATEGORY as BOARD_CATEGORY };
