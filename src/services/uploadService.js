// src/services/uploadService.js
// Subida de imágenes. Cambia STORAGE_PROVIDER para usar Firebase Storage o Supabase.
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../config/firebase.js";
import { supabase, SUPABASE_BUCKET } from "../config/supabase.js";

export const STORAGE_PROVIDER = "supabase"; // "supabase" | "firebase"

/**
 * @param {File} file
 * @param {string} path  ej: "profiles/UID/170000.jpg"
 * @returns {Promise<{ url: string, path: string }>}
 */
export async function uploadImage(file, path) {
  if (STORAGE_PROVIDER === "firebase") {
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, file, { contentType: file.type });
    return { url: await getDownloadURL(fileRef), path };
  }

  const { error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);

  const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}