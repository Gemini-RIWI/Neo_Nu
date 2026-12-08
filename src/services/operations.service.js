import { getAccountById } from "../api/accounts.api.js";
import { createTransaction } from "../api/transactions.api.js";
import { validateAccountActiveForOperation } from "../utils/validators.js";

/**
 * Verifica que la cuenta exista y no esté bloqueada antes de registrar una operación.
 * @param {Object} operationData - Debe incluir accountId, type, amount y description.
 * @returns {Promise<{ ok: boolean, message?: string, transaction?: Object }>}
 */
export async function executeAccountOperation(operationData) {
  const account = await getAccountById(operationData.accountId);
  const validation = validateAccountActiveForOperation(account);

  if (!validation.valid) {
    return { ok: false, message: validation.message };
  }

  const transaction = await createTransaction(operationData);
  return { ok: true, transaction };
}