# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada
…

## Cadena de prompts
### Paso 1 · Modelo de datos
- Prompt: Rol: Actuá como arquitecto backend senior de Feria Andina. Vamos a diseñar paso a paso la especificación de la API de pedidos para guardarla en `docs/api-pedidos.md`.

Objetivo: Ejecutá el Paso 1 de 4 de nuestra cadena incremental: definí exclusivamente la sección `## 1. Modelo de Datos` (entidades `cooperativas`, `productos`, `pedidos` e `items_pedido` con sus campos, tipos, claves y relaciones).

Contexto:
- Convenciones del proyecto: Node + Express + TypeScript + PostgreSQL; dominio en español (`cooperativa`, `producto`, `pedido`, `item`).
- Regla de negocio: un pedido pertenece a una única cooperativa, pero puede contener varios productos de esa misma cooperativa.
- Necesitamos controlar el stock de cada producto y los estados del pedido ('pendiente', 'preparado', 'entregado', 'cancelado').

Restricciones:
- Frená al terminar este Paso 1 para que pueda revisarlo y aprobarlo antes de pasar al Paso 2 (Contrato de endpoints).
- Solo diseño documental en Markdown (tablas y diagrama ASCII de relaciones); no escribas código TypeScript ni SQL ejecutable todavía.
- Fuera del alcance del MVP: pagos, envíos y gestión compleja de usuarios.

Formato de salida: Devolvé únicamente el bloque Markdown listo para pegar en `docs/api-pedidos.md` bajo el título `# Especificación API de Pedidos - Feria Andina` y `## 1. Modelo de Datos`.

- Qué revisé: 
• Regla de una sola cooperativa: propuse validarla en la capa de aplicación; la alternativa es forzarla en la base con claves foráneas compuestas,
     duplicando  cooperativa_id  en  items_pedido .
   • Descuento de stock: propuse hacerlo al crear el pedido y no al prepararlo.
   • Descuento por ítem: lo dejé fuera del MVP aunque el carrito del front ya lo maneja.

- Qué corregí y por qué: Claude realizo la tarea de forma efectiva, solo pidio autorizacion para ir paso a paso.
### Paso 2 · …

## Una decisión que tomó el equipo (y no la IA)
…La eleccion del prompt que se adapte mejor a nuestras necesidades.

## Qué skill usaría más y por qué
…el de debug-error, como su definicion lo dice antes de proponer fix lo valida con un test.