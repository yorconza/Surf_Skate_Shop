// scripts/migrate-images.mjs
// Copia las imágenes externas de los productos a Supabase y actualiza Firestore.
// Uso: ver instrucciones (necesita un admin con correo y contraseña).
import { signInWithEmailAndPassword } from "firebase/auth";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { auth, db } from "../src/config/firebase.js";
import { supabase, SUPABASE_BUCKET } from "../src/config/supabase.js";

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Define ADMIN_EMAIL y ADMIN_PASSWORD antes de correr el script.");
  process.exit(1);
}

await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);

const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 5 * 1024 * 1024;

const snap = await getDocs(collection(db, "products"));
let moved = 0;
let skipped = 0;

for (const item of snap.docs) {
  const url = String(item.data().imageUrl ?? "");
  if (!url || url.includes(".supabase.co/")) {
    skipped++;
    continue;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = ALLOWED[type];
    if (!ext) throw new Error(`tipo de imagen no permitido: ${type || "desconocido"}`);

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new Error("la imagen supera 5 MB");

    const path = `products/${item.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(path, bytes, { contentType: type });
    if (error) throw error;

    const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
    await updateDoc(doc(db, "products", item.id), { imageUrl: data.publicUrl });

    moved++;
    console.log(`OK      ${item.id}`);
  } catch (error) {
    console.error(`FALLÓ   ${item.id}: ${error.message}`);
  }
}

console.log(`Listo. Migradas: ${moved}. Ya estaban en Supabase o sin imagen: ${skipped}.`);
process.exit(0);