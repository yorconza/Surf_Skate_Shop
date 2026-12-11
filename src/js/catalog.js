// src/js/catalog.js

import { getAllProducts } from "../services/productsService.js";
import { mountProductCards } from "./productCard.js";

// =========================================
// 1. LÓGICA DEL SCROLL (Navbar y Barra Sticky)
// =========================================
const mainNavbar = document.getElementById('main-navbar');
const stickyBar = document.getElementById('sticky-filter-bar');
let lastScrollY = window.scrollY;

if (mainNavbar && stickyBar) {
  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    const navHeight = mainNavbar.offsetHeight; // Obtenemos la altura real del navbar

    // Si bajamos y pasamos la altura del navbar
    if (currentScrollY > lastScrollY && currentScrollY > navHeight) {
      // Ocultar navbar (subirlo)
      mainNavbar.style.transform = 'translateY(-100%)';
      // Pegar la barra sticky al tope de la pantalla (0px)
      stickyBar.style.top = '0px';
    } else {
      // Si subimos, mostrar navbar
      mainNavbar.style.transform = 'translateY(0)';
      // Bajar la barra sticky justo debajo del navbar
      stickyBar.style.top = `${navHeight}px`;
    }

    // Efecto de sombra para la barra sticky
    if (currentScrollY > navHeight) {
      stickyBar.classList.add('is-stuck');
    } else {
      stickyBar.classList.remove('is-stuck');
    }

    lastScrollY = currentScrollY;
  });
}

// =========================================
// 2. LÓGICA DE FILTROS Y RENDERIZADO
// =========================================
const grid = document.getElementById("catalog-grid");

if (grid) {
  const searchInput = document.getElementById("search-input");
  const sportFilter = document.getElementById("sport-filter");
  const categoryFilter = document.getElementById("category-filter");
  const maxPriceFilter = document.getElementById("max-price-filter");
  const countLabel = document.getElementById("catalog-count");
  const emptyState = document.getElementById("catalog-empty");
  const clearButton = document.getElementById("btn-clear-filters");
  const titleLabel = document.getElementById("catalog-title");

  const CATEGORY_LABELS = {
    tablas: "Tablas",
    ropa: "Ropa",
    calzado: "Calzado",
    "ropa,calzado": "Ropa y calzado",
  };

  // Título según los filtros: "Calzado de Skate", "Tablas", "Surf", "Todo el catálogo"...
  const buildTitle = ({ sport, category }) => {
    const categoryLabel = CATEGORY_LABELS[category.replace(/\s+/g, "").toLowerCase()] || "";
    if (categoryLabel && sport) return `${categoryLabel} de ${sport}`;
    return categoryLabel || sport || "Todo el catálogo";
  };

  const PRODUCT_PAGE = "./product.html";
  const CATEGORY_WORDS = ["tablas", "ropa", "calzado"];

  // Marca la opción que coincida (sin importar mayúsculas/espacios); si no existe, "Todos".
  const setSelect = (select, value) => {
    const wanted = String(value || "").replace(/\s+/g, "").toLowerCase();
    const option = [...select.options].find((o) => o.value.toLowerCase() === wanted);
    select.value = option ? option.value : "";
  };

  // Estado inicial desde la URL: catalog.html?sport=Skate&category=Calzado&q=vans&max=100
  const params = new URLSearchParams(window.location.search);
  let sportParam = params.get("sport") || "";
  let categoryParam = params.get("category") || "";
  const typeParam = params.get("type") || "";

  // Compatibilidad con enlaces viejos (?sport=Ropa, ?sport=Ropa,Calzado, ?type=board)
  if (!categoryParam && sportParam) {
    const parts = sportParam.split(",").map((p) => p.trim().toLowerCase());
    if (parts.every((p) => CATEGORY_WORDS.includes(p))) {
      categoryParam = sportParam;
      sportParam = "";
    }
  }
  if (!categoryParam && typeParam === "board") categoryParam = "Tablas";
  if (!categoryParam && typeParam === "apparel") categoryParam = "Ropa,Calzado";

  setSelect(sportFilter, sportParam);
  setSelect(categoryFilter, categoryParam);
  if (params.get("q")) searchInput.value = params.get("q");
  if (params.get("max")) maxPriceFilter.value = params.get("max");

  const readState = () => ({
    sport: sportFilter.value,
    category: categoryFilter.value,
    q: searchInput.value.trim(),
    max: maxPriceFilter.value,
  });

  const writeUrl = (state) => {
    const next = new URLSearchParams();
    if (state.sport) next.set("sport", state.sport);
    if (state.category) next.set("category", state.category);
    if (state.q) next.set("q", state.q);
    if (state.max) next.set("max", state.max);

    const query = next.toString();
    const path = window.location.pathname.replace(/\/{2,}/g, "/");
  window.history.replaceState(null, "", query ? `?${query}` : path);
  };

  const render = async () => {
    const state = readState();
    writeUrl(state);
    if (titleLabel) titleLabel.textContent = buildTitle(state);

    let products;
    try {
      products = await getAllProducts({
        sport: state.sport,
        category: state.category,
        q: state.q,
        maxPrice: state.max || null,
      });
    } catch (error) {
      console.error("No se pudo cargar el catálogo:", error);
      grid.innerHTML = "";
      grid.hidden = true;
      emptyState.hidden = false;
      countLabel.textContent = "No se pudo cargar el catálogo";
      return;
    }

    if (products.length) {
      grid.hidden = false;
      emptyState.hidden = true;
      mountProductCards(grid, products, { productPage: PRODUCT_PAGE });
    } else {
      grid.innerHTML = "";
      grid.hidden = true;
      emptyState.hidden = false;
    }

    countLabel.textContent = products.length === 1 ? "1 producto" : `${products.length} productos`;
  };

  let debounce;
  const renderDebounced = (delay = 220) => {
    clearTimeout(debounce);
    debounce = setTimeout(render, delay);
  };

  searchInput.addEventListener("input", () => renderDebounced());
  sportFilter.addEventListener("change", render);
  categoryFilter.addEventListener("change", render);
  maxPriceFilter.addEventListener("input", () => renderDebounced(320));

  clearButton.addEventListener("click", () => {
    searchInput.value = "";
    sportFilter.value = "";
    categoryFilter.value = "";
    maxPriceFilter.value = "";
    render();
    searchInput.focus();
  });

  render();
}