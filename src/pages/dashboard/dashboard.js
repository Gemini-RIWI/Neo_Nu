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

function mostrarMovimiento(movimiento) {
  const elemento = document.createElement('li');
  const titulo = document.createElement('p');
  const nombres = {
    deposit: 'Depósito', withdrawal: 'Retiro',
    transfer_in: 'Transferencia recibida', transfer_out: 'Transferencia enviada',
  };
  titulo.textContent = movimiento.description || nombres[movimiento.type] || 'Movimiento';

  const monto = document.createElement('p');
  let signo = '';
  if (movimiento.type === 'deposit' || movimiento.type === 'transfer_in') signo = '+';
  if (movimiento.type === 'withdrawal' || movimiento.type === 'transfer_out') signo = '-';
  monto.textContent = signo + formatCurrency(Math.abs(movimiento.amount));

  const fecha = document.createElement('p');
  const fechaMovimiento = new Date(movimiento.date);
  if (Number.isNaN(fechaMovimiento.getTime())) {
    fecha.textContent = 'Fecha no disponible';
  } else {
    fecha.textContent = fechaMovimiento.toLocaleString('es-CO', { timeZone: 'America/Bogota' });
  }

  elemento.append(titulo, monto, fecha);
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
