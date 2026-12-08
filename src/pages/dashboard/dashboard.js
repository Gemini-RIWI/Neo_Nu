// Módulos de API, sesión actual y enmascaramiento de número de cuenta.
import { getAccountsByUser } from '../../api/accounts.api.js';
import { getRecentTransactions } from '../../api/transactions.api.js';
import { getCurrentUserId } from '../../auth/session.js';
import { maskAccountNumber } from '../../utils/formatters.js';

const RECENT_LIMIT = 5;
const HIDDEN_BALANCE_MASK = '••••••••';

// Referencias a los contenedores del DOM del dashboard.
const dashboardStatus = document.querySelector('#dashboard-status');
const totalBalanceEl = document.querySelector('#total-balance');
const accountsSummaryText = document.querySelector('#accounts-summary-text');
const activeAccountsText = document.querySelector('#active-accounts-text');
const toggleBalanceBtn = document.querySelector('#toggle-balance-btn');
const toggleBalanceIcon = document.querySelector('#toggle-balance-icon');
const toggleBalanceLabel = document.querySelector('#toggle-balance-label');
const accountsCountBadge = document.querySelector('#accounts-count-badge');
const accountsStatus = document.querySelector('#accounts-status');
const accountsList = document.querySelector('#accounts-list');
const transactionsStatus = document.querySelector('#transactions-status');
const recentTransactionsList = document.querySelector('#recent-transactions-list');

// Estado local del saldo consolidado y preferencia de visibilidad.
let isBalanceHidden = false;
let currentTotalBalance = null;

// Formateadores locales de moneda (COP) y fecha/hora.
const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const ACCOUNT_TYPE_LABELS = {
  savings: 'Cuenta de ahorros',
  checking: 'Cuenta corriente',
};

// Configuración visual y semántica por tipo de movimiento (ingresos vs egresos).
const TRANSACTION_TYPE_META = {
  deposit: {
    label: 'Depósito',
    category: 'Ingreso',
    symbol: '↓',
    sign: '+',
    iconClass: 'bg-green-50 text-green-700',
    badgeClass: 'bg-green-50 text-green-700',
    dotClass: 'bg-bdb-verde',
    amountClass: 'text-green-700',
  },
  transfer_in: {
    label: 'Transferencia recibida',
    category: 'Ingreso',
    symbol: '↓',
    sign: '+',
    iconClass: 'bg-green-50 text-green-700',
    badgeClass: 'bg-green-50 text-green-700',
    dotClass: 'bg-bdb-verde',
    amountClass: 'text-green-700',
  },
  withdrawal: {
    label: 'Retiro',
    category: 'Egreso',
    symbol: '↑',
    sign: '-',
    iconClass: 'bg-orange-50 text-bdb-naranja',
    badgeClass: 'bg-orange-50 text-bdb-naranja',
    dotClass: 'bg-bdb-naranja',
    amountClass: 'text-red-700',
  },
  transfer_out: {
    label: 'Transferencia enviada',
    category: 'Egreso',
    symbol: '↑',
    sign: '-',
    iconClass: 'bg-orange-50 text-bdb-naranja',
    badgeClass: 'bg-orange-50 text-bdb-naranja',
    dotClass: 'bg-bdb-naranja',
    amountClass: 'text-red-700',
  },
};

// Crea un elemento DOM de forma segura usando textContent.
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

function formatDateTime(rawDate) {
  if (!rawDate) {
    return 'Fecha no disponible';
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Fecha no disponible';
  }
  return dateTimeFormatter.format(parsed);
}

function getAccountTypeLabel(type) {
  return ACCOUNT_TYPE_LABELS[type] || type || 'Cuenta bancaria';
}

function getAccountStatusInfo(status) {
  if (status === 'active') {
    return {
      label: 'Activa',
      badgeClass: 'bg-green-50 text-green-700',
      dotClass: 'bg-bdb-verde',
    };
  }
  if (status === 'blocked') {
    return {
      label: 'Bloqueada',
      badgeClass: 'bg-slate-100 text-slate-500',
      dotClass: 'bg-slate-400',
    };
  }
  return {
    label: status || 'Sin estado',
    badgeClass: 'bg-slate-100 text-slate-500',
    dotClass: 'bg-slate-400',
  };
}

function getTransactionMeta(type) {
  return (
    TRANSACTION_TYPE_META[type] || {
      label: type || 'Movimiento',
      category: 'Movimiento',
      symbol: '•',
      sign: '',
      iconClass: 'bg-slate-100 text-slate-600',
      badgeClass: 'bg-slate-100 text-slate-600',
      dotClass: 'bg-slate-400',
      amountClass: 'text-bdb-negro',
    }
  );
}

function buildDotBadge(label, badgeClass, dotClass) {
  const badge = createElement(
    'span',
    `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeClass}`
  );
  const dot = createElement('span', `h-1.5 w-1.5 rounded-full ${dotClass}`);
  dot.setAttribute('aria-hidden', 'true');
  badge.append(dot, document.createTextNode(label));
  return badge;
}

// Aplica el estado visible/oculto al saldo total y a los saldos de las tarjetas.
function applyBalanceVisibility() {
  if (currentTotalBalance !== null) {
    totalBalanceEl.textContent = isBalanceHidden
      ? HIDDEN_BALANCE_MASK
      : formatCurrency(currentTotalBalance);
  }

  const cardBalanceNodes = accountsList.querySelectorAll('[data-balance-value]');
  cardBalanceNodes.forEach((node) => {
    const rawValue = node.getAttribute('data-balance-value');
    node.textContent = isBalanceHidden ? HIDDEN_BALANCE_MASK : formatCurrency(rawValue);
  });

  const actionLabel = isBalanceHidden ? 'Mostrar saldo' : 'Ocultar saldo';
  toggleBalanceBtn.setAttribute('aria-pressed', String(isBalanceHidden));
  toggleBalanceBtn.setAttribute('aria-label', actionLabel);
  toggleBalanceLabel.textContent = actionLabel;
  toggleBalanceIcon.textContent = isBalanceHidden ? '◎' : '◉';
}

function handleToggleBalance() {
  isBalanceHidden = !isBalanceHidden;
  applyBalanceVisibility();
}

// Construye una tarjeta resumida de cuenta enlazada al detalle por ?id.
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
  const typeLabel = getAccountTypeLabel(account.type);
  titleGroup.append(
    createElement('h3', 'text-sm font-extrabold text-bdb-negro', typeLabel),
    createElement('p', 'mt-1 text-xs text-slate-400', `Cuenta #${account.id}`)
  );
  identity.append(icon, titleGroup);

  const statusInfo = getAccountStatusInfo(account.status);
  const badge = buildDotBadge(statusInfo.label, statusInfo.badgeClass, statusInfo.dotClass);
  top.append(identity, badge);

  const details = createElement('div', 'mx-5 border-t border-dashed border-slate-200 py-4');
  details.append(
    createElement('p', 'text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400', 'Número de cuenta'),
    createElement(
      'p',
      'mt-2 font-mono text-sm font-bold tracking-wider text-slate-700',
      maskAccountNumber(account.accountNumber)
    )
  );

  const bottom = createElement('div', 'flex items-end justify-between bg-slate-50/80 px-5 py-4');
  const balanceText = isBalanceHidden ? HIDDEN_BALANCE_MASK : formatCurrency(account.balance);
  const balanceEl = createElement('span', 'text-lg font-extrabold tracking-tight text-bdb-negro', balanceText);
  balanceEl.setAttribute('data-balance-value', String(Number(account.balance) || 0));

  bottom.append(
    createElement('span', 'text-xs font-semibold text-slate-500', 'Saldo disponible'),
    balanceEl
  );

  // Enlace al detalle de cuenta pasando el ID en la URL.
  const link = createElement('a', 'block focus:outline-none focus:ring-4 focus:ring-blue-200');
  link.href = `../detalle-cuenta/detalle-cuenta.html?id=${encodeURIComponent(account.id)}`;
  link.setAttribute('aria-label', `Ver detalle de ${typeLabel} #${account.id}`);
  link.append(top, details, bottom);

  card.append(link);
  return card;
}

// Construye una fila de movimiento reciente con badge e información de cuenta.
function createTransactionCard(transaction, accountsById) {
  const meta = getTransactionMeta(transaction.type);
  const card = createElement(
    'article',
    'flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition duration-200 hover:shadow-md sm:flex-row sm:items-center sm:justify-between'
  );

  const left = createElement('div', 'flex items-start gap-3.5');
  const icon = createElement(
    'span',
    `grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-extrabold ${meta.iconClass}`,
    meta.symbol
  );
  icon.setAttribute('aria-hidden', 'true');

  const info = createElement('div', 'min-w-0');
  const headerRow = createElement('div', 'flex flex-wrap items-center gap-2');
  const descriptionText =
    typeof transaction.description === 'string' && transaction.description.trim().length > 0
      ? transaction.description.trim()
      : meta.label;

  headerRow.append(
    createElement('h3', 'text-sm font-extrabold text-bdb-negro', descriptionText),
    buildDotBadge(`${meta.category} · ${meta.label}`, meta.badgeClass, meta.dotClass)
  );

  const relatedAccount = accountsById.get(String(transaction.accountId));
  const accountContext = relatedAccount
    ? `${getAccountTypeLabel(relatedAccount.type)} ${maskAccountNumber(relatedAccount.accountNumber)}`
    : `Cuenta #${transaction.accountId}`;

  info.append(
    headerRow,
    createElement(
      'p',
      'mt-1.5 text-xs font-medium text-slate-400',
      `${formatDateTime(transaction.date)} · ${accountContext}`
    )
  );
  left.append(icon, info);

  const right = createElement(
    'div',
    'flex items-baseline justify-between border-t border-dashed border-slate-200 pt-3 sm:block sm:border-0 sm:pt-0 sm:text-right'
  );
  const formattedAmount = `${meta.sign}${formatCurrency(Math.abs(Number(transaction.amount) || 0))}`;
  right.append(createElement('p', `text-base font-extrabold tracking-tight ${meta.amountClass}`, formattedAmount));

  const balanceAfter = Number(transaction.balanceAfter);
  if (transaction.balanceAfter !== undefined && transaction.balanceAfter !== null && Number.isFinite(balanceAfter)) {
    right.append(
      createElement('p', 'mt-1 text-xs font-semibold text-slate-400', `Saldo: ${formatCurrency(balanceAfter)}`)
    );
  }

  card.append(left, right);
  return card;
}

function showEmptyAccounts() {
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

  const action = createElement(
    'a',
    'mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-bdb-azul px-5 py-2.5 text-sm font-bold text-white transition hover:bg-bdb-azulOscuro',
    'Abrir una cuenta'
  );
  action.href = '../abrir-cuenta/abrir-cuenta.html';

  panel.append(
    icon,
    createElement('h3', 'mt-4 text-base font-extrabold text-bdb-negro', 'Aún no tienes cuentas'),
    createElement(
      'p',
      'mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500',
      'Abre tu primera cuenta para empezar a gestionar tu dinero y consultar tus movimientos.'
    ),
    action
  );
  accountsList.replaceChildren(panel);
}

function showEmptyTransactions() {
  const panel = createElement(
    'div',
    'rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center'
  );
  const icon = createElement(
    'span',
    'mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-xl text-bdb-azul',
    '↻'
  );
  icon.setAttribute('aria-hidden', 'true');

  panel.append(
    icon,
    createElement('h3', 'mt-3 text-base font-extrabold text-bdb-negro', 'Sin movimientos recientes'),
    createElement(
      'p',
      'mx-auto mt-1.5 max-w-sm text-sm leading-6 text-slate-500',
      'Cuando realices depósitos, retiros o transferencias aparecerán aquí.'
    )
  );
  recentTransactionsList.replaceChildren(panel);
}

function showSessionRequired() {
  currentTotalBalance = null;
  totalBalanceEl.textContent = '—';
  accountsSummaryText.textContent = 'Sesión no disponible';
  activeAccountsText.textContent = 'Inicia sesión para consultar tus productos.';
  accountsCountBadge.textContent = '';
  accountsStatus.replaceChildren();
  accountsList.replaceChildren();
  transactionsStatus.replaceChildren();
  recentTransactionsList.replaceChildren();

  const panel = createElement(
    'div',
    'rounded-3xl border border-red-100 bg-white px-6 py-10 text-center shadow-sm'
  );
  const loginLink = createElement(
    'a',
    'mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-bdb-azul px-5 py-2.5 text-sm font-bold text-white transition hover:bg-bdb-azulOscuro',
    'Ir a iniciar sesión'
  );
  loginLink.href = '../login/login.html';

  panel.append(
    createElement('h2', 'text-base font-extrabold text-bdb-negro', 'Sesión requerida'),
    createElement(
      'p',
      'mx-auto mt-2 max-w-md text-sm text-slate-500',
      'No se encontró un usuario activo en sesión. Inicia sesión para acceder a tu resumen general.'
    ),
    loginLink
  );
  dashboardStatus.replaceChildren(panel);
}

function showAccountsError(error) {
  console.error('Error al cargar las cuentas del dashboard:', error);
  currentTotalBalance = null;
  totalBalanceEl.textContent = '—';
  accountsSummaryText.textContent = 'No se pudieron consultar tus productos';
  activeAccountsText.textContent = 'Verifica tu conexión para ver el estado de tus cuentas.';
  accountsCountBadge.textContent = '';
  accountsList.replaceChildren();
  recentTransactionsList.replaceChildren();
  transactionsStatus.replaceChildren();

  const message = createElement(
    'p',
    'text-sm font-semibold text-red-700',
    'No pudimos cargar tus cuentas. Verifica tu conexión e inténtalo de nuevo.'
  );
  const retryButton = createElement(
    'button',
    'mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100',
    'Volver a intentar'
  );
  retryButton.type = 'button';
  retryButton.addEventListener('click', loadDashboard);

  accountsStatus.replaceChildren(message, retryButton);
}

function showTransactionsError(error, retryHandler) {
  console.error('Error al cargar los movimientos recientes:', error);
  recentTransactionsList.replaceChildren();

  const message = createElement(
    'p',
    'text-sm font-semibold text-red-700',
    'No pudimos cargar tus últimos movimientos. Inténtalo de nuevo.'
  );
  const retryButton = createElement(
    'button',
    'mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100',
    'Volver a intentar'
  );
  retryButton.type = 'button';
  retryButton.addEventListener('click', retryHandler);

  transactionsStatus.replaceChildren(message, retryButton);
}

// Carga los últimos 5 movimientos consolidados del usuario.
async function loadRecentMovements(accounts, accountsById) {
  transactionsStatus.replaceChildren(
    createElement('p', 'text-sm font-semibold text-slate-500', 'Cargando últimos movimientos...')
  );
  recentTransactionsList.replaceChildren();

  try {
    const recentTransactions = await getRecentTransactions(accounts, RECENT_LIMIT);

    if (!Array.isArray(recentTransactions)) {
      throw new Error('La respuesta de movimientos recientes no tiene el formato esperado');
    }

    transactionsStatus.replaceChildren();

    if (recentTransactions.length === 0) {
      showEmptyTransactions();
      return;
    }

    const fragment = document.createDocumentFragment();
    recentTransactions.forEach((transaction) => {
      fragment.append(createTransactionCard(transaction, accountsById));
    });
    recentTransactionsList.replaceChildren(fragment);
  } catch (error) {
    showTransactionsError(error, () => loadRecentMovements(accounts, accountsById));
  }
}

// Flujo principal: valida sesión, carga cuentas, calcula saldo total y consulta movimientos recientes.
async function loadDashboard() {
  dashboardStatus.replaceChildren();

  const userId = getCurrentUserId();
  const hasValidSession =
    userId !== undefined && userId !== null && String(userId).trim().length > 0;

  if (!hasValidSession) {
    showSessionRequired();
    return;
  }

  currentTotalBalance = null;
  totalBalanceEl.textContent = 'Cargando...';
  accountsSummaryText.textContent = 'Consultando tus productos';
  activeAccountsText.textContent = 'Consultando tus cuentas activas...';
  accountsCountBadge.textContent = '';
  accountsStatus.replaceChildren(
    createElement('p', 'text-sm font-semibold text-slate-500', 'Cargando tus cuentas...')
  );
  accountsList.replaceChildren();

  try {
    const accounts = await getAccountsByUser(userId);

    if (!Array.isArray(accounts)) {
      throw new Error('La respuesta de cuentas no tiene el formato esperado');
    }

    accountsStatus.replaceChildren();

    const total = accounts.reduce((sum, account) => sum + (Number(account.balance) || 0), 0);
    currentTotalBalance = total;

    const countLabel = `${accounts.length} ${accounts.length === 1 ? 'cuenta' : 'cuentas'}`;
    const activeCount = accounts.filter((account) => account.status === 'active').length;
    const activeLabel = `${activeCount} ${activeCount === 1 ? 'cuenta activa' : 'cuentas activas'}`;

    accountsSummaryText.textContent = `Tienes ${countLabel} asociadas a tu perfil`;
    activeAccountsText.textContent =
      accounts.length > 0
        ? `${activeLabel} de ${accounts.length} disponibles para operar.`
        : 'Aún no registras productos bancarios en tu perfil.';
    accountsCountBadge.textContent = countLabel;

    if (accounts.length === 0) {
      applyBalanceVisibility();
      showEmptyAccounts();
      showEmptyTransactions();
      return;
    }

    const accountsById = new Map();
    const fragment = document.createDocumentFragment();
    accounts.forEach((account) => {
      accountsById.set(String(account.id), account);
      fragment.append(createAccountCard(account));
    });
    accountsList.replaceChildren(fragment);
    applyBalanceVisibility();

    await loadRecentMovements(accounts, accountsById);
  } catch (error) {
    showAccountsError(error);
  }
}

toggleBalanceBtn.addEventListener('click', handleToggleBalance);
loadDashboard();
