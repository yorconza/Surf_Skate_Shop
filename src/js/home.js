// src/js/home.js
// Selección de productos destacados que se muestra en la portada.

import { getFeaturedProducts } from "../services/productsService.js";
import { mountProductCards } from "./productCard.js";

const grid = document.getElementById("featured-grid");

if (grid) {
  getFeaturedProducts(4)
    .then((products) => {
      mountProductCards(grid, products, { productPage: "./pages/product.html" });
    })
    .catch((error) => {
      console.error("No se pudieron cargar los destacados:", error);
      grid.innerHTML = '<p class="text-muted font-inter">No se pudo cargar la selección de productos.</p>';
    });
}
