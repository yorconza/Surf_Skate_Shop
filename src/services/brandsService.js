// src/services/brandsService.js
// CRUD de marcas sobre Firestore. No se borra una marca en uso por algún producto.
import { collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { getAllProducts } from "./productsService.js";

const BRANDS = "brands";

async function readBrands() {
  const snap = await getDocs(collection(db, BRANDS));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

export function validateBrand(data = {}) {
  const errors = [];
  if (!String(data.name ?? "").trim()) errors.push("El nombre de la marca es obligatorio.");
  if (!String(data.country ?? "").trim()) errors.push("El país es obligatorio.");
  return errors;
}

export async function listBrands() {
  return readBrands();
}

export async function getBrandById(id) {
  const snap = await getDoc(doc(db, BRANDS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function saveBrand(data, id = null) {
  const errors = validateBrand(data);
  if (errors.length) throw new Error(errors.join(" "));

  const name = String(data.name).trim();
  const country = String(data.country).trim();
  const active = data.active !== false;

  const list = await readBrands();
  if (list.some((brand) => brand.name.toLowerCase() === name.toLowerCase() && brand.id !== id)) {
    throw new Error(`Ya existe una marca llamada "${name}".`);
  }

  if (id) {
    if (!list.some((brand) => brand.id === id)) throw new Error("La marca no existe.");
    await updateDoc(doc(db, BRANDS, id), { name, country, active });
    return { id, name, country, active };
  }

  const ref = await addDoc(collection(db, BRANDS), { name, country, active });
  return { id: ref.id, name, country, active };
}

export async function deleteBrand(id) {
  const brand = await getBrandById(id);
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
  await deleteDoc(doc(db, BRANDS, id));
}