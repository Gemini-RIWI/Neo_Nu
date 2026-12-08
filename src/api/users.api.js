import { API_URL } from '../config/config.js';

const USERS_ENDPOINT = `${API_URL}/users`;

async function handleResponse(response) {
  if (!response.ok) {
    throw new Error(`Error en la solicitud: ${response.status}`);
  }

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