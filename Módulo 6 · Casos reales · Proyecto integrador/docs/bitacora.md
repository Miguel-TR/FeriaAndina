# Bitácora · Proyecto integrador Feria Andina

Una entrada por historia. Cada hallazgo lleva evidencia y veredicto:
🟢 aceptar / 🟡 ajustar / 🔴 descartar.

## Herramienta usada

- Herramienta o agente: Devin CLI (modo Plan para el diagnóstico y el plan; modo Code para implementar).
- Reglas: `AGENTS.md` de esta carpeta.

## H0 · Base del proyecto (`feature/00-base-proyecto`)

### 1. Reutilizar la estructura del Módulo 3 (workspaces `api` + `frontend`)

- Decisión: 🟢 aceptar
- Por qué: ya separa rutas, servicios y datos, y trae Vitest, Supertest y Testing Library configurados. Se usó el mismo `package-lock.json` como punto de partida para no cambiar de versiones.
- Qué cambié: nombres de los paquetes, script `build` (no existía) y `dev:api` con recarga.

### 2. Manejador de errores de Express copiado del proyecto base original

- Decisión: 🟡 ajustar
- Por qué: en el Módulo 3 el manejador original tenía tres argumentos y Express no lo ejecutaba. Acá nace con cuatro, en `api/src/middleware/errores.ts`, y además responde 400 ante JSON inválido y 404 en rutas inexistentes, siempre con `{ error }`.
- Evidencia: tests "responde 500 genérico sin exponer detalles internos", "responde 400 ... si el cuerpo no es JSON válido" y "responde 404 ... en una ruta inexistente" en `api/tests/salud.test.ts`.

### 3. Store de Redux compartido entre tests

- Decisión: 🔴 descartar
- Por qué: el Módulo 3 exportaba un único `store` y los tests de componentes lo compartían, así que el estado de un test podía filtrarse al siguiente.
- Qué cambié: `frontend/src/store.ts` exporta `crearStore()`; cada test crea el suyo.

### 4. Pantalla inicial que solo renderiza un título

- Decisión: 🟡 ajustar
- Por qué: un test de solo render no prueba nada (regla de `AGENTS.md`). `App` consulta `GET /salud` con un thunk que maneja carga, éxito y error.
- Evidencia: `frontend/src/App.test.tsx` cubre API conectada, sin red, respuesta con error y respuesta con forma inesperada.

## H1 · CI con GitHub Actions (`feature/01-ci`)

### 1. Workflow de CI del manual del Módulo 5

- Decisión: 🟡 ajustar
- Por qué: el ejemplo asume que el proyecto está en la raíz del repositorio. Acá vive en la carpeta del Módulo 6, así que sin `working-directory` y `cache-dependency-path` el `npm ci` no encuentra el `package-lock.json`.
- Qué cambié: `defaults.run.working-directory` y la ruta del lock para la caché, ambas entre comillas porque el nombre de la carpeta tiene espacios, tildes y `·`.

### 2. Nombre del job y comentarios del workflow

- Decisión: 🟡 ajustar
- Por qué: la primera versión llamaba `verificar` al job y no explicaba los pasos. La consigna pide el job `test` y un comentario breve por paso.
- Qué cambié: el identificador del job pasó a `test` y cada bloque tiene su comentario. Se mantuvo `name: Lint, tests y build`, porque es el nombre del check que exige la regla de protección de `main`.

### 3. Versiones de las acciones

- Decisión: 🟢 aceptar
- Por qué: `actions/checkout@v7` y `actions/setup-node@v7` son las del manual; se comprobó contra las etiquetas publicadas en los repositorios oficiales que `v7` es la última versión mayor de las dos.
- Evidencia: `git ls-remote --tags` sobre `github.com/actions/checkout` y `github.com/actions/setup-node`.

### 4. Permisos, secretos y fallas silenciosas

- Decisión: 🟢 aceptar
- Por qué: el workflow solo necesita leer el repositorio (`permissions: contents: read`), no usa secretos y no tiene `|| true` ni `continue-on-error`: si falla lint, tests o build, el PR queda en rojo.

## H2 · Base de datos y acceso a datos (`feature/02-base-de-datos`)

### 1. Instalar la última versión de PGlite

- Decisión: 🟡 ajustar
- Por qué: la última (`0.6.3`) tenía un día y la línea 0.6 cambió a PostgreSQL 19.0 con tres parches en dos semanas. Se eligió `0.5.17` (20 días, PostgreSQL 18.7), fijada sin `^`.
- Evidencia: fechas de `npm view`, licencia Apache-2.0, cero dependencias, sin scripts de instalación, sin avisos de seguridad en el repositorio y `npm audit` en 0 antes y después de instalar.

### 2. Guardar el token de sesión en la tabla `sesiones`

- Decisión: 🟡 ajustar
- Por qué: quien pudiera leer la base podría usar las sesiones activas. Se guarda el SHA-256 del token (`token_hash`) y la ruta comparará hashes.

### 3. Código de error esperado para `ON DELETE RESTRICT`

- Decisión: 🔴 descartar
- Por qué: los tests de borrado esperaban `23503` (violación de clave foránea). PostgreSQL 18 responde `23001` (`restrict_violation`) cuando la clave es `RESTRICT`. Los tres tests fallaron en la primera corrida.
- Qué cambié: los tests de borrado esperan `23001`; los de inserción con referencia inexistente siguen esperando `23503`.

### 4. Chequeo de tipos de la API con los tipos de PGlite

- Decisión: 🟡 ajustar
- Por qué: los tipos de PGlite referencian `Emscripten` y el lint fallaba dentro de `node_modules`. La alternativa era sumar `@types/emscripten`, otra dependencia.
- Qué cambié: `skipLibCheck: true` en `api/tsconfig.json`, igual que ya tenía el frontend. El código propio se sigue revisando en modo estricto.

### 5. Una base nueva por test

- Decisión: 🟡 ajustar
- Por qué: crear una instancia de PGlite por test es lento. El ayudante `api/tests/ayudas/base.ts` crea una base por archivo de tests y antes de cada test vacía las tablas y recarga la semilla.
- Evidencia: 67 tests de la API en unos 15 segundos.

### 6. Exportar `app` como en el Módulo 3

- Decisión: 🟡 ajustar
- Por qué: con un `app` único todos los tests compartirían la misma base. `api/src/app.ts` exporta `crearApp(db)` y `GET /salud` consulta la base.

## H3 · RF1 · Login y roles en la API (`feature/03-login-api`)

### 1. Responder distinto según falle el email o la clave

- Decisión: 🔴 descartar
- Por qué: un mensaje como "usuario no encontrado" le confirma a cualquiera qué emails están registrados. La API responde siempre `401 { "error": "Credenciales inválidas" }`, también para un usuario inactivo.
- Qué cambié: además del mensaje, el servicio verifica la clave contra un hash señuelo cuando el email no existe, para que el tiempo de respuesta tampoco delate si el email está registrado.
- Evidencia: test "responde el mismo 401 ante..." con clave incorrecta, email inexistente e intentos de inyección. El tiempo de respuesta no tiene test.

### 2. Token de sesión

- Decisión: 🟢 aceptar
- Por qué: token opaco de 32 bytes de `crypto.randomBytes`; en la base se guarda su SHA-256. La sesión dura 8 horas y la vigencia se compara en la consulta (`vence_en > now()`).
- Evidencia: tests "guarda en la base el hash del token y no el token" y "no acepta el hash guardado en la base como si fuera el token".

### 3. Mensajes distintos para token ausente, inválido y vencido

- Decisión: 🟡 ajustar
- Por qué: distinguir "vencido" de "inexistente" le dice a quien prueba tokens cuáles existieron. `autenticar` responde el mismo `401 { "error": "Sesión inválida o vencida" }` en los tres casos, con `WWW-Authenticate: Bearer`.

### 4. `403` para rol equivocado

- Decisión: 🟢 aceptar
- Por qué: es la decisión del plan. Sin sesión se responde `401`; con sesión y rol incorrecto, `403`. El `404` queda para recursos de otra cooperativa (H6 y H10).
- Evidencia: tests de `exigirRol`, incluido "responde 401, y no 403, si no hay sesión".

### 5. Validación del cuerpo del login

- Decisión: 🟡 ajustar
- Por qué: validar solo "que vengan los campos" dejaba pasar números, objetos, listas y claves enormes que obligan a calcular `scrypt` sobre textos gigantes.
- Qué cambié: `email` debe ser texto con formato de email y hasta 254 caracteres; `clave`, texto de 1 a 200. Se responde `400` antes de tocar la base.

### 6. Campo `clave` y no `password`

- Decisión: 🟢 aceptar
- Por qué: los nombres del dominio van en español (regla de `AGENTS.md`) y coincide con `clave_hash` de la base.

### Pendiente conocido

- No hay límite de intentos de login por IP o por usuario. Hacerlo bien requiere guardar los intentos o sumar una dependencia; queda fuera del MVP.

## Mantenimiento · Actualización de Vitest (`feature/01-actualizar-vitest`)

### 1. `npm audit fix --force` sugerido por npm

- Decisión: 🟡 ajustar
- Por qué: `npm audit` reportaba 6 vulnerabilidades (2 críticas, 1 alta, 3 moderadas) en `tinypool`, `esbuild` y `@vitest/mocker`, todas traídas por Vitest 2 y solo en herramientas de desarrollo. El arreglo es un salto mayor de versión, así que se hizo a mano y en una rama propia en lugar de forzarlo.
- Qué cambié: `vitest` de `^2.1.0` a `^5.1.2` en `api` y `frontend` (versión publicada el 25/11/2026, compatible con Vite 6.4 y Node 24). No hizo falta tocar tests ni configuración.
- Evidencia: `npm audit` pasa a 0 vulnerabilidades; `npm ci`, `npm run lint`, `npm test` (5 + 4) y `npm run build` en verde.

### 2. `vitest.config.ts` fuera del chequeo de tipos del frontend

- Decisión: 🟢 aceptar (se revierte el ajuste de H0)
- Por qué: en H0 hubo que excluirlo porque Vitest 2 traía su propia copia de Vite con tipos incompatibles. Vitest 5 usa el Vite del proyecto, así que el archivo vuelve a estar incluido en `frontend/tsconfig.json` y el lint lo revisa.

## Prueba de los tests

Qué rompí a propósito y qué test falló:

```text
H2
Rompí: en api/data/esquema.sql quité el CHECK (stock >= 0) de productos.
Regla: el stock nunca puede quedar negativo, aunque falle la validación del servicio.
Falló: "rechaza stock negativo" (esquema.test.ts) y
       "revierte todo si una sentencia viola una restricción" (cliente.test.ts).
       Resultado: 2 fallidos | 65 aprobados (67).
Luego restauré la restricción y la suite volvió a 67 aprobados.

H3
Rompí: en api/data/sesiones.ts quité "AND s.vence_en > now()" de la consulta
       que busca el usuario de una sesión.
Regla: una sesión vencida no autentica a nadie.
Falló: "responde 401 si la sesión venció" (auth.test.ts).
       Resultado: 1 fallido | 46 aprobados (47).
Luego restauré la condición y el archivo volvió a 47 aprobados.
```

## Lo que sumaría al AGENTS.md

1.
2.

## H4 - RF1 - Login y sesión (frontend) (`feature/04-login-front`)

### 1. Token de sesión solo en memoria (Redux)

- Decisión: aceptar (MVP)
- Por qué: el alcance de H4 pide sesión en frontend según rol; persistir token en storage amplía superficie (XSS/limpieza) y no está en la historia.
- Evidencia: `frontend/src/sesion/sesionSlice.ts` guarda `token`/usuario en estado; al recargar se vuelve a anónima.

### 2. Logout falla en red

- Decisión: ajustar
- Por qué: si el POST /auth/logout falla por red, bloquear al usuario en estado autenticado degrada la UX y no recupera la sesión del servidor.
- Qué cambió: cerrarSesion.rejected limpia token/usuario localmente igual que el caso exitoso.
- Evidencia: test "limpia la sesión aunque el logout falle en la red" en `frontend/src/sesion/sesionSlice.test.ts`.

### 3. Proxy de Vite por rutas concretas

- Decisión: ajustar
- Por qué: la API no usa prefijo /api; un proxy único no aplica. Se listaron rutas conocidas (/salud, /auth, /cooperativas, /productos, /mis-productos, /pedidos, /panel) para evitar capturar rutas futuras del frontend.
- Evidencia: `frontend/vite.config.ts`.

### 4. Error de login visible y accesible

- Decisión: aceptar
- Por qué: cumple la historia y la regla de HTML accesible.
- Evidencia: `frontend/src/sesion/Login.tsx` muestra error con `role="alert"`; test "muestra el error de la API con role alert" en `frontend/src/sesion/Login.test.tsx`.

## H5 - Catálogo público (API) (`feature/05-catalogo-api`)

### 1. Paginación y validación en la puerta

- Decisión: ajustar
- Por qué: cooperativaId y pagina vienen de query string; se validan como enteros positivos antes de consultar. cooperativaId es obligatorio; pagina por defecto 1.
- Evidencia: tests "rechaza cuando falta cooperativaId", "rechaza cooperativaId invalido" y "rechaza pagina invalida" en `api/tests/catalogo.test.ts`.

### 2. Solo productos activos y columnas del catálogo

- Decisión: aceptar
- Por qué: el catálogo público no debe exponer productos dados de baja ni columnas internas.
- Evidencia: consulta filtra `activo = true AND cooperativa_id = $1` y selecciona solo id, nombre, precio, stock, categoria (`api/data/productos.ts`); test "excluye productos inactivos".

### 3. SQL parametrizado y total de páginas consistente

- Decisión: aceptar
- Por qué: evita concatenar input y mantiene contrato de paginación estable.
- Evidencia: consultas con parámetros $n y COUNT(*) OVER() en `api/data/cooperativas.ts` y `api/data/productos.ts`; test de paginación con `total`/`totalPaginas`.


## H6 - RF2 - ABM de productos (API) (`feature/06-productos-api`)

### 1. Mutaciones acotadas a la cooperativa autenticada

- Decisión: aceptar
- Por qué: evita que una cooperativa edite o dé de baja productos de otra; el `cooperativaId` sale siempre del token y las consultas filtran por `cooperativa_id`.
- Evidencia: `WHERE id = $1 AND cooperativa_id = $2 AND activo = true` en `api/data/productos.ts`; tests A01 con 404 y producto intacto.

### 2. Baja lógica y catálogo consistente

- Decisión: aceptar
- Por qué: la baja marca `activo = false` y el producto deja de aparecer en `GET /productos` y `GET /mis-productos` sin perder el histórico.
- Evidencia: `darDeBajaProducto` en `api/data/productos.ts` y tests de baja lógica en `api/tests/productos.test.ts`.

### 3. Validación en la puerta

- Decisión: aceptar
- Por qué: se rechazan nombre vacío, categoría vacía, precio negativo o no numérico y stock negativo o decimal antes de tocar la base.
- Evidencia: `leerDatosProducto` en `api/src/servicios/productos.ts` y casos `400` en `api/tests/productos.test.ts`.

## H7 - RF2 - Gestión de productos (frontend) (`feature/07-productos-front`)

### 1. Token leído del estado de sesión en cada thunk

- Decisión: aceptar
- Por qué: el cliente HTTP exige `Authorization: Bearer`; el token vive en `state.sesion.token` y los thunks lo leen con `getState()` en lugar de guardarlo en otro slice.
- Evidencia: `tokenDe` en `frontend/src/productos/productosSlice.ts`; los cuatro thunks rechazan con "No hay una sesión activa" si falta.

### 2. Actualización local de la lista tras mutar

- Decisión: aceptar
- Por qué: POST y PUT devuelven el producto completo y DELETE devuelve 204; se actualiza el estado con esa respuesta en vez de volver a pedir `/mis-productos` (la baja lógica ya excluye el producto del listado).
- Evidencia: `crearProducto.fulfilled` agrega, `editarProducto.fulfilled` reemplaza por `id` y `darDeBajaProducto.fulfilled` filtra por `id` en `productosSlice.ts`; tests del reducer cubren los tres casos.

### 3. Formulario único para alta y edición con `key` para reiniciar

- Decisión: ajustar
- Por qué: un solo `FormularioProducto` recibe `producto` (null = alta); el padre lo monta con `key={editando?.id ?? "nuevo"}` para que el estado local se reinicie al cambiar de modo sin `useEffect`.
- Evidencia: `GestionProductos.tsx` y `FormularioProducto.tsx`.

### 4. jsdom aplica validación HTML5 nativa

- Decisión: ajustar
- Por qué: los tests que necesitaban probar la validación propia usaban `fireEvent.click`, pero jsdom bloquea el submit por `required`/`min` antes de llegar al `onSubmit`; se cambió a `fireEvent.submit` y el caso válido usa punto decimal (`type="number"` sanea la coma).
- Evidencia: `FormularioProducto.test.tsx`; en navegador real ambas validaciones conviven (nativa primero, propia después).

## H8 - RF3 - Confirmar pedido (API) (`feature/08-pedidos-api`)

### 1. Validación y cálculo en servidor dentro de transacción

- Decisión: aceptar
- Por qué: el total y los precios deben salir de la BD vigente; se valida forma en ruta (`items` no vacío, enteros > 0, sin `productoId` duplicados) y reglas de negocio en servicio/transacción.
- Evidencia: `api/src/rutas/pedidos.ts`, `api/src/servicios/pedidos.ts`, `api/tests/pedidos.test.ts`.

### 2. Descuento atómico de stock y rollback ante conflicto

- Decisión: aceptar
- Por qué: evita sobreventa y deja estado consistente ante stock insuficiente, producto inactivo/inexistente o mezcla de cooperativas.
- Evidencia: `UPDATE ... WHERE activo = true AND stock >= $1` y verificación de filas afectadas en `api/data/pedidos.ts`; tests 409 con stock intacto y sin pedido creado.

### 3. Control de acceso por pertenencia

- Decisión: aceptar
- Por qué: comprador/cooperativa solo ven sus pedidos; recurso ajeno no se revela.
- Evidencia: filtros por `comprador_id`/`cooperativa_id` en `api/data/pedidos.ts` y test "devuelve 404 al consultar pedido ajeno".

## H9 - RF3 - Catálogo y carrito (frontend) (`feature/09-carrito-front`)

### 1. Una sola cooperativa por pedido, controlada en dos capas

- Decisión: ajustar
- Por qué: el pedido mezcla productos de una sola cooperativa. El carrito guarda `cooperativaId` y `agregarItem` ignora productos de otra cooperativa; además el selector de cooperativa del catálogo se deshabilita mientras el carrito tenga ítems, con aviso visible.
- Evidencia: `frontend/src/carrito/carritoSlice.ts` (`agregarItem`), `frontend/src/catalogo/Catalogo.tsx` (`carritoOcupado`); test "no agrega productos de otra cooperativa".

### 2. Total derivado, nunca guardado en el estado

- Decisión: aceptar
- Por qué: `calcularTotal` es una función pura replicada del Módulo 1 y `selectTotalCarrito` la aplica sobre `state.carrito.items`; el estado solo guarda ítems y estado del envío.
- Evidencia: `frontend/src/carrito/carritoSlice.ts`; tests de `calcularTotal` con redondeo a dos decimales.

### 3. `ErrorRespuestaApi` con estado HTTP en el cliente

- Decisión: ajustar
- Por qué: `pedidoApi` solo lanzaba `Error` con mensaje y se perdía el código; ahora lanza `ErrorRespuestaApi` con `estado`, lo que permite distinguir 400/409/500 más adelante sin romper a los consumidores existentes (siguen siendo `Error`).
- Evidencia: `frontend/src/api/cliente.ts`; el 409 de `POST /pedidos` llega al usuario como `role="alert"` con el mensaje de la API ("Stock insuficiente").

### 4. `ConfirmarPedido` siempre montado

- Decisión: ajustar
- Por qué: al confirmarse el pedido el carrito se vacía; si el componente viviera dentro del condicional de "hay ítems" el mensaje de éxito se desmontaría al instante. Se renderiza siempre y el botón se deshabilita con el carrito vacío.
- Evidencia: `frontend/src/carrito/Carrito.tsx` y `ConfirmarPedido.tsx`; test "confirma el pedido y muestra el éxito".

## H10 - RF4 - Cambio de estado (API) (`feature/10-estado-api`)

### 1. Transiciones como tabla declarativa en el servicio

- Decisión: aceptar
- Por qué: `esTransicionValida` es una función pura sobre `TRANSICIONES_ESTADO` (`recibido -> preparado -> entregado`, sin retrocesos ni repetición); los tests unitarios cubren todos los pares sin tocar la base.
- Evidencia: `api/src/servicios/pedidos.ts`; `api/tests/pedidos.calculos.test.ts`.

### 2. Aislamiento por cooperativa en el UPDATE (A01)

- Decisión: ajustar
- Por qué: la consulta previa (`obtenerPedidoPorId` filtrado por `cooperativa_id`) ya devuelve 404 para pedidos ajenos, y `actualizarEstadoPedido` repite el filtro `id = $2 AND cooperativa_id = $3` en el propio UPDATE, así que aunque dos cooperativas actuaran en paralelo nadie puede tocar un pedido ajeno.
- Evidencia: `api/data/pedidos.ts` (`obtenerEstadoPedido`, `actualizarEstadoPedido`); test "una cooperativa no puede cambiar el estado de un pedido ajeno" verifica 404 y estado intacto.

### 3. `cooperativaId` solo desde `req.usuario`

- Decisión: aceptar
- Por qué: la ruta toma la cooperativa exclusivamente del token autenticado (nunca del body ni de la URL) y responde 403 si un usuario sin `cooperativaId` llegara hasta el servicio.
- Evidencia: `api/src/rutas/pedidos.ts`; `PATCH /pedidos/:id/estado`.

### 4. Corrección del contrato OpenAPI

- Decisión: ajustar
- Por qué: `POST /productos` estaba documentado por error bajo `/pedidos/{id}` (residuo del merge de H6/H8); se movió a `/productos` y se agregó `PATCH /pedidos/{id}/estado` con sus respuestas 400/401/403/404/409.
- Evidencia: `docs/openapi.yaml` validado con parser YAML (11 paths).

## H11 - RF4 - Pedidos de la cooperativa (frontend) (`feature/11-estado-front`)

### 1. Actualización sincronizada desde la respuesta del PATCH

- Decisión: aceptar
- Por qué: `avanzarEstadoPedido` reemplaza el pedido en la lista con el objeto devuelto por `PATCH /pedidos/:id/estado` (que ya incluye items y estado nuevo); no hace falta refetch ni estado optimista, y un 409 de la API deja la lista intacta.
- Evidencia: `frontend/src/pedidos/pedidosSlice.ts`; test "al avanzar el estado, el botón pasa a ofrecer entregado".

### 2. `EstadoPedido` decide el botón, no el padre

- Decisión: ajustar
- Por qué: la insignia y el botón de avance viven juntos en `EstadoPedido.tsx` con la tabla `SIGUIENTE` (`recibido -> preparado`, `preparado -> entregado`); en `entregado` no renderiza botón. El padre solo pasa el pedido.
- Evidencia: `frontend/src/pedidos/EstadoPedido.tsx`; test "un pedido entregado no muestra botón de avance".

### 3. Tipo `Pedido` completo en el cliente HTTP

- Decisión: ajustar
- Por qué: el tipo `Pedido` de `api/cliente.ts` estaba incompleto (sin `items`, `estado` como `string`); se completó con `ItemPedidoDetalle`, `EstadoPedido` union y `items`, y se agregaron `listarPedidosApi`/`cambiarEstadoPedidoApi`.
- Evidencia: `frontend/src/api/cliente.ts`; OpenAPI schema `Pedido`.

### 4. Datos del pedido limitados a lo que devuelve la API

- Decisión: aceptar
- Por qué: `GET /pedidos` no expone nombre del comprador ni nombre del producto (solo `compradorId` y `productoId`); la vista muestra "Comprador N" y "Producto #N" en lugar de inventar datos. Si se quieren nombres reales hace falta extender la API.
- Evidencia: `frontend/src/pedidos/PedidosCooperativa.tsx`; schema `ItemPedido`/`Pedido` en `docs/openapi.yaml`.

## H12 - RF5 - Panel de ventas (API) (`feature/12-panel-api`)

### 1. Agregados en SQL, no en memoria

- Decisión: aceptar
- Por qué: `GROUP BY` con `SUM`/`COUNT` en PostgreSQL evita traer todos los ítems; `porProducto` ordena por `importe_total DESC` y `porMes` agrupa con `TO_CHAR(creado_en, 'YYYY-MM')` ordenado `ASC`. Los agregados se convierten con `Number(...)` porque PGlite puede devolver `NUMERIC` como string.
- Evidencia: `api/data/panel.ts`; test "resume ventas por producto y por mes con totales exactos".

### 2. `COUNT(DISTINCT ped.id)` para pedidos por mes

- Decisión: ajustar
- Por qué: la consulta mensual hace `LEFT JOIN items_pedido`, así que un pedido con varios ítems contaría varias veces sin el `DISTINCT`; se usa `COUNT(DISTINCT ped.id)::int`.
- Evidencia: `api/data/panel.ts` (`consultarVentasPorMes`); test con dos pedidos y cinco unidades.

### 3. `cooperativaId` solo desde `req.usuario` (A01)

- Decisión: aceptar
- Por qué: igual que en H10, el `WHERE cooperativa_id = $1` usa exclusivamente el id del token; el test "no mezcla ventas entre cooperativas" verifica que cada panel ve solo sus productos.
- Evidencia: `api/src/rutas/panel.ts`; `api/tests/panel.test.ts`.

### 4. La semilla no trae pedidos

- Decisión: aceptar
- Por qué: `semilla.json` solo siembra cooperativas, usuarios y productos; los tests crean los pedidos por `POST /pedidos`, que además verifica el flujo real de descuento de stock. El mes esperado se lee de la base (`TO_CHAR`) en vez de hardcodear la fecha.
- Evidencia: `api/data/semilla.json`; `api/tests/panel.test.ts`.

## H13 - RF5 - Panel de ventas (frontend) (`feature/13-panel-front`)

### 1. Tablas HTML semánticas en vez de gráficos

- Decisión: aceptar
- Por qué: dos `<table>` con `<caption>` y `<th scope="col">` son accesibles sin dependencias; el contenedor tiene `overflow-x: auto` para que en 360px se desplace en horizontal sin romper el layout.
- Evidencia: `frontend/src/panel/PanelVentas.tsx` y `PanelVentas.module.css`.

### 2. El estado guarda solo el resumen crudo

- Decisión: aceptar
- Por qué: `panelSlice` guarda `resumen: ResumenVentas` tal cual lo devuelve la API; el formateo de moneda/unidades y el "sin ventas" se derivan en el componente con `Intl.NumberFormat`, sin datos derivados en el estado.
- Evidencia: `frontend/src/panel/panelSlice.ts`; `PanelVentas.tsx` (`formatoPesos`, `formatoUnidades`).

### 3. Cada tabla se muestra solo si tiene filas

- Decisión: ajustar
- Por qué: si la API devolviera una sola de las dos series con datos, se renderiza solo esa tabla; el estado vacío amigable aparece únicamente cuando ambas están vacías.
- Evidencia: `frontend/src/panel/PanelVentas.tsx` (`sinVentas`); tests de estado vacío y de ambas tablas.

### 4. Orden respetado desde la API

- Decisión: aceptar
- Por qué: `porProducto` ya viene ordenado por importe y `porMes` por mes ascendente; el frontend no reordena, solo formatea `mes` como `YYYY-MM`.
- Evidencia: `api/data/panel.ts` (`ORDER BY`); test "meses en orden cronológico".

## H14 - Documentación de cierre (`feature/14-cierre-mvp`)

### 1. Auditoría del contrato OpenAPI contra el código

- Decisión: 🟡 ajustar
- Por qué: se compararon las 12 rutas y todos los métodos/códigos contra `api/src/rutas/`. Estaban las 12 rutas correctas, pero `GET /productos` no documentaba el `500` posible y los `400` no mencionaban el caso "cuerpo no es JSON válido" que `manejarErrores` sí responde.
- Qué cambié: `500` en `GET /productos` y aclaración de JSON inválido en los `400` de los 5 endpoints con body. Los responses reutilizables `JsonInvalido`/`RutaNoEncontrada` existían pero ningún path los referenciaba; se optó por describir el caso dentro del 400 ya documentado para no duplicar códigos.
- Evidencia: `docs/openapi.yaml` (12 paths, validado con parser YAML); `api/src/middleware/errores.ts`.

### 2. `docs/bitacora.md.fixed` trackeado por error

- Decisión: 🟡 ajustar
- Por qué: la reparación de codificación de H6 dejó un archivo temporal `.fixed` que quedó versionado.
- Qué cambié: `git rm docs/bitacora.md.fixed`.
- Evidencia: `git ls-files docs/` antes y después.

### 3. README reescrito para onboarding desde cero

- Decisión: 🟢 aceptar
- Por qué: el README anterior no explicaba el problema (Manos de la Quebrada), el alcance RF1–RF5, el recorrido funcional ni el detalle de `npm ci`.
- Qué cambié: descripción del problema, tabla de comandos, usuarios de ejemplo con su cooperativa, recorrido funcional por RF, estructura de carpetas y documentación.
- Evidencia: `README.md`; verificación de que `npm ci`, `npm test`, `npm run lint` y `npm run build` existen en `package.json`.

### 4. `impacto.md` completado con medición honesta

- Decisión: 🟢 aceptar
- Por qué: la tabla solo llegaba a H4 y la sección "Qué funcionó y qué no" estaba vacía.
- Qué cambié: 14 historias en el resumen, tabla de 9 tareas con tiempos estimados vs reales, errores encontrados y conclusión (4–6× más rápido en generación, el costo real está en la revisión).
- Evidencia: `docs/impacto.md`.

### 5. `docs/cheatsheet.md` nuevo

- Decisión: 🟢 aceptar
- Por qué: pedía una guía de una página; no existía `.agents/skills/` en el repo, así que documenté el flujo real (un prompt-rol por historia) en lugar de inventar skills.
- Evidencia: `docs/cheatsheet.md`; `ls .agents` confirma que no existe.

### Prueba de romper código / caso borde de esta historia

- Al auditar OpenAPI se detectó que `JsonInvalido` y `RutaNoEncontrada` estaban definidos como responses reutilizables pero **ningún path los referenciaba**: un contrato que parece más completo de lo que es. Se verificó con `grep` que no hubiera referencias y se decidió documentar el 400 de JSON dentro de los endpoints con body.
- Verificación general: `npm run lint`, `npm test` (186 API + 61 frontend) y `npm run build` en verde sobre el resultado final.
