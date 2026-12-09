# Plan del proyecto integrador · Feria Andina (MVP)

Regla de trabajo: 1 historia = 1 rama (`feature/XX-nombre`) = 1 PR hacia `main`, con
commits en formato Conventional Commits. Cada PR incluye sus tests, actualiza
`docs/openapi.yaml` si toca la API y suma su entrada en `docs/bitacora.md`.
Una historia se cierra con `npm run lint`, `npm test` y `npm run build` en verde.

## Alcance

- RF1: dos roles (cooperativa y comprador) con login simple.
- RF2: ABM de productos con stock.
- RF3: el comprador arma y confirma un pedido; 409 si supera el stock.
- RF4: la cooperativa cambia el estado (recibido -> preparado -> entregado); 404 si el pedido no es suyo.
- RF5: panel con ventas por producto y por mes.

## Estado

| Historia | Rama | Estado |
| --- | --- | --- |
| H0 · Base del proyecto | `feature/00-base-proyecto` | Fusionada (PR #2) |
| H1 · CI con GitHub Actions | `feature/01-ci` | Fusionada (PR #3 y #4) |
| H2 · Base de datos y acceso a datos | `feature/02-base-de-datos` | Fusionada (PR #6) |
| H3 · RF1 · Login y roles (API) | `feature/03-login-api` | Fusionada (PR #7) |
| H4 · RF1 · Login y sesión (frontend) | `feature/04-login-front` | Fusionada (PR #8) |
| H5 · Catálogo público (API) | `feature/05-catalogo-api` | Fusionada (PR #9) |
| H6 · RF2 · ABM de productos (API) | `feature/06-productos-api` | Fusionada (PR #11) |
| H7 · RF2 · Gestión de productos (frontend) | `feature/07-productos-front` | Fusionada (PR #12) |
| H8 · RF3 · Confirmar pedido (API) | `feature/08-pedidos-api` | Fusionada (PR #10) |
| H9 · RF3 · Catálogo y carrito (frontend) | `feature/09-carrito-front` | Fusionada (PR #13) |
| H10 · RF4 · Cambio de estado (API) | `feature/10-estado-api` | Fusionada (PR #14) |
| H11 · RF4 · Pedidos de la cooperativa (frontend) | `feature/11-estado-front` | Fusionada (PR #15) |
| H12 · RF5 · Panel de ventas (API) | `feature/12-panel-api` | Fusionada (PR #16) |
| H13 · RF5 · Panel de ventas (frontend) | `feature/13-panel-front` | Fusionada (PR #17) |
| H14 · Documentación de cierre | `feature/14-cierre-mvp` | En revisión |

## Decisiones de base

| Tema | Decisión |
| --- | --- |
| Ubicación | Carpeta del Módulo 6, con `api/`, `frontend/` y `docs/` |
| Capas de la API | `api/src/rutas/` (HTTP), `api/src/servicios/` (reglas), `api/data/` (datos y acceso) |
| Base de datos | PostgreSQL embebido (PGlite) detrás de la interfaz `ClienteDb`: SQL de PostgreSQL real en memoria o en archivo, sin servidor ni Docker en desarrollo, en GitHub Actions ni en la prueba en carpeta limpia. Única dependencia nueva: versión `0.5.17` fijada exacta (PostgreSQL 18.7), verificada en H2 |
| Rutas | Sin prefijo `/api` (`/productos`, `/pedidos`) |
| JSON | `camelCase` en la API, `snake_case` en la base |
| Errores | Siempre `{ "error": "mensaje" }`; orden 400 -> 401 -> 403 -> 404 -> 409; 500 sin detalles internos |
| Rol equivocado | 403 (la acción no corresponde a su rol) |
| Sesión | Token opaco aleatorio; en la tabla `sesiones` se guarda su SHA-256, no el token. Contraseñas con `scrypt` de `node:crypto` |
| Identidad | `cooperativa_id` y `comprador_id` salen siempre del token, nunca del body ni de la query |
| Pertenencia (A01) | Toda lectura o mutación privada filtra por el `cooperativa_id` del usuario; recurso ajeno responde 404 |
| Estados | `recibido`, `preparado`, `entregado`; solo avanza de a un paso |
| Stock | Se descuenta al confirmar el pedido, en la misma transacción |
| Pedido | Todos los productos de un pedido son de una sola cooperativa |
| Ventas del panel | Cuenta todo pedido confirmado, en cualquier estado |
| Navegación | Vistas según el rol guardado en Redux; sin librería de rutas |
| Interfaz | CSS Modules, diseño primero para celular; tablas HTML en el panel, sin librería de gráficos |
| Secretos | Ninguno en el repo ni en los workflows; solo `.env.example` |

## Historias

### H0 · Base del proyecto
- Rama: `feature/00-base-proyecto` · Depende de: nada
- Qué: llevar la estructura del Módulo 3 al Módulo 6 y dejarla en verde.
- Raíz: `package.json` (workspaces, scripts `dev`, `test`, `lint`, `build`), `tsconfig.json`, `.gitignore`, `.env.example`.
- API: `api/src/app.ts` (`GET /salud`), `server.ts`, `middleware/errores.ts` (404 y manejador de errores de 4 argumentos).
- Front: `frontend/src/main.tsx`, `store.ts`, `hooks.ts`, `App.tsx` responsivo, `salud/saludSlice.ts` (thunk con carga, éxito y error).
- Tests: integración de la base de la API; componente `App`.
- Docs: `docs/plan.md`, `docs/bitacora.md`, `docs/impacto.md`, `docs/openapi.yaml` (`/salud` y esquema `Error`).

### H1 · CI con GitHub Actions
- Rama: `feature/01-ci` · Depende de: H0
- Qué: correr instalación, lint, tests y build en cada PR hacia `main`.
- Archivo: `.github/workflows/ci.yml` en la raíz del repo, con `working-directory` en la carpeta del Módulo 6.
- Pasos: `npm ci`, `npm run lint`, `npm test`, `npm run build`; Node 24; `permissions: contents: read`.
- Sin `|| true`, sin `continue-on-error` y sin secretos.
- Fuera del repo: regla en `main` que exija el check en verde.

### H2 · Base de datos y acceso a datos
- Rama: `feature/02-base-de-datos` · Depende de: H0
- Dependencia: verificar PGlite antes de instalarla (paquete oficial, licencia, antigüedad de la versión, `npm audit`) y dejar la justificación en el PR y en la bitácora.
- BD: `api/data/esquema.sql` con `cooperativas`, `usuarios`, `sesiones`, `productos`, `pedidos`, `items_pedido`; claves foráneas y `CHECK` de stock, precio, cantidad y estado.
- `api/data/semilla.json`: 4 cooperativas, productos, un usuario por cooperativa y dos compradores.
- Acceso: `api/data/cliente.ts` (`ClienteDb.query` y `transaccion`), `api/data/preparar.ts` (crea el esquema y carga la semilla).
- Scripts: `db:reset`.
- Tests: integración del esquema (la base rechaza stock negativo y estado fuera de la lista); ayudante `api/tests/ayudas/base.ts` que entrega una base limpia por test.
- Docs: modelo de datos en `docs/modelo-datos.md`.

### H3 · RF1 · Login y roles (API)
- Rama: `feature/03-login-api` · Depende de: H2
- `api/data/usuarios.ts`, `sesiones.ts`: consultas parametrizadas.
- Servicios: `api/src/servicios/auth.ts` (verificar contraseña, crear y cerrar sesión).
- Rutas: `POST /auth/login`, `POST /auth/logout`, `GET /auth/yo`.
- Middleware: `api/src/middleware/autenticar.ts` (401 sin token válido) y `exigirRol.ts` (403 con rol incorrecto).
- Tipos: `Usuario`, `Rol`, `Sesion`; `req.usuario` tipado.
- Tests: login correcto, credenciales inválidas (401 con mensaje único), token ausente o vencido (401), rol incorrecto (403), payload inválido (400).
- OpenAPI: rutas de auth y esquema de seguridad `bearer`.

### H4 · RF1 · Login y sesión (frontend)
- Rama: `feature/04-login-front` · Depende de: H3
- Redux: `frontend/src/sesion/sesionSlice.ts` (thunks `iniciarSesion` y `cerrarSesion` con carga, éxito y error).
- Componentes: `Login.tsx` (labels asociados), `Encabezado.tsx`; `App.tsx` muestra la vista según el rol.
- Cliente HTTP: `frontend/src/api/cliente.ts` (agrega `Authorization`, respuestas tipadas).
- Config: proxy de Vite para todas las rutas de la API.
- Tests: `Login` envía los datos y muestra el error con `role="alert"`; reducer del slice.

### H5 · Catálogo público (API)
- Rama: `feature/05-catalogo-api` · Depende de: H2
- `api/data/productos.ts`, `cooperativas.ts`: consultas de lectura.
- Servicios: `listarCooperativas`, `listarProductos` (migrado del Módulo 3).
- Rutas: `GET /cooperativas`, `GET /productos?cooperativaId=&pagina=`.
- Columnas: `id, nombre, precio, stock, categoria`; solo productos activos.
- Tests: los 26 del Módulo 3 adaptados a la base real, más el listado de cooperativas.
- OpenAPI: ambas rutas.

### H6 · RF2 · ABM de productos (API)
- Rama: `feature/06-productos-api` · Depende de: H3, H5
- `api/data/productos.ts`: alta, edición y baja lógica, siempre con `WHERE id = $1 AND cooperativa_id = $2`.
- Servicios: `crearProducto`, `editarProducto`, `darDeBajaProducto`, `listarProductosPropios`.
- Rutas (rol cooperativa): `GET /mis-productos`, `POST /productos`, `PUT /productos/:id`, `DELETE /productos/:id`.
- Validación en la puerta: nombre, precio >= 0, stock entero >= 0.
- Tests: alta, edición, baja, 400 por datos inválidos, 401 sin token, 403 para comprador, 404 para producto de otra cooperativa (y el producto no cambia).
- OpenAPI: las cuatro rutas.

### H7 · RF2 · Gestión de productos (frontend)
- Rama: `feature/07-productos-front` · Depende de: H4, H6
- Redux: `frontend/src/productos/productosSlice.ts`.
- Componentes: `GestionProductos.tsx`, `FormularioProducto.tsx` (CSS Modules, usable en celular).
- Tests: el formulario valida antes de enviar; la lista refleja alta, edición y baja.

### H8 · RF3 · Confirmar pedido (API)
- Rama: `feature/08-pedidos-api` · Depende de: H3, H5
- `api/data/pedidos.ts`: inserción de pedido e ítems y descuento de stock con `UPDATE productos SET stock = stock - $1 WHERE id = $2 AND stock >= $1`.
- Servicios: `api/src/servicios/pedidos.ts` (`crearPedido` en una transacción, `listarPedidos`, `obtenerPedido`); si el descuento no afecta filas, se revierte todo y responde 409.
- Rutas: `POST /pedidos` (rol comprador), `GET /pedidos`, `GET /pedidos/:id` (cada usuario ve solo los suyos).
- Validación en la puerta: `items` no vacío, sin productos repetidos, cantidades enteras > 0; precio y total los calcula el servidor.
- Tests de integración: 201 y stock descontado; 409 por stock con el stock intacto; 409 por producto de otra cooperativa; 400 por forma inválida; 404 por pedido ajeno.
- Tests unitarios: subtotales y total, con casos borde (cantidad igual al stock, stock en cero).
- OpenAPI: las tres rutas y los esquemas `Pedido` e `ItemPedido`.

### H9 · RF3 · Catálogo y carrito (frontend)
- Rama: `feature/09-carrito-front` · Depende de: H4, H8
- Redux: `catalogoSlice.ts` (corregido), `carritoSlice.ts`; el total se deriva con un selector que usa `calcularTotal` del Módulo 1, no se guarda en el estado.
- Componentes: `Catalogo.tsx` (dependencias del efecto completas, `key` por `id`), `TarjetaProducto.tsx` (sin `imagenUrl`), `Carrito.tsx`, `ConfirmarPedido.tsx`.
- Regla: el botón de agregar se bloquea al llegar al stock; el 409 de la API se muestra como aviso.
- Tests: agregar y quitar del carrito, total, pedido confirmado, mensaje ante 409.

### H10 · RF4 · Cambio de estado (API)
- Rama: `feature/10-estado-api` · Depende de: H8
- `api/data/pedidos.ts`: `UPDATE pedidos SET estado = $1 WHERE id = $2 AND cooperativa_id = $3`.
- Servicios: `cambiarEstadoPedido` con la tabla de transiciones.
- Ruta: `PATCH /pedidos/:id/estado` (rol cooperativa).
- Tests de integración: recibido -> preparado -> entregado; 409 al saltear o retroceder; 400 por estado inválido; 404 para pedido de otra cooperativa (y el estado no cambia); 403 para comprador.
- Tests unitarios: función pura de transiciones.
- OpenAPI: la ruta.

### H11 · RF4 · Pedidos de la cooperativa (frontend)
- Rama: `feature/11-estado-front` · Depende de: H4, H10
- Redux: `frontend/src/pedidos/pedidosSlice.ts`.
- Componentes: `PedidosCooperativa.tsx`, `EstadoPedido.tsx` (solo ofrece el siguiente estado; botones cómodos en celular).
- Tests: el botón muestra el siguiente estado, desaparece en `entregado` y la lista se actualiza.

### H12 · RF5 · Panel de ventas (API)
- Rama: `feature/12-panel-api` · Depende de: H8
- `api/data/panel.ts`: consultas con `GROUP BY`, filtradas por el `cooperativa_id` del usuario.
- Servicios: `api/src/servicios/panel.ts` (`ventasPorProducto`, `ventasPorMes`).
- Ruta: `GET /panel/ventas` (rol cooperativa).
- Tests: totales contra datos sembrados; una cooperativa no ve ventas de otra; 403 para comprador; panel vacío devuelve arreglos vacíos.
- OpenAPI: la ruta y el esquema `ResumenVentas`.

### H13 · RF5 · Panel de ventas (frontend)
- Rama: `feature/13-panel-front` · Depende de: H4, H12
- Redux: `frontend/src/panel/panelSlice.ts`.
- Componentes: `PanelVentas.tsx` con dos tablas accesibles (`caption`, `scope`) que se leen bien en celular.
- Tests: importes en pesos, meses ordenados, estado vacío y estado de error.

### H14 · Documentación de cierre
- Rama: `feature/14-cierre-mvp` · Depende de: todas
- `README.md`: requisitos, instalación, comandos, usuarios de ejemplo, estructura; probado en una carpeta limpia.
- `docs/openapi.yaml`: comparado ruta por ruta contra el código.
- `docs/bitacora.md`: hallazgos con evidencia y veredicto (`aceptar`, `ajustar`, `descartar`).
- `docs/impacto.md`: qué aportó la IA, qué se corrigió y qué se descartó.
- `docs/cheatsheet.md`: hoja de referencia de una página con los 5 prompts o skills más usados, los scripts de `package.json`, las reglas clave de `AGENTS.md`, los errores típicos de la IA y cuándo no usarla.
- `docs/plan.md`: estado final de cada historia.

## Orden sugerido

H0 -> H1 -> H2 -> H3 -> H5 -> (H4, H6, H8 en paralelo) -> (H7, H9, H10, H12) -> (H11, H13) -> H14

## Requerimientos no funcionales (se verifican en cada PR)

- Seguridad A01: cada ruta privada tiene un test de "otro usuario recibe 404".
- SQL: solo consultas parametrizadas (`$1, $2...`) y solo las columnas que usa el frontend.
- TypeScript estricto: sin `any`, sin `key={index}`, respuestas y props tipadas.
- Tests: unitarios (reglas y casos borde), integración (Supertest contra la base) y componentes (Testing Library, no solo el render).
- Dependencias: ninguna nueva sin justificarla y verificarla.
- Secretos: ninguno en el repo ni en los workflows.

## Próximos pasos (fuera del MVP)

- Pagos en línea.
- Envíos con seguimiento.
- Notificaciones (mail o mensajería) ante cambios de estado.
- Límite de intentos de login por IP o por usuario.
- App nativa.
- Cancelación de pedidos con devolución de stock.




