// src/services/notificationService.js
// Notificaciones con Firebase Cloud Messaging (FCM) y el service worker.
import { getMessaging, getToken, deleteToken, isSupported } from "firebase/messaging";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { app, db } from "../config/firebase.js";

const VAPID_KEY = "BOYhRQ4WIqkSTT2jSzOLHOM_jcV3U2Aw_AbtpLuKk7i4zUG9pBFzU5QmIXTVNPJMJBel7otSHCupHIAELD6M3Q4";
const SW_URL = "/firebase-messaging-sw.js";
const OPT_OUT_KEY = "surfskate_notifications_off";
const WELCOME_KEY = "surfskate_welcome_pending";

function optedOut() {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

function setOptOut(value) {
  try {
    if (value) localStorage.setItem(OPT_OUT_KEY, "1");
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    // almacenamiento no disponible: se ignora
  }
}

/** ¿Se pueden mostrar notificaciones ahora? (permiso concedido y no desactivadas) */
export function notificationsAllowed() {
  return "Notification" in window && Notification.permission === "granted" && !optedOut();
}

/** Pide permiso, obtiene el token FCM y lo guarda en users/{uid}.fcmToken */
export async function enableNotifications(uid) {
  try {
    if (!(await isSupported()) || !("Notification" in window)) {
      return { ok: false, message: "Este navegador no soporta notificaciones." };
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { ok: false, message: "Permiso de notificaciones denegado." };
    }
    const registration = await navigator.serviceWorker.register(SW_URL);
    await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    await updateDoc(doc(db, "users", uid), { fcmToken: token });
    setOptOut(false);
    return { ok: true, message: "Notificaciones activadas." };
  } catch (error) {
    return { ok: false, message: `No se pudo activar: ${error.message}` };
  }
}

/** Borra el token (del navegador y de Firestore) y recuerda que el usuario no las quiere. */
export async function disableNotifications(uid) {
  try {
    if (await isSupported()) await deleteToken(getMessaging(app));
    await updateDoc(doc(db, "users", uid), { fcmToken: deleteField() });
    setOptOut(true);
    return { ok: true, message: "Notificaciones desactivadas." };
  } catch (error) {
    return { ok: false, message: `No se pudo desactivar: ${error.message}` };
  }
}

/** ¿Este usuario tiene las notificaciones activas en este navegador? */
export function notificationsEnabled(user) {
  return "Notification" in window && Notification.permission === "granted" && Boolean(user?.fcmToken);
}

/**
 * Se llama al pagar: si el usuario no las desactivó ni las bloqueó, pide permiso
 * (solo la primera vez) y registra el token. Devuelve true si quedaron activas.
 */
export async function ensureNotifications(uid) {
  try {
    if (optedOut()) return false;
    if (!("Notification" in window) || Notification.permission === "denied") return false;
    const result = await enableNotifications(uid);
    return result.ok;
  } catch {
    return false;
  }
}

/**
 * Muestra una notificación del sistema. No hace nada (y no falla) si no hay permiso.
 * @param {string} title
 * @param {string} body
 * @param {{ url?: string, tag?: string }} options  url: a dónde lleva al pulsarla
 */
export async function notify(title, body, { url = "/", tag } = {}) {
  try {
    if (!notificationsAllowed()) return false;
    await navigator.serviceWorker.register(SW_URL);
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      icon: "/logo.svg",
      tag,
      data: { url },
    });
    return true;
  } catch (error) {
    console.warn("No se pudo mostrar la notificación:", error);
    return false;
  }
}

/** Compra exitosa. Al pulsarla abre el recibo del pedido. */
export function notifyOrderCreated(order) {
  return notify("¡Compra exitosa!", `Tu pedido ${order.id} por $${order.total} fue registrado.`, {
    url: `/pages/receipt.html?order=${encodeURIComponent(order.id)}`,
    tag: order.id,
  });
}

/** Marca que al llegar a la siguiente página hay que dar la bienvenida y revisar el stock (una vez por login). */
export function markWelcomePending() {
  try {
    sessionStorage.setItem(WELCOME_KEY, "1");
    sessionStorage.setItem("surfskate_lowstock_pending", "1");
  } catch {
    // se ignora
  }
}

export function welcomeIfPending(name) {
  try {
    if (sessionStorage.getItem(WELCOME_KEY) !== "1") return;
    sessionStorage.removeItem(WELCOME_KEY);
  } catch {
    return;
  }
  notify(`¡Hola, ${name || "bienvenido"}!`, "Qué bueno verte en Surf & Skate Shop.", {
    url: "/pages/catalog.html",
    tag: "welcome",
  });
}