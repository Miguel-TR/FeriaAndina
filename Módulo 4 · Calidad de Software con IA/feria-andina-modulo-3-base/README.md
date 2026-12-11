# Feria Andina

Catálogo de productos de las cooperativas de la Quebrada. El repositorio es un
monorepo de npm workspaces con una API en Express + TypeScript (`api/`) y un
frontend en React + Redux Toolkit (`frontend/`).

La API lee cooperativas, productos y pedidos desde `api/data/catalogo.json` y
persiste allí los pedidos creados. El archivo `api/data/catalogo.inicial.json` es
la semilla inmutable que usa `npm run db:reset`.

## Estructura

```text
api/
  data/catalogo.json          datos de trabajo (se modifican al crear pedidos)
  data/catalogo.inicial.json  semilla para restaurar los datos
  src/rutas/                  rutas HTTP de productos y pedidos
  src/servicios/              reglas de negocio y transacción de stock
  src/db/                     acceso a datos y persistencia del JSON
  tests/                      tests de API con Vitest y Supertest
frontend/
  src/catalogo/               componentes, slice de Redux y tests
docs/                         OpenAPI y bitácoras de decisiones
scripts/reset-db.mjs          restauración determinista de datos
.github/workflows/ci.yml      pipeline del proyecto
.claude/commands/             comandos de IA del equipo
```

## Requisitos

- Node.js 20 o 22 (las versiones que prueba el CI).
- npm, incluido con Node.

## Instalación

```bash
npm install
```

Para reinstalar respetando exactamente `package-lock.json` (lo que hace CI):

```bash
npm ci
```

## Scripts

Todos los scripts se ejecutan desde la raíz del proyecto.

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Levanta la API y el frontend en paralelo con `concurrently`. |
| `npm run dev:api` | Levanta solo la API con `tsx` y carga `.env` si existe. |
| `npm run dev:frontend` | Levanta solo el frontend con Vite. |
| `npm test` | Corre `test:api` y después `test:frontend`. |
| `npm run test:api` | Tests de la API con Vitest y Supertest. |
| `npm run test:frontend` | Tests de componentes con Vitest y Testing Library. |
| `npm run lint` | Corre `lint:api` y después `lint:frontend`. |
| `npm run lint:api` | Chequeo de tipos de la API con `tsc --noEmit`. |
| `npm run lint:frontend` | Chequeo de tipos del frontend con `tsc --noEmit`. |
| `npm run check` | Corre `lint` y después `test`. Es el chequeo completo antes de commitear. |
| `npm run db:reset` | Restaura `api/data/catalogo.json` desde `api/data/catalogo.inicial.json`. |

## Variables de entorno

Se leen en la API y se cargan desde `.env` cuando existe (`npm run dev:api` y
`npm run dev`). El archivo `.env` está ignorado por Git.

| Variable | Valor por defecto | Uso |
| --- | --- | --- |
| `PORT` | `3001` | Puerto donde escucha la API. |
| `COOPERATIVA_TOKENS` | vacío (fail-closed) | Tokens de `/pedidos` en formato `token:cooperativaId`, separados por coma. |

Para crear el archivo local a partir del ejemplo:

```bash
cp .env.example .env
```

`COOPERATIVA_TOKENS` asocia cada token opaco con una cooperativa. Las entradas
inválidas se ignoran y, si la variable falta o el token no existe, `/pedidos`
responde `401`. Los valores de `.env.example` son placeholders de desarrollo:

```text
COOPERATIVA_TOKENS=token-cooperativa-10:10,token-cooperativa-20:20
```

El frontend no usa variables de entorno: Vite hace proxy de `/productos` y
`/pedidos` a `http://localhost:3001` (ver `frontend/vite.config.ts`).

## Puesta en marcha

```bash
npm install
cp .env.example .env
npm run dev
```

La API queda en `http://localhost:3001` y el frontend en `http://localhost:5173`.
Para descartar pedidos y cambios de stock locales, ejecutá `npm run db:reset`.

Para probar el catálogo directamente:

```text
GET http://localhost:3001/productos?cooperativaId=10&pagina=1
```

Para probar un endpoint autenticado con el token de ejemplo de la cooperativa 10:

```bash
curl -H "Authorization: Bearer token-cooperativa-10" \
  "http://localhost:3001/pedidos"
```

## Contrato de `GET /productos`

Es público y no requiere token.

| Query param | Obligatorio | Regla |
| --- | --- | --- |
| `cooperativaId` | Sí | Entero positivo (solo dígitos, sin ceros a la izquierda) |
| `pagina` | No | Entero >= 1; por defecto `1`. Cada página trae hasta 20 productos |

| Respuesta | Cuándo | Cuerpo |
| --- | --- | --- |
| `200` | Parámetros válidos y cooperativa existente | Arreglo de productos ordenados por nombre (vacío si la página no tiene resultados) |
| `400` | `cooperativaId` ausente o inválido | `{ "error": "cooperativaId inválido" }` |
| `400` | `pagina` inválida | `{ "error": "pagina inválida" }` |
| `404` | La cooperativa no existe | `{ "error": "Cooperativa no encontrada" }` |
| `500` | Falla interna (sin detalles de la base) | `{ "error": "Error interno" }` |

Cada producto incluye únicamente `id`, `nombre`, `precio`, `stock` y `categoria`:

```json
[{ "id": 9, "nombre": "Harina de algarroba", "precio": 2300, "stock": 15, "categoria": "Almacén" }]
```

La validación ocurre en `api/src/rutas/productos.ts` antes de tocar la base y la
consulta parametrizada (`$1`, `$2`, `$3`) vive en `api/src/servicios/productos.ts`.

## Contrato de `/pedidos`

Todas las rutas requieren `Authorization: Bearer <token>`. El token define la
cooperativa autenticada; no se acepta `cooperativaId` de otra cooperativa.

| Método y ruta | Éxito | Errores documentados |
| --- | --- | --- |
| `GET /pedidos` | `200` con pedidos de la cooperativa autenticada | `400`, `401`, `403`, `500` |
| `POST /pedidos` | `201` con el pedido creado y el stock descontado | `400`, `401`, `403`, `404`, `409`, `500` |
| `GET /pedidos/:id` | `200` con el pedido y sus ítems | `400`, `401`, `404`, `500` |
| `PATCH /pedidos/:id/estado` | `501`: cambio de estado aún no implementado | `400`, `401`, `404`, `500`, `501` |

En creación y listado, un intento de operar sobre otra cooperativa responde
`403`. En lectura individual y cambio de estado, un pedido ajeno responde `404`
para no filtrar su existencia. Los detalles de cuerpos, ejemplos y schemas están
en `docs/openapi.yaml`.

## Verificación

Antes de dar por bueno un cambio:

```bash
npm run check
```

## Integración continua

El repositorio agrupa varios módulos, así que GitHub ejecuta el workflow de la
raíz `.github/workflows/ci-m4.yml`, que fija `working-directory` en esta carpeta.
La definición equivalente para usar este proyecto como repositorio independiente
está en `.github/workflows/ci.yml`.

Ambos workflows corren en cada `pull_request` hacia `main` y en cada `push` a
`main`, con `permissions: contents: read`, Node 20 y 22 en matriz, caché de npm,
`npm ci`, `npm run lint` y `npm test`.

## Documentación

- `docs/openapi.yaml`: especificación OpenAPI de `/productos` y `/pedidos`.
- `docs/bitacora-m3.md`: decisiones y pruebas del catálogo.
- `docs/bitacora-m4.md`: tests, refactors, code review y seguridad.
- `docs/bitacora-m5.md`: documentación, automatizaciones y CI.
- `docs/checklist-revision.md`: tablas de revisión.
- `docs/consigna-revision-cruzada.md`: consigna del trabajo en equipos.
- `docs/plantilla-hallazgos.md`: formato para registrar la revisión.
- `docs/reglas-agents-propuestas.md`: reglas propuestas para el agente.
- `postman/Feria-Andina-Modulo-3.postman_collection.json`: requests para probar la API.
- `CHANGELOG.md`: historial de versiones en formato Keep a Changelog (SemVer).

## Datos de ejemplo

`api/data/catalogo.json` contiene las cooperativas, clientes, productos y pedidos
de ejemplo. `POST /pedidos` modifica el stock y agrega pedidos en ese archivo.

Para volver al estado inicial de forma determinista:

```bash
npm run db:reset
```

El script `scripts/reset-db.mjs` copia `api/data/catalogo.inicial.json` sobre
`api/data/catalogo.json` usando un archivo temporal y un `rename`, sin depender de
la fecha ni del estado previo.
