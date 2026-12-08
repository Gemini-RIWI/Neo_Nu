// Pendiente: fetch de cuentas por usuario, ID y número; apertura, bloqueo, desbloqueo y actualización de saldo.
import { API_URL } from "../config/config.js";

const ACCOUNTS_ENDPOINT = `${API_URL}/accounts`;

/**
 * Obtiene todas las cuentas asociadas a un usuario desde JSON Server.
 * @param {string|number} userId
 * @returns {Promise<Array<Object>>}
 */
export async function getAccountsByUserId(userId) {
  const response = await fetch(
    `${ACCOUNTS_ENDPOINT}?userId=${encodeURIComponent(userId)}`
  );
  if (!response.ok) {
    throw new Error(
      `Error HTTP ${response.status} al consultar las cuentas del usuario`
    );
  }
  return await response.json();
}

/**
 * Calcula la suma del saldo de una lista de cuentas.
 * @param {Array<Object>} accounts
 * @returns {number}
 */
export function calculateTotalBalance(accounts = []) {
  if (!Array.isArray(accounts)) return 0;
  return accounts.reduce(
    (total, account) => total + (Number(account.balance) || 0),
    0
  );
}