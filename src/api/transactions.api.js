import { API_URL } from '../config/config.js';

const TRANSACTIONS_ENDPOINT = `${API_URL}/transactions`;

/**
 * Obtiene todos los movimientos de una cuenta específica.
 * @param {string|number} accountId
 * @returns {Promise<Array>}
 */
export async function getTransactionsByAccount(accountId) {
  try {
    const response = await fetch(`${TRANSACTIONS_ENDPOINT}?accountId=${encodeURIComponent(accountId)}`);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al obtener los movimientos de la cuenta`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error en getTransactionsByAccount:', error);
    throw error;
  }
}

/**
 * Obtiene todos los movimientos de un usuario a partir de sus cuentas.
 * @param {Array<Object|string|number>} userAccounts - Arreglo de cuentas del usuario o sus IDs
 * @returns {Promise<Array>}
 */
export async function getTransactionsByUser(userAccounts) {
  try {
    if (!Array.isArray(userAccounts) || userAccounts.length === 0) {
      return [];
    }

    const accountIds = userAccounts.map((acc) => (typeof acc === 'object' ? acc.id : acc));
    const requests = accountIds.map((id) => getTransactionsByAccount(id));
    const transactionsPerAccount = await Promise.all(requests);

    return transactionsPerAccount.flat();
  } catch (error) {
    console.error('Error en getTransactionsByUser:', error);
    throw error;
  }
}

/**
 * Consulta movimientos aplicando filtros opcionales (accountId, type, startDate, endDate).
 * @param {Object} filters
 * @returns {Promise<Array>}
 */
export async function getFilteredTransactions(filters = {}) {
  try {
    const params = new URLSearchParams();

    if (filters.accountId) params.append('accountId', filters.accountId);
    if (filters.type) params.append('type', filters.type);

    const queryString = params.toString();
    const url = queryString ? `${TRANSACTIONS_ENDPOINT}?${queryString}` : TRANSACTIONS_ENDPOINT;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al filtrar las transacciones`);
    }

    let transactions = await response.json();

    if (filters.startDate) {
      const start = new Date(filters.startDate);
      transactions = transactions.filter((tx) => new Date(tx.date) >= start);
    }

    if (filters.endDate) {
      const end = new Date(filters.endDate);
      transactions = transactions.filter((tx) => new Date(tx.date) <= end);
    }

    return transactions;
  } catch (error) {
    console.error('Error en getFilteredTransactions:', error);
    throw error;
  }
}

/**
 * Registra una nueva transacción mediante POST.
 * @param {Object} transactionData
 * @returns {Promise<Object>}
 */
export async function createTransaction(transactionData) {
  try {
    const response = await fetch(TRANSACTIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(transactionData),
    });

    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al registrar la transacción`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error en createTransaction:', error);
    throw error;
  }
}