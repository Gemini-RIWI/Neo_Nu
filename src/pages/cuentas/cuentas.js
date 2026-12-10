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
  if (!window.Swal || typeof window.Swal.fire !== 'function') {
    window.alert(customMessage);
    return;
  }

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
  const currentAccount = await getAccountById(accountId);
  if (String(currentAccount.userId) !== String(getCurrentUserId())) {
    throw new Error('La cuenta no pertenece al usuario actual');
  }
  if (currentAccount.status !== 'active' && currentAccount.status !== 'blocked') {
    throw new Error('El estado de la cuenta no permite este cambio');
  }
  const currentlyBlocked = isAccountBlocked(currentAccount);
  const nextStatus = currentlyBlocked
    ? ACCOUNT_STATUS.ACTIVE
    : ACCOUNT_STATUS.BLOCKED;

  const actionLabel = currentlyBlocked ? "desbloquear" : "bloquear";
  let confirmation;
  if (window.Swal && typeof window.Swal.fire === 'function') {
    confirmation = await window.Swal.fire({
      icon: "question",
      title: `¿${actionLabel[0].toUpperCase()}${actionLabel.slice(1)} cuenta?`,
      text: `Cuenta #${currentAccount.accountNumber ?? accountId} pasará a estado "${nextStatus}".`,
      showCancelButton: true,
      confirmButtonText: `Sí, ${actionLabel}`,
      cancelButtonText: "Cancelar",
    });
  } else {
    confirmation = { isConfirmed: window.confirm(`¿Deseas ${actionLabel} esta cuenta?`) };
  }

  if (!confirmation.isConfirmed) return null;

  const updatedAccount = await updateAccountStatus(accountId, nextStatus);

  if (window.Swal && typeof window.Swal.fire === 'function') {
    await window.Swal.fire({
      icon: "success",
      title: "Estado actualizado",
      text: `La cuenta ahora está en estado "${updatedAccount.status}".`,
      confirmButtonText: "Aceptar",
    });
  }

  return updatedAccount;
}
import { getAccountsByUser } from '../../api/accounts.api.js';
import { getCurrentUserId } from '../../auth/session.js';
import { maskAccountNumber } from '../../utils/formatters.js';

const accountsList = document.querySelector('#accounts-list');
const accountsStatus = document.querySelector('#accounts-status');
const totalBalance = document.querySelector('#total-balance');
const accountCount = document.querySelector('#account-count');
const accountCountBadge = document.querySelector('#account-count-badge');

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 2,
});

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function formatCurrency(value) {
  const amount = Number(value);
  return currencyFormatter.format(Number.isFinite(amount) ? amount : 0);
}

function getAccountType(type) {
  const labels = {
    savings: 'Cuenta de ahorros',
    checking: 'Cuenta corriente',
  };

  return labels[type] || type || 'Cuenta bancaria';
}

function createAccountCard(account) {
  const card = createElement(
    'article',
    'account-card overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg'
  );
  const top = createElement('div', 'flex items-start justify-between p-5 pb-4');
  const identity = createElement('div', 'flex items-center gap-3');
  const icon = createElement(
    'span',
    'grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-lg text-bdb-azul',
    '▣'
  );
  icon.setAttribute('aria-hidden', 'true');

  const titleGroup = createElement('div', '');
  titleGroup.append(
    createElement('h3', 'text-sm font-extrabold text-bdb-negro', getAccountType(account.type)),
    createElement('p', 'mt-1 text-xs text-slate-400', `Cuenta #${account.id}`)
  );
  identity.append(icon, titleGroup);

  const isActive = account.status === 'active';
  const badge = createElement(
    'span',
    `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
      isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
    }`,
    isActive ? 'Activa' : account.status === 'blocked' ? 'Bloqueada' : account.status || 'Sin estado'
  );
  const statusDot = createElement(
    'span',
    `h-1.5 w-1.5 rounded-full ${isActive ? 'bg-bdb-verde' : 'bg-slate-400'}`
  );
  statusDot.setAttribute('aria-hidden', 'true');
  badge.prepend(statusDot);
  top.append(identity, badge);

  const details = createElement('div', 'mx-5 border-t border-dashed border-slate-200 py-4');
  details.append(
    createElement('p', 'text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400', 'Número de cuenta'),
    createElement('p', 'mt-2 font-mono text-sm font-bold tracking-wider text-slate-700', maskAccountNumber(account.accountNumber))
  );

  const bottom = createElement('div', 'flex items-end justify-between bg-slate-50/80 px-5 py-4');
  bottom.append(
    createElement('span', 'text-xs font-semibold text-slate-500', 'Saldo disponible'),
    createElement('span', 'text-lg font-extrabold tracking-tight text-bdb-negro', formatCurrency(account.balance))
  );

  card.append(top, details, bottom);
  const acciones = document.createElement('div');
  acciones.className = 'flex items-center justify-between gap-3 p-5';
  const enlace = document.createElement('a');
  enlace.textContent = 'Ver detalle';
  enlace.className = 'text-sm font-bold text-bdb-azul underline';
  enlace.href = `../detalle-cuenta/detalle-cuenta.html?id=${encodeURIComponent(account.id)}`;
  acciones.append(enlace);

  if (account.status === 'active' || account.status === 'blocked') {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'rounded-lg border px-3 py-2 text-sm text-bdb-azul';
    boton.textContent = isActive ? 'Bloquear cuenta' : 'Desbloquear cuenta';
    boton.addEventListener('click', async () => {
      if (boton.disabled) return;
      boton.disabled = true;
      try {
        const cuentaActualizada = await toggleAccountStatusWithAlert(account.id);
        if (cuentaActualizada) await loadAccounts();
      } catch (error) {
        window.alert(error.message);
      } finally {
        boton.disabled = false;
      }
    });
    acciones.append(boton);
  }
  card.append(acciones);
  return card;
}

function showEmptyState() {
  const panel = createElement(
    'div',
    'col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center'
  );
  const icon = createElement(
    'span',
    'mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-bdb-azul',
    '▣'
  );
  icon.setAttribute('aria-hidden', 'true');
  panel.append(
    icon,
    createElement('h3', 'mt-4 text-base font-extrabold', 'Aún no tienes cuentas'),
    createElement('p', 'mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500', 'Abre tu primera cuenta y empieza a disfrutar una forma más simple de manejar tu dinero.')
  );
  const action = createElement(
    'a',
    'mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-bdb-azul px-5 py-2.5 text-sm font-bold text-white transition hover:bg-bdb-azulOscuro',
    'Abrir una cuenta'
  );
  action.href = '../abrir-cuenta/abrir-cuenta.html';
  panel.append(action);
  accountsList.append(panel);
}

function showError(error) {
  console.error('Error al cargar las cuentas del usuario:', error);
  accountsList.replaceChildren();
  totalBalance.textContent = '—';
  accountCount.textContent = 'No se pudieron consultar tus productos';
  accountCountBadge.textContent = '';

  const message = createElement(
    'p',
    'text-sm font-semibold text-red-700',
    'No pudimos cargar tus cuentas. Verifica tu conexión e inténtalo de nuevo.'
  );
  const retry = createElement(
    'button',
    'mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100',
    'Volver a intentar'
  );
  retry.type = 'button';
  retry.addEventListener('click', loadAccounts);
  accountsStatus.replaceChildren(message, retry);
}

async function loadAccounts() {
  accountsStatus.replaceChildren(
    createElement('p', 'text-sm font-semibold text-slate-500', 'Cargando tus cuentas...')
  );
  accountsList.replaceChildren();
  totalBalance.textContent = 'Cargando...';
  accountCount.textContent = 'Consultando tus productos';
  accountCountBadge.textContent = '';

  try {
    const userId = getCurrentUserId();
    const accounts = await getAccountsByUser(userId);

    if (!Array.isArray(accounts)) {
      throw new Error('La respuesta de cuentas no tiene el formato esperado');
    }

    accountsStatus.replaceChildren();
    const countLabel = `${accounts.length} ${accounts.length === 1 ? 'cuenta' : 'cuentas'}`;
    accountCount.textContent = `Tienes ${countLabel} asociadas a tu perfil`;
    accountCountBadge.textContent = countLabel;
    totalBalance.textContent = formatCurrency(
      accounts.reduce((sum, account) => sum + (Number(account.balance) || 0), 0)
    );

    if (accounts.length === 0) {
      showEmptyState();
      return;
    }

    accounts.forEach((account) => accountsList.append(createAccountCard(account)));
  } catch (error) {
    showError(error);
  }
}

loadAccounts();
