// src/services/brandsService.js
// CRUD de marcas. Es una colección propia, no una capa sobre productos.
// Regla: no se puede borrar una marca que esté en uso por algún producto.

import { brands as seedBrands } from "../data/mockData.js";
import { readCollection, writeCollection } from "./storageService.js";
import { getAllProducts } from "./productsService.js";

const BRANDS_KEY = "surfskate_brands";

function readBrands() {
  return readCollection(BRANDS_KEY, seedBrands);
}

function writeBrands(list) {
  writeCollection(BRANDS_KEY, list);
}

function nextId(list) {
  const max = list.reduce(
    (highest, brand) => Math.max(highest, Number(String(brand.id).split("-")[1]) || 0),
    0
  );
  return `brand-${String(max + 1).padStart(3, "0")}`;
}

/**
 * @param {any} data
 * @returns {string[]}
 */
export function validateBrand(data = {}) {
  const errors = [];
  if (!String(data.name ?? "").trim()) errors.push("El nombre de la marca es obligatorio.");
  if (!String(data.country ?? "").trim()) errors.push("El país es obligatorio.");
  return errors;
}

/** @returns {Promise<Array<{ id: string, name: string, country: string, active: boolean }>>} */
export async function listBrands() {
  return readBrands().map((brand) => ({ ...brand }));
}

/** @param {string} id */
export async function getBrandById(id) {
  const brand = readBrands().find((item) => item.id === id);
  return brand ? { ...brand } : null;
}

/**
 * Crea o actualiza una marca.
 * @param {any} data
 * @param {string|null} id
 */
export async function saveBrand(data, id = null) {
  const errors = validateBrand(data);
  if (errors.length) throw new Error(errors.join(" "));

  const name = String(data.name).trim();
  const country = String(data.country).trim();
  const active = data.active !== false;
  const list = readBrands();

  const duplicated = list.some(
    (brand) => brand.name.toLowerCase() === name.toLowerCase() && brand.id !== id
  );
  if (duplicated) throw new Error(`Ya existe una marca llamada "${name}".`);

  if (id) {
    const index = list.findIndex((brand) => brand.id === id);
    if (index === -1) throw new Error("La marca no existe.");
    list[index] = { ...list[index], name, country, active };
    writeBrands(list);
    return { ...list[index] };
  }

  const brand = { id: nextId(list), name, country, active };
  list.push(brand);
  writeBrands(list);
  return { ...brand };
}

/**
 * Elimina una marca si ningún producto la usa.
 * @param {string} id
 */
export async function deleteBrand(id) {
  const list = readBrands();
  const brand = list.find((item) => item.id === id);
  if (!brand) throw new Error("La marca no existe.");

  const products = await getAllProducts();
  const inUse = products.filter(
    (product) => String(product.brand).toLowerCase() === brand.name.toLowerCase()
  );
  if (inUse.length) {
    throw new Error(
      `No se puede eliminar "${brand.name}": la usan ${inUse.length} producto(s). Cámbiales la marca primero.`
    );
  }

  writeBrands(list.filter((item) => item.id !== id));
}
