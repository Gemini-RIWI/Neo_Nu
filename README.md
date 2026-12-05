# Neo_Nu

Estructura inicial del frontend basada en el backlog del Sistema Bancario Web.
Solo contiene archivos base: las interfaces, la lógica y las peticiones están pendientes.

## Organización

```text
src/
  pages/                         Cada carpeta contiene HTML, CSS y JS del mismo nombre
    login/
    registro/
    dashboard/
    cuentas/
    abrir-cuenta/
    detalle-cuenta/
    transferencia-terceros/
    transferencia-propia/
    deposito/
    retiro/
    historial/
    perfil/
    cambiar-contrasena/
  api/
    users.api.js                 Peticiones fetch de usuarios
    accounts.api.js              Peticiones fetch de cuentas y saldos
    transactions.api.js          Peticiones fetch de movimientos
  config/
    config.js                    Futura URL centralizada de la API
  auth/
    session.js                   Usuario actual y futura sesión
    guards.js                    Futura protección de páginas
  services/
    operations.service.js        Coordinación de las operaciones bancarias
  components/
    navigation.js                Navegación compartida
    receipt.js                   Comprobante reutilizable
  utils/
    validators.js                Validaciones compartidas
    formatters.js                Formatos de moneda, fechas y cuentas
  styles/
    global.css                   Estilos compartidos
  assets/
    images/
    icons/
```

## Dónde va cada responsabilidad

- El HTML define la página; su CSS contiene los estilos particulares y su JS maneja eventos y actualiza la interfaz.
- Los `fetch` irán exclusivamente en `src/api/`, usando la URL de `src/config/config.js`. Las páginas importarán estas funciones mediante ES Modules.
- `src/services/` coordinará operaciones que requieren varias peticiones, como una transferencia.
- Los HTML ya enlazan su CSS, su JS como módulo y los estilos globales. Por ahora las páginas están vacías.
- Los retos opcionales del backlog se podrán agregar más adelante.

JSON Server, `db.json`, dependencias y configuración del backend quedan pendientes a cargo del usuario.
