// src/services/notificationService.js
// Notificaciones con Firebase Cloud Messaging (FCM).
import { getMessaging, getToken, deleteToken, isSupported } from "firebase/messaging";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { app, db } from "../config/firebase.js";

const VAPID_KEY = "BOYhRQ4WIqkSTT2jSzOLHOM_jcV3U2Aw_AbtpLuKk7i4zUG9pBFzU5QmIXTVNPJMJBel7otSHCupHIAELD6M3Q4";
const SW_URL = "/firebase-messaging-sw.js";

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
    return { ok: true, message: "Notificaciones activadas." };
  } catch (error) {
    return { ok: false, message: `No se pudo activar: ${error.message}` };
  }
}

/** Notificación local de confirmación de compra (solo si el usuario dio permiso). */
export async function notifyOrderCreated(order, user) {
  if (!notificationsEnabled(user)) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  registration?.showNotification("Pedido confirmado", {
    body: `Tu pedido ${order.id} por $${order.total} fue registrado.`,
    icon: "/logo.svg",
  });
}

/** Borra el token (del navegador y de Firestore). */
export async function disableNotifications(uid) {
  try {
    if (await isSupported()) await deleteToken(getMessaging(app));
    await updateDoc(doc(db, "users", uid), { fcmToken: deleteField() });
    return { ok: true, message: "Notificaciones desactivadas." };
  } catch (error) {
    return { ok: false, message: `No se pudo desactivar: ${error.message}` };
  }
}

/** ¿Este usuario tiene las notificaciones activas en este navegador? */
export function notificationsEnabled(user) {
  return "Notification" in window && Notification.permission === "granted" && Boolean(user?.fcmToken);
}