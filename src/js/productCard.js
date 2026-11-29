// src/js/productCard.js
// Tarjeta de producto y aviso flotante, compartidos por la portada,
// el catálogo y (más adelante) la página de producto.

import { getProductById } from "../services/productsService.js";
import { addToCart } from "../services/cartService.js";

const ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
}

export function formatPrice(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

/**
 * Devuelve el HTML de una tarjeta (incluye su columna de Bootstrap).
 * @param {import("../data/mockData.js").Product} product
 * @param {{ productPage?: string }} options
 */
export function productCardHTML(product, { productPage = "./pages/product.html" } = {}) {
  const isOut = product.stock <= 0;
  const isLow = !isOut && product.stock <= 3;
  const needsSize = Array.isArray(product.sizes) && product.sizes.length > 0;
  const href = `${productPage}?id=${encodeURIComponent(product.id)}`;

  const stockClass = isOut ? "product-stock--out" : isLow ? "product-stock--low" : "";
  const stockText = isOut ? "Agotado" : isLow ? `Últimas ${product.stock} unidades` : "Disponible";

  return `
    <div class="col-6 col-md-4 col-xl-3">
      <article class="product-card h-100">
        <a class="product-card-link" href="${href}" aria-label="Ver ${escapeHtml(product.name)}">
          <img class="product-card-img" src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" loading="lazy" />
          ${isOut ? '<span class="product-badge">Agotado</span>' : ""}
        </a>
        <div class="product-card-body">
          <p class="product-meta">${escapeHtml(product.brand)} · ${escapeHtml(product.sport)}</p>
          <h2 class="product-name"><a href="${href}">${escapeHtml(product.name)}</a></h2>
          <p class="product-price">${formatPrice(product.price)}</p>
          <p class="product-stock ${stockClass}">${stockText}</p>
          ${
            needsSize && !isOut
              ? `<a class="btn custom-btn w-100 mt-3" href="${href}">Elegir talla</a>`
              : `<button type="button" class="btn custom-btn w-100 mt-3" data-add-to-cart="${escapeHtml(product.id)}" ${isOut ? "disabled" : ""}>${isOut ? "Sin stock" : "Agregar al carrito"}</button>`
          }
        </div>
      </article>
    </div>
  `;
}

const boundContainers = new WeakSet();

/**
 * Dibuja las tarjetas en el contenedor y enlaza el botón de carrito una sola vez.
 * @param {HTMLElement} container
 * @param {import("../data/mockData.js").Product[]} products
 * @param {{ productPage?: string }} options
 */
export function mountProductCards(container, products, options = {}) {
  container.innerHTML = products.map((product) => productCardHTML(product, options)).join("");

  if (boundContainers.has(container)) return;
  boundContainers.add(container);

  container.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-add-to-cart]");
    if (!button || button.disabled) return;

    button.disabled = true;
    const product = await getProductById(button.dataset.addToCart);
    const result = addToCart(product, 1);
    showToast(result.message, result.ok ? "success" : "danger");
    button.disabled = false;
  });
}

function getToastContainer() {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container position-fixed bottom-0 end-0 p-3";
    document.body.appendChild(container);
  }
  return container;
}

/**
 * Aviso flotante en lugar de alert().
 * @param {string} message
 * @param {"success"|"danger"} variant
 */
export function showToast(message, variant = "success") {
  const container = getToastContainer();

  const toast = document.createElement("div");
  toast.className = `toast align-items-center border-0 ${variant === "danger" ? "text-bg-danger" : "text-bg-dark"}`;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.innerHTML = `
    <div class="d-flex">
      <div class="toast-body font-inter">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
    </div>
  `;
  container.appendChild(toast);

  if (window.bootstrap && window.bootstrap.Toast) {
    const instance = new window.bootstrap.Toast(toast, { delay: 2800 });
    toast.addEventListener("hidden.bs.toast", () => toast.remove());
    instance.show();
  } else {
    setTimeout(() => toast.remove(), 2800);
  }
}
