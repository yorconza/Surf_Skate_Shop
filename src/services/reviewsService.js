// src/services/reviewsService.js
// Reseñas verificadas de productos.
//
// El proyecto todavía guarda los datos en localStorage (storageService.js);
// este servicio sigue el mismo patrón que productsService/orderService para que,
// al conectar Firebase, solo cambien readReviews/writeReviews y la subida de la
// imagen. El documento de reseña conserva exactamente la forma pedida:
//
//   {
//     userId, productId, rating, comment, imageUrl, createdAt,
//     userName,  // copia del nombre visible (evita otra lectura a users)
//     orderId,   // orden que demuestra la compra (la usa la regla de Firestore)
//     reviewId   // id del documento: `${userId}_${productId}`
//   }
//
// El id determinista `${userId}_${productId}` es lo que hace imposible la
// reseña duplicada, también del lado del servidor.
//
// Equivalencias con Firestore:
//   - reviews        -> colección "reviews"
//   - orders         -> colección "orders" (aquí: orderService.listOrders)
//   - imageUrl       -> downloadURL de Firebase Storage
//   - createdAt      -> serverTimestamp()
//   - verificación   -> firebase/firestore.rules (get() sobre la orden)

import { readCollection, writeCollection } from "./storageService.js";
import { listOrders } from "./orderService.js";

const REVIEWS_KEY = "surfskate_reviews";

export const MAX_COMMENT_LENGTH = 800;
export const MIN_COMMENT_LENGTH = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Estados de orden que acreditan la compra. */
export const COMPLETED_ORDER_STATUSES = ["completed", "entregada"];

/** Motivos por los que un usuario puede o no publicar. */
export const REVIEW_BLOCK = {
  LOGIN: "login",
  NO_PURCHASE: "no-purchase",
  ALREADY_REVIEWED: "already-reviewed",
};

export const REVIEW_MESSAGES = {
  [REVIEW_BLOCK.LOGIN]: "Debes iniciar sesión para publicar una reseña.",
  [REVIEW_BLOCK.NO_PURCHASE]:
    "Solo los clientes que han comprado este producto pueden dejar una reseña.",
  [REVIEW_BLOCK.ALREADY_REVIEWED]: "Ya has publicado una reseña para este producto.",
};

const REVIEWS_SEED = [
  {
    userId: "user-002",
    productId: "board-001",
    rating: 5,
    comment:
      "La usé tres semanas en Jacó y se comporta muy bien con oleaje pequeño. Se infla rápido y la bolsa entra completa en el maletero.",
    imageUrl: null,
    userName: "Francisco Quirós",
    orderId: "order-demo-0001",
  },
  {
    userId: "user-003",
    productId: "board-001",
    rating: 4,
    comment:
      "Muy estable y con buen acabado. Le quito una estrella porque la bomba incluida se siente frágil, pero la tabla vale cada colón.",
    imageUrl: null,
    userName: "Yordi Contreras",
    orderId: "order-demo-0002",
  },
  {
    userId: "user-002",
    productId: "apparel-005",
    rating: 5,
    comment:
      "Talla fiel y la suela agarra bien en la tabla. Después de dos meses de uso diario siguen enteras.",
    imageUrl: null,
    userName: "Francisco Quirós",
    orderId: "order-demo-0003",
  },
];

/** Reseñas de demostración con fechas ya publicadas (solo la primera vez). */
function seedReviews() {
  const day = 24 * 60 * 60 * 1000;
  return REVIEWS_SEED.map((review, index) => ({
    reviewId: `${review.userId}_${review.productId}`,
    ...review,
    createdAt: new Date(Date.now() - (index + 2) * 3 * day).toISOString(),
  }));
}

/** @returns {any[]} */
function readReviews() {
  return readCollection(REVIEWS_KEY, seedReviews());
}

/** @param {any[]} list */
function writeReviews(list) {
  try {
    writeCollection(REVIEWS_KEY, list);
  } catch {
    throw new Error(
      "No se pudo guardar la reseña: el almacenamiento del navegador está lleno. Intenta con una imagen más pequeña."
    );
  }
}

/** Identificador determinista: un usuario solo puede tener una reseña por producto. */
export function buildReviewId(userId, productId) {
  return `${userId}_${productId}`;
}

/** Nombre visible del autor; se guarda como copia dentro de la reseña. */
export function displayNameOf(user) {
  if (!user) return "Cliente";
  const name = String(user.name ?? "").trim();
  if (name) return name;
  const email = String(user.email ?? "").trim();
  return email ? email.split("@")[0] : "Cliente";
}

// ----------------------------- Órdenes -----------------------------

/** Las órdenes nuevas usan `items`; las existentes guardan `lines`. */
function orderItems(order) {
  if (Array.isArray(order.items)) return order.items;
  if (Array.isArray(order.lines)) return order.lines;
  return [];
}

function isCompleted(order) {
  return COMPLETED_ORDER_STATUSES.includes(String(order.status ?? "").toLowerCase());
}

function itemProductId(item) {
  return String(item.productId ?? item.id ?? "");
}

/**
 * Busca la orden que demuestra la compra del producto por parte del usuario.
 * @param {string} userId
 * @param {string} productId
 * @returns {Promise<{ orderId: string, order: any } | null>}
 */
export async function findPurchaseOrder(userId, productId) {
  if (!userId || !productId) return null;

  const orders = await listOrders();
  const owned = orders.filter((order) => order.userId === userId && isCompleted(order));
  const matching = owned.find((order) =>
    orderItems(order).some((item) => itemProductId(item) === productId)
  );

  return matching ? { orderId: matching.id, order: matching } : null;
}

// ----------------------------- Consultas -----------------------------

/**
 * Reseñas publicadas de un producto, de la más reciente a la más antigua.
 * @param {string} productId
 * @returns {Promise<any[]>}
 */
export async function listReviews(productId) {
  return readReviews()
    .filter((review) => review.productId === productId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((review) => ({ ...review }));
}

/**
 * Promedio, total y distribución de 1 a 5 estrellas.
 * @param {any[]} reviews
 */
export function summarizeReviews(reviews) {
  const total = reviews.length;
  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((review) => Number(review.rating) === stars).length;
    return { stars, count, percent: total ? Math.round((count / total) * 100) : 0 };
  });

  const sum = reviews.reduce((acc, review) => acc + (Number(review.rating) || 0), 0);
  const average = total ? sum / total : 0;

  return { total, average, distribution };
}

/**
 * @param {string} productId
 * @returns {Promise<{ total: number, average: number, distribution: { stars: number, count: number, percent: number }[] }>}
 */
export async function getProductReviewSummary(productId) {
  return summarizeReviews(await listReviews(productId));
}

/**
 * Reseña del usuario para ese producto (o null).
 * @param {string} productId
 * @param {string} userId
 */
export async function getReviewByUser(productId, userId) {
  if (!userId) return null;
  const review = readReviews().find(
    (item) => item.productId === productId && item.userId === userId
  );
  return review ? { ...review } : null;
}

/**
 * Aplica las reglas de negocio de publicación.
 * @param {{ id?: string } | null} user usuario de la sesión
 * @param {string} productId
 * @returns {Promise<{ allowed: boolean, reason: string|null, message: string, orderId: string|null }>}
 */
export async function getUserReviewPermission(user, productId) {
  if (!user?.id) {
    return {
      allowed: false,
      reason: REVIEW_BLOCK.LOGIN,
      message: REVIEW_MESSAGES[REVIEW_BLOCK.LOGIN],
      orderId: null,
    };
  }

  const existing = await getReviewByUser(productId, user.id);
  if (existing) {
    return {
      allowed: false,
      reason: REVIEW_BLOCK.ALREADY_REVIEWED,
      message: REVIEW_MESSAGES[REVIEW_BLOCK.ALREADY_REVIEWED],
      orderId: existing.orderId ?? null,
    };
  }

  const purchase = await findPurchaseOrder(user.id, productId);
  if (!purchase) {
    return {
      allowed: false,
      reason: REVIEW_BLOCK.NO_PURCHASE,
      message: REVIEW_MESSAGES[REVIEW_BLOCK.NO_PURCHASE],
      orderId: null,
    };
  }

  return { allowed: true, reason: null, message: "", orderId: purchase.orderId };
}

// ----------------------------- Imagen -----------------------------

/** Valida el archivo antes de leerlo o subirlo. */
export function validateReviewImage(file) {
  if (!file) return { ok: true };

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      ok: false,
      error: "Formato no permitido. Usa una imagen JPG, PNG o WebP.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "La imagen supera los 5 MB. Elige una más liviana." };
  }

  return { ok: true };
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("La imagen no se pudo procesar."));
    image.src = src;
  });
}

/**
 * Reduce la imagen para que quepa en el almacenamiento local y en Storage.
 * En producción este paso es opcional: Firebase Storage admite el archivo tal cual.
 */
async function compressImage(file, maxSize = 1200, quality = 0.82) {
  const dataUrl = await readAsDataURL(file);

  try {
    const image = await loadImage(dataUrl);
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    if (scale === 1 && file.size <= 350 * 1024) return dataUrl;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext("2d");
    if (!context) return dataUrl;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return dataUrl;
  }
}

/** Ruta usada en Firebase Storage: reviews/{productId}/{userId}/{fileName} */
export function buildReviewImagePath(productId, userId, fileName) {
  return `reviews/${productId}/${userId}/${fileName}`;
}

/**
 * Sube (o en el modo actual, prepara) la imagen de la reseña.
 * Con Firebase Storage: uploadBytes(ref(storage, path), file) + getDownloadURL().
 *
 * @param {File} file
 * @param {{ productId: string, userId: string }} target
 * @returns {Promise<{ imageUrl: string, path: string }>}
 */
export async function uploadReviewImage(file, { productId, userId }) {
  const check = validateReviewImage(file);
  if (!check.ok) throw new Error(check.error);
  if (!file) throw new Error("No hay imagen para subir.");

  const extension = (file.name?.split(".").pop() || "jpg").toLowerCase();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const path = buildReviewImagePath(productId, userId, fileName);

  const imageUrl = await compressImage(file);
  return { imageUrl, path };
}

// ----------------------------- Alta -----------------------------

/**
 * Publica una reseña. Revalida todo del lado del servicio: identidad,
 * compra completada, producto dentro de la orden, duplicados y campos.
 *
 * @param {{
 *   user: { id: string, name?: string, email?: string },
 *   productId: string,
 *   rating: number,
 *   comment: string,
 *   imageUrl?: string|null,
 * }} data
 */
export async function createReview({ user, productId, rating, comment, imageUrl = null }) {
  if (!user?.id) throw new Error(REVIEW_MESSAGES[REVIEW_BLOCK.LOGIN]);
  if (!productId) throw new Error("No se pudo identificar el producto.");

  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error("Selecciona una calificación de 1 a 5 estrellas.");
  }

  const text = String(comment ?? "").trim();
  if (!text) throw new Error("Escribe un comentario antes de publicar.");
  if (text.length < MIN_COMMENT_LENGTH) {
    throw new Error(`El comentario debe tener al menos ${MIN_COMMENT_LENGTH} caracteres.`);
  }
  if (text.length > MAX_COMMENT_LENGTH) {
    throw new Error(`El comentario no puede superar los ${MAX_COMMENT_LENGTH} caracteres.`);
  }

  const permission = await getUserReviewPermission(user, productId);
  if (permission.reason === REVIEW_BLOCK.NO_PURCHASE) {
    throw new Error(REVIEW_MESSAGES[REVIEW_BLOCK.NO_PURCHASE]);
  }
  if (permission.reason === REVIEW_BLOCK.ALREADY_REVIEWED) {
    throw new Error(REVIEW_MESSAGES[REVIEW_BLOCK.ALREADY_REVIEWED]);
  }

  const review = {
    reviewId: buildReviewId(user.id, productId),
    userId: user.id,
    productId,
    rating: value,
    comment: text,
    imageUrl: imageUrl || null,
    userName: displayNameOf(user),
    orderId: permission.orderId,
    createdAt: new Date().toISOString(),
  };

  const list = readReviews();
  if (list.some((item) => item.reviewId === review.reviewId)) {
    throw new Error(REVIEW_MESSAGES[REVIEW_BLOCK.ALREADY_REVIEWED]);
  }

  writeReviews([review, ...list]);
  return review;
}
