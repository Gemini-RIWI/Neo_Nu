## Instalación y ejecución local

Requiere Node.js y npm. Desde la raíz del proyecto instala las dependencias e inicia
JSON Server en `http://localhost:3000`:

```bash
npm install
npm run server
```

En otra terminal, sirve la carpeta raíz del proyecto por HTTP con una extensión como
Live Server de VS Code. Abre `src/pages/login/login.html`; las páginas usan módulos
ES y no están pensadas para abrirse directamente con `file://`. La URL de la API se
configura en `src/config/config.js`.

Si modificas los estilos globales, regenera el CSS compilado con `npm run css:build`.
Para ejecutar las pruebas automatizadas:

```bash
npm test
```

Las pruebas usan Node.js y una API simulada; no requieren iniciar JSON Server ni
modifican `db.json`.

## Modelo de datos

`db.json` es la base de datos local de JSON Server y contiene tres colecciones:

| Colección | Campos principales | Relaciones y valores |
| --- | --- | --- |
| `users` | `id`, `name`/`fullName`, `document`, `birthDate`, `email`, `phone`, `password`, `status`; perfil opcional: `city`, `address` | `password` se guarda como hash. `id` se referencia desde `accounts.userId`. |
| `accounts` | `id`, `userId`, `accountNumber`, `type`, `balance`, `status`, `createdAt` | `type`: `savings` o `checking`; `status`: `active` o `blocked`; `balance` es numérico en COP. |
| `transactions` | `id`, `accountId`, `type`, `amount`, `description`, `date`, `balanceAfter`, `transferId`, `relatedAccountId` | `accountId` relaciona el movimiento con una cuenta. Tipos: `deposit`, `withdrawal`, `transfer_out`, `transfer_in`; campos de transferencia pueden ser nulos u omitirse. `amount` es positivo y admite hasta dos decimales. |

JSON Server puede generar IDs como cadenas; los IDs de los datos iniciales también
pueden ser números. El frontend normaliza las comparaciones de IDs entre ambos
formatos. Una transferencia se refleja como un movimiento de salida y otro de
entrada, cada uno asociado a su propia cuenta.

## API local

JSON Server expone los recursos REST en `http://localhost:3000`. Las funciones del
frontend que consumen estos recursos están en `src/api/`.

| Método y ruta | Uso |
| --- | --- |
| `GET /users`, `GET /users/:id` | Consultar usuarios; admite filtros como `?email=` y `?document=`. |
| `POST /users`, `PATCH /users/:id` | Registrar usuario y actualizar datos permitidos del usuario. Las contraseñas se hashean en la capa API. |
| `GET /accounts?userId=:id`, `GET /accounts/:id`, `GET /accounts?accountNumber=:n` | Consultar cuentas por usuario, ID o número bancario. |
| `POST /accounts` | Abrir una cuenta. |
| `PATCH /accounts/:id` | Actualizar estado o saldo de la cuenta. El saldo se envía como valor nuevo, no como delta. |
| `GET /transactions?accountId=:id` | Consultar movimientos de una cuenta. |
| `GET /transactions` | Consultar movimientos, con filtros opcionales `accountId` y `type`. |
| `POST /transactions` | Registrar movimiento; el cliente valida cuenta, tipo no vacío, monto positivo finito y fecha válida. |

La URL base actual está fijada en `src/config/config.js`. JSON Server es un backend
de desarrollo: la validación del frontend y los filtros no sustituyen autorización,
validación ni transacciones atómicas en un servidor de producción.

## Cambio de contraseña (BANK-26)

Sirve la raíz del proyecto con un servidor HTTP (por ejemplo, Live Server) y abre
`src/pages/login/login.html`. La API debe estar disponible en `http://localhost:3000`.
Los usuarios de demostración de `db.json` conservan la clave `Demo1234!`, almacenada
como hash. Usa el documento de alguno de esos usuarios para iniciar sesión.

Desde **Mi perfil → Cambiar contraseña**:

1. Ingresa la contraseña actual, la nueva y su repetición.
2. Usa entre 8 y 128 caracteres con mayúscula, minúscula, número y símbolo, sin espacios.
   La nueva clave debe ser distinta de la actual.
3. Confirma el cambio en la ventana de confirmación. Cancelar no guarda cambios.
4. Se verifica la clave actual y se actualiza únicamente la contraseña del usuario de sesión,
   usando el módulo compartido `src/security/password-hash.js` antes del PATCH.
5. Al aceptar la alerta de éxito se vuelve al dashboard. El siguiente login usa la nueva clave.

La vista mantiene el estilo del perfil y se adapta a móviles. La lógica de validación
y cambio está en `src/services/password.service.js`; las peticiones permanecen en
`src/api/users.api.js`. Los errores conservan el formulario y permiten reintentar.

Esta aplicación académica usa JSON Server: la sesión y las comprobaciones son del
frontend; un despliegue real requiere autenticación, autorización y verificación
de contraseñas en el backend.

Pruebas de lógica y compatibilidad del hash, sin modificar la base de datos:

```bash
npm test
```

El comando usa los módulos VM experimentales de Node para cargar los módulos ES
del navegador sin cambiar la configuración CommonJS del proyecto.

