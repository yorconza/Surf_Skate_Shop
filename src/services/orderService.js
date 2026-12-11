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

// src/services/orderService.js
// Órdenes sobre Firestore. createOrder descuenta stock y crea la orden en una transacción.
import {
  collection, doc, getDoc, getDocs, query, where, runTransaction, serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../config/firebase.js";
import { getCurrentUser } from "../js/navbar.js";

export const ORDER_STATUS = ["pendiente", "confirmada", "entregada", "cancelada", "completed"];
export const PAID_ORDER_STATUSES = ["completed", "entregada"];

function fromDoc(snap) {
  const data = snap.data();
  const created = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt;
  return { ...data, id: snap.id, createdAt: created };
}

/** Admin: todas las órdenes. Cliente: solo las suyas. Orden cronológico ascendente. */
export async function listOrders() {
  const user = getCurrentUser();
  if (!user) return [];

  const source =
    user.role === "admin"
      ? collection(db, "orders")
      : query(collection(db, "orders"), where("userId", "==", user.id));

  const snap = await getDocs(source);
  return snap.docs.map(fromDoc).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

export async function getOrderById(id) {
  try {
    const snap = await getDoc(doc(db, "orders", id));
    return snap.exists() ? fromDoc(snap) : null;
  } catch {
    return null; // sin permiso o inexistente
  }
}

export async function createOrder(data) {
  if (!Array.isArray(data.lines) || data.lines.length === 0) {
    throw new Error("La orden debe tener al menos un producto.");
  }
  const user = auth.currentUser;
  if (!user) throw new Error("Debes iniciar sesión para comprar.");

  const orderRef = doc(collection(db, "orders"));
  const productIds = Array.from(new Set(data.lines.map((line) => line.productId)));

  const orderDoc = {
    userId: user.uid,
    customer: { ...(data.customer ?? {}) },
    lines: data.lines.map((line) => ({ ...line })),
    items: data.lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      price: Number(line.unitPrice) || 0,
    })),
    productIds,
    subtotal: Number(data.subtotal) || 0,
    shipping: Number(data.shipping) || 0,
    total: Number(data.total) || 0,
    paymentMethod: data.paymentMethod ?? "Tarjeta (simulada)",
    paymentStatus: data.paymentStatus ?? "pending",
    status: data.status ?? ORDER_STATUS[0],
    createdAt: serverTimestamp(),
  };

  await runTransaction(db, async (tx) => {
    // 1) Todas las lecturas primero
    const refs = productIds.map((id) => doc(db, "products", id));
    const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));

    const current = new Map();
    snaps.forEach((snap, index) => {
      if (!snap.exists()) throw new Error("Un producto de tu carrito ya no existe.");
      current.set(productIds[index], { ref: refs[index], data: snap.data() });
    });

    // 2) Validar y calcular el nuevo stock
    for (const line of data.lines) {
      const { data: product } = current.get(line.productId);
      const quantity = Number(line.quantity);

      if (Array.isArray(product.sizes) && product.sizes.length) {
        const size = product.sizes.find((item) => item.label === line.size);
        if (!size || size.stock < quantity) {
          throw new Error(`Stock insuficiente de "${product.name}" en talla ${line.size}.`);
        }
        size.stock -= quantity;
      } else if (product.stock < quantity) {
        throw new Error(`Stock insuficiente de "${product.name}".`);
      }
      product.stock -= quantity;
    }

    // 3) Escrituras
    current.forEach(({ ref, data: product }) => {
      tx.update(ref, product.sizes?.length
        ? { stock: product.stock, sizes: product.sizes }
        : { stock: product.stock });
    });
    tx.set(orderRef, orderDoc);
  });

  return { ...orderDoc, id: orderRef.id, createdAt: new Date().toISOString() };
}