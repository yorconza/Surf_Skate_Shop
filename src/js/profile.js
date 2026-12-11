// src/js/profile.js
// Perfil del usuario: carga la cuenta de la sesión (o una de demostración
// mientras authService no esté conectado) y guarda los cambios en usersService.

// src/js/profile.js
import { getUserById, saveUser } from "../services/usersService.js";
import { requireAuth, logout } from "../services/authService.js";
import { uploadImage } from "../services/uploadService.js";
import { enableNotifications, disableNotifications, notificationsEnabled, welcomeIfPending } from "../services/notificationService.js";
import { getCurrentUser, setCurrentUser } from "./navbar.js";
import { showToast } from "./productCard.js";
import { formatPhoneCR, isValidPhoneCR } from "./formatters.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

const els = {
  heading: document.getElementById("profile-heading"),
  role: document.getElementById("profile-role"),
  email: document.getElementById("profile-email"),
  avatar: document.getElementById("profile-avatar"),
  note: document.getElementById("profile-demo-note"),
  form: document.getElementById("profile-form"),
  name: document.getElementById("profile-name"),
  emailInput: document.getElementById("profile-email-input"),
  phone: document.getElementById("profile-phone"),
  address: document.getElementById("profile-address"),
  city: document.getElementById("profile-city"),
  photo: document.getElementById("profile-photo"),
  error: document.getElementById("profile-error"),
  notify: document.getElementById("btn-notifications"),
};

els.phone.addEventListener("input", () => {
  els.phone.value = formatPhoneCR(els.phone.value);
  els.phone.classList.remove("is-invalid");
});

/** @type {any|null} */
let user = null;

function initials(name) {
  return String(name ?? "").split(" ").filter(Boolean).slice(0, 2)
    .map((part) => part[0].toUpperCase()).join("") || "SS";
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
}

function clearError() {
  els.error.hidden = true;
  els.error.textContent = "";
}

function paintAvatar() {
  if (user.photoURL) {
    els.avatar.style.background = `center / cover url("${user.photoURL}")`;
    els.avatar.textContent = "";
  } else {
    els.avatar.style.background = "";
    els.avatar.textContent = initials(user.name);
  }
}

function paintNotifyButton() {
  if (!els.notify) return;
  const on = notificationsEnabled(user);
  els.notify.textContent = on ? "Desactivar notificaciones" : "Activar notificaciones";
}

function paint() {
  els.heading.textContent = user.name;
  els.role.textContent = user.role === "admin" ? "Administrador" : "Cliente";
  els.email.textContent = user.email;
  paintAvatar();

  els.name.value = user.name ?? "";
  els.emailInput.value = user.email ?? "";
  els.phone.value = formatPhoneCR(user.phone ?? "");
  els.phone.classList.remove("is-invalid");
  els.address.value = user.address ?? "";
  els.city.value = user.city ?? "";

  paintNotifyButton();
}

async function init() {
  if (!(await requireAuth())) return; // sin sesión → login.html
  if (els.note) els.note.hidden = true;

  user = await getUserById(getCurrentUser().id);
  if (!user) {
    showError("No se pudo cargar el perfil: el usuario no existe.");
    els.heading.textContent = "Sin datos";
    els.form.querySelector("button[type='submit']").disabled = true;
    return;
  }
  paint();
  welcomeIfPending(user.name);
}

els.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  if (!user) return;

  const phone = els.phone.value.trim();
  if (phone && !isValidPhoneCR(phone)) {
    els.phone.classList.add("is-invalid");
    showError("El teléfono debe tener 8 dígitos (formato CR: 8888-8888).");
    return;
  }

  const file = els.photo.files?.[0];
  if (file && !ALLOWED_TYPES.includes(file.type)) {
    showError("La foto debe ser JPG, PNG o WebP.");
    return;
  }
  if (file && file.size > MAX_BYTES) {
    showError("La foto supera los 5 MB.");
    return;
  }

  const submit = els.form.querySelector("button[type='submit']");
  submit.disabled = true;

  try {
    let photoURL;
    if (file) {
      const extension = (file.name.split(".").pop() || "jpg").toLowerCase();
      const uploaded = await uploadImage(file, `profiles/${user.id}/${Date.now()}.${extension}`);
      photoURL = uploaded.url;
    }

    const updated = await saveUser(
      {
        ...user,
        name: els.name.value.trim(),
        email: user.email, // el correo no se edita desde el perfil
        phone,
        address: els.address.value.trim(),
        city: els.city.value.trim(),
        ...(photoURL ? { photoURL } : {}),
      },
      user.id
    );

    user = updated;
    setCurrentUser(updated);
    els.photo.value = "";
    paint();
    showToast("Perfil actualizado.", "success");
  } catch (error) {
    showError(error.message);
  } finally {
    submit.disabled = false;
  }
});

// Vista previa local de la foto elegida
els.photo.addEventListener("change", () => {
  const file = els.photo.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    els.avatar.style.background = `center / cover url(${reader.result})`;
    els.avatar.textContent = "";
  };
  reader.readAsDataURL(file);
});

els.notify?.addEventListener("click", async () => {
  if (!user) return;
  els.notify.disabled = true;
  const turnOff = notificationsEnabled(user);
  const result = turnOff
    ? await disableNotifications(user.id)
    : await enableNotifications(user.id);
  if (result.ok) user = await getUserById(user.id);
  showToast(result.message, result.ok ? "success" : "danger");
  paintNotifyButton();
  els.notify.disabled = false;
});

document.getElementById("btn-logout")?.addEventListener("click", async () => {
  await logout();
  window.location.href = "./login.html";
});

init();