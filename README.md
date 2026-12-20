# Ruta de Pedido

SPA de React y Vite para recorrer el flujo de ventas y despacho en quetzales. Netlify publica únicamente el contenido estático de `dist`. El proyecto no incluye SSR, funciones, servidor ni Netlify DB.

## Desarrollo local

Con Node.js 22.12 o posterior de la serie 22:

```sh
npm ci
npm run dev
```

Para generar los archivos estáticos, ejecuta `npm run build`.

## Conexión del cliente

`src/firebase.js` exporta `null` por defecto. En ese estado la pantalla de acceso conserva su diseño, pero no acepta credenciales ni permite entrar. No se cargan SDK remotos, datos de muestra ni almacenamiento offline.

El adaptador del cliente ocupa esa exportación por defecto y presenta esta interfaz:

- `observeSession(onSession, onError)` notifica `null` al cerrar sesión o `{ uid, role }` para una sesión verificada, y devuelve una función de cancelación. Los roles que reconoce la interfaz son `administradora`, `ventas`, `bodega` y `pantalla` (solo lectura). La asignación de cuentas y los permisos se validan en el servicio, no en el navegador.
- `signIn(email, password)` y `signOut()` devuelven promesas. La interfaz solo abre el espacio de trabajo cuando el observador confirma una sesión con un rol reconocido.
- `observeData(session, onData, onError)` entrega `{ products, clients, orders }` con los registros permitidos por el servicio y devuelve una función de cancelación. Las listas vacías no sustituyen los errores de acceso.
- `saveClient(session, fields)`, `saveOrder(session, order)` y `updateOrder(session, id, changes)` resuelven cuando el servicio confirma la escritura y rechazan los errores. `saveOrder` devuelve `{ id }`. Los identificadores definitivos vienen del servicio y las vistas se actualizan desde el observador, no desde una copia local de las escrituras.

Los productos se representan como `{ id, name, detail, prices }`, con los precios en centavos en el orden Unidad, Docena, Paquete y Caja. Los clientes usan `{ id, name, nit, phone, address, credit, balance }`, con `balance` en centavos. Los pedidos usan `{ id, clientId, payment, note, status, time, lines }`; `status` es `pending`, `preparing` o `dispatched` y `time` ya viene formateado para mostrar. Una línea usa `{ id, productId?, name, presentation, quantity, price, picked }` y `price` también se expresa en centavos.

`PLAN.md` describe lo que falta para habilitar datos reales, incluidos los permisos y el comportamiento sin conexión.
