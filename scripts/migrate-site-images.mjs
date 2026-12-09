// scripts/migrate-site-images.mjs
// Descarga las imágenes externas del sitio (fondos, about, etc.), las sube a
// Supabase (carpeta site/) y reemplaza los enlaces en index.html, pages/*.html
// y src/css/*.css.
//   node scripts/migrate-site-images.mjs --dry   → solo muestra qué encontró
//   node scripts/migrate-site-images.mjs         → sube y reescribe los archivos
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { supabase, SUPABASE_BUCKET } from "../src/config/supabase.js";

const DRY = process.argv.includes("--dry");
const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 5 * 1024 * 1024;

const FILES = [
  "index.html",
  ...readdirSync("pages").filter((f) => f.endsWith(".html")).map((f) => join("pages", f)),
  ...readdirSync("src/css").filter((f) => f.endsWith(".css")).map((f) => join("src/css", f)),
];

const URL_PATTERN = /https?:\/\/[^\s"'()<>\\]+/g;

function isImageUrl(url) {
  if (url.includes(".supabase.co/")) return false;
  if (/^https?:\/\/images\.unsplash\.com\//.test(url)) return true;
  return /\.(jpe?g|png|webp)(\?[^\s]*)?$/i.test(url);
}

const contents = new Map(FILES.map((file) => [file, readFileSync(file, "utf8")]));

const urls = new Set();
for (const text of contents.values()) {
  for (const match of text.matchAll(URL_PATTERN)) {
    if (isImageUrl(match[0])) urls.add(match[0]);
  }
}
console.log(`${urls.size} imágenes externas encontradas.`);

const replacements = new Map();

for (const original of urls) {
  const url = original.replaceAll("&amp;", "&");

  if (DRY) {
    console.log("  ", url);
    continue;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = ALLOWED[type];
    if (!ext) throw new Error(`tipo no permitido: ${type || "desconocido"}`);

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new Error("supera 5 MB");

    const hash = createHash("sha1").update(url).digest("hex").slice(0, 12);
    const path = `site/${hash}.${ext}`;

    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(path, bytes, { contentType: type });
    if (error && !/already exists|duplicate/i.test(error.message)) throw error;

    const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
    replacements.set(original, data.publicUrl);
    console.log(`OK      ${path}  <-  ${url.slice(0, 70)}`);
  } catch (error) {
    console.error(`FALLÓ   ${url.slice(0, 70)}: ${error.message}`);
  }
}

if (!DRY) {
  for (const [file, text] of contents) {
    let next = text;
    for (const [from, to] of replacements) next = next.split(from).join(to);
    if (next !== text) {
      writeFileSync(file, next);
      console.log(`Actualizado ${file}`);
    }
  }
  console.log(`Listo. ${replacements.size} de ${urls.size} imágenes migradas.`);
}