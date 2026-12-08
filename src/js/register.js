// src/js/register.js
import { register, loginWithGoogle } from "../services/authService.js";
import { auth } from "../config/firebase.js";
import { getCurrentUser } from "./navbar.js";
import { formatPhoneCR, isValidPhoneCR } from "./formatters.js";

const form = document.getElementById("register-form");
const message = document.getElementById("register-message");
const googleButton = document.getElementById("btn-google-register");
const submit = form.querySelector("button[type='submit']");

const phoneInput = document.getElementById("reg-phone");
phoneInput.addEventListener("input", () => {
  phoneInput.value = formatPhoneCR(phoneInput.value);
});

form.addEventListener("submit", async (event) => {
  const phone = phoneInput.value.trim();
  if (phone && !isValidPhoneCR(phone)) {
    message.textContent = "El teléfono debe tener 8 dígitos (formato CR: 8888-8888).";
    submit.disabled = false;
    return;
  }
  try {
    await register({
      name: document.getElementById("reg-name").value,
      email: document.getElementById("reg-email").value,
      password: document.getElementById("reg-password").value,
      address: document.getElementById("reg-address").value,
      phone,
      city: document.getElementById("reg-city").value,
    });
  } catch (error) {
    message.textContent = error.message;
    submit.disabled = false;
  }
});

googleButton.addEventListener("click", async () => {
  message.textContent = "";
  try {
    await loginWithGoogle();
  } catch (error) {
    message.textContent = error.message;
  }
});

// Si ya hay sesión iniciada, no mostrar el login: ir directo al perfil o al panel.
auth.authStateReady().then(() => {
  if (!auth.currentUser) return;
  const isAdmin = getCurrentUser()?.role === "admin";
  window.location.replace(isAdmin ? "./crud-boards.html" : "./profile.html");
});