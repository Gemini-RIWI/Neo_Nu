## API de desarrollo

Requiere Node.js y npm. Desde la raíz del proyecto:

```bash
npm install
npm start
```
----------------------------------------------------------------------------------------------

## Instalacion de dependencias 

Se instalaron las siguientes herramientas y librerías para el desarrollo del proyecto **Cash Bank**:

- **Tailwind CSS (v4.3.5):** Framework para la creación de estilos.
- **@tailwindcss/cli (v4.3.5):** Herramienta de línea de comandos de Tailwind CSS.
- **SweetAlert2 (v11.26.26):** Librería para crear alertas y ventanas emergentes.
- **Animate.css (v4.1.1):** Librería de animaciones CSS.

### Archivos de configuración

- `package.json`
- `package-lock.json`
- `.gitignore` (excluye la carpeta `node_modules/`).

- ----

## Modulo de Perfil y Datos Personales 

### ¿Para qué sirve?
Permite que el titular de una cuenta en **Cash Bank** consulte y actualice su información personal y de contacto (nombre completo, correo electrónico, teléfono celular, ciudad y dirección de residencia) manteniendo protegidos los datos de identidad y ofreciendo una navegación consistente desde la interfaz.

### ¿Qué hace?
* **Carga los datos del usuario activo:** consulta la sesión actual y obtiene el perfil del usuario para rellenar tanto la tarjeta resumen como el formulario editable.
* **Protege campos no editables:** mantiene tipo de documento y número de documento en modo solo lectura (`readonly`) y conserva sus valores originales al enviar actualizaciones.
* **Valida información y detecta duplicados (`BANK-27`):** verifica campos obligatorios, formato de correo y teléfono, y comprueba que el correo o teléfono no estén en uso por otro usuario.
* **Integra confirmaciones y alertas con SweetAlert2:** solicita confirmación antes de guardar o descartar cambios, y notifica éxitos o errores en los campos y en alertas visibles.
* **Gestiona navegación del perfil y acciones del formulario:** habilita el acceso al perfil desde el avatar en las vistas (incluyendo transferencia entre cuentas propias), permite **Restablecer datos**, **Guardar cambios** y **Volver a inicio**, y mantiene la identidad visual de **Cash Bank**.

---

## Endpoints y rutas utilizadas en el módulo de perfil

* **Sesión actual (`src/auth/session.js`):**
  * `getCurrentUserId()` — obtiene el identificador del usuario autenticado en la sesión activa.
* **Usuarios (`src/api/users.api.js`):**
  * `GET /users/:id` (`getUserById(userId)`) — consulta los datos del perfil del usuario actual.
  * `GET /users` (`getUsers()` / `listUsers()`, si está disponible) — consulta usuarios registrados para validar duplicados de correo o teléfono en otro titular.
  * `PUT /users/:id` o `PATCH /users/:id` (`updateUser(userId, payload)`) — guarda los datos actualizados del perfil preservando campos protegidos como el documento.
* **Rutas de vistas HTML (`src/pages/perfil/`):**
  * `src/pages/perfil/perfil.html` — vista principal del perfil del titular.
  * `../dashboard/dashboard.html` — regreso a inicio desde la marca y el botón **Volver a inicio**.
  * `../cambiar-contrasena/cambiar-contrasena.html` — acceso a cambio de contraseña.
  * `../perfil/perfil.html` — destino al hacer clic en el avatar desde otras pantallas (como `transferencia-propia.html`).

-----------------------------------------------------------------------------------------------------------------------

- 
Abre **http://localhost:3000/landingpage.html**. Este comando inicia el frontend y
la API juntos, incluidos los endpoints de recuperación y validación de credenciales.
Mantén esa terminal abierta mientras usas el banco. `npm run server` es equivalente.

Live Server sigue siendo compatible, pero también necesitas iniciar `npm start`:
abrir solo el HTML en el puerto 5500 no inicia la API del puerto 3000. Si la cédula
no permite continuar y aparece un error de conexión, comprueba que el banco esté
ejecutándose con este comando. El CLI de JSON Server por sí solo no incluye los
endpoints de recuperación.

## Datos de ingreso al banco (usuarios de demostración)

Abre **http://localhost:3000/landingpage.html** y selecciona **Iniciar sesión**. Ingresa
con la **cédula** y la **contraseña** de la siguiente tabla. Para recuperar el
acceso, selecciona **Olvidé mi contraseña** y responde la pregunta asociada a esa cédula.

| Usuario | Cédula para ingresar | Contraseña inicial | Pregunta de seguridad | Respuesta de seguridad |
| --- | --- | --- | --- | --- |
| Andrés Torres | `1000000001` | `Demo1234!` | ¿Cómo se llamaba tu primera mascota? | `Luna` |
| Laura Gómez | `1000000002` | `Demo1234!` | ¿Cómo se llamaba tu primera mascota? | `Toby` |
| Wilmer Rojas | `1000000003` | `Demo1234!` | ¿Cómo se llamaba tu primera escuela? | `Colegio Central` |
| Valentina Pérez | `1000000004` | `Demo1234!` | ¿Cómo se llamaba tu mejor amigo de la infancia? | `Lucía` |

Estos datos son ficticios y corresponden a los usuarios de prueba incluidos en
`db.json`. Si cambias una contraseña, debes ingresar con la nueva clave.
Las preguntas se muestran en español tanto en el registro como en la recuperación.
Las respuestas conservan los acentos: por ejemplo, escribe `Lucía` con tilde.
Valentina es un usuario menor de edad preexistente para pruebas; los registros
nuevos de menores de 18 años están bloqueados.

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

