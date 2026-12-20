# Ruta de Pedido

- SPA estática en React y Vite. `index.html` monta `src/main.jsx`; `netlify.toml` publica `dist`. No añadir SSR, adaptadores de servidor ni funciones a esta arquitectura.
- `src/Login.jsx`, `src/Orders.jsx` y `src/Warehouse.jsx` contienen las vistas. `src/ui.jsx` concentra los controles compartidos y `src/style.css` define los estilos adaptables y de impresión. El diálogo de Clientes vive en `src/main.jsx`.
- No precargar datos ficticios ni usar el estado de la interfaz como persistencia o autorización. El adaptador de `src/firebase.js` empieza sin conectar y su contrato está en `README.md`.
- Usar español guatemalteco en la interfaz y enteros en centavos para importes; formatearlos con `money` en la interfaz. Mantener los formularios navegables con teclado y los comprobantes legibles en móvil e impresión.
- Continuar según `PLAN.md`. No incluir valores de configuración suministrados ni credenciales en código, documentación, ejemplos o registros.
