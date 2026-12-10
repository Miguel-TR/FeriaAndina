# Feria Andina

Catálogo de productos de las cooperativas de la Quebrada, con una API en Express y un
frontend en React, TypeScript y Redux Toolkit. El backend lee los datos de ejemplo
desde `api/data/catalogo.json` y expone `GET /productos`.

## Requisitos

- Node.js 24 (la misma versión que usa el workflow de CI).
- npm.

## Instalación

```bash
npm install
```

Para reinstalar respetando exactamente `package-lock.json` (lo que hace CI):

```bash
npm ci
```

El proyecto usa npm workspaces: `api` y `frontend`.

## Scripts

Todos los scripts se ejecutan desde la raíz del proyecto.

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Levanta la API y el frontend en paralelo con `concurrently`. |
| `npm run dev:api` | Levanta solo la API con `tsx` (por defecto en `http://localhost:3001`). |
| `npm run dev:frontend` | Levanta solo el frontend con Vite (en `http://localhost:5173`). |
| `npm test` | Corre `test:api` y después `test:frontend`. |
| `npm run test:api` | Tests de la API con Vitest y Supertest. |
| `npm run test:frontend` | Tests de componentes con Vitest y Testing Library. |
| `npm run lint` | Corre `lint:api` y después `lint:frontend`. |
| `npm run lint:api` | Chequeo de tipos de la API con `tsc --noEmit`. |
| `npm run lint:frontend` | Chequeo de tipos del frontend con `tsc --noEmit`. |
| `npm run check` | Corre `lint` y después `test`. Es el chequeo completo antes de commitear. |

## Variables de entorno

Solo hay una variable, opcional, y se lee en `api/src/server.ts`:

| Variable | Valor por defecto | Uso |
| --- | --- | --- |
| `PORT` | `3001` | Puerto donde escucha la API. |

El archivo `.env` está ignorado por Git. Para cambiar el puerto, copiá el ejemplo y
ajustá el valor:

```bash
cp .env.example .env
```

`npm run dev:api` (y `npm run dev`) cargan `.env` si existe. Si no lo creás, se usa
`PORT` del entorno o el valor por defecto `3001`.

El frontend no usa variables de entorno: Vite hace proxy de `/productos` a
`http://localhost:3001` (ver `frontend/vite.config.ts`).

## Puesta en marcha

```bash
npm install
npm run dev
```

La API queda en `http://localhost:3001` y el frontend en `http://localhost:5173`.

Para probar el endpoint directamente:

```text
GET http://localhost:3001/productos?cooperativaId=10&pagina=1
```

## Verificación

Antes de dar por bueno un cambio:

```bash
npm run check
```

## Integración continua

En cada pull request hacia `main`, el workflow
`.github/workflows/ci-m4.yml` (en la raíz del repositorio) instala con `npm ci`,
corre `npm run lint` y `npm test` con Node 24. El token del workflow es de solo
lectura (`permissions: contents: read`).

## Contrato de `GET /productos`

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

## Documentación

- `docs/openapi.yaml`: especificación OpenAPI de `/productos` y `/pedidos`.
- `docs/checklist-revision.md`: tablas de revisión.
- `docs/consigna-revision-cruzada.md`: consigna del trabajo en equipos.
- `docs/bitacora-m3.md`: bitácora de decisiones y pruebas.
- `docs/plantilla-hallazgos.md`: formato para registrar la revisión.
- `docs/reglas-agents-propuestas.md`: reglas propuestas para el agente.
- `postman/Feria-Andina-Modulo-3.postman_collection.json`: requests listas para probar la API.

## Datos de ejemplo

La API lee cooperativas, clientes, productos y pedidos desde `api/data/catalogo.json`.
Las rutas `/pedidos` están esqueletadas: validan la entrada y verifican existencias
(`400`/`404`), pero la creación y el cambio de estado responden `501` porque la
transacción de stock todavía está pendiente. El contrato completo está en
`docs/openapi.yaml`.
