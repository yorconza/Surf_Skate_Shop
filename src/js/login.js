// src/js/login.js
// Login de demostración: @admin.com → crud-boards; cualquier otro → pages/profile.

import { login } from "../services/authService.js";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("login-email");
const passwordInput = document.getElementById("login-password");
const message = document.getElementById("login-message");

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  message.textContent = "";

  try {
    login(emailInput.value, passwordInput.value, {
      redirectAdmin: "./crud-boards.html",
      redirectClient: "../pages/profile.html",
    });
  } catch (error) {
    message.textContent = error.message;
  }
});