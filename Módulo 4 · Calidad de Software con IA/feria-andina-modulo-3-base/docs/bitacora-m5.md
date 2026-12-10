# Bitácora M5 · Documentación, automatizaciones y CI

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

## Automatizaciones

- `npm run db:reset` ejecuta `scripts/reset-db.mjs`, que restaura
  `api/data/catalogo.json` desde `api/data/catalogo.inicial.json` con archivo
  temporal y `rename`.
- `.claude/commands/describir-pr.md` indica analizar `git diff main...HEAD` y
  redactar el PR con las secciones `## Qué cambia`, `## Por qué`,
  `## Cómo probarlo` y `## Riesgos`.

## Pipeline de CI

- Workflow del proyecto: `.github/workflows/ci.yml`.
- Workflow que ejecuta GitHub en este monorepo: `.github/workflows/ci-m4.yml`,
  con `working-directory` en la carpeta del módulo.
- Ambos corren en `pull_request` hacia `main` y `push` a `main`, con
  `permissions: contents: read`, `actions/checkout@v4`,
  `actions/setup-node@v4`, Node 20 y 22, caché de npm, `npm ci`,
  `npm run lint` y `npm test`.

## Verificación

```bash
npm run db:reset
npm run check
```
