# Bitácora M5 · Documentación, automatizaciones y CI

## Prueba del `README.md` en una carpeta limpia

Se clonó el repositorio en una carpeta temporal fuera del proyecto
(`git clone --branch claude --single-branch` hacia
`%TEMP%\opencode\prueba-limpia-feria-andina`) y se siguieron los pasos del
`README.md` tal como están escritos, en orden:

| Paso del README | Comando | Resultado |
| --- | --- | --- |
| Instalación | `npm ci` | OK: 357 paquetes instalados desde `package-lock.json` (avisos de paquetes deprecados y 10 vulnerabilidades en transitivas; no bloquean y no se tocó el lock) |
| Variables de entorno | `cp .env.example .env` | OK: paso documentado, necesario para que `/pedidos` acepte tokens |
| Datos | `npm run db:reset` | OK: `Datos restaurados desde api/data/catalogo.inicial.json` |
| Verificación | `npm run check` | OK: 80 tests de API + 2 de frontend, `tsc --noEmit` sin errores |
| Puesta en marcha | `npm run dev` | OK: API en `http://localhost:3001`, Vite en `http://localhost:5173` |
| Endpoint público | `GET /productos?cooperativaId=10&pagina=1` | OK: `200` con arreglo de productos |
| Endpoint autenticado | `GET /pedidos` con `Bearer token-cooperativa-10` | OK: `200` con `[]` |
| Frontend | `GET http://localhost:5173/` | OK: `200` |

**Resultado: funcionó a la primera** después de copiar `.env` (paso que el
README ya documenta). No hubo que corregir el `README.md`. Los procesos de
`npm run dev` se detuvieron y el clon temporal se eliminó al terminar.

Observaciones honestas:

- La máquina de prueba tiene Node `v24.18.0`; el README pide Node 20 o 22 porque
  son las versiones que prueba el CI. Todo funcionó también en 24.
- `npm run check` local dio el mismo resultado que en la primera verificación
  del módulo: 80 + 2 tests en verde.

## Diferencias detectadas entre OpenAPI y las rutas

Comparación de `docs/openapi.yaml` contra `api/src/rutas/productos.ts` y
`api/src/rutas/pedidos.ts`, ruta por ruta, método por método y código HTTP por
código HTTP.

1. **`PATCH /pedidos/{id}/estado`:** la OpenAPI declaraba `200` y `409`, y
   describía transiciones y reposición de stock. La ruta real solo valida `id`,
   `estado`, existencia y pertenencia, y responde `501`. Se eliminaron las
   respuestas `200` y `409` y se ajustó la descripción al esqueleto actual.
2. **`POST /pedidos`, respuesta `409`:** la OpenAPI listaba los ejemplos
   `La cooperativa no está activa` y `El producto no está disponible`, que no
   produce ninguna ruta ni el servicio. Se dejaron solo los errores reales:
   `El producto no pertenece a la cooperativa del pedido` y
   `Stock insuficiente para el producto solicitado`.
3. **Schema `ItemPedido`:** faltaba `pedidoId`, campo real de `api/src/tipos.ts`
   y de las respuestas de `POST /pedidos` y `GET /pedidos/{id}`. Con
   `additionalProperties: false`, la respuesta real no validaba. Se agregó como
   requerido.
4. **Schemas de entrada `PedidoInput`, `ItemPedidoInput` y `CambioEstadoInput`:**
   declaraban `additionalProperties: false`, pero las rutas ignoran las
   propiedades extra. Se quitó esa restricción para reflejar la validación real.
5. **`GET /pedidos`, respuesta `400`:** faltaban los ejemplos de los dos errores
   reales. Se agregaron `cooperativaId inválido` y `Estado de pedido inválido`.
6. **`GET /pedidos`, query `cooperativaId`, y parámetro `IdPedido`:** faltaba el
   máximo de entero seguro (`9007199254740991`) que exige
   `parsearEnteroPositivo`. Se agregó en ambos.
7. **`POST /pedidos`, respuesta `400`:** la OpenAPI mostraba solo dos ejemplos,
   pero la ruta también rechaza `cooperativaId` inválido y `productoId`
   repetido. Se agregaron ambos ejemplos.

No se detectaron diferencias de rutas, métodos ni códigos HTTP en `/productos`.
En el resto de `/pedidos`, los códigos reales coincidían con la especificación:
`GET /pedidos` (`200/400/401/403/500`), `POST /pedidos`
(`201/400/401/403/404/409/500`) y `GET /pedidos/{id}` (`200/400/401/404/500`).

Las 7 diferencias quedaron corregidas en el commit `3b74b23`
(`docs(api): sincronizar README y contrato OpenAPI`).

## PR y versión

- **Pull Request:** https://github.com/Miguel-TR/FeriaAndina/pull/20
  (rama `claude` → `main`, 16+ commits, 64 archivos).
- La descripción se redactó siguiendo `.claude/commands/describir-pr.md`
  (fuente principal `git diff main...HEAD`, secciones `## Qué cambia`,
  `## Por qué`, `## Cómo probarlo`, `## Riesgos`).
- **Versión:** `0.2.0` en `CHANGELOG.md` (Keep a Changelog).
- **Justificación SemVer:** incremento **MINOR** porque agrega funcionalidad
  nueva compatible hacia atrás: creación de pedidos con control de stock,
  listado y lectura de pedidos, autenticación Bearer (antes `/pedidos` no
  existía, así que no se rompe nada publicado) y automatizaciones
  (`db:reset`, `check`, comando de PR, CI). El único contrato existente,
  `GET /productos`, no cambia. Un PATCH mayor se reservaría para romper el
  contrato o quitar funcionalidad; un incremento de parche, para arreglos
  puntuales.

## Pipeline: rojo → verde

- **Corrida en rojo:** https://github.com/Miguel-TR/FeriaAndina/actions/runs/48680881123
  - Workflow `CI Módulo 4`, conclusión `failure`.
  - Test roto a propósito en el commit `97ba56e`
    (`test(ci): forzar fallo temporal para verificar pipeline`):
    en `api/tests/pedidos-post.test.ts`, el test
    «rechaza crear un pedido sin credenciales (401) y no toca el stock» pasó de
    esperar `expect(response.status).toBe(401)` a `toBe(200)`.
  - Confirmado también en local antes de pushear: `1 failed | 79 passed`,
    exit code `1`.
- **Corrida en verde:** https://github.com/Miguel-TR/FeriaAndina/actions/runs/48681470823
  - Workflow `CI Módulo 4`, conclusión `success`.
  - Commit `4ba3232`
    (`Revert "test(ci): forzar fallo temporal para verificar pipeline")` que
    restaura el `401` esperado.
- Checks del PR: https://github.com/Miguel-TR/FeriaAndina/pull/20/checks
- Detalle: se esperó a que la corrida roja **terminara** antes de pushear el
  revert, porque el workflow define
  `concurrency: cancel-in-progress: true` y un push inmediato habría cancelado
  la evidencia en rojo.
- El repositorio ejecuta además el workflow `CI` que `main` define para el
  Módulo 6; no se ve afectado por los cambios del Módulo 4.

## Automatizaciones

| Tarea | Script o IA | Por qué |
| --- | --- | --- |
| `npm run check` (lint de tipos + tests de API y frontend) | Script npm (`package.json`) | Determinista: mismo comando, mismas versiones y mismo resultado en local y en CI, sin interpretación |
| `npm run db:reset` (restaurar datos de ejemplo) | Script npm (`scripts/reset-db.mjs`) | Determinista: copia la semilla `api/data/catalogo.inicial.json` con archivo temporal y `rename`; no depende del estado previo ni de la fecha |
| Redactar la descripción del PR | IA (`.claude/commands/describir-pr.md`) | Requiere síntesis de lenguaje natural sobre `git diff main...HEAD`, agrupación de cambios y redacción de «por qué» y «riesgos»; un script no puede inferir intención |

**Qué decidió no automatizar:**

- **El merge a `main`:** requiere revisión humana del diff, de los checks del
  PR y del momento oportuno; automatizarlo escondería la decisión.
- **La validación final de criterios de negocio** (¿el stock descontado es lo
  correcto?, ¿los mensajes y la UX tienen sentido?): exige criterio humano
  sobre el dominio; los tests protegen lo que ya se decidió, no lo que falta
  decidir.
- **La publicación de la versión:** `CHANGELOG.md` y el tag los decide una
  persona al momento de liberar, no un hook.

## Decisiones

1. **Probar el README en un clon limpio antes de darlo por bueno** en lugar de
   confiar en el entorno de desarrollo ya instalado: así se detectan pasos que
   faltan (como copiar `.env`) con evidencia real.
2. **Ubicar `CHANGELOG.md` en la raíz del proyecto npm**
   (`feria-andina-modulo-3-base/`), no en la raíz del monorepo, porque versiona
   el `package.json` que vive allí y es donde se ejecutan los scripts.
3. **Mantener dos workflows equivalentes:** `.github/workflows/ci-m4.yml` en la
   raíz del monorepo (es el que GitHub Actions realmente ejecuta, con
   `working-directory` al módulo) y `.github/workflows/ci.yml` dentro del
   proyecto para usarlo si el módulo se separa en su propio repositorio.
4. **Demostrar el pipeline con un commit de rotura y su `git revert`**, sin
   reescribir historia ni hacer push con `--force`: deja la evidencia roja y
   verde en el historial y en Actions.

## Prueba de romper código (requerido por `AGENTS.md`)

Se rompió un test a propósito para verificar que el CI detecta fallos:
`api/tests/pedidos-post.test.ts` → `expect(response.status).toBe(401)` cambió a
`toBe(200)` (commit `97ba56e`). El pipeline falló
([corrida en rojo](https://github.com/Miguel-TR/FeriaAndina/actions/runs/48680881123))
y al revertirlo volvió a pasar
([corrida en verde](https://github.com/Miguel-TR/FeriaAndina/actions/runs/48681470823)).

## Verificación

```bash
npm run db:reset
npm run check
```

Última ejecución: `db:reset` OK y `check` en verde (80 tests de API + 2 de
frontend, sin errores de tipos).
