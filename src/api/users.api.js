// Pendiente: fetch de usuarios por ID, correo y documento; registro, edición y cambio de contraseña.

import { API_URL } from "../config/config.js";

const USERS_ENDPOINT = `${API_URL}/users`;

/**
 * Obtiene un usuario por su ID desde JSON Server.
 * @param {string|number} userId
 * @returns {Promise<Object>}
 */
export async function getUserById(userId) {
  const response = await fetch(
    `${USERS_ENDPOINT}/${encodeURIComponent(userId)}`
  );
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} al consultar el usuario`);
  }
  return await response.json();
}