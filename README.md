## Instalación y ejecución local

Requiere Node.js y npm. Desde la raíz del proyecto instala las dependencias e inicia
JSON Server en `http://localhost:3000`:

```bash
npm install
npm start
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

Desde el login, **Olvidé mi contraseña** abre la recuperación mediante cédula y
pregunta de seguridad, sin exigir la contraseña anterior. El cambio desde el
perfil conserva su formulario con verificación de la contraseña actual.

Sirve la raíz del proyecto con un servidor HTTP (por ejemplo, Live Server) y abre
`src/pages/login/login.html`. La API debe estar disponible en `http://localhost:3000`.
Los usuarios de demostración de `db.json` conservan la clave `Demo1234!`, almacenada
como hash. Usa el documento de alguno de esos usuarios para iniciar sesión.

Desde **Mi perfil → Cambiar contraseña**:

1. Ingresa la contraseña actual, la nueva y su repetición.
2. Usa entre 8 y 128 caracteres con mayúscula, minúscula, número y símbolo, sin espacios.
   La nueva clave debe ser distinta de la actual.
3. Confirma el cambio en la ventana de confirmación. Cancelar no guarda cambios.
4. El servidor verifica la clave actual y actualiza únicamente la contraseña asociada,
   usando el módulo compartido `src/security/password-hash.js` para guardar el hash.
5. Al aceptar la alerta de éxito se vuelve al dashboard. El siguiente login usa la nueva clave.

La vista mantiene el estilo del perfil y se adapta a móviles. La lógica de validación
y cambio está en `src/services/password.service.js`; las peticiones de credenciales
están en `src/api/recovery.api.js`. Los errores conservan el formulario y permiten reintentar.

Esta aplicación académica usa JSON Server: la recuperación y los cambios de clave
se verifican en el backend. Las sesiones del resto de la aplicación siguen siendo
locales al navegador; un despliegue real requiere autenticación y autorización
del servidor para todas las operaciones bancarias.

Pruebas de lógica y compatibilidad del hash, sin modificar la base de datos:

```bash
npm test
```

El comando usa los módulos VM experimentales de Node para cargar los módulos ES
del navegador sin cambiar la configuración CommonJS del proyecto.

## Registro de usuarios (BANK-28)

Los botones de apertura de `landingpage.html` y **Registrarme** en el login llevan
a `src/pages/registro/registro.html`. El registro solicita nombre, documento, fecha
de nacimiento, correo, teléfono, ciudad, dirección, contraseña con repetición,
pregunta de seguridad y respuesta.
Guarda los campos de `db.json`, sincroniza `name` y `fullName`, asigna `status: active`
y deja que JSON Server genere el identificador. No crea productos bancarios automáticamente.

Se reutilizan los validadores centrales de edad, correo, teléfono y contraseña.
El día en que se cumplen 18 años se permite el registro; menores, fechas futuras
e inválidas se rechazan antes de enviar peticiones. También se comprueba que no
exista el documento o el correo (sin distinguir mayúsculas) y se aplica el hash
compartido antes del POST. Tras la alerta de éxito se abre el login.

El servidor exige la pregunta y la respuesta, vuelve a verificar la mayoría de edad
y los duplicados y guarda `securityQuestion` y `securityAnswerHash` en el usuario
asociado a su cédula (`document`). La respuesta no se guarda en texto plano ni se
incluye en las respuestas del CRUD, tampoco su hash. El endpoint `/db` está bloqueado.

## Recuperación mediante pregunta de seguridad

La página `src/pages/recuperar-contrasena/recuperar-contrasena.html` tiene tres pasos:
cédula, respuesta a la pregunta guardada y nueva contraseña con repetición.

| Endpoint POST | Datos | Resultado |
| --- | --- | --- |
| `/auth/recovery/question` | `document` | Identificador y texto de la pregunta asociada |
| `/auth/recovery/verify` | `document`, `securityQuestion`, `securityAnswer` | `resetToken` de un solo uso y `expiresIn: 300` |
| `/auth/recovery/reset` | `resetToken`, `newPassword`, `confirmPassword` | Contraseña actualizada como hash |
| `/auth/password/change` | `userId`, `currentPassword`, `newPassword`, `confirmPassword` | Cambio desde el perfil con verificación de la clave actual |

Los permisos se mantienen en memoria del servidor durante 5 minutos y se invalidan
al usarlos, al verificar otra vez o cuando cambia la contraseña. El frontend no los
guarda en localStorage ni en la URL. Reiniciar la API también los invalida.
Tras 5 respuestas incorrectas, la cédula queda bloqueada para verificación durante
15 minutos. La comparación ignora mayúsculas y espacios repetidos, pero conserva
los acentos. La nueva contraseña no puede ser igual a la anterior.

El CRUD no permite modificar contraseñas o datos de seguridad directamente por
PATCH/PUT. Para las credenciales se deben utilizar los endpoints anteriores.

Las cédulas, contraseñas iniciales, preguntas completas en español y respuestas
de prueba están en la sección **Datos de ingreso al banco** al inicio de este README.

La migración `node scripts/seed-security-questions.cjs` agrega estos valores solo
a las cuentas demo que aún no tienen respuesta; no sobrescribe respuestas existentes.

La página usa el CSS global y las utilidades de Tailwind; regenera la hoja con
`npm run css:build` cuando cambies las clases.

## Límite de productos

Cada usuario puede abrir **3 cuentas de ahorros y 3 cuentas corrientes** como máximo.
Las cuentas bloqueadas cuentan para el límite y las cuentas de otros usuarios no
interfieren. Las cuentas existentes que ya exceden el máximo se conservan y no se
permite abrir más de ese tipo.

La vista de apertura muestra los conteos, deshabilita opciones completas y consulta
de nuevo después de crear. La función compartida `createAccount` vuelve a verificar
el límite antes de cada POST. Como las demás reglas de esta aplicación con JSON Server,
la comprobación es del cliente: una API de producción debe imponerla de forma atómica
en el servidor para cubrir peticiones directas o simultáneas de diferentes clientes.

`npm test` incluye los casos de registro, mayoría de edad, duplicados y límite por
tipo, además de las pruebas existentes de perfil y contraseña.

