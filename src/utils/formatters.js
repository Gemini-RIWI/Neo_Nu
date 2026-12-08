// Pendiente: formatos de moneda, fechas y números de cuenta enmascarados.

/**
 * Formatea un valor numérico como moneda en pesos colombianos.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const numericAmount = Number(amount) || 0;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}