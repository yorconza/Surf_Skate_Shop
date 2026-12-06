// src/js/product.js
// Ficha de producto: lee el ?id de la URL, pinta los datos, gestiona la talla
// y controla la compra.

import { getProductById, getRelatedProducts } from "../services/productsService.js";
import { addToCart } from "../services/cartService.js";
import { mountProductCards, showToast, formatPrice } from "./productCard.js";
import { mountReviews } from "./productReviews.js";

const view = document.getElementById("product-view");
const loading = document.getElementById("product-loading");
const notFound = document.getElementById("product-not-found");

const els = {
  image: document.getElementById("product-image"),
  meta: document.getElementById("product-meta"),
  name: document.getElementById("product-name"),
  price: document.getElementById("product-price"),
  stock: document.getElementById("product-stock"),
  specs: document.getElementById("product-specs"),
  description: document.getElementById("product-description"),
  brand: document.getElementById("fact-brand"),
  sport: document.getElementById("fact-sport"),
  category: document.getElementById("fact-category"),
  reference: document.getElementById("fact-id"),
  form: document.getElementById("product-form"),
  qtyInput: document.getElementById("qty-input"),
  qtyMinus: document.getElementById("qty-minus"),
  qtyPlus: document.getElementById("qty-plus"),
  addButton: document.getElementById("add-to-cart"),
  sizeBlock: document.getElementById("size-block"),
  sizeOptions: document.getElementById("size-options"),
  sizeHint: document.getElementById("size-hint"),
  relatedSection: document.getElementById("related-section"),
  relatedGrid: document.getElementById("related-grid"),
  breadcrumbSport: document.getElementById("breadcrumb-sport"),
  breadcrumbProduct: document.getElementById("breadcrumb-product"),
};

/** @type {import("../data/mockData.js").Product|null} */
let currentProduct = null;
/** @type {string|null} */
let selectedSize = null;

/** @param {import("../data/mockData.js").Product} product */
function hasSizes(product) {
  return Array.isArray(product.sizes) && product.sizes.length > 0;
}

/** Stock de la talla elegida (o del producto si no tiene tallas). */
function availableStock() {
  if (!currentProduct) return 0;
  if (!hasSizes(currentProduct)) return currentProduct.stock;
  if (!selectedSize) return 0;
  const size = currentProduct.sizes.find((item) => item.label === selectedSize);
  return size ? size.stock : 0;
}

function setQuantity(value) {
  const max = Math.max(availableStock(), 1);
  const next = Math.min(Math.max(Number(value) || 1, 1), max);
  els.qtyInput.max = String(max);
  els.qtyInput.value = String(next);
}

function updateStockLabel() {
  if (!currentProduct) return;

  if (hasSizes(currentProduct) && !selectedSize) {
    const availableSizes = currentProduct.sizes.filter((size) => size.stock > 0).length;
    els.stock.textContent =
      availableSizes > 0 ? `Disponible en ${availableSizes} tallas` : "Agotado";
    els.stock.className = availableSizes > 0 ? "product-stock" : "product-stock product-stock--out";
    return;
  }

  const stock = availableStock();
  const sizeLabel = selectedSize ? `Talla ${selectedSize}` : "";

  if (stock <= 0) {
    els.stock.textContent = sizeLabel ? `${sizeLabel} agotada` : "Agotado";
    els.stock.className = "product-stock product-stock--out";
  } else if (stock <= 3) {
    els.stock.textContent = sizeLabel ? `${sizeLabel} · últimas ${stock} unidades` : `Últimas ${stock} unidades`;
    els.stock.className = "product-stock product-stock--low";
  } else {
    els.stock.textContent = sizeLabel ? `${sizeLabel} · ${stock} en stock` : `Disponible · ${stock} en stock`;
    els.stock.className = "product-stock";
  }
}

/** @param {{ label: string, stock: number }} size */
function selectSize(size) {
  selectedSize = size.label;

  Array.from(els.sizeOptions.children).forEach((button) => {
    const isSelected = button.dataset.size === selectedSize;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  els.sizeHint.hidden = true;
  els.sizeHint.classList.remove("product-size-hint--error");
  els.sizeHint.textContent = "Elige una talla para agregar al carrito.";

  updateStockLabel();
  setQuantity(1);
}

/** @param {import("../data/mockData.js").Product} product */
function renderSizes(product) {
  selectedSize = null;
  els.sizeOptions.innerHTML = "";

  if (!hasSizes(product)) {
    els.sizeBlock.hidden = true;
    return;
  }

  els.sizeBlock.hidden = false;
  product.sizes.forEach((size) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "size-option";
    button.dataset.size = size.label;
    button.textContent = size.label;
    button.disabled = size.stock <= 0;
    button.setAttribute("aria-pressed", "false");
    if (size.stock <= 0) {
      button.setAttribute("aria-label", `Talla ${size.label} agotada`);
      button.title = "Agotada";
    }
    button.addEventListener("click", () => selectSize(size));
    els.sizeOptions.appendChild(button);
  });
}

/** @param {import("../data/mockData.js").Product} product */
function paintProduct(product) {
  const soldOut = product.stock <= 0;

  document.title = `${product.name} — Surf & Skate Shop`;

  els.image.src = product.imageUrl;
  els.image.alt = product.name;
  els.meta.textContent = `${product.brand} · ${product.sport}`;
  els.name.textContent = product.name;
  els.price.textContent = formatPrice(product.price);
  els.specs.textContent = product.specs;
  els.description.textContent = product.description;

  els.brand.textContent = product.brand;
  els.sport.textContent = product.sport;
  els.category.textContent = product.category;
  els.reference.textContent = product.id;

  els.breadcrumbSport.textContent = product.sport;
  els.breadcrumbSport.href = `./catalog.html?sport=${encodeURIComponent(product.sport)}`;
  els.breadcrumbProduct.textContent = product.name;

  renderSizes(product);

  els.qtyInput.disabled = soldOut;
  els.qtyMinus.disabled = soldOut;
  els.qtyPlus.disabled = soldOut;
  els.addButton.disabled = soldOut;
  els.addButton.textContent = soldOut ? "Sin stock" : "Agregar al carrito";

  updateStockLabel();
  setQuantity(1);
}

function showNotFound() {
  loading.hidden = true;
  view.hidden = true;
  notFound.hidden = false;
  document.title = "Producto no encontrado — Surf & Skate Shop";
}

function bindEvents() {
  els.qtyMinus.addEventListener("click", () => setQuantity(Number(els.qtyInput.value) - 1));
  els.qtyPlus.addEventListener("click", () => setQuantity(Number(els.qtyInput.value) + 1));
  els.qtyInput.addEventListener("change", () => setQuantity(els.qtyInput.value));

  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!currentProduct) return;

    if (hasSizes(currentProduct) && !selectedSize) {
      els.sizeHint.hidden = false;
      els.sizeHint.classList.add("product-size-hint--error");
      els.sizeHint.textContent = "Elige una talla para agregar al carrito.";
      return;
    }

    if (availableStock() <= 0) {
      showToast("Este producto está agotado.", "danger");
      return;
    }

    const result = addToCart(currentProduct, Number(els.qtyInput.value) || 1, selectedSize);
    showToast(result.message, result.ok ? "success" : "danger");
  });
}

async function init() {
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) return showNotFound();

  try {
    const product = await getProductById(id);
    if (!product) return showNotFound();

    currentProduct = product;
    paintProduct(product);
    bindEvents();

    loading.hidden = true;
    view.hidden = false;

    mountReviews(product);

    const related = await getRelatedProducts(product, 4);
    if (related.length) {
      mountProductCards(els.relatedGrid, related, { productPage: "./product.html" });
    } else {
      els.relatedSection.hidden = true;
    }
  } catch (error) {
    console.error("No se pudo cargar el producto:", error);
    showNotFound();
  }
}

init();
