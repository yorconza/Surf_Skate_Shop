// src/js/crud-users.js
// Mantenimiento de Clientes: listar, buscar, filtrar por rol, crear, editar y eliminar.

import { listUsers, saveUser, deleteUser, ROLES } from "../services/usersService.js";
import { escapeHtml, showToast } from "./productCard.js";
import { buildForm, fillForm, readForm, showFormError } from "./adminForm.js";

const rowsBody = document.getElementById("admin-rows");
const emptyState = document.getElementById("admin-empty");
const searchInput = document.getElementById("admin-search");
const roleFilter = document.getElementById("admin-role-filter");
const countLabel = document.getElementById("admin-count");
const newButton = document.getElementById("btn-new");
const fieldsBox = document.getElementById("admin-form-fields");
const form = document.getElementById("admin-form");
const formModalElement = document.getElementById("form-modal");
const deleteModalElement = document.getElementById("delete-modal");
const modalTitle = document.getElementById("form-modal-title");
const deleteText = document.getElementById("delete-modal-text");
const deleteConfirm = document.getElementById("delete-confirm");

let users = [];
let allUsers = 0;
let query = "";
let role = "";
let editingId = null;
let pendingDelete = null;
let formModal = null;
let deleteModal = null;

function buildFields() {
  buildForm(fieldsBox, [
    { name: "name", label: "Nombre completo", type: "text", required: true, placeholder: "Ana Rojas" },
    { name: "email", label: "Correo", type: "text", required: true, placeholder: "ana@correo.com" },
    { name: "password", label: "Contraseña (solo al crear una cuenta nueva)", type: "text", placeholder: "Mínimo 6 caracteres" },
    {
      name: "role",
      label: "Rol",
      type: "select",
      required: true,
      options: ROLES.map((item) => ({ value: item, label: item === "admin" ? "Administrador" : "Cliente" })),
    },
    { name: "phone", label: "Teléfono", type: "text", placeholder: "8888-0000" },
    { name: "address", label: "Dirección", type: "text", placeholder: "Calle, número, piso..." },
    { name: "city", label: "Ciudad", type: "text", placeholder: "Puntarenas, Costa Rica" },
    { name: "active", label: "Cuenta activa", type: "checkbox", default: true },
  ]);
}

function roleLabel(value) {
  return value === "admin" ? "Administrador" : "Cliente";
}

function render() {
  rowsBody.innerHTML = users
    .map(
      (user) => `
      <tr>
        <td>
          <p class="admin-name mb-0">${escapeHtml(user.name)}</p>
          <p class="admin-muted mb-0">${escapeHtml(user.id)}</p>
        </td>
        <td>${escapeHtml(user.email)}</td>
        <td>
          ${
            user.role === "admin"
              ? '<span class="pill pill--ok">Administrador</span>'
              : '<span class="pill">Cliente</span>'
          }
        </td>
        <td>${user.phone ? escapeHtml(user.phone) : '<span class="admin-muted">—</span>'}</td>
        <td>${user.address ? escapeHtml(user.address) : '<span class="admin-muted">—</span>'}</td>
        <td>
          ${
            user.active !== false
              ? '<span class="pill pill--ok">Activa</span>'
              : '<span class="pill pill--off">Inactiva</span>'
          }
        </td>
        <td>
          <div class="admin-actions">
            <button type="button" class="btn-icon" data-edit="${escapeHtml(user.id)}">Editar</button>
            <button type="button" class="btn-icon btn-icon--danger" data-delete="${escapeHtml(user.id)}">Eliminar</button>
          </div>
        </td>
      </tr>`
    )
    .join("");

  emptyState.hidden = users.length > 0;
  countLabel.textContent = `${users.length} de ${allUsers} cuentas`;
}

async function refresh() {
  users = await listUsers({ q: query, role });
  allUsers = (await listUsers()).length;
  render();
}

function openForm(user = null) {
  editingId = user ? user.id : null;
  modalTitle.textContent = user ? "Editar cliente" : "Nuevo cliente";
  fillForm(fieldsBox, user || { role: "cliente", active: true });
  formModal.show();
}

function openDelete(user) {
  pendingDelete = user;
  deleteText.textContent = `¿Eliminar la cuenta de "${user.name}"? Esta acción no se puede deshacer.`;
  deleteModal.show();
}

async function handleSave(event) {
  event.preventDefault();

  try {
    const values = readForm(fieldsBox);
    await saveUser(values, editingId);
    formModal.hide();
    await refresh();
    showToast(editingId ? "Cuenta actualizada." : "Cuenta creada.", "success");
    editingId = null;
  } catch (error) {
    showFormError(fieldsBox, error.message);
  }
}

async function handleDelete() {
  if (!pendingDelete) return;

  const removed = pendingDelete;
  try {
    await deleteUser(removed.id);
    deleteModal.hide();
    await refresh();
    showToast(`Cuenta de "${removed.name}" eliminada.`, "success");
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
    refresh();
  });

  roleFilter.addEventListener("change", () => {
    role = roleFilter.value;
    refresh();
  });

  rowsBody.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-edit]");
    if (editButton) {
      const user = users.find((item) => item.id === editButton.dataset.edit);
      if (user) openForm(user);
      return;
    }

    const deleteButton = event.target.closest("[data-delete]");
    if (deleteButton) {
      const user = users.find((item) => item.id === deleteButton.dataset.delete);
      if (user) openDelete(user);
    }
  });
}

init();
