// src/js/login.js
import { login, loginWithGoogle, resetPassword } from "../services/authService.js";
import { auth } from "../config/firebase.js";
import { getCurrentUser } from "./navbar.js";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("login-email");
const passwordInput = document.getElementById("login-password");
const message = document.getElementById("login-message");
const googleButton = document.getElementById("btn-google-login");
const forgot = document.getElementById("forgot-password");
const submit = form.querySelector("button[type='submit']");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  submit.disabled = true;
  try {
    await login(emailInput.value, passwordInput.value);
  } catch (error) {
    message.textContent = error.message;
    submit.disabled = false;
  }
});

googleButton?.addEventListener("click", async () => {
  message.textContent = "";
  try {
    await loginWithGoogle();
  } catch (error) {
    message.textContent = error.message;
  }
});

forgot?.addEventListener("click", async (event) => {
  event.preventDefault();
  message.textContent = "";
  try {
    await resetPassword(emailInput.value);
    message.textContent = "Te enviamos un correo para restablecer la contraseña.";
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