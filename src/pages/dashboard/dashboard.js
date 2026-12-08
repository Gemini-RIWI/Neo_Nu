// Lógica de esta página. Importar las peticiones desde ../../api/.
// Las peticiones fetch se implementarán en los módulos API.

import { getCurrentUserId } from "../../auth/session.js";
import { getUserById } from "../../api/users.api.js";
import {
  getAccountsByUserId,
  calculateTotalBalance,
} from "../../api/accounts.api.js";
import { formatCurrency } from "../../utils/formatters.js";

const greetingEl = document.querySelector("#user-greeting");
const subtitleEl = document.querySelector("#user-subtitle");
const totalBalanceEl = document.querySelector("#total-balance");
const accountsCountEl = document.querySelector("#accounts-count");

async function loadDashboardSummary() {
  try {
    const userId = getCurrentUserId();
    const [user, accounts] = await Promise.all([
      getUserById(userId),
      getAccountsByUserId(userId),
    ]);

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
  } catch (error) {
    if (greetingEl) {
      greetingEl.textContent = "No fue posible cargar el resumen";
    }
    if (subtitleEl) {
      subtitleEl.textContent = error.message;
    }
  }
}

loadDashboardSummary();