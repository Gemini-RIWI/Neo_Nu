// Lógica de esta página. Importar las peticiones desde ../../api/.
// Las peticiones fetch se implementarán en los módulos API.

import { getAccountById, updateAccountStatus } from "../../api/accounts.api.js";
import { ACCOUNT_STATUS, isAccountBlocked } from "../../utils/validators.js";

/**
 * Muestra una alerta informativa cuando una operación es bloqueada por estado de cuenta.
 * @param {string} [customMessage]
 */
export function notifyBlockedOperation(
  customMessage = "La cuenta está bloqueada y no admite operaciones."
) {
  if (typeof window.Swal !== "function") return;

  window.Swal.fire({
    icon: "warning",
    title: "Cuenta bloqueada",
    text: customMessage,
    confirmButtonText: "Entendido",
  });
}

/**
 * Solicita confirmación con SweetAlert2 y alterna el estado ("active" / "blocked") de una cuenta.
 * @param {string|number} accountId
 * @returns {Promise<Object | null>}
 */
export async function toggleAccountStatusWithAlert(accountId) {
  if (typeof window.Swal !== "function") return null;

  const currentAccount = await getAccountById(accountId);
  const currentlyBlocked = isAccountBlocked(currentAccount);
  const nextStatus = currentlyBlocked
    ? ACCOUNT_STATUS.ACTIVE
    : ACCOUNT_STATUS.BLOCKED;

  const actionLabel = currentlyBlocked ? "desbloquear" : "bloquear";
  const confirmation = await window.Swal.fire({
    icon: "question",
    title: `¿${actionLabel[0].toUpperCase()}${actionLabel.slice(1)} cuenta?`,
    text: `Cuenta #${currentAccount.accountNumber ?? accountId} pasará a estado "${nextStatus}".`,
    showCancelButton: true,
    confirmButtonText: `Sí, ${actionLabel}`,
    cancelButtonText: "Cancelar",
  });

  if (!confirmation.isConfirmed) return null;

  const updatedAccount = await updateAccountStatus(accountId, nextStatus);

  await window.Swal.fire({
    icon: "success",
    title: "Estado actualizado",
    text: `La cuenta ahora está en estado "${updatedAccount.status}".`,
    confirmButtonText: "Aceptar",
  });

  return updatedAccount;
}