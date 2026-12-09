// src/js/crud-apparel.js
// Mantenimiento de Ropa y Calzado: listar, buscar, crear, editar y eliminar.
// El stock total lo calcula apparelService sumando las tallas.

import { listApparel, saveApparel, deleteApparel } from "../services/apparelService.js";
import { setProductFeatured } from "../services/productsService.js";
import { listBrands } from "../services/brandsService.js";
import { escapeHtml, showToast, formatPrice } from "./productCard.js";
import { buildForm, fillForm, readForm, showFormError, uploadFormImage } from "./adminForm.js";

const rowsBody = document.getElementById("admin-rows");
const emptyState = document.getElementById("admin-empty");
const searchInput = document.getElementById("admin-search");
const countLabel = document.getElementById("admin-count");
const newButton = document.getElementById("btn-new");
const fieldsBox = document.getElementById("admin-form-fields");
const form = document.getElementById("admin-form");
const formModalElement = document.getElementById("form-modal");
const deleteModalElement = document.getElementById("delete-modal");
const modalTitle = document.getElementById("form-modal-title");
const deleteText = document.getElementById("delete-modal-text");
const deleteConfirm = document.getElementById("delete-confirm");

let products = [];
let query = "";
let editingId = null;
let pendingDelete = null;
let formModal = null;
let deleteModal = null;

function buildFields(brands) {
  buildForm(fieldsBox, [
    { name: "name", label: "Nombre", type: "text", required: true, placeholder: "Hoodie Wave Washed" },
    {
      name: "brand",
      label: "Marca",
      type: "select",
      required: true,
      options: brands.map((brand) => ({ value: brand.name, label: brand.name })),
    },
    {
      name: "sport",
      label: "Deporte",
      type: "select",
      required: true,
      options: [
        { value: "Surf", label: "Surf" },
        { value: "Skate", label: "Skate" },
      ],
    },
    {
      name: "category",
      label: "Categoría",
      type: "select",
      required: true,
      options: [
        { value: "Ropa", label: "Ropa" },
        { value: "Calzado", label: "Calzado" },
      ],
    },
    { name: "price", label: "Precio (USD)", type: "number", required: true, min: 1, step: "0.01" },
    { name: "imageUrl", label: "Imagen (sube un archivo o pega una URL)", type: "image", required: true },
    { name: "specs", label: "Especificaciones", type: "text", placeholder: "Algodón 320 g · Tallas S–XL" },
    { name: "description", label: "Descripción", type: "textarea" },
    { name: "sizes", label: "Tallas y stock por talla", type: "sizes" },
    {
      name: "featured",
      label: "Mostrar en los destacados de la portada",
      type: "checkbox",
    },
  ]);
}

function sizeSummary(product) {
  if (!Array.isArray(product.sizes) || !product.sizes.length) return "—";
  return product.sizes.map((size) => `${size.label}: ${size.stock}`).join(" · ");
}

function visibleProducts() {
  const text = query.trim().toLowerCase();
  if (!text) return products;
  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(text) || product.brand.toLowerCase().includes(text)
  );
}

function render() {
  const list = visibleProducts();

  rowsBody.innerHTML = list
    .map(
      (product) => `
      <tr>
        <td><img class="admin-thumb" src="${escapeHtml(product.imageUrl)}" alt="" loading="lazy" /></td>
        <td>
          <p class="admin-name mb-0">${escapeHtml(product.name)}</p>
          <p class="admin-muted mb-0">${escapeHtml(product.id)}</p>
        </td>
        <td>${escapeHtml(product.brand)}</td>
        <td>${escapeHtml(product.sport)}</td>
        <td>${escapeHtml(product.category)}</td>
        <td>${formatPrice(product.price)}</td>
        <td>
          ${
            product.stock > 0
              ? `<span class="pill pill--ok">${product.stock}</span>`
              : '<span class="pill pill--off">Agotado</span>'
          }
        </td>
        <td class="admin-muted">${escapeHtml(sizeSummary(product))}</td>
        <td>
          <button type="button" class="btn-icon${product.featured ? " is-on" : ""}" data-featured="${escapeHtml(product.id)}">
            ${product.featured ? "★ Destacado" : "☆ Destacar"}
          </button>
        </td>
        <td>
          <div class="admin-actions">
            <button type="button" class="btn-icon" data-edit="${escapeHtml(product.id)}">Editar</button>
            <button type="button" class="btn-icon btn-icon--danger" data-delete="${escapeHtml(product.id)}">Eliminar</button>
          </div>
        </td>
      </tr>`
    )
    .join("");

  emptyState.hidden = list.length > 0;
  countLabel.textContent = `${list.length} de ${products.length} prendas`;
}

async function refresh() {
  products = await listApparel();
  render();
}

function openForm(product = null) {
  editingId = product ? product.id : null;
  modalTitle.textContent = product ? "Editar prenda" : "Nueva prenda";
  fillForm(
    fieldsBox,
    product || { sport: "Surf", category: "Ropa", sizes: [{ label: "", stock: "" }] }
  );
  formModal.show();
}

function openDelete(product) {
  pendingDelete = product;
  deleteText.textContent = `¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`;
  deleteModal.show();
}

async function handleSave(event) {
  event.preventDefault();

  try {
    const values = readForm(fieldsBox);
    await uploadFormImage(fieldsBox, values);
    await saveApparel(values, editingId);
    formModal.hide();
    await refresh();
    showToast(editingId ? "Prenda actualizada." : "Prenda creada.", "success");
    editingId = null;
  } catch (error) {
    showFormError(fieldsBox, error.message);
  }
}

async function toggleFeatured(product) {
  try {
    await setProductFeatured(product.id, !product.featured);
    await refresh();
    showToast(
      product.featured
        ? `"${product.name}" ya no aparece en destacados.`
        : `"${product.name}" agregada a los destacados.`,
      "success"
    );
  } catch (error) {
    showToast(error.message, "danger");
  }
}

async function handleDelete() {
  if (!pendingDelete) return;

  const removed = pendingDelete;
  try {
    await deleteApparel(removed.id);
    deleteModal.hide();
    await refresh();
    showToast(`"${removed.name}" eliminada.`, "success");
  } catch (error) {
    deleteModal.hide();
    showToast(error.message, "danger");
  } finally {
    pendingDelete = null;
  }
}

async function init() {
  if (!window.bootstrap) {
    console.error("Bootstrap no está disponible: los modales no funcionarán.");
    return;
  }

  formModal = new window.bootstrap.Modal(formModalElement);
  deleteModal = new window.bootstrap.Modal(deleteModalElement);

  const brands = await listBrands();
  buildFields(brands);

  await refresh();

  newButton.addEventListener("click", () => openForm());
  form.addEventListener("submit", handleSave);
  deleteConfirm.addEventListener("click", handleDelete);

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    render();
  });

  rowsBody.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit]");
    if (editButton) {
      const product = products.find((item) => item.id === editButton.dataset.edit);
      if (product) openForm(product);
      return;
    }

    const featuredButton = event.target.closest("[data-featured]");
    if (featuredButton) {
      const product = products.find((item) => item.id === featuredButton.dataset.featured);
      if (product) toggleFeatured(product);
      return;
    }

    const deleteButton = event.target.closest("[data-delete]");
    if (deleteButton) {
      const product = products.find((item) => item.id === deleteButton.dataset.delete);
      if (product) openDelete(product);
    }
  });
}

init();