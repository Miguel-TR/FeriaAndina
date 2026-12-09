# Feria Andina · Proyecto integrador

MVP de Feria Andina: cooperativas que publican productos y compradores que arman pedidos.
El alcance y las historias están en `docs/plan.md`.

## Requisitos

- Node 24 y npm.

## Preparar el proyecto

```bash
npm install
```

## Comandos

```bash
npm run dev     # API en http://localhost:3001 y frontend en http://localhost:5173
npm test        # tests de la API y del frontend
npm run lint    # chequeo de tipos de ambos proyectos
npm run build   # compila la API (api/dist) y el frontend (frontend/dist)
npm run db:reset  # vuelve la base a los datos de ejemplo (con la API detenida)
```

El puerto de la API se puede cambiar con la variable de entorno `PORT` (ver `.env.example`).

## Base de datos

La API usa PostgreSQL embebido (PGlite): no hay que instalar ni levantar un servidor.

- La primera vez que arranca, crea el esquema (`api/data/esquema.sql`) y carga los datos de
  ejemplo (`api/data/semilla.json`).
- Los datos se guardan en `api/.pgdata`, que git ignora. Se puede usar otra carpeta con la
  variable de entorno `DATOS_DIR`.
- Los tests usan una base en memoria y no tocan esa carpeta.

Usuarios de ejemplo (solo para desarrollo; todos con la clave `feria-demo-2026`):

| Email | Rol |
| --- | --- |
| `quebrada@feriaandina.example` | cooperativa (Manos de la Quebrada) |
| `valle@feriaandina.example` | cooperativa (Sabores del Valle) |
| `norte@feriaandina.example` | cooperativa (Textiles del Norte) |
| `monte@feriaandina.example` | cooperativa (Raíces del Monte) |
| `ana@feriaandina.example` | comprador |
| `bruno@feriaandina.example` | comprador |

## Autenticación

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@feriaandina.example","clave":"feria-demo-2026"}'
```

La respuesta trae un `token` que vale 8 horas. Se envía en las rutas protegidas como
`Authorization: Bearer <token>`:

| Ruta | Qué hace |
| --- | --- |
| `POST /auth/login` | Inicia sesión; `401` con el mismo mensaje si el email o la clave no son válidos |
| `GET /auth/yo` | Devuelve el usuario de la sesión |
| `POST /auth/logout` | Cierra la sesión de ese token |

El detalle de cada ruta está en `docs/openapi.yaml`.

## Integración continua

Cada PR hacia `main` corre `npm ci`, `npm run lint`, `npm test` y `npm run build` con
GitHub Actions. El workflow está en `.github/workflows/ci.yml`, en la raíz del repositorio.

## Estructura

```text
api/        API en Express (rutas, servicios y datos)
frontend/   Aplicación React con Redux Toolkit
docs/       Plan, contrato OpenAPI, bitácora e impacto
```

## Documentación

- `docs/plan.md`: historias del MVP y su estado.
- `docs/openapi.yaml`: contrato de la API.
- `docs/modelo-datos.md`: tablas, relaciones y reglas de la base.
- `docs/bitacora.md`: decisiones de revisión por historia.
- `docs/impacto.md`: qué aportó la IA y qué se corrigió.
