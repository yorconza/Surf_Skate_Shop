// src/js/cart.js
// Carrito y cierre de compra. Dibuja las líneas guardadas por cartService,
// permite cambiar cantidades o quitar productos y registra la orden al pagar.
//
// El cobro real y el descuento de stock quedan para la capa de negocio/Firebase:
// aquí solo se llama a createOrder() del orderService.

import { getCart, updateQuantity, removeFromCart, clearCart } from "../services/cartService.js";
import { createOrder } from "../services/orderService.js";
import { getCurrentUser } from "./navbar.js";
import { ensureNotifications, notifyOrderCreated } from "../services/notificationService.js";
import { escapeHtml, formatPrice, showToast } from "./productCard.js";
import { getUserById } from "../services/usersService.js";
import {
  formatCardNumber,
  formatCvc,
  formatExpiry,
  formatPhoneCR,
  isValidCardNumber,
  isValidCvc,
  isValidExpiry,
  isValidPhoneCR,
} from "./formatters.js";

const SHIPPING = 15;

const itemsBox = document.getElementById("cart-items");
const clearButton = document.getElementById("btn-clear-cart");
const payButton = document.getElementById("btn-pay");
const overlay = document.getElementById("success-overlay");

const els = {
  count: document.getElementById("summary-count"),
  subtotal: document.getElementById("summary-subtotal"),
  shipping: document.getElementById("summary-shipping"),
  total: document.getElementById("summary-total"),
  name: document.getElementById("ship-name"),
  email: document.getElementById("ship-email"),
  phone: document.getElementById("ship-phone"),
  address: document.getElementById("ship-address"),
  city: document.getElementById("ship-city"),
  cardNumber: document.getElementById("card-number"),
  cardExp: document.getElementById("card-exp"),
  cardCvc: document.getElementById("card-cvc"),
};

function bindMask(input, formatter) {
  if (!input) return;
  input.addEventListener("input", () => {
    input.value = formatter(input.value);
  });
}

bindMask(els.phone, formatPhoneCR);
bindMask(els.cardNumber, formatCardNumber);
bindMask(els.cardExp, formatExpiry);
bindMask(els.cardCvc, formatCvc);

const emptyStateHTML = `
  <div class="text-center py-4">
    <p class="text-white-50 font-inter mb-3">Tu carrito está vacío.</p>
    <a href="./catalog.html" class="btn btn-light rounded-2 px-4 py-2 fw-semibold">Ver catálogo</a>
  </div>
`;

function lineHTML(line) {
  const size = line.size ? `Talla: ${escapeHtml(line.size)}` : "Talla única";
  return `
    <div class="cart-item d-flex align-items-center pb-3 mb-3 border-bottom border-secondary"
         data-line data-id="${escapeHtml(line.id)}" data-size="${escapeHtml(line.size ?? "")}">
      <img src="${escapeHtml(line.imageUrl)}" alt="${escapeHtml(line.name)}" class="cart-item-img rounded-1">
      <div class="cart-item-info flex-grow-1 ms-3">
        <h3 class="h6 mb-1 text-white">${escapeHtml(line.name)}</h3>
        <p class="text-white-50 small mb-1 font-inter">${size}</p>
        <p class="fw-bold mb-0 font-inter text-white">${formatPrice(line.price * line.quantity)}</p>
      </div>
      <div class="cart-item-actions d-flex flex-column align-items-end gap-2">
        <button type="button" class="btn-delete border-0 bg-transparent p-0 mb-1" data-remove aria-label="Quitar ${escapeHtml(line.name)}">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11v1z"/></svg>
        </button>
        <div class="qty-control">
          <button type="button" class="qty-btn" data-step="-1" aria-label="Quitar una unidad">-</button>
          <input type="number" value="${line.quantity}" readonly aria-label="Cantidad">
          <button type="button" class="qty-btn" data-step="1" aria-label="Agregar una unidad">+</button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  const cart = getCart();
  const units = cart.reduce((total, line) => total + line.quantity, 0);
  const subtotal = cart.reduce((total, line) => total + line.price * line.quantity, 0);
  const shipping = cart.length ? SHIPPING : 0;

  itemsBox.innerHTML = cart.length ? cart.map(lineHTML).join("") : emptyStateHTML;

  const label = units === 1 ? "Subtotal (1 artículo)" : `Subtotal (${units} artículos)`;
  els.count.textContent = label;
  els.subtotal.textContent = formatPrice(subtotal);
  els.shipping.textContent = formatPrice(shipping);
  els.total.textContent = formatPrice(subtotal + shipping);

  clearButton.disabled = cart.length === 0;
  payButton.disabled = cart.length === 0;
}

itemsBox.addEventListener("click", (event) => {
  const row = event.target.closest("[data-line]");
  if (!row) return;

  const id = row.dataset.id;
  const size = row.dataset.size || null;
  const line = getCart().find((item) => item.id === id && (item.size ?? null) === size);
  if (!line) return;

  if (event.target.closest("[data-remove]")) {
    removeFromCart(id, size);
    render();
    return;
  }

  const stepButton = event.target.closest("[data-step]");
  if (stepButton) {
    const next = line.quantity + Number(stepButton.dataset.step);
    const result = next > line.stock
      ? { ok: false, message: `Solo quedan ${line.stock} unidades de "${line.name}".` }
      : { ok: true };

    if (!result.ok) {
      showToast(result.message, "danger");
      return;
    }

    updateQuantity(id, next, size);
    render();
  }
});

clearButton.addEventListener("click", () => {
  clearCart();
  render();
  showToast("Carrito vacío.", "success");
});

async function fillFromSession() {
  const session = getCurrentUser();
  if (!session) return;

  // Con sesión iniciada, el aviso "¿Ya tienes cuenta?" sobra.
  document.getElementById("login-hint")?.remove();

  // Trae el perfil completo de Firestore (teléfono, dirección, ciudad).
  const profile = (await getUserById(session.id).catch(() => null)) ?? session;

  els.name.value ||= profile.name ?? "";
  els.email.value ||= profile.email ?? "";
  els.phone.value ||= formatPhoneCR(profile.phone ?? "");
  els.address.value ||= profile.address ?? "";
  els.city.value ||= profile.city ?? "";
}

function markInvalid(fields) {
  fields.forEach((field) => {
    if (!field) return;
    field.classList.add("is-invalid");
    field.addEventListener("input", () => field.classList.remove("is-invalid"), { once: true });
  });
}

/** @returns {{ ok: boolean, error?: string }} */
function validateShipping() {
  const required = [els.name, els.email, els.phone, els.address];
  const missing = required.filter((field) => !field || !field.value.trim());

  if (missing.length) {
    markInvalid(missing);
    return { ok: false, error: "Completa los datos de envío marcados." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(els.email.value.trim())) {
    markInvalid([els.email]);
    return { ok: false, error: "Revisa el correo electrónico." };
  }

  if (!isValidPhoneCR(els.phone.value)) {
    markInvalid([els.phone]);
    return { ok: false, error: "El teléfono debe tener 8 dígitos (formato CR: 8888-8888)." };
  }

  return { ok: true };
}

/** @returns {{ ok: boolean, error?: string }} */
function validatePayment() {
  const missing = [els.cardNumber, els.cardExp, els.cardCvc].filter(
    (field) => !field || !field.value.trim()
  );

  if (missing.length) {
    markInvalid(missing);
    return { ok: false, error: "Completa los datos de pago marcados." };
  }

  if (!isValidCardNumber(els.cardNumber.value)) {
    markInvalid([els.cardNumber]);
    return { ok: false, error: "El número de tarjeta debe tener 16 dígitos." };
  }

  if (!isValidExpiry(els.cardExp.value)) {
    markInvalid([els.cardExp]);
    return { ok: false, error: "La fecha de expiración no es válida o ya venció." };
  }

  if (!isValidCvc(els.cardCvc.value)) {
    markInvalid([els.cardCvc]);
    return { ok: false, error: "El CVC debe tener 3 o 4 dígitos." };
  }

  return { ok: true };
}

function paymentMethod() {
  const last4 = els.cardNumber?.value.replace(/\D/g, "").slice(-4);
  return last4 ? `Tarjeta (simulada) ····${last4}` : "Tarjeta (simulada)";
}

function showSuccess(order) {
  document.getElementById("success-order").textContent = `${order.id} · ${formatPrice(order.total)}`;
  document.getElementById("success-receipt").href = `./receipt.html?order=${encodeURIComponent(order.id)}`;
  overlay.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("success-receipt").focus();
}

function hideSuccess() {
  overlay.hidden = true;
  document.body.style.overflow = "";
}

overlay.addEventListener("click", (event) => {
  if (event.target === overlay) hideSuccess();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !overlay.hidden) hideSuccess();
});

payButton.addEventListener("click", async () => {
  const cart = getCart();
  if (!cart.length) return showToast("Tu carrito está vacío.", "danger");

  if (!getCurrentUser()) {
    showToast("Inicia sesión para completar la compra.", "danger");
    setTimeout(() => (window.location.href = "./login.html"), 1200);
    return;
  }

  const check = validateShipping();
  if (!check.ok) return showToast(check.error, "danger");

  const paymentCheck = validatePayment();
  if (!paymentCheck.ok) return showToast(paymentCheck.error, "danger");

  payButton.disabled = true;
  payButton.textContent = "Procesando…";
  // Pide permiso de notificaciones (solo la primera vez) mientras se procesa el pago.
  const notificationsReady = ensureNotifications(getCurrentUser().id);

  try {
    const subtotal = cart.reduce((total, line) => total + line.price * line.quantity, 0);
    const user = getCurrentUser();

    const order = await createOrder({
      userId: user?.id ?? null,
      customer: {
        name: els.name.value.trim(),
        email: els.email.value.trim(),
        phone: els.phone.value.trim(),
        address: [els.address.value.trim(), els.city?.value.trim()].filter(Boolean).join(", "),
      },
      lines: cart.map((line) => ({
        productId: line.id,
        productName: line.name,
        size: line.size,
        quantity: line.quantity,
        unitPrice: line.price,
      })),
      subtotal,
      shipping: SHIPPING,
      total: subtotal + SHIPPING,
      paymentMethod: paymentMethod(),
      // El pago es simulado y se aprueba al instante: la orden queda completada,
      // que es lo que habilita las reseñas verificadas del producto.
      status: "completed",
      paymentStatus: "simulated",
    });

    clearCart();
    render();
    showSuccess(order);
    notificationsReady.then((granted) => {
      if (granted) notifyOrderCreated(order);
    });
  } catch (error) {
    showToast(error.message, "danger");
  } finally {
    payButton.disabled = false;
    payButton.innerHTML = `Pagar Ahora
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M4 8a.5.5 0 0 1 .5-.5h5.793L8.146 5.354a.5.5 0 1 1 .708-.708l3 3a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708-.708L10.293 8.5H4.5A.5.5 0 0 1 4 8z"/></svg>`;
  }
});

fillFromSession();
render();
