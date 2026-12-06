// src/services/orderService.js
// Órdenes de compra. Versión mínima para que el flujo del carrito funcione hoy.
//
// Punto de integración con Firebase (lo completa la persona encargada de la
// lógica de negocio): aquí se reemplaza readOrders/writeOrders por Firestore y
// se descuenta el stock dentro de db.runTransaction() para que la venta sea
// atómica (todo o nada). Las páginas no cambian: solo llaman a createOrder(),
// listOrders() y getOrderById().
//
// Forma de una orden:
//   id, userId, customer: { name, email, phone, address },
//   lines: [{ productId, productName, size, quantity, unitPrice }],
//   items: [{ productId, quantity, price }], productIds: string[],
//   subtotal, shipping, total, paymentMethod, paymentStatus, status, createdAt

import { readCollection, writeCollection } from "./storageService.js";

const ORDERS_KEY = "surfskate_orders";

export const ORDER_STATUS = ["pendiente", "confirmada", "entregada", "cancelada", "completed"];

/** Estados que acreditan una compra pagada (usados por reviewsService). */
export const PAID_ORDER_STATUSES = ["completed", "entregada"];

/** @returns {Promise<Array>} */
export async function listOrders() {
  return readCollection(ORDERS_KEY, []);
}

/** @param {string} id */
export async function getOrderById(id) {
  const orders = await listOrders();
  return orders.find((order) => order.id === id) ?? null;
}

/**
 * Guarda una orden nueva. Por defecto queda "pendiente"; el checkout simulado
 * la crea directamente como "completed" con paymentStatus "simulated".
 *
 * Se guardan `lines` (lo que usan recibo y reportes) y `items` + `productIds`
 * (forma que espera Firestore y las reglas de seguridad para las reseñas).
 *
 * @param {{
 *   userId?: string|null,
 *   customer?: any,
 *   lines: any[],
 *   subtotal: number,
 *   shipping: number,
 *   total: number,
 *   paymentMethod?: string,
 *   status?: string,
 *   paymentStatus?: string
 * }} data
 */
export async function createOrder(data) {
  if (!Array.isArray(data.lines) || data.lines.length === 0) {
    throw new Error("La orden debe tener al menos un producto.");
  }

  const orders = await listOrders();
  const order = {
    id: `order-${String(orders.length + 1).padStart(4, "0")}`,
    userId: data.userId ?? null,
    customer: { ...(data.customer ?? {}) },
    lines: data.lines.map((line) => ({ ...line })),
    items: data.lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      price: Number(line.unitPrice) || 0,
    })),
    productIds: Array.from(new Set(data.lines.map((line) => line.productId))),
    subtotal: Number(data.subtotal) || 0,
    shipping: Number(data.shipping) || 0,
    total: Number(data.total) || 0,
    paymentMethod: data.paymentMethod ?? "Tarjeta (simulada)",
    paymentStatus: data.paymentStatus ?? "pending",
    status: data.status ?? ORDER_STATUS[0],
    createdAt: new Date().toISOString(),
  };

  writeCollection(ORDERS_KEY, [...orders, order]);
  return order;
}
