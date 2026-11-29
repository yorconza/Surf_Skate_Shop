// src/js/crud-brands.js
// Mantenimiento de Marcas: listar, buscar, crear, editar y eliminar.
// Se muestra cuántos productos usan cada marca, porque el servicio bloquea
// el borrado de marcas en uso.

import { listBrands, saveBrand, deleteBrand } from "../services/brandsService.js";
import { getAllProducts } from "../services/productsService.js";
import { escapeHtml, showToast } from "./productCard.js";
import { buildForm, fillForm, readForm, showFormError } from "./adminForm.js";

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

let brands = [];
let products = [];
let query = "";
let editingId = null;
let pendingDelete = null;
let formModal = null;
let deleteModal = null;

function buildFields() {
  buildForm(fieldsBox, [
    { name: "name", label: "Nombre", type: "text", required: true, placeholder: "Nobre de la marca" },
    { name: "country", label: "País", type: "text", required: true, placeholder: "País" },
    { name: "active", label: "Marca activa", type: "checkbox", default: true },
  ]);
}

function usageCount(brand) {
  return products.filter(
    (product) => String(product.brand).toLowerCase() === brand.name.toLowerCase()
  ).length;
}

function visibleBrands() {
  const text = query.trim().toLowerCase();
  if (!text) return brands;
  return brands.filter(
    (brand) =>
      brand.name.toLowerCase().includes(text) || brand.country.toLowerCase().includes(text)
  );
}

function render() {
  const list = visibleBrands();

  rowsBody.innerHTML = list
    .map((brand) => {
      const usage = usageCount(brand);
      return `
        <tr>
          <td>
            <p class="admin-name mb-0">${escapeHtml(brand.name)}</p>
            <p class="admin-muted mb-0">${escapeHtml(brand.id)}</p>
          </td>
          <td>${escapeHtml(brand.country)}</td>
          <td>${usage === 1 ? "1 producto" : `${usage} productos`}</td>
          <td>
            ${
              brand.active !== false
                ? '<span class="pill pill--ok">Activa</span>'
                : '<span class="pill pill--off">Inactiva</span>'
            }
          </td>
          <td>
            <div class="admin-actions">
              <button type="button" class="btn-icon" data-edit="${escapeHtml(brand.id)}">Editar</button>
              <button type="button" class="btn-icon btn-icon--danger" data-delete="${escapeHtml(brand.id)}">Eliminar</button>
            </div>
          </td>
        </tr>`;
    })
    .join("");

  emptyState.hidden = list.length > 0;
  countLabel.textContent = `${list.length} de ${brands.length} marcas`;
}

async function refresh() {
  brands = await listBrands();
  products = await getAllProducts();
  render();
}

function openForm(brand = null) {
  editingId = brand ? brand.id : null;
  modalTitle.textContent = brand ? "Editar marca" : "Nueva marca";
  fillForm(fieldsBox, brand || { active: true });
  formModal.show();
}

function openDelete(brand) {
  pendingDelete = brand;
  const usage = usageCount(brand);
  deleteText.textContent =
    usage > 0
      ? `"${brand.name}" la usan ${usage} producto(s): no se va a poder eliminar hasta que cambies esa marca.`
      : `¿Eliminar "${brand.name}"? Esta acción no se puede deshacer.`;
  deleteModal.show();
}

async function handleSave(event) {
  event.preventDefault();

  try {
    const values = readForm(fieldsBox);
    await saveBrand(values, editingId);
    formModal.hide();
    await refresh();
    showToast(editingId ? "Marca actualizada." : "Marca creada.", "success");
    editingId = null;
  } catch (error) {
    showFormError(fieldsBox, error.message);
  }
}

async function handleDelete() {
  if (!pendingDelete) return;

  const removed = pendingDelete;
  try {
    await deleteBrand(removed.id);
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

  buildFields();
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
      const brand = brands.find((item) => item.id === editButton.dataset.edit);
      if (brand) openForm(brand);
      return;
    }

    const deleteButton = event.target.closest("[data-delete]");
    if (deleteButton) {
      const brand = brands.find((item) => item.id === deleteButton.dataset.delete);
      if (brand) openDelete(brand);
    }
  });
}

init();
