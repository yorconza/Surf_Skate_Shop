// src/js/productReviews.js
// Sección de reseñas verificadas de pages/product.html.
// Consulta las reseñas, pinta el resumen y solo muestra el formulario cuando
// reviewsService confirma que el usuario compró el producto y no lo ha reseñado.

import { escapeHtml, showToast } from "./productCard.js";
import { getCurrentUser } from "./navbar.js";
import { getUserById } from "../services/usersService.js";
import { notify } from "../services/notificationService.js";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_COMMENT_LENGTH,
  REVIEW_BLOCK,
  createReview,
  getUserReviewPermission,
  listReviews,
  summarizeReviews,
  uploadReviewImage,
  validateReviewImage,
} from "../services/reviewsService.js";

const STAR_PATH =
  "M8 1.2l2 4.06 4.48.65-3.24 3.16.76 4.46L8 11.48l-4 2.1.76-4.46L1.52 5.96 6 5.26z";

const section = document.getElementById("reviews-section");

const els = {
  average: document.getElementById("reviews-average"),
  averageStars: document.getElementById("reviews-average-stars"),
  count: document.getElementById("reviews-count"),
  distribution: document.getElementById("reviews-distribution"),
  notice: document.getElementById("reviews-notice"),
  list: document.getElementById("reviews-list"),
  empty: document.getElementById("reviews-empty"),
  form: document.getElementById("review-form"),
  stars: document.getElementById("review-stars"),
  ratingHint: document.getElementById("review-rating-hint"),
  comment: document.getElementById("review-comment"),
  counter: document.getElementById("review-counter"),
  file: document.getElementById("review-image"),
  preview: document.getElementById("review-image-preview"),
  previewImg: document.getElementById("review-image-preview-img"),
  removeImage: document.getElementById("review-image-remove"),
  error: document.getElementById("review-error"),
  submit: document.getElementById("review-submit"),
  reset: document.getElementById("review-reset"),
};

/** @type {string|null} */
let productId = null;
/** @type {{ id: string, name?: string, email?: string } | null} */
let currentUser = null;
/** @type {File|null} */
let selectedFile = null;
/** @type {string|null} */
let previewUrl = null;
let rating = 0;
let hoverRating = 0;
let bound = false;

function starSVG(className) {
  return `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
}

/** Estrellas de solo lectura. */
function starsHTML(value) {
  const rounded = Math.round(Number(value) || 0);
  return Array.from({ length: 5 }, (_, index) =>
    starSVG(`review-star${index < rounded ? " is-on" : ""}`)
  ).join("");
}

function initials(name) {
  return (
    String(name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "SS"
  );
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric" });
}

// ----------------------------- Pintado -----------------------------

/** @param {any[]} reviews */
function paintSummary(reviews) {
  const { total, average, distribution } = summarizeReviews(reviews);

  els.average.textContent = average.toFixed(1);
  els.averageStars.innerHTML = starsHTML(average);
  els.averageStars.setAttribute("aria-label", `${average.toFixed(1)} de 5 estrellas`);
  els.count.textContent = total === 1 ? "1 reseña publicada" : `${total} reseñas publicadas`;

  els.distribution.innerHTML = distribution
    .map(
      (row) => `
      <li class="reviews-distribution-row">
        <span class="reviews-distribution-stars">${row.stars} ${starSVG("review-star is-on")}</span>
        <span class="reviews-distribution-bar">
          <span class="reviews-distribution-fill" style="width: ${row.percent}%"></span>
        </span>
        <span class="reviews-distribution-count">${row.count}</span>
      </li>`
    )
    .join("");
}

/** @param {any} review */
function reviewCardHTML(review) {
  const name = escapeHtml(review.userName || "Cliente");
  const image = review.imageUrl
    ? `<img class="review-card-image" src="${escapeHtml(review.imageUrl)}" alt="Foto publicada por ${name}" loading="lazy" />`
    : "";

  return `
    <article class="review-card">
      <header class="review-card-head">
        <span class="review-avatar" aria-hidden="true">${escapeHtml(initials(review.userName))}</span>
        <div class="review-card-meta">
          <p class="review-author">${name}</p>
          <p class="review-date">${escapeHtml(formatDate(review.createdAt))}</p>
        </div>
        ${
          review.orderId
            ? `<span class="review-verified">Compra verificada</span>`
            : ""
        }
      </header>
      <div class="review-card-rating" role="img" aria-label="Calificación: ${Number(review.rating) || 0} de 5 estrellas">
        ${starsHTML(review.rating)}
      </div>
      <p class="review-comment">${escapeHtml(review.comment)}</p>
      ${image}
    </article>`;
}

/** @param {any[]} reviews */
function paintList(reviews) {
  els.list.innerHTML = reviews.map(reviewCardHTML).join("");
  const empty = reviews.length === 0;
  els.list.hidden = empty;
  els.empty.hidden = !empty;
}

function showNotice(message, { withLoginLink = false } = {}) {
  els.notice.innerHTML = withLoginLink
    ? `<p class="mb-2">${escapeHtml(message)}</p>
       <a class="review-notice-link" href="./login.html">Iniciar sesión</a>`
    : `<p class="mb-0">${escapeHtml(message)}</p>`;
  els.notice.hidden = false;
}

function hideNotice() {
  els.notice.hidden = true;
  els.notice.innerHTML = "";
}

async function refresh() {
  const reviews = await listReviews(productId);
  paintSummary(reviews);
  paintList(reviews);
  return reviews;
}

// ----------------------------- Estrellas -----------------------------

function paintStars(value) {
  Array.from(els.stars.children).forEach((button) => {
    const starValue = Number(button.dataset.value);
    const on = starValue <= value;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-checked", String(starValue === rating));
    button.tabIndex = rating === starValue || (!rating && starValue === 1) ? 0 : -1;
  });

  els.ratingHint.textContent = rating
    ? `Tu calificación: ${rating} de 5 estrellas`
    : "Toca las estrellas para calificar.";
  els.ratingHint.classList.toggle("review-hint--error", false);
}

function buildStars() {
  els.stars.innerHTML = Array.from(
    { length: 5 },
    (_, index) => `
      <button type="button" class="review-star-button" role="radio" data-value="${index + 1}"
        aria-checked="false" aria-label="${index + 1} ${index === 0 ? "estrella" : "estrellas"}">
        ${starSVG("review-star")}
      </button>`
  ).join("");
  paintStars(0);
}

// ----------------------------- Imagen -----------------------------

function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  selectedFile = null;
  els.previewImg.removeAttribute("src");
  els.preview.hidden = true;
  els.file.value = "";
}

function showPreview(file) {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  els.previewImg.src = previewUrl;
  els.preview.hidden = false;
}

// ----------------------------- Formulario -----------------------------

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
}

function clearError() {
  els.error.hidden = true;
  els.error.textContent = "";
}

function resetForm() {
  rating = 0;
  hoverRating = 0;
  els.comment.value = "";
  els.counter.textContent = "0";
  clearPreview();
  clearError();
  paintStars(0);
}

async function resolveAuthor() {
  if (!currentUser) return null;
  const profile = await getUserById(currentUser.id);
  return { ...currentUser, name: profile?.name || currentUser.name || currentUser.email };
}

async function onSubmit(event) {
  event.preventDefault();
  clearError();

  if (!rating) {
    showError("La calificación es obligatoria: elige de 1 a 5 estrellas.");
    els.stars.querySelector(".review-star-button")?.focus();
    return;
  }

  const comment = els.comment.value.trim();
  if (!comment) {
    showError("El comentario es obligatorio.");
    els.comment.classList.add("is-invalid");
    els.comment.focus();
    return;
  }

  if (selectedFile) {
    const check = validateReviewImage(selectedFile);
    if (!check.ok) {
      showError(check.error);
      return;
    }
  }

  els.submit.disabled = true;
  els.submit.textContent = "Publicando…";

  try {
    const author = await resolveAuthor();
    if (!author) throw new Error("Debes iniciar sesión para publicar una reseña.");

    let imageUrl = null;

    if (selectedFile) {
      const uploaded = await uploadReviewImage(selectedFile, {
        productId,
        userId: author.id,
      });
      imageUrl = uploaded.imageUrl;
    }

    await createReview({ user: author, productId, rating, comment, imageUrl });

    resetForm();
    els.form.hidden = true;
    hideNotice();
    showNotice("¡Gracias! Tu reseña se publicó correctamente.");
    await refresh();
    showToast("Reseña publicada.", "success");
    notify("¡Gracias por tu reseña!", "Tu reseña fue publicada correctamente.", {
      url: `/pages/product.html?id=${encodeURIComponent(productId)}`,
      tag: `review-${productId}`,
    });
  } catch (error) {
    showError(error.message);
    showToast(error.message, "danger");
  } finally {
    els.submit.disabled = false;
    els.submit.textContent = "Publicar reseña";
  }
}

function bindEvents() {
  if (bound) return;
  bound = true;

  els.stars.addEventListener("click", (event) => {
    const button = event.target.closest("[data-value]");
    if (!button) return;
    rating = Number(button.dataset.value);
    clearError();
    paintStars(rating);
  });

  els.stars.addEventListener("pointerover", (event) => {
    const button = event.target.closest("[data-value]");
    if (!button) return;
    hoverRating = Number(button.dataset.value);
    paintStars(hoverRating);
  });

  els.stars.addEventListener("pointerleave", () => {
    hoverRating = 0;
    paintStars(rating);
  });

  els.stars.addEventListener("keydown", (event) => {
    if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    rating = Math.min(5, Math.max(1, (hoverRating || rating || 1) + step));
    paintStars(rating);
    els.stars.querySelector(`[data-value="${rating}"]`)?.focus();
  });

  els.comment.addEventListener("input", () => {
    els.counter.textContent = String(els.comment.value.length);
    els.comment.classList.remove("is-invalid");
    clearError();
  });

  els.file.addEventListener("change", () => {
    const file = els.file.files?.[0] ?? null;
    clearError();

    if (!file) {
      clearPreview();
      return;
    }

    const check = validateReviewImage(file);
    if (!check.ok) {
      clearPreview();
      showError(check.error);
      return;
    }

    selectedFile = file;
    showPreview(file);
  });

  els.removeImage.addEventListener("click", () => {
    clearPreview();
    clearError();
  });

  els.reset.addEventListener("click", () => resetForm());
  els.form.addEventListener("submit", onSubmit);
}

// ----------------------------- Arranque -----------------------------

/**
 * @param {{ id: string, name?: string }} product
 */
export async function mountReviews(product) {
  if (!section) return;

  productId = product.id;
  currentUser = getCurrentUser();

  els.comment.setAttribute("maxlength", String(MAX_COMMENT_LENGTH));
  els.comment.setAttribute(
    "placeholder",
    "¿Cómo se portó el producto? Cuéntanos qué tal la calidad, la talla o el envío."
  );
  els.file.setAttribute("accept", ALLOWED_IMAGE_TYPES.join(","));
  buildStars();
  bindEvents();

  try {
    await refresh();
  } catch (error) {
    console.error("No se pudieron cargar las reseñas:", error);
    els.list.hidden = true;
    els.empty.hidden = false;
  }

  try {
    const permission = await getUserReviewPermission(currentUser, productId);

    if (permission.allowed) {
      hideNotice();
      els.form.hidden = false;
      return;
    }

    els.form.hidden = true;
    showNotice(permission.message, {
      withLoginLink: permission.reason === REVIEW_BLOCK.LOGIN,
    });
  } catch (error) {
    console.error("No se pudo verificar la compra:", error);
    els.form.hidden = true;
  }
}
