# Changelog

Todo cambio notable de este proyecto se documenta en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [0.2.0] - 2026-12-10

Incremento **MINOR** de SemVer: se incorpora funcionalidad nueva (creación de
pedidos con control de stock y autenticación por token Bearer) y automatizaciones
compatibles hacia atrás, sin romper el contrato existente de `GET /productos`.

### Added

- `POST /pedidos`: creación de pedidos con validación de payload, control de
  stock transaccional y persistencia en `api/data/catalogo.json`
  (`29c4c39`, `24c1991`).
- `GET /pedidos` y `GET /pedidos/{id}`: listado por cooperativa autenticada y
  lectura individual de un pedido con sus ítems (`24c1991`, `5a18869`).
- `PATCH /pedidos/{id}/estado`: esqueleto con validación de id, estado,
  existencia y pertenencia que responde `501` (cambio de estado aún no
  implementado).
- Autenticación Bearer en todas las rutas de `/pedidos` mediante
  `COOPERATIVA_TOKENS` (`token:cooperativaId,...`), fail-closed si falta la
  variable o el token (`5a18869`, `1fda11c`).
- `.env.example` con `PORT` y `COOPERATIVA_TOKENS`; `dev:api` y `dev` cargan
  `.env` con `--env-file-if-exists` (`1fda11c`).
- Script `npm run db:reset` con semilla inmutable
  `api/data/catalogo.inicial.json`, restauración determinista vía archivo
  temporal y `rename` (`06e6a00`).
- Script `npm run check` (lint + tests) y comando de IA
  `.claude/commands/describir-pr.md` para describir PRs a partir de
  `git diff main...HEAD` (`3795a27`, `06e6a00`).
- Pipeline de CI con `actions/checkout@v4` y `actions/setup-node@v4`, matriz
  Node 20 y 22, caché de npm, `npm ci` + `npm run lint` + `npm test`, en
  `pull_request` a `main` y `push` a `main`, con `permissions: contents: read`
  (`90132d6`, `0d6c475`).
- Tests de API con Vitest y Supertest: creación de pedidos, control de stock,
  aislamiento por cooperativa, autenticación y almacenamiento (80 tests de API
  y 2 de frontend en total) (`24c4c39`, `29c4c39`, `5a18869`).
- `README.md` completo con estructura, requisitos, scripts, variables de
  entorno, contratos de `/productos` y `/pedidos`, verificación y CI
  (`ecfc66b`, `3b74b23`).
- Bitácoras `docs/bitacora-m4.md` y `docs/bitacora-m5.md` con decisiones,
  pruebas y diferencias de documentación (`cdb514f`, `3b74b23`).

### Changed

- `PATCH /pedidos/{id}/estado` documentada como esqueleto `501`: se eliminaron
  las respuestas `200`/`409` que no producía la ruta (`3b74b23`).
- Extracción de la validación duplicada de `id` en pedidos a una función
  propia (`cb5dc77`).
- Extracción del mapeo de errores de dominio a HTTP en pedidos
  (`ef9b955`).
- Reglas de paginación de `GET /productos` precisadas en la OpenAPI y
  documentación del CI (`56476b6`).

### Fixed

- Sincronización de `docs/openapi.yaml` con el código real: 7 diferencias
  corregidas (respuestas de `PATCH`, ejemplos de `409` inexistentes, campo
  `pedidoId` en `ItemPedido`, `additionalProperties` de los schemas de entrada,
  ejemplos de `400` y límites de entero seguro) (`3b74b23`).
- Errores HTTP de pedidos: mensajes de dominio traducidos a códigos y cuerpos
  consistentes con la especificación (`ef9b955`).

### Security

- Exigencia de `Authorization: Bearer <token>` en todas las rutas de
  `/pedidos`: sin token o token inválido responde `401`
  (`5a18869`).
- Aislamiento por cooperativa: en creación y listado, operar sobre otra
  cooperativa responde `403`; en lectura individual y cambio de estado, un
  pedido ajeno responde `404` para no filtrar su existencia (`5a18869`).
- `COOPERATIVA_TOKENS` vacío o ausente deja `/pedidos` bloqueado
  (fail-closed) (`5a18869`).
