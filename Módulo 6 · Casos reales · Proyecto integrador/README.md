# Feria Andina · Proyecto integrador

MVP de **Feria Andina**: la cooperativa **Manos de la Quebrada** (y las demás
cooperativas de la feria) publica sus productos, y los compradores arman un
pedido eligiendo productos de **una sola cooperativa** por pedido. La
cooperativa confirma el pedido, lo prepara y lo entrega; al final puede ver
cuánto vendió.

El alcance son los requerimientos funcionales **RF1–RF5** y su plan de
historias está en `docs/plan.md`. Este proyecto es el caso integrador del
Módulo 6: se construyó con revisión de código asistida por IA, tests
automáticos, seguridad OWASP y CI/CD (ver `docs/bitacora.md` y
`docs/impacto.md`).

## Caso de estudio

### El problema
Las cooperativas artesanales de la feria necesitan publicar sus productos con
stock, recibir pedidos, seguir su preparación y saber cuánto venden, sin
depender de planillas o mensajes sueltos. Los compradores necesitan armar un
pedido viendo qué hay disponible y sin comprar algo que ya se agotó.

### Mi rol y aporte técnico
Desarrollé el MVP de punta a punta; todos los commits del historial son míos
(PRs #2 a #19 y #23):
- API en Express + TypeScript por capas (`rutas → servicios → api/data`),
  esquema SQL y acceso a datos con PostgreSQL embebido (PGlite) — H2.
- Login, sesiones con token hasheado (SHA-256), claves con `scrypt` y control
  de roles en API y frontend — H3, H4.
- Catálogo, ABM de productos, confirmación de pedidos con control de stock,
  cambio de estado y panel de ventas, en la API y en React + Redux Toolkit —
  H5 a H13.
- CI con GitHub Actions y documentación de cierre: README probado en carpeta
  limpia y contrato OpenAPI auditado contra el código — H1, H14.
- Después del MVP: refresco del catálogo tras confirmar un pedido (#19) y
  aviso de stock bajo para cooperativas (#22 / #23).

### Una decisión técnica clave
**Validar el stock en el cliente y en el servidor, con el servidor como única
fuente de verdad.** El carrito no deja superar el stock mostrado y el botón se
bloquea al llegar al límite: respuesta inmediata para el comprador. Pero ese
stock puede estar desactualizado si otra persona compra al mismo tiempo, así que
`POST /pedidos` confirma en una transacción con `SELECT ... FOR UPDATE`,
`UPDATE ... WHERE stock >= $1` y `CHECK (stock >= 0)` en la base: si algún ítem
no alcanza, se revierte todo y responde `409`, que el frontend muestra como
alerta; al confirmar, el catálogo se vuelve a cargar. **Trade-off:** se duplica
la regla en dos capas y se acepta un `409` ocasional, a cambio de no sumar un
sistema de reservas de stock, que estaba fuera del alcance del MVP.

### Cómo usamos la IA con criterio
- Reglas del proyecto escritas en `AGENTS.md` (capas, SQL parametrizado,
  control de acceso A01, sin `any`), que la IA respeta al generar código.
- Cada sugerencia de revisión queda en `docs/bitacora.md` con evidencia y
  veredicto: `aceptar`, `ajustar` o `descartar`.
- Ejemplos reales: descarté mensajes de login distintos para email inexistente
  y clave incorrecta (sumé un hash señuelo); fijé PGlite en `0.5.17` en lugar de
  instalar la última versión sin verificar; los tests corrigieron un código de
  error de PostgreSQL que la IA había asumido (`23503` en vez de `23001`).
- La uso también como editora y tutora (issue, PR, pitch y plan de aprendizaje
  de los Módulos 7 a 10), y solo tomo recursos de documentación oficial
  verificada.
- Nada se mergea sin `lint + test + build` en verde y una lectura humana del
  diff (`docs/impacto.md`).

### Impacto y evidencia
- Los 5 requerimientos (RF1–RF5) funcionan para los dos roles: comprador
  (catálogo, carrito, pedido) y cooperativa (productos, pedidos, estados,
  panel de ventas).
- 250 tests automatizados en verde: 186 de la API (Vitest + Supertest contra
  PostgreSQL embebido) y 64 del frontend (Testing Library), corriendo en el CI
  en cada PR.
- Casos borde cubiertos: `409` por stock insuficiente con el stock intacto,
  `409` por producto de otra cooperativa, `404` ante recurso ajeno, `403` por
  rol equivocado, transiciones de estado inválidas y el límite 4/5 del aviso
  de stock bajo.
- 15 operaciones documentadas en `docs/openapi.yaml`, comparadas ruta por ruta
  contra el código.

### Links clave
- **Demo:** todavía sin desplegar; corre en local con `npm ci` y
  `npm run dev` (ver [Preparar el proyecto](#preparar-el-proyecto)).
- **Pitch (Módulo 8):** guion y bitácora en
  [`docs/bitacora-m8.md`](docs/bitacora-m8.md) · Video:
  `<PEGAR_LINK_VIDEO_AQUI>`
- **Retro y acuerdos del equipo:** [`docs/retro-sprint.md`](docs/retro-sprint.md)
- **Plan de aprendizaje:** [`plan-de-aprendizaje.md`](../plan-de-aprendizaje.md)

## Requisitos

- **Node 24** y npm (desarrollado con Node `v24.18.0`).
- No hace falta instalar PostgreSQL ni ningún otro servicio: la API usa
  **PGlite**, un PostgreSQL embebido en proceso.

## Preparar el proyecto

```bash
npm ci
```

`npm ci` instala exactamente las versiones del `package-lock.json` (monorepo
con workspaces `api` y `frontend`).

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Levanta la API (`http://localhost:3001`) y el frontend (`http://localhost:5173`) con recarga en caliente |
| `npm test` | Tests de la API (Vitest + Supertest contra PGlite) y del frontend (Vitest + Testing Library) |
| `npm run lint` | Chequeo de tipos estricto (`tsc --noEmit`) de `api/` y `frontend/` |
| `npm run build` | Compila la API a `api/dist` y el frontend a `frontend/dist` |
| `npm run db:reset` | Vuelve la base de datos a los datos de ejemplo (con la API detenida) |

El puerto de la API se puede cambiar con la variable de entorno `PORT` (ver
`.env.example`). El frontend llama a la API a través del proxy de Vite en
desarrollo, así que no hay que configurar CORS.

## Base de datos

- La primera vez que arranca, la API crea el esquema (`api/data/esquema.sql`)
  y carga la semilla (`api/data/semilla.json`) solo si la base está vacía.
- Los datos se guardan en `api/.pgdata` (carpeta ignorada por git). Se puede
  usar otra ubicación con la variable `DATOS_DIR`.
- Los tests usan una base en memoria y no tocan esa carpeta.

## Usuarios de ejemplo

Todos los usuarios de la semilla comparten la clave de demostración
`feria-demo-2026` (es un dato de desarrollo, no un secreto real).

| Email | Rol | Cooperativa |
| --- | --- | --- |
| `quebrada@feriaandina.example` | cooperativa | Manos de la Quebrada |
| `valle@feriaandina.example` | cooperativa | Sabores del Valle |
| `norte@feriaandina.example` | cooperativa | Textiles del Norte |
| `monte@feriaandina.example` | cooperativa | Raíces del Monte |
| `ana@feriaandina.example` | comprador | — |
| `bruno@feriaandina.example` | comprador | — |

## Recorrido funcional (RF1–RF5)

1. **RF1 · Login y roles** — `POST /auth/login` devuelve un token (válido 8
   horas); el frontend guarda la sesión en Redux y muestra la vista según el
   rol: la cooperativa gestiona productos, pedidos y panel; el comprador ve
   catálogo y carrito.
2. **RF2 · ABM de productos** — la cooperativa crea, edita y da de baja
   productos propios (`/mis-productos`, `POST/PUT/DELETE /productos`).
3. **RF3 · Confirmar pedido** — el comprador navega el catálogo público
   (`GET /productos?cooperativaId=&pagina=`), arma un carrito de una sola
   cooperativa y confirma con `POST /pedidos`, que descuenta stock en una
   transacción.
4. **RF4 · Cambio de estado** — la cooperativa avanza cada pedido con
   `PATCH /pedidos/:id/estado`: `recibido → preparado → entregado`, sin
   retrocesos (409 si la transición no es válida; 404 si el pedido es de otra
   cooperativa).
5. **RF5 · Panel de ventas** — `GET /panel/ventas` resume las ventas de la
   cooperativa por producto y por mes.

El detalle de cada ruta, parámetros y respuestas está en
`docs/openapi.yaml`.

## Estructura

```text
api/            API en Express + TypeScript
  data/         Esquema SQL, semilla, cliente PGlite y consultas (sql parametrizado)
  src/rutas/    Capas HTTP: validan la entrada y llaman al servicio
  src/servicios/ Reglas de negocio y orquestación
  src/middleware/ autenticar, exigirRol, manejador de errores
  tests/        Tests de integración (Supertest) y unitarios
frontend/       Aplicación React + TypeScript + Redux Toolkit
  src/<modulo>/ Slice, componentes y CSS Modules por funcionalidad
  src/api/      Cliente HTTP tipado
docs/           plan.md, openapi.yaml, modelo-datos.md, bitacora.md,
                impacto.md, cheatsheet.md
```

## Autenticación rápida

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@feriaandina.example","clave":"feria-demo-2026"}'
```

La respuesta trae `token` y `usuario`. Las rutas protegidas lo reciben como
`Authorization: Bearer <token>`.

## Integración continua

Cada PR hacia `main` corre `npm ci`, `npm run lint`, `npm test` y
`npm run build` con GitHub Actions (`.github/workflows/ci.yml`, en la raíz
del repositorio).

## Documentación

- `docs/plan.md`: historias del MVP y su estado final.
- `docs/openapi.yaml`: contrato de la API.
- `docs/modelo-datos.md`: tablas, relaciones y reglas de la base.
- `docs/bitacora.md`: decisiones de revisión por historia (evidencia y veredicto).
- `docs/impacto.md`: qué aportó la IA, qué se corrigió y qué se descartó.
- `docs/cheatsheet.md`: guía rápida para sumarse al proyecto.
