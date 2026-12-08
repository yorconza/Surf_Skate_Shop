// src/services/productsService.js
// Catálogo sobre Firestore (colección "products"). Las firmas públicas no cambian.
import { collection, doc, getDoc, getDocs, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";

const PRODUCTS = "products";

function clone(product) {
  return { ...product, sizes: product.sizes ? product.sizes.map((size) => ({ ...size })) : undefined };
}

async function readProducts() {
  const snap = await getDocs(collection(db, PRODUCTS));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function parseList(value) {
  if (!value) return [];
  return String(value).split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
}

function newId(type) {
  return `${type === "board" ? "board" : "apparel"}-${Date.now().toString(36)}`;
}

function withoutId({ id, ...rest }) {
  return rest;
}

export async function getAllProducts({
  sport = "", category = "", type = "", q = "", maxPrice = null,
} = {}) {
  const sports = parseList(sport);
  const categories = parseList(category);
  const types = parseList(type);
  const text = String(q ?? "").trim().toLowerCase();
  const max = Number(maxPrice);
  const hasMax = maxPrice !== null && maxPrice !== "" && Number.isFinite(max);

  return (await readProducts())
    .filter((product) => {
      if (sports.length && !sports.includes(String(product.sport).toLowerCase())) return false;
      if (categories.length && !categories.includes(String(product.category).toLowerCase())) return false;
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

export async function getProductById(id) {
  const snap = await getDoc(doc(db, PRODUCTS, id));
  return snap.exists() ? clone({ id: snap.id, ...snap.data() }) : null;
}

export async function getFeaturedProducts(limit = 4) {
  const list = await readProducts();
  const featured = list.filter((product) => product.featured);
  const rest = list.filter((product) => !product.featured);
  return [...featured, ...rest].slice(0, limit).map(clone);
}

export async function getRelatedProducts(product, limit = 4) {
  const list = await readProducts();
  const sameSport = list.filter((item) => item.id !== product.id && item.sport === product.sport);
  const others = list.filter((item) => item.id !== product.id && item.sport !== product.sport);
  return [...sameSport, ...others].slice(0, limit).map(clone);
}

export async function getProductsByType(type) {
  return (await readProducts()).filter((product) => product.type === type).map(clone);
}

export async function createProduct(data) {
  const type = data.type === "board" ? "board" : "apparel";
  const id = newId(type);

  const product = {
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

  await setDoc(doc(db, PRODUCTS, id), product);
  return clone({ id, ...product });
}

export async function updateProduct(id, data) {
  const ref = doc(db, PRODUCTS, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("El producto ya no existe.");

  const current = { id, ...snap.data() };
  const next = {
    ...current,
    ...data,
    id,
    type: current.type,
    featured: data.featured === undefined ? Boolean(current.featured) : Boolean(data.featured),
    price: Number(data.price ?? current.price),
    stock: Number(data.stock ?? current.stock) || 0,
  };
  if (!next.sizes?.length) delete next.sizes;

  await setDoc(ref, withoutId(next)); // reemplazo completo: así también se quitan las tallas
  return clone(next);
}

export async function setProductFeatured(id, featured) {
  return updateProduct(id, { featured });
}

export async function deleteProduct(id) {
  const ref = doc(db, PRODUCTS, id);
  if (!(await getDoc(ref)).exists()) throw new Error("El producto ya no existe.");
  await deleteDoc(ref);
}