# Bitácora M4 · Calidad y seguridad en pedidos

## Tests

- **Regla elegida:** Validación de stock y creación atómica de pedidos (`POST /pedidos`).
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ **Validados (5):** #1 Límite exacto (`cantidad == stock` y `cantidad == stock + 1`), #2 Stock en cero (`stock: 0` rechazado con `409`), #3 Atomicidad multi-ítem (rollback si un ítem no tiene stock), #4 Concurrencia simultánea por la última unidad (mutex en proceso), #5 Pertenencia de producto a la cooperativa del pedido (`409`).
  - ❌ **Descartados (3):** #6 Idempotencia por reintento de red (fuera del alcance del MVP sin `Idempotency-Key`), #7 Transición de estado inválida y #8 Cancelación repone stock (corresponden a la máquina de estados en `PATCH`, fuera de esta regla).
- **Qué mostró la cobertura:** Cobertura global de 81.67 % de sentencias, 84.55 % de ramas y 91.42 % de funciones (`servicios/pedidos.ts` al 93.68 % y `db/almacenPedidos.ts` al 100 %). Quedaron sin probar: `src/tipos.ts` (solo tipos), ramas defensivas inalcanzables en `servicios/pedidos.ts:56-59, 95-96` (`ProductoNoEncontrado`), `GET /pedidos/:id` con pedido existente (`rutas/pedidos.ts:205-208`), `PATCH` (`501`) y el límite de concurrencia multi-proceso (el mutex cubre una instancia en memoria sobre JSON).

## Refactors

| Smell | Archivo | Commit |
| --- | --- | --- |
| Código duplicado en validación de `:id` (`leerIdPedido`) | `api/src/rutas/pedidos.ts` | `cb5dc77` |
| Condicionales `instanceof` repetidos y anidados en el `catch` (`mapearErrorPedido`) | `api/src/rutas/pedidos.ts` | `ef9b955` |

## Code review (PR / commit: `29c4c39`)

| Comentario de la IA | Veredicto | Motivo |
| --- | --- | --- |
| Contrato de entrada duplicado (`ItemPedidoEntrada` vs `ItemSolicitado`) | 🟢 correcto | Rompe la única fuente de verdad entre ruta y servicio y oculta desfasajes de tipos. |
| Validación de existencia duplicada entre ruta y servicio | 🟢 correcto | Deja código muerto (`404` inalcanzable en `catch`) y mezcla lógica de dominio en la capa HTTP. |
| Respuesta HTTP acoplada a `error.message` | 🟡 discutible | Para un MVP interno evita duplicar diccionarios de mensajes, aunque en una API pública convendría mapear por código de error. |
| Múltiples lecturas de `catalogo.json` y archivo temporal fijo `${ruta}.tmp` | 🟢 correcto | Un `.tmp` fijo puede colisionar en escrituras concurrentes y releer 5 veces el JSON es innecesario. |
| El test de concurrencia #4 solo prueba el mutex en memoria y no multi-proceso | 🔴 incorrecto | El almacenamiento del proyecto es un JSON local mono-proceso, por lo que probar `Promise.allSettled` con el mutex refleja el entorno real. |

- **Mi observación:** En `POST /pedidos` se valida que `items` sea un arreglo no vacío, pero no se consolidan ni rechazan `productoId` duplicados dentro del mismo payload (ej. dos ítems del mismo producto sumando más que el stock), lo que haría el error más claro y determinista.

## Seguridad

- **npm audit:** Sin vulnerabilidades de runtime que afecten la ejecución (solo alertas de herramientas de desarrollo/vitest). Repositorio e historial verificados sin secretos ni archivos `.env` expuestos.
- **Vulnerabilidad corregida:** Endpoints de `/pedidos` sin autenticación y confiando en el `cooperativaId` enviado por el cliente en el body/query, permitiendo crear o leer pedidos de otras cooperativas (**OWASP Top 10:2025 – A01 Broken Access Control**). Corregido en el commit `5a18869` exigiendo `Authorization: Bearer <token>` validado contra `COOPERATIVA_TOKENS` (fail-closed) y aplicando aislamiento estricto (`403` ante intento cross-tenant en creación/listado y `404` anti-enumeración en lectura individual).
- **Test que lo demuestra:** `api/tests/pedidos-post.test.ts` y `api/tests/auth.test.ts` (ejecutados primero en rojo esperando `401`/`403`/`404` y pasando en verde tras implementar `api/src/auth.ts` y el scoping en rutas).
