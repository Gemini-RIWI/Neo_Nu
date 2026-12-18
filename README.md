# Cash Bank

## ¿Qué es Cash Bank?

Cash Bank es un proyecto académico de banca virtual. Permite a sus usuarios
administrar cuentas de ahorro y corrientes desde una interfaz web sencilla,
consultar sus productos y realizar operaciones bancarias de demostración.
El proyecto usa Node.js, JSON Server y una base de datos local en `db.json`;
no es un servicio financiero real.

## Funcionalidades

- Registro de usuarios mayores de edad e inicio de sesión con cuentas de demostración.
- Apertura de cuentas de ahorro y corrientes, con un máximo de tres cuentas de cada
  tipo por usuario.
- Panel con resumen de productos, consulta de cuentas y detalle de saldos y movimientos.
- Depósitos, retiros, transferencias entre cuentas propias y transferencias a terceros.
- Historial de transacciones.
- Consulta y edición de datos del perfil.
- Cambio y recuperación de contraseña mediante pregunta de seguridad.
- Validaciones de datos, contraseñas y operaciones bancarias.

## Cómo ejecutar y probar el banco localmente

1. Instala [Node.js](https://nodejs.org/) y Git.
2. Clona el repositorio de GitHub:

   ```bash
   git clone https://github.com/Gemini-RIWI/Neo_Nu.git
   ```

3. Entra en la carpeta del proyecto:

   ```bash
   cd Neo_Nu
   ```

4. Instala las dependencias:

   ```bash
   npm install
   ```

5. Inicia el banco y su API:

   ```bash
   npm start
   ```

6. Mientras la terminal siga abierta, visita
   [http://localhost:3000/landingpage.html](http://localhost:3000/landingpage.html).
   Desde la página puedes registrarte o iniciar sesión con un usuario de prueba.
7. Para recorrer el banco, abre el panel y prueba las secciones de cuentas,
   movimientos, depósitos, retiros, transferencias y perfil. Las operaciones
   modifican la base local `db.json`; haz una copia de ese archivo antes de probar
   si quieres conservar intactos los datos de demostración.
8. Para ejecutar la suite automatizada, abre otra terminal en la carpeta del
   proyecto y ejecuta:

   ```bash
   npm test
   ```

## API de desarrollo

Requiere Node.js y npm. Desde la raíz del proyecto:

```bash
npm start
```
----------------------------------------------------------------------------------------------

Este comando inicia el frontend y la API juntos, incluidos los endpoints de
recuperación y validación de credenciales. Mantén esa terminal abierta mientras
usas el banco. `npm run server` es equivalente.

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

## Modelo relacional del sistema bancario

### 1. Relaciones

| Tabla principal y PK | Tabla dependiente y FK | Cardinalidad | Significado |
| --- | --- | --- | --- |
| `users.id` (PK) | `accounts.userId` (FK) | **1:N** | Un usuario puede tener muchas cuentas; cada cuenta pertenece a un usuario. |
| `accounts.id` (PK) | `transactions.accountId` (FK) | **1:N** | Una cuenta puede registrar muchas transacciones; cada transacción pertenece a una cuenta. |
| `accounts.id` (PK) | `transactions.relatedAccountId` (FK opcional) | **1:N**; del lado de la transacción, **0..1** cuenta relacionada | Una cuenta puede aparecer como relacionada en varias transacciones; una transacción puede no tener cuenta relacionada. |

### Mapa de relaciones en texto

- `users.id` (PK) **1:N** `accounts.userId` (FK).
- `accounts.id` (PK) **1:N** `transactions.accountId` (FK).
- `accounts.id` (PK) **1:N** `transactions.relatedAccountId` (FK opcional; cada transacción tiene **0..1** cuenta relacionada).

En los datos actuales no se identifican relaciones **1:1** ni **N:N**. `transferId` agrupa movimientos de una misma transferencia, pero no referencia otra tabla.

### 2. Campos y tipos de datos por endpoint

Los tipos **JSON** describen los valores presentes en el archivo. Los tipos **SQL** son una propuesta para crear tablas en una base de datos relacional. Las fechas llegan como cadenas en formato ISO 8601.

### `users`

| Campo | Tipo JSON | Tipo SQL sugerido | Clave u observación |
| --- | --- | --- | --- |
| `id` | `string` | `VARCHAR` | PK |
| `name` | `string` | `VARCHAR` | Nombre |
| `document` | `string` | `VARCHAR` | Documento de identidad |
| `birthDate` | `string` | `DATE` | Fecha `YYYY-MM-DD` |
| `email` | `string` | `VARCHAR` | Correo |
| `phone` | `string` | `VARCHAR` | Teléfono |
| `password` | `string` | `VARCHAR` | Hash de contraseña |
| `status` | `string` | `VARCHAR` | Estado del usuario |
| `fullName` | `string` | `VARCHAR NULL` | No aparece en todos los usuarios |
| `city` | `string` | `VARCHAR NULL` | No aparece en todos los usuarios |
| `address` | `string` | `VARCHAR NULL` | No aparece en todos los usuarios |
| `securityQuestion` | `string` | `VARCHAR` | Identificador de pregunta |
| `securityAnswerHash` | `string` | `VARCHAR` | Hash de la respuesta |

### `accounts`

| Campo | Tipo JSON | Tipo SQL sugerido | Clave u observación |
| --- | --- | --- | --- |
| `id` | `string` | `VARCHAR` | PK; hay identificadores alfanuméricos |
| `userId` | `number` | `VARCHAR` | FK → `users.id`; convertir al mismo tipo que el ID de usuario |
| `accountNumber` | `string` | `VARCHAR` | Número de cuenta |
| `type` | `string` | `VARCHAR` | Tipo de cuenta |
| `balance` | `number` | `DECIMAL(18,2)` | Saldo |
| `status` | `string` | `VARCHAR` | Estado de la cuenta |
| `createdAt` | `string` | `TIMESTAMP` | Fecha y hora ISO 8601 |

### `transactions`

| Campo | Tipo JSON | Tipo SQL sugerido | Clave u observación |
| --- | --- | --- | --- |
| `id` | `string` | `VARCHAR` | PK |
| `accountId` | `number` o `string` | `VARCHAR` | FK → `accounts.id` |
| `type` | `string` | `VARCHAR` | Depósito, retiro o entrada/salida de transferencia |
| `amount` | `number` | `DECIMAL(18,2)` | Importe |
| `description` | `string` | `VARCHAR` o `TEXT` | Descripción |
| `date` | `string` | `TIMESTAMP` | Fecha y hora ISO 8601 |
| `balanceAfter` | `number` o ausente | `DECIMAL(18,2) NULL` | Saldo posterior; falta en algunos registros |
| `transferId` | `string`, `null` o ausente | `VARCHAR NULL` | Agrupa movimientos; no es FK en estos datos |
| `relatedAccountId` | `number`, `string` o `null` | `VARCHAR NULL` | FK opcional → `accounts.id` |

```mermaid

classDiagram
    direction LR

    class users {
        +varchar id PK
        varchar name
        varchar document
        date birthDate
        varchar email
        varchar phone
        varchar password
        varchar status
        varchar fullName
        varchar city
        varchar address
        varchar securityQuestion
        varchar securityAnswerHash
    }

    class accounts {
        +varchar id PK
        varchar userId FK
        varchar accountNumber
        varchar type
        decimal balance
        varchar status
        timestamp createdAt
    }

    class transactions {
        +varchar id PK
        varchar accountId FK
        varchar type
        decimal amount
        varchar description
        timestamp date
        decimal balanceAfter
        varchar transferId
        varchar relatedAccountId FK
    }

    users "1" -- "N" accounts : id = userId
    accounts "1" -- "N" transactions : id = accountId
    accounts "0..1" -- "N" transactions : id = relatedAccountId
```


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

## Autores

- Andrés Orozco 
- Wilmer Camargo
- Laura Fracica
- Esteban Zapata

