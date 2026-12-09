// src/js/register.js
import { register, loginWithGoogle, logout } from "../services/authService.js";
import { auth } from "../config/firebase.js";
import { getCurrentUser } from "./navbar.js";
import { formatPhoneCR, isValidPhoneCR } from "./formatters.js";

const form = document.getElementById("register-form");
const message = document.getElementById("register-message");
const googleButton = document.getElementById("btn-google-register");
const submit = form.querySelector("button[type='submit']");
const phoneInput = document.getElementById("reg-phone");

function setMessage(text, ok = false) {
  message.textContent = text;
  message.classList.toggle("text-danger", !ok);
  message.classList.toggle("text-success", ok);
}

phoneInput?.addEventListener("input", () => {
  phoneInput.value = formatPhoneCR(phoneInput.value);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("");

  const phone = phoneInput?.value.trim() ?? "";
  if (phone && !isValidPhoneCR(phone)) {
    setMessage("El teléfono debe tener 8 dígitos (formato CR: 8888-8888).");
    return;
  }

  submit.disabled = true;
  try {
    await register({
      name: document.getElementById("reg-name").value,
      email: document.getElementById("reg-email").value,
      password: document.getElementById("reg-password").value,
      address: document.getElementById("reg-address").value,
      phone,
      city: document.getElementById("reg-city")?.value ?? "",
    });

    // La cuenta ya quedó guardada en Auth y Firestore: cerramos la sesión
    // para que el usuario inicie sesión de forma explícita.
    await logout();
    form.reset();
    setMessage("¡Cuenta creada con éxito! Redirigiendo al inicio de sesión…", true);
    setTimeout(() => window.location.replace("./login.html"), 1800);
  } catch (error) {
    setMessage(error.message);
    submit.disabled = false;
  }
});

googleButton.addEventListener("click", async () => {
  setMessage("");
  try {
    await loginWithGoogle();
  } catch (error) {
    setMessage(error.message);
  }
});

// Si ya hay sesión iniciada, no mostrar el registro.
auth.authStateReady().then(() => {
  if (!auth.currentUser) return;
  const isAdmin = getCurrentUser()?.role === "admin";
  window.location.replace(isAdmin ? "./crud-boards.html" : "./profile.html");
});