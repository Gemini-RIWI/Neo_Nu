// Lógica de esta página. Importar las peticiones desde ../../api/.
// Las peticiones fetch se implementarán en los módulos API.

import { getCurrentUserId } from "../../auth/session.js";
import { getUserById } from "../../api/users.api.js";
import {
  getAccountsByUserId,
  calculateTotalBalance,
} from "../../api/accounts.api.js";
import { formatCurrency } from "../../utils/formatters.js";
import { getRecentTransactions } from '../../api/transactions.api.js';

const greetingEl = document.querySelector("#user-greeting");
const subtitleEl = document.querySelector("#user-subtitle");
const totalBalanceEl = document.querySelector("#total-balance");
const accountsCountEl = document.querySelector("#accounts-count");
const listaMovimientos = document.getElementById('ultimos-movimientos');
const estadoMovimientos = document.getElementById('estado-movimientos');
const botonReintentar = document.getElementById('reintentar');

const MOVIMIENTO_META = {
  deposit: {
    label: 'Depósito',
    category: 'Ingreso',
    symbol: '↓',
    sign: '+',
    iconClass: 'bg-green-50 text-green-700',
    badgeClass: 'status-badge-active',
    dotClass: 'bg-bdb-verde',
    amountClass: 'text-green-700',
  },
  transfer_in: {
    label: 'Transferencia recibida',
    category: 'Ingreso',
    symbol: '↓',
    sign: '+',
    iconClass: 'bg-green-50 text-green-700',
    badgeClass: 'status-badge-active',
    dotClass: 'bg-bdb-verde',
    amountClass: 'text-green-700',
  },
  withdrawal: {
    label: 'Retiro',
    category: 'Egreso',
    symbol: '↑',
    sign: '-',
    iconClass: 'bg-orange-50 text-bdb-naranja',
    badgeClass: 'status-badge-warning',
    dotClass: 'bg-bdb-naranja',
    amountClass: 'text-red-700',
  },
  transfer_out: {
    label: 'Transferencia enviada',
    category: 'Egreso',
    symbol: '↑',
    sign: '-',
    iconClass: 'bg-orange-50 text-bdb-naranja',
    badgeClass: 'status-badge-warning',
    dotClass: 'bg-bdb-naranja',
    amountClass: 'text-red-700',
  },
};

function obtenerMetaMovimiento(type) {
  return (
    MOVIMIENTO_META[type] || {
      label: 'Movimiento',
      category: 'Movimiento',
      symbol: '•',
      sign: '',
      iconClass: 'bg-slate-100 text-slate-600',
      badgeClass: 'status-badge-neutral',
      dotClass: 'bg-slate-400',
      amountClass: 'text-bdb-negro',
    }
  );
}

function mostrarMovimiento(movimiento) {
  const meta = obtenerMetaMovimiento(movimiento.type);

  const elemento = document.createElement('li');
  elemento.className =
    'item-card flex flex-col gap-4 p-5 hover:shadow-md sm:flex-row sm:items-center sm:justify-between';

  const izquierda = document.createElement('div');
  izquierda.className = 'flex items-start gap-3.5 min-w-0';

  const icono = document.createElement('span');
  icono.className = `icon-box font-extrabold ${meta.iconClass}`;
  icono.textContent = meta.symbol;
  icono.setAttribute('aria-hidden', 'true');

  const info = document.createElement('div');
  info.className = 'min-w-0';

  const filaTitulo = document.createElement('div');
  filaTitulo.className = 'flex flex-wrap items-center gap-2';

  const titulo = document.createElement('p');
  titulo.className = 'break-words text-sm font-extrabold text-bdb-negro';
  titulo.textContent = movimiento.description || meta.label;

  const badge = document.createElement('span');
  badge.className = `status-badge-sm ${meta.badgeClass}`;
  const punto = document.createElement('span');
  punto.className = `status-dot ${meta.dotClass}`;
  punto.setAttribute('aria-hidden', 'true');
  badge.append(punto, document.createTextNode(`${meta.category} · ${meta.label}`));

  filaTitulo.append(titulo, badge);

  const fecha = document.createElement('p');
  fecha.className = 'mt-1.5 text-xs font-medium text-slate-400';
  const fechaMovimiento = new Date(movimiento.date);
  if (Number.isNaN(fechaMovimiento.getTime())) {
    fecha.textContent = 'Fecha no disponible';
  } else {
    fecha.textContent = fechaMovimiento.toLocaleString('es-CO', { timeZone: 'America/Bogota' });
  }

  info.append(filaTitulo, fecha);
  izquierda.append(icono, info);

  const derecha = document.createElement('div');
  derecha.className =
    'flex items-baseline justify-between border-t border-dashed border-slate-200 pt-3 sm:block sm:border-0 sm:pt-0 sm:text-right';

  const monto = document.createElement('p');
  monto.className = `text-base font-extrabold tracking-tight ${meta.amountClass}`;
  monto.textContent = meta.sign + formatCurrency(Math.abs(movimiento.amount));

  derecha.append(monto);
  elemento.append(izquierda, derecha);
  listaMovimientos.append(elemento);
}

async function cargarMovimientos(cuentas) {
  listaMovimientos.replaceChildren();
  estadoMovimientos.textContent = 'Cargando movimientos...';
  try {
    const movimientos = await getRecentTransactions(cuentas, 5);
    if (movimientos.length === 0) {
      estadoMovimientos.textContent = 'Todavía no tienes movimientos registrados.';
      return;
    }
    movimientos.forEach((movimiento) => mostrarMovimiento(movimiento));
    estadoMovimientos.textContent = 'Ordenados del más reciente al más antiguo.';
  } catch (error) {
    listaMovimientos.replaceChildren();
    estadoMovimientos.textContent = `No se pudieron cargar los movimientos. ${error.message}`;
    botonReintentar.hidden = false;
  }
}

async function loadDashboardSummary() {
  if (botonReintentar.disabled) return;
  botonReintentar.disabled = true;
  botonReintentar.hidden = true;
  try {
    const userId = getCurrentUserId();
    const [user, accounts] = await Promise.all([
      getUserById(userId),
      getAccountsByUserId(userId),
    ]);

    if (!user || typeof user.name !== 'string' || !Array.isArray(accounts)) {
      throw new Error('La respuesta del usuario o sus cuentas no es válida');
    }

    if (greetingEl) {
      greetingEl.textContent = `Hola, ${user.name}`;
    }
    if (subtitleEl) {
      subtitleEl.textContent = "Resumen general de tus productos Neo Nu";
    }

    const totalBalance = calculateTotalBalance(accounts);
    if (totalBalanceEl) {
      totalBalanceEl.textContent = formatCurrency(totalBalance);
    }
    if (accountsCountEl) {
      accountsCountEl.textContent = `${accounts.length} ${
        accounts.length === 1 ? "cuenta asociada" : "cuentas asociadas"
      }`;
    }
    await cargarMovimientos(accounts);
  } catch (error) {
    totalBalanceEl.textContent = 'No disponible';
    accountsCountEl.textContent = 'No disponible';
    listaMovimientos.replaceChildren();
    estadoMovimientos.textContent = 'No se pudieron consultar las cuentas para cargar los movimientos.';
    botonReintentar.hidden = false;
    if (greetingEl) {
      greetingEl.textContent = "No fue posible cargar el resumen";
    }
    if (subtitleEl) {
      subtitleEl.textContent = error instanceof TypeError
        ? 'No se pudo conectar con la API. Comprueba que el servidor esté encendido.'
        : error.message;
    }
  } finally {
    botonReintentar.disabled = false;
  }
}

botonReintentar.addEventListener('click', loadDashboardSummary);
loadDashboardSummary();
