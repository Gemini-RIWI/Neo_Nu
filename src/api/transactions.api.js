// 1. Importamos la URL base del servidor desde la configuración centralizada
import { API_URL } from '../config/config.js';

// 2. Definimos la ruta completa del recurso de transacciones en JSON Server
const TRANSACTIONS_ENDPOINT = `${API_URL}/transactions`;

/**
 * Obtiene todos los movimientos asociados a una cuenta específica.
 * @param {string|number} accountId - ID de la cuenta a consultar
 * @returns {Promise<Array>} Lista de transacciones de esa cuenta
 */
export async function getTransactionsByAccount(accountId) {
  try {
    // Paso 1: Hacemos la petición GET filtrando por el ID de la cuenta (codificado para evitar errores en URL)
    const response = await fetch(`${TRANSACTIONS_ENDPOINT}?accountId=${encodeURIComponent(accountId)}`);

    // Paso 2: Verificamos que el servidor haya respondido con un estado exitoso (200-299)
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al obtener los movimientos de la cuenta`);
    }

    // Paso 3: Convertimos la respuesta a JSON y retornamos el arreglo de movimientos
    return await response.json();
  } catch (error) {
    // Paso 4: Registramos el error en consola y lo relanzamos para que la vista pueda manejarlo
    console.error('Error en getTransactionsByAccount:', error);
    throw error;
  }
}

/**
 * Obtiene todos los movimientos consolidados de un usuario a partir de todas sus cuentas.
 * @param {Array<Object|string|number>} userAccounts - Arreglo de cuentas del usuario o sus IDs
 * @returns {Promise<Array>} Lista unificada de transacciones del usuario
 */
export async function getTransactionsByUser(userAccounts) {
  try {
    // Paso 1: Validamos que recibimos un arreglo con al menos una cuenta; si está vacío, retornamos []
    if (!Array.isArray(userAccounts) || userAccounts.length === 0) {
      return [];
    }

    // Paso 2: Extraemos solo los IDs de cada cuenta (soporta tanto objetos cuenta como IDs directos)
    const accountIds = userAccounts.map((acc) => (typeof acc === 'object' ? acc.id : acc));

    // Paso 3: Preparamos una petición de consulta por cada cuenta del usuario
    const requests = accountIds.map((id) => getTransactionsByAccount(id));

    // Paso 4: Ejecutamos todas las consultas en paralelo para mayor rapidez
    const transactionsPerAccount = await Promise.all(requests);

    // Paso 5: Aplanamos el arreglo de arreglos en una sola lista continua de movimientos
    return transactionsPerAccount.flat();
  } catch (error) {
    console.error('Error en getTransactionsByUser:', error);
    throw error;
  }
}

/**
 * Consulta movimientos aplicando filtros opcionales por cuenta, tipo y rango de fechas.
 * @param {Object} filters - Objeto con los criterios opcionales (accountId, type, startDate, endDate)
 * @returns {Promise<Array>} Lista filtrada de transacciones
 */
export async function getFilteredTransactions(filters = {}) {
  try {
    // Paso 1: Construimos dinámicamente los parámetros de búsqueda (query params) para la URL
    const params = new URLSearchParams();

    // Paso 2: Agregamos accountId y type a la consulta HTTP solo si fueron enviados en los filtros
    if (filters.accountId) params.append('accountId', filters.accountId);
    if (filters.type) params.append('type', filters.type);

    // Paso 3: Armamos la URL final con los parámetros o usamos la base si no hay filtros de URL
    const queryString = params.toString();
    const url = queryString ? `${TRANSACTIONS_ENDPOINT}?${queryString}` : TRANSACTIONS_ENDPOINT;

    // Paso 4: Ejecutamos la petición GET con los filtros aplicados
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al filtrar las transacciones`);
    }

    // Paso 5: Obtenemos el arreglo inicial de transacciones desde la respuesta
    let transactions = await response.json();

    // Paso 6: Si se indicó fecha de inicio, filtramos los movimientos ocurridos desde esa fecha en adelante
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      transactions = transactions.filter((tx) => new Date(tx.date) >= start);
    }

    // Paso 7: Si se indicó fecha límite, filtramos los movimientos ocurridos hasta esa fecha
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      transactions = transactions.filter((tx) => new Date(tx.date) <= end);
    }

    // Paso 8: Retornamos la lista final con todos los filtros aplicados
    return transactions;
  } catch (error) {
    console.error('Error en getFilteredTransactions:', error);
    throw error;
  }
}

/**
 * Registra una nueva transacción en la base de datos mediante una petición POST.
 * @param {Object} transactionData - Datos del movimiento (accountId, type, amount, description, etc.)
 * @returns {Promise<Object>} Objeto de la transacción recién creada con su ID asignado
 */
export async function createTransaction(transactionData) {
  try {
    // Paso 1: Enviamos la petición POST indicando en las cabeceras que el cuerpo va en formato JSON
    const response = await fetch(TRANSACTIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      // Paso 2: Convertimos el objeto