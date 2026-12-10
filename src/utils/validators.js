export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: "active",
  BLOCKED: "blocked",
});

/**
 * Indica si una cuenta tiene estado bloqueado.
 * @param {Object | null | undefined} account
 * @returns {boolean}
 */
export function isAccountBlocked(account) {
  return Boolean(account && account.status === ACCOUNT_STATUS.BLOCKED);
}

/**
 * Valida que una cuenta exista y esté activa para permitir operaciones.
 * @param {Object | null | undefined} account
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateAccountActiveForOperation(account) {
  if (!account) {
    return { valid: false, message: "No se encontró la cuenta solicitada." };
  }
  if (isAccountBlocked(account)) {
    return {
      valid: false,
      message: "La cuenta está bloqueada y no admite operaciones.",
    };
  }
  if (account.status !== ACCOUNT_STATUS.ACTIVE) {
    return { valid: false, message: 'La cuenta no está activa para operar.' };
  }
  return { valid: true };
}
