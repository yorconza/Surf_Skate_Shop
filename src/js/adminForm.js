// src/js/adminForm.js
// Genera los formularios de las pantallas de administración a partir de una
// configuración de campos, y lee/escribe sus valores.

import { escapeHtml } from "./productCard.js";
import { uploadImage } from "../services/uploadService.js";

function sizeRowHTML(label = "", stock = "") {
  return `
    <div class="size-row" data-size-row>
      <input class="form-control custom-input" type="text" data-size-label placeholder="Talla" value="${escapeHtml(label)}" />
      <input class="form-control custom-input" type="number" min="0" step="1" data-size-stock placeholder="Stock" value="${escapeHtml(stock)}" />
      <button type="button" class="btn-icon btn-icon--danger" data-remove-size>Quitar</button>
    </div>
  `;
}

function fieldHTML(field) {
  const id = `field-${field.name}`;
  const common = `id="${id}" data-field="${field.name}" data-type="${field.type}"${field.required ? " required" : ""}`;
  const placeholder = escapeHtml(field.placeholder || "");
  const requiredMark = field.required ? ' <span aria-hidden="true">*</span>' : "";

  if (field.type === "checkbox") {
    return `
      <div class="col-md-6 admin-field">
        <div class="form-check mt-4">
          <input class="form-check-input" type="checkbox" ${common} ${field.default ? "checked" : ""} />
          <label class="form-check-label" for="${id}">${escapeHtml(field.label)}</label>
        </div>
      </div>
    `;
  }

  const label = `<label class="form-label" for="${id}">${escapeHtml(field.label)}${requiredMark}</label>`;

  if (field.type === "select") {
    const options = (field.options || [])
      .map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`)
      .join("");
    return `
      <div class="col-md-6 admin-field">
        ${label}
        <select class="form-select custom-input" ${common}>${options}</select>
      </div>
    `;
  }

  if (field.type === "textarea") {
    return `
      <div class="col-12 admin-field">
        ${label}
        <textarea class="form-control custom-input" rows="3" ${common} placeholder="${placeholder}"></textarea>
      </div>
    `;
  }

  // Imagen: archivo (se sube a Supabase) o URL pegada a mano.
  if (field.type === "image") {
    return `
      <div class="col-12 admin-field">
        ${label}
        <input class="form-control custom-input mb-2" type="file" accept="image/jpeg,image/png,image/webp" data-image-file />
        <input class="form-control custom-input" type="text" id="${id}" data-field="${field.name}" data-type="text" placeholder="…o pega una URL de imagen" />
      </div>
    `;
  }

  if (field.type === "sizes") {
    return `
      <div class="col-12 admin-field">
        <label class="form-label">${escapeHtml(field.label)}</label>
        <div data-sizes>${sizeRowHTML()}</div>
        <button type="button" class="btn-icon mt-2" data-add-size>Agregar talla</button>
        <p class="admin-muted mt-2 mb-0">El stock total se calcula sumando las tallas.</p>
      </div>
    `;
  }

  const min = field.min !== undefined ? ` min="${field.min}"` : "";
  const step = field.step ? ` step="${field.step}"` : "";

  return `
    <div class="col-md-6 admin-field">
      ${label}
      <input class="form-control custom-input" type="${field.type}" ${common} placeholder="${placeholder}"${min}${step} />
    </div>
  `;
}

/**
 * Dibuja los campos dentro del contenedor.
 * @param {HTMLElement} container
 * @param {Array} fields
 */
export function buildForm(container, fields) {
  container.innerHTML = `
    <p class="form-error" data-form-error hidden></p>
    <div class="row g-3">${fields.map(fieldHTML).join("")}</div>
  `;

  container.addEventListener("click", (event) => {
    if (event.target.closest("[data-add-size]")) {
      const box = container.querySelector("[data-sizes]");
      box.insertAdjacentHTML("beforeend", sizeRowHTML());
      return;
    }

    const removeButton = event.target.closest("[data-remove-size]");
    if (removeButton) {
      const row = removeButton.closest("[data-size-row]");
      const box = row.parentElement;
      row.remove();
      if (!box.querySelector("[data-size-row]")) {
        box.insertAdjacentHTML("beforeend", sizeRowHTML());
      }
    }
  });
}

/** @param {HTMLElement} container */
export function clearFormError(container) {
  const box = container.querySelector("[data-form-error]");
  if (box) {
    box.hidden = true;
    box.textContent = "";
  }
}

/**
 * @param {HTMLElement} container
 * @param {string} message
 */
export function showFormError(container, message) {
  const box = container.querySelector("[data-form-error]");
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
  box.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/**
 * @param {HTMLElement} container
 * @param {Record<string, any>} values
 */
export function fillForm(container, values = {}) {
  clearFormError(container);

  // Limpia cualquier archivo elegido en una edición anterior.
  container.querySelectorAll("[data-image-file]").forEach((input) => {
    input.value = "";
  });

  container.querySelectorAll("[data-field]").forEach((input) => {
    const name = input.dataset.field;
    const value = values[name];

    if (input.dataset.type === "checkbox") {
      input.checked = Boolean(value);
    } else {
      input.value = value === undefined || value === null ? "" : value;
    }
  });

  const sizesBox = container.querySelector("[data-sizes]");
  if (sizesBox) {
    const sizes = Array.isArray(values.sizes) && values.sizes.length
      ? values.sizes
      : [{ label: "", stock: "" }];
    sizesBox.innerHTML = sizes.map((size) => sizeRowHTML(size.label, size.stock)).join("");
  }
}

/**
 * @param {HTMLElement} container
 * @returns {Record<string, any>}
 */
export function readForm(container) {
  const values = {};

  container.querySelectorAll("[data-field]").forEach((input) => {
    const name = input.dataset.field;

    if (input.dataset.type === "checkbox") {
      values[name] = input.checked;
    } else if (input.dataset.type === "number") {
      values[name] = input.value === "" ? "" : Number(input.value);
    } else {
      values[name] = input.value.trim();
    }
  });

  const sizesBox = container.querySelector("[data-sizes]");
  if (sizesBox) {
    values.sizes = Array.from(sizesBox.querySelectorAll("[data-size-row]")).map((row) => ({
      label: row.querySelector("[data-size-label]").value.trim(),
      stock: Number(row.querySelector("[data-size-stock]").value) || 0,
    }));
  }

  return values;
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Si el formulario tiene un archivo elegido, lo sube a Supabase y deja la URL
 * resultante en values[field]. Si no hay archivo, no cambia nada.
 */
export async function uploadFormImage(container, values, field = "imageUrl") {
  const file = container.querySelector("[data-image-file]")?.files?.[0];
  if (!file) return values;

  if (!IMAGE_TYPES.includes(file.type)) throw new Error("La imagen debe ser JPG, PNG o WebP.");
  if (file.size > IMAGE_MAX_BYTES) throw new Error("La imagen supera los 5 MB.");

  const extension = (file.name.split(".").pop() || "jpg").toLowerCase();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { url } = await uploadImage(file, `products/${name}`);

  values[field] = url;
  return values;
}