import { API_URL } from '../config/config.js';

const ACCOUNTS_ENDPOINT = `${API_URL}/accounts`;

async function parseResponse(response, errorMessage) {
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}: ${errorMessage}`);
  }

  return response.json();
}

/**
 * Obtiene todas las cuentas asociadas a un usuario.
 * @param {string|number} userId
 * @returns {Promise<Array<Object>>}
 */
export async function getAccountsByUserId(userId) {
  try {
    const response = await fetch(
      `${ACCOUNTS_ENDPOINT}?userId=${encodeURIComponent(userId)}`
    );
    return await parseResponse(
      response,
      'no se pudieron obtener las cuentas del usuario'
    );
  } catch (error) {
    console.error('Error en getAccountsByUserId:', error);
    throw error;
  }
}

// Mantiene funcionando los archivos que importan el nombre usado en develop.
export const getAccountsByUser = getAccountsByUserId;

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

/**
 * Obtiene una cuenta por su ID.
 * @param {string|number} accountId
 * @returns {Promise<Object>}
 */
export async function getAccountById(accountId) {
  try {
    const response = await fetch(
      `${ACCOUNTS_ENDPOINT}/${encodeURIComponent(accountId)}`
    );
    return await parseResponse(response, 'no se pudo obtener la cuenta');
  } catch (error) {
    console.error('Error en getAccountById:', error);
    throw error;
  }
}

/**
 * Obtiene una cuenta por su número bancario.
 * @param {string|number} accountNumber
 * @returns {Promise<Object|null>}
 */
export async function getAccountByNumber(accountNumber) {
  try {
    const response = await fetch(
      `${ACCOUNTS_ENDPOINT}?accountNumber=${encodeURIComponent(accountNumber)}`
    );
    const accounts = await parseResponse(
      response,
      'no se pudo obtener la cuenta por número bancario'
    );

    return Array.isArray(accounts) ? accounts[0] || null : accounts || null;
  } catch (error) {
    console.error('Error en getAccountByNumber:', error);
    throw error;
  }
}

/**
 * Abre una nueva cuenta.
 * @param {Object} accountData
 * @returns {Promise<Object>}
 */
export async function createAccount(accountData) {
  try {
    const response = await fetch(ACCOUNTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(accountData),
    });
    return await parseResponse(response, 'no se pudo abrir la cuenta');
  } catch (error) {
    console.error('Error en createAccount:', error);
    throw error;
  }
}

export const openAccount = createAccount;

async function updateAccountStatus(accountId, status) {
  try {
    const response = await fetch(
      `${ACCOUNTS_ENDPOINT}/${encodeURIComponent(accountId)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      }
    );
    return await parseResponse(
      response,
      `no se pudo actualizar el estado de la cuenta a ${status}`
    );
  } catch (error) {
    console.error(
      `Error al actualizar el estado de la cuenta ${accountId}:`,
      error
    );
    throw error;
  }
}

export async function blockAccount(accountId) {
  return updateAccountStatus(accountId, 'blocked');
}

export async function unblockAccount(accountId) {
  return updateAccountStatus(accountId, 'active');
}
