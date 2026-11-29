// src/js/formatters.js
// Formateadores y validadores compartidos por el carrito y el perfil.
// Todos trabajan sobre dígitos: el usuario puede pegar "8888 8888" o
// "+506 8888-8888" y el campo queda normalizado.

function digitsOnly(value) {
  return String(value ?? "").replace(/\D/g, "");
}

/** Tarjeta: solo dígitos, máximo 16, agrupados de a cuatro. */
export function formatCardNumber(value) {
  const digits = digitsOnly(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function isValidCardNumber(value) {
  return digitsOnly(value).length === 16;
}

/** Expiración: MM/YY, con barra automática. */
export function formatExpiry(value) {
  let digits = digitsOnly(value).slice(0, 4);
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`;
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function isValidExpiry(value) {
  const match = /^(\d{2})\/(\d{2})$/.exec(String(value ?? "").trim());
  if (!match) return false;

  const month = Number(match[1]);
  if (month < 1 || month > 12) return false;

  const year = 2000 + Number(match[2]);
  // Una tarjeta vence al terminar su último día de mes.
  return new Date(year, month, 1) > new Date();
}

/** CVC: 3 o 4 dígitos. */
export function formatCvc(value) {
  return digitsOnly(value).slice(0, 4);
}

export function isValidCvc(value) {
  return /^\d{3,4}$/.test(String(value ?? "").trim());
}

/** Teléfono de Costa Rica: 8 dígitos en formato 8888-8888. */
export function formatPhoneCR(value) {
  let digits = digitsOnly(value);
  if (digits.length > 8 && digits.startsWith("506")) digits = digits.slice(3);
  digits = digits.slice(0, 8);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}

export function isValidPhoneCR(value) {
  let digits = digitsOnly(value);
  if (digits.length === 11 && digits.startsWith("506")) digits = digits.slice(3);
  return digits.length === 8;
}
