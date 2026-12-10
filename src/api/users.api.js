import { API_URL } from '../config/config.js';

const USERS_ENDPOINT = `${API_URL}/users`;

async function handleResponse(response) {
  if (!response.ok) {
    const error = new Error(`Error HTTP ${response.status}: no se pudo completar la solicitud de usuario`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function getUserById(userId) {
  const response = await fetch(
    `${USERS_ENDPOINT}/${encodeURIComponent(userId)}`
  );
  return handleResponse(response);
}

export async function getUserByEmail(email) {
  const response = await fetch(
    `${USERS_ENDPOINT}?email=${encodeURIComponent(email)}`
  );
  const users = await handleResponse(response);
  return users[0] ?? null;
}

export async function getUserByDocument(document) {
  const response = await fetch(
    `${USERS_ENDPOINT}?document=${encodeURIComponent(document)}`
  );
  const users = await handleResponse(response);
  return users[0] ?? null;
}

export async function createUser(userData) {
  const response = await fetch(USERS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  return handleResponse(response);
}

export async function updateUser(id, userData) {
  const response = await fetch(
    `${USERS_ENDPOINT}/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    }
  );

  return handleResponse(response);
}

export async function updatePassword(userId, nuevaContrasena) {
  if (userId == null || String(userId).trim() === '') {
    throw new Error('El identificador del usuario es obligatorio');
  }
  if (typeof nuevaContrasena !== 'string' || nuevaContrasena.trim() === '') {
    throw new Error('La nueva contraseña no puede estar vacía');
  }

  const respuesta = await fetch(`${USERS_ENDPOINT}/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: nuevaContrasena }),
  });
  return handleResponse(respuesta);
}
