/**
 * Oculta el número de cuenta y deja visibles únicamente sus últimos cuatro caracteres.
 * @param {string|number} accountNumber
 * @returns {string}
 */
export function maskAccountNumber(accountNumber) {
  const normalizedNumber = String(accountNumber ?? '').replace(/\s/g, '');

  if (!normalizedNumber) {
    return 'No disponible';
  }

  return `•••• •••• ${normalizedNumber.slice(-4)}`;
}
