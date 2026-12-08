
import { API_URL } from "../config/config.js";

// Revisar la respuesta del servidor y manejar posibles errores
async function handleResponse(response) {
    if (!response.ok) {
        throw new Error(`Error en la solicitud: ${response.status}`);
    }

    return response.json();
}

// Buscar un usuario por su ID
export async function getUserById(id) {
    const response = await fetch(`${API_URL}/users/${id}`);
    return handleResponse(response);
}

// Buscar un usuario por su correo
export async function getUserByEmail(email) {
    const response = await fetch(
        `${API_URL}/users?email=${encodeURIComponent(email)}`
    );

    const users = await handleResponse(response);
    return users[0] ?? null;
}

// Buscar un usuario por su número de documento
export async function getUserByDocument(document) {
    const response = await fetch(
        `${API_URL}/users?document=${encodeURIComponent(document)}`
    );

    const users = await handleResponse(response);
    return users[0] ?? null;
}

// Registrar un usuario nuevo en la base de datos
export async function createUser(userData) {
    const response = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(userData)
    });

    return handleResponse(response);
}

// Actualizar los datos personales de un usuario
export async function updateUser(id, userData) {
    const response = await fetch(`${API_URL}/users/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(userData)
    });

    return handleResponse(response);
}
