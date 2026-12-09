# Impacto de la IA · Proyecto integrador Feria Andina

Registro por historia de qué aportó la IA, qué hubo que corregir y qué se
descartó. Los tiempos son estimaciones del revisor humano sobre el trabajo
efectivamente realizado en esta máquina; incluyen la revisión del código
generado, que es la parte que no se puede delegar.

## Resumen por historia

| Historia | Qué aportó la IA | Qué se corrigió | Qué se descartó |
| --- | --- | --- | --- |
| H0 · Base del proyecto | Diagnóstico del repo, plan de 15 historias, estructura del monorepo, tests iniciales y contrato OpenAPI inicial | Rutas de datos (`api/data/`), nombres de ramas y documentos, para ajustarlos al `AGENTS.md` | El contrato sin autenticación y los estados `pendiente`/`cancelado` del Módulo 2 |
| H1 · CI con GitHub Actions | Workflow de CI y verificación de las versiones de las acciones | Carpeta de trabajo y ruta de la caché, porque el proyecto no está en la raíz del repo | Nada |
| Mantenimiento · Vitest 5 | Detección de las vulnerabilidades con `npm audit` y actualización verificada | Nada | `npm audit fix --force` sin revisar |
| H2 · Base de datos | Verificación de PGlite, esquema SQL, cliente con transacciones, semilla y tests | Código de error de `RESTRICT` en los tests, `skipLibCheck` por los tipos de Emscripten y una base por archivo en vez de una por test | Instalar la última versión de PGlite y guardar el token de sesión sin hash |
| H3 · Login y roles (API) | Capas de datos, servicio, middlewares y rutas de autenticación; 47 tests y contrato OpenAPI | Validación del cuerpo del login y un único mensaje para token ausente, inválido o vencido | Mensajes que distinguen email inexistente de clave incorrecta |
| H4 · Login y sesión (frontend) | Cliente HTTP tipado, `sesionSlice`, Login/Encabezado y proxy de Vite | Limpieza de sesión local aunque falle el logout de red | Persistir el token en `localStorage` y agregar router (fuera del MVP) |
| H5 · Catálogo público (API) | Paginación, consultas del catálogo y 400/404 coherentes | — | — |
| H6 · ABM de productos (API) | CRUD por capas con control de stock y 409/404 | Merge de conflictos con H8 en `app.ts`, `openapi.yaml`, `bitacora.md` y `plan.md` | — |
| H7 · Gestión de productos (frontend) | Slice con 4 thunks, formulario compartido alta/edición y 17 tests | Tests: jsdom aplica validación HTML5 y `type="number"` sanea comas; los tests de validación usan `fireEvent.submit` | `window.confirm` quedó como confirmación simple (mejorable con modal propio) |
| H8 · Confirmar pedido (API) | Transacción con `FOR UPDATE`, control de stock y una sola cooperativa por pedido | — | — |
| H9 · Catálogo y carrito (frontend) | `catalogoSlice`, `carritoSlice`, total derivado con selector y 17 tests | Bug: `ConfirmarPedido` se desmontaba al vaciarse el carrito y el mensaje de éxito nunca se veía; JSX inválido detectado por tests | Optimistic update del stock en el carrito |
| H10 · Cambio de estado (API) | Tabla de transiciones pura y `PATCH /pedidos/:id/estado` con doble filtro de cooperativa | OpenAPI: `POST /productos` estaba documentado por error bajo `/pedidos/{id}` (residuo del merge de H6/H8) | — |
| H11 · Pedidos de la cooperativa (frontend) | Slice de pedidos, insignia de estado y botón de avance; 8 tests | El tipo `Pedido` del cliente HTTP estaba incompleto (sin `items`, `estado` como `string`) | — |
| H12 · Panel de ventas (API) | `GROUP BY` por producto y por mes, `COUNT(DISTINCT)` para pedidos | El producto 3 de la semilla tiene `stock: 0` y rompió el primer test; se usó el producto 4 | — |
| H13 · Panel de ventas (frontend) | Slice del panel y dos tablas accesibles sin librerías de gráficos | — | Gráficos con librería externa (innecesarios para el MVP) |

## Medición por tarea

Tiempos estimados por el revisor; "sin IA" es lo que habría llevado escribir,
probar y revisar el mismo cambio a mano con el mismo criterio de calidad.

| # | Tarea | Sin IA (est.) | Con IA (real) | Errores encontrados en review/tests | Retrabajos | Qué aportó y qué se ajustó |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | H2 · Esquema SQL + cliente PGlite + semilla | 1 día | ~2 h | Código de error de `RESTRICT` mal supuesto en tests (PostgreSQL 18 devuelve `23001`, no `23503`) | 1 corrección de tests | La IA propuso la estructura completa; hubo que verificar a mano los códigos de error reales de Postgres |
| 2 | H3 · Login, sesiones y roles | 1,5 días | ~3 h | Ninguno funcional; se ajustó la validación del payload y el mensaje 401 único | 1 ajuste de diseño | Aportó las cuatro capas y 47 tests de una vez; la revisión de seguridad (hash señuelo, `timingSafeEqual`) fue decisión humana |
| 3 | H6 · ABM de productos | 1 día | ~2,5 h | Conflicto de merge con H8 en 5 archivos | 1 merge manual | La IA generó el CRUD; el merge concurrente de dos historias sobre `app.ts`/`openapi.yaml`/`bitacora.md` se resolvió a mano |
| 4 | H8 · Confirmar pedido con stock | 1,5 días | ~3 h | Ninguno; la transacción con `FOR UPDATE` funcionó a la primera | 0 | El caso más delicado (stock + una cooperativa) salió bien testeado: 162 tests en verde |
| 5 | H9 · Carrito y catálogo | 1 día | ~2,5 h | Bug de UI: mensaje de éxito nunca visible; JSX inválido | 1 corrección + tests nuevos | La IA estructuró bien slices y componentes; los tests de Testing Library atraparon el bug de montaje |
| 6 | H10 · Cambio de estado | 0,5 día | ~1,5 h | OpenAPI desfasado (`POST /productos` en path equivocado) | 1 corrección de docs | Tests de los 9 pares de transición + A01; el error de OpenAPI era residuo del merge anterior |
| 7 | H11 · Pedidos de la cooperativa (front) | 0,5 día | ~1,5 h | Tipo `Pedido` incompleto en el cliente HTTP | 1 corrección | Componentes accesibles directos; hubo que completar tipos a mano |
| 8 | H12 · Panel de ventas | 0,5 día | ~1,5 h | Test roto por `stock: 0` del producto semilla 3 | 1 corrección de fixture | SQL con `GROUP BY` correcto a la primera; `COUNT(DISTINCT)` lo sugirió la propia revisión |
| 9 | Reparación de codificación en docs | — | ~1 h | `plan.md`/`impacto.md`/`bitacora.md` con mojibake y caracteres de control por ediciones con otra codificación | Reparación manual + reescritura de secciones | Detectado en revisión humana; la IA no puede recuperar bytes perdidos, solo revertir el mojibake reversible |

## Decisiones que tomó el equipo (y no la IA)

- Base de datos embebida (PGlite) en lugar de un servidor PostgreSQL.
- 403 para rol equivocado y 404 para recurso ajeno (OWASP A01).
- El panel cuenta todo pedido confirmado, en cualquier estado.
- Campo `clave` (no `password`) en el contrato, por la regla de nombres en español.
- `window.confirm` para la baja de productos: simple y suficiente para el MVP.
- Sin límite de intentos de login: queda como deuda documentada fuera del MVP.
- Fusionar `claude` en `main` antes de abrir las ramas de historia.

## Qué funcionó y qué no

**Funcionó:**

- La arquitectura por capas (`data → servicios → rutas`) se mantuvo en las 15
  historias sin excepciones; la IA la respetó porque estaba escrita en
  `AGENTS.md`.
- Los tests de integración con Supertest + base limpia por test atraparon
  bugs reales (stock, transiciones, A01) antes del merge.
- La revisión asistida detectó problemas que los tests no cubren: el bug del
  mensaje de éxito desmontado (H9) y el path equivocado en OpenAPI (H10).

**No funcionó / limitaciones honestas:**

- Las ediciones de archivos con herramientas externas corrompieron la
  codificación de `plan.md`, `impacto.md` y `bitacora.md` (mojibake y
  caracteres de control donde iban backticks). Se reparó a mano; los bytes
  perdidos en 11 posiciones de la tabla de estados eran irrecuperables.
- La IA asumió un código de error de PostgreSQL (`23503`) que la versión 18
  no devuelve para `RESTRICT` (`23001`); lo corrigieron los tests.
- Los merges concurrentes de historias paralelas generaron conflictos
  repetidos en `app.ts`, `openapi.yaml` y `bitacora.md` que siempre se
  resolvieron a mano.
- No hay límite de intentos de login ni nombres de comprador/producto en
  las respuestas de pedidos: límites aceptados y documentados, no olvidados.

## Conclusión

La IA aportó velocidad real en la generación inicial (estructura, tests,
documentación de contrato) — del orden de **4–6× más rápido** que escribirlo
a mano con el mismo nivel de tests. El costo oculto fue la **revisión**: casi
todos los errores encontrados fueron de integración (merges, codificación,
supuestos de PostgreSQL), no de sintaxis. La regla que mejor funcionó:
nada se da por hecho sin `lint + test + build` en verde y una lectura humana
del diff.
