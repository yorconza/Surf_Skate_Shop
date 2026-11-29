// src/services/storageService.js
// Persistencia local de los datos de la tienda.
// Cuando se conecte Firestore, estas dos funciones se reemplazan por el SDK y
// los servicios de dominio no cambian.

const memory = new Map();

// En Node (pruebas) no existe localStorage: se usa el Map en memoria.
const hasLocalStorage = (() => {
  try {
    return typeof localStorage !== "undefined" && localStorage !== null;
  } catch {
    return false;
  }
})();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readRaw(key) {
  return hasLocalStorage ? localStorage.getItem(key) : memory.get(key) ?? null;
}

function writeRaw(key, raw) {
  if (hasLocalStorage) {
    localStorage.setItem(key, raw);
  } else {
    memory.set(key, raw);
  }
}

/**
 * Lee una colección; si es la primera vez, la siembra con los datos iniciales.
 * @param {string} key
 * @param {Array} seed
 * @returns {Array}
 */
export function readCollection(key, seed) {
  const raw = readRaw(key);

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // dato corrupto: se vuelve a sembrar
    }
  }

  const initial = clone(seed ?? []);
  writeRaw(key, JSON.stringify(initial));
  return initial;
}

/**
 * @param {string} key
 * @param {Array} value
 */
export function writeCollection(key, value) {
  writeRaw(key, JSON.stringify(value));
}

/**
 * Borra una colección (útil para volver a los datos iniciales).
 * @param {string} key
 */
export function resetCollection(key) {
  if (hasLocalStorage) {
    localStorage.removeItem(key);
  } else {
    memory.delete(key);
  }
}
