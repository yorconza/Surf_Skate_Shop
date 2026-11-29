// src/services/productsService.js
// Acceso al catálogo: consultas del catálogo/portada y escritura usada por los
// CRUD de Tablas y Ropa/Calzado.
//
// Cuando se conecte Firestore solo cambian readProducts/writeProducts:
//   - readProducts()  -> db.collection("products").get()
//   - writeProducts() -> db.runTransaction(...) para mantener el stock coherente

import { products as seedProducts } from "../data/mockData.js";
import { readCollection, writeCollection } from "./storageService.js";

const PRODUCTS_KEY = "surfskate_products";

/** @returns {import("../data/mockData.js").Product[]} */
function readProducts() {
  return readCollection(PRODUCTS_KEY, seedProducts);
}

function writeProducts(list) {
  writeCollection(PRODUCTS_KEY, list);
}

function clone(product) {
  return { ...product, sizes: product.sizes ? product.sizes.map((size) => ({ ...size })) : undefined };
}

/**
 * Convierte "Ropa,Calzado" en ["ropa", "calzado"] (sin importar mayúsculas).
 * @param {string|null|undefined} value
 * @returns {string[]}
 */
function parseList(value) {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function nextId(type, list) {
  const prefix = type === "board" ? "board" : "apparel";
  const max = list.reduce((highest, product) => {
    const [productPrefix, number] = String(product.id).split("-");
    if (productPrefix !== prefix) return highest;
    return Math.max(highest, Number(number) || 0);
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Productos del catálogo con filtros opcionales. Todos se combinan (AND) y
 * los filtros de lista aceptan varios valores separados por coma.
 *
 * @param {{
 *   sport?: string,      // "Surf" | "Skate"             (o "Surf,Skate")
 *   category?: string,   // "Tablas" | "Ropa" | "Calzado" (o "Ropa,Calzado")
 *   type?: string,       // "board" | "apparel"           (colección del CRUD)
 *   q?: string,          // texto: nombre, marca, categoría o deporte
 *   maxPrice?: number|string|null
 * }} filters
 * @returns {Promise<import("../data/mockData.js").Product[]>}
 */
export async function getAllProducts({
  sport = "",
  category = "",
  type = "",
  q = "",
  maxPrice = null,
} = {}) {
  const sports = parseList(sport);
  const categories = parseList(category);
  const types = parseList(type);
  const text = String(q ?? "").trim().toLowerCase();
  const max = Number(maxPrice);
  const hasMax = maxPrice !== null && maxPrice !== "" && Number.isFinite(max);

  return readProducts()
    .filter((product) => {
      if (sports.length && !sports.includes(String(product.sport).toLowerCase())) return false;
      if (categories.length && !categories.includes(String(product.category).toLowerCase())) {
        return false;
      }
      if (types.length && !types.includes(String(product.type).toLowerCase())) return false;
      if (text) {
        const haystack = `${product.name} ${product.brand} ${product.category} ${product.sport}`.toLowerCase();
        if (!haystack.includes(text)) return false;
      }
      if (hasMax && product.price > max) return false;
      return true;
    })
    .map(clone);
}

/**
 * @param {string} id
 * @returns {Promise<import("../data/mockData.js").Product|null>}
 */
export async function getProductById(id) {
  const product = readProducts().find((item) => item.id === id);
  return product ? clone(product) : null;
}

/**
 * Productos marcados como destacados en el CRUD. Si hay menos de los pedidos,
 * se completa con el resto del catálogo para no dejar huecos en la portada.
 * @param {number} limit
 * @returns {Promise<import("../data/mockData.js").Product[]>}
 */
export async function getFeaturedProducts(limit = 4) {
  const list = readProducts();
  const featured = list.filter((product) => product.featured);
  const rest = list.filter((product) => !product.featured);
  return [...featured, ...rest].slice(0, limit).map(clone);
}

/**
 * @param {import("../data/mockData.js").Product} product
 * @param {number} limit
 * @returns {Promise<import("../data/mockData.js").Product[]>}
 */
export async function getRelatedProducts(product, limit = 4) {
  const list = readProducts();
  const sameSport = list.filter(
    (item) => item.id !== product.id && item.sport === product.sport
  );
  const others = list.filter((item) => item.id !== product.id && item.sport !== product.sport);
  return [...sameSport, ...others].slice(0, limit).map(clone);
}

/**
 * @param {"board"|"apparel"} type
 * @returns {Promise<import("../data/mockData.js").Product[]>}
 */
export async function getProductsByType(type) {
  return readProducts()
    .filter((product) => product.type === type)
    .map(clone);
}

/**
 * @param {Partial<import("../data/mockData.js").Product>} data
 * @returns {Promise<import("../data/mockData.js").Product>}
 */
export async function createProduct(data) {
  const list = readProducts();
  const type = data.type === "board" ? "board" : "apparel";

  const product = {
    id: nextId(type, list),
    type,
    name: String(data.name ?? "").trim(),
    brand: String(data.brand ?? "").trim(),
    sport: data.sport,
    category: String(data.category ?? "").trim(),
    price: Number(data.price),
    stock: Number(data.stock) || 0,
    imageUrl: String(data.imageUrl ?? "").trim(),
    specs: String(data.specs ?? "").trim(),
    description: String(data.description ?? "").trim(),
    featured: Boolean(data.featured),
    ...(data.sizes?.length ? { sizes: data.sizes } : {}),
  };

  writeProducts([...list, product]);
  return clone(product);
}

/**
 * @param {string} id
 * @param {Partial<import("../data/mockData.js").Product>} data
 * @returns {Promise<import("../data/mockData.js").Product>}
 */
export async function updateProduct(id, data) {
  const list = readProducts();
  const index = list.findIndex((product) => product.id === id);
  if (index === -1) throw new Error("El producto ya no existe.");

  const current = list[index];
  const next = {
    ...current,
    ...data,
    id: current.id,
    type: current.type,
    featured: data.featured === undefined ? Boolean(current.featured) : Boolean(data.featured),
    price: Number(data.price ?? current.price),
    stock: Number(data.stock ?? current.stock) || 0,
  };

  if (!next.sizes?.length) delete next.sizes;

  const updated = [...list];
  updated[index] = next;
  writeProducts(updated);
  return clone(next);
}

/**
 * Marca o desmarca un producto como destacado en la portada.
 * @param {string} id
 * @param {boolean} featured
 */
export async function setProductFeatured(id, featured) {
  return updateProduct(id, { featured });
}

/**
 * @param {string} id
 */
export async function deleteProduct(id) {
  const list = readProducts();
  if (!list.some((product) => product.id === id)) {
    throw new Error("El producto ya no existe.");
  }
  writeProducts(list.filter((product) => product.id !== id));
}
