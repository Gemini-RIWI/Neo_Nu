import { API_URL } from "../config/config.js";
import { ACCOUNT_STATUS } from "../utils/validators.js";

const ACCOUNTS_ENDPOINT = `${API_URL}/accounts`;

/**
 * Obtiene una cuenta por su ID desde JSON Server.
 * @param {string|number} accountId
 * @returns {Promise<Object>}
 */
export async function getAccountById(accountId) {
  const response = await fetch(
    `${ACCOUNTS_ENDPOINT}/${encodeURIComponent(accountId)}`
  );
  if (!response.ok) {
    throw new Error(
      `Error HTTP ${response.status} al consultar la cuenta`
    );
  }
  return await response.json();
}

/**
 * Actualiza el estado ("active" o "blocked") de una cuenta existente.
 * @param {string|number} accountId
 * @param {"active"|"blocked"} status
 * @returns {Promise<Object>}
 */
export async function updateAccountStatus(accountId, status) {
  if (status !== ACCOUNT_STATUS.ACTIVE && status !== ACCOUNT_STATUS.BLOCKED) {
    throw new Error(`Estado de cuenta no válido: ${status}`);
  }

  const response = await fetch(
    `${ACCOUNTS_ENDPOINT}/${encodeURIComponent(accountId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Error HTTP ${response.status} al actualizar el estado de la cuenta`
    );
  }

  return await response.json();
}