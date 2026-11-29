// src/services/cartService.js
// Carrito de compras sobre localStorage, con soporte de talla.
// Cuando se conecte el proceso de compra con Firestore, este es el único
// archivo que debe cambiar: las páginas solo llaman a estas funciones.

const CART_KEY = "surfskate_cart";

/**
 * @typedef {Object} CartLine
 * @property {string} id
 * @property {string} name
 * @property {number} price
 * @property {string} imageUrl
 * @property {string|null} size
 * @property {number} stock    Stock disponible de esa talla (o del producto si no tiene tallas)
 * @property {number} quantity
 */

/** @returns {CartLine[]} */
export function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** @param {CartLine[]} cart */
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

/** @param {import("../data/mockData.js").Product} product */
function hasSizes(product) {
  return Array.isArray(product.sizes) && product.sizes.length > 0;
}

/**
 * Stock disponible de un producto en una talla concreta.
 * @param {import("../data/mockData.js").Product} product
 * @param {string|null} size
 */
function stockFor(product, size) {
  if (!hasSizes(product)) return Number(product.stock) || 0;
  const match = product.sizes.find((item) => item.label === size);
  return match ? Number(match.stock) || 0 : 0;
}

/**
 * Dos líneas son la misma solo si coinciden producto y talla.
 * @param {CartLine} line
 * @param {string} id
 * @param {string|null} size
 */
function isSameLine(line, id, size) {
  return line.id === id && (line.size ?? null) === (size ?? null);
}

/** @returns {number} total de unidades en el carrito */
export function getCartCount() {
  return getCart().reduce((total, line) => total + line.quantity, 0);
}

/** @returns {number} total en dólares */
export function getCartTotal() {
  return getCart().reduce((total, line) => total + line.price * line.quantity, 0);
}

/**
 * Agrega un producto respetando el stock (por talla cuando aplica).
 * @param {import("../data/mockData.js").Product} product
 * @param {number} quantity
 * @param {string|null} size
 * @returns {{ ok: boolean, message: string }}
 */
export function addToCart(product, quantity = 1, size = null) {
  if (!product) {
    return { ok: false, message: "Producto no encontrado." };
  }

  const sized = hasSizes(product);
  if (sized && !size) {
    return { ok: false, message: "Elige una talla antes de agregar el producto." };
  }

  const available = stockFor(product, size);
  if (available <= 0) {
    return {
      ok: false,
      message: sized ? `La talla ${size} está agotada.` : `"${product.name}" está agotado.`,
    };
  }

  const cart = getCart();
  const line = cart.find((item) => isSameLine(item, product.id, size));
  const inCart = line ? line.quantity : 0;

  if (inCart + quantity > available) {
    return {
      ok: false,
      message: sized
        ? `Solo quedan ${available} unidades de "${product.name}" en talla ${size}.`
        : `Solo quedan ${available} unidades de "${product.name}".`,
    };
  }

  if (line) {
    line.quantity += quantity;
    line.stock = available;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      size: size ?? null,
      stock: available,
      quantity,
    });
  }

  saveCart(cart);
  const label = sized ? `"${product.name}" (talla ${size})` : `"${product.name}"`;
  return { ok: true, message: `${label} agregado al carrito.` };
}

/**
 * Cambia la cantidad de una línea. Cantidad 0 o menor elimina la línea.
 * @param {string} id
 * @param {number} quantity
 * @param {string|null} size
 */
export function updateQuantity(id, quantity, size = null) {
  const cart = getCart()
    .map((line) =>
      isSameLine(line, id, size)
        ? { ...line, quantity: Math.min(Math.max(Number(quantity) || 0, 0), line.stock) }
        : line
    )
    .filter((line) => line.quantity > 0);
  saveCart(cart);
}

/**
 * @param {string} id
 * @param {string|null} size
 */
export function removeFromCart(id, size = null) {
  saveCart(getCart().filter((line) => !isSameLine(line, id, size)));
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
}
