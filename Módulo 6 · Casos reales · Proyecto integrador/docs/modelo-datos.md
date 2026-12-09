# Modelo de datos · Feria Andina

El esquema ejecutable está en `api/data/esquema.sql`. Este documento explica las
tablas, sus relaciones y las reglas que quedan en la base y las que quedan en los servicios.

## Motor

PostgreSQL embebido con PGlite `0.5.17` (PostgreSQL 18.7). En tests vive en memoria; en
desarrollo se guarda en `api/.pgdata` (o en la carpeta indicada por `DATOS_DIR`).

## Relaciones

```text
cooperativas 1 ── N usuarios (solo rol cooperativa)
cooperativas 1 ── N productos
cooperativas 1 ── N pedidos
usuarios     1 ── N sesiones
usuarios     1 ── N pedidos (comprador)
pedidos      1 ── N items_pedido
productos    1 ── N items_pedido
```

## Tablas

### `cooperativas`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `id` | `integer` identidad | PK |
| `nombre` | `varchar(120)` | Único |
| `localidad` | `varchar(120)` | Opcional |
| `activa` | `boolean` | Por defecto `true` |
| `creado_en` | `timestamptz` | Por defecto `now()` |

### `usuarios`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `id` | `integer` identidad | PK |
| `email` | `varchar(254)` | Único; solo minúsculas |
| `nombre` | `varchar(120)` | |
| `clave_hash` | `text` | Hash `scrypt` con sal; nunca la clave |
| `rol` | `varchar(20)` | `cooperativa` o `comprador` |
| `cooperativa_id` | `integer` | FK a `cooperativas`, `ON DELETE RESTRICT`; obligatorio para el rol `cooperativa` y prohibido para `comprador` |
| `activo` | `boolean` | Por defecto `true` |
| `creado_en` | `timestamptz` | Por defecto `now()` |

### `sesiones`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `token_hash` | `char(64)` | PK; SHA-256 del token, no el token |
| `usuario_id` | `integer` | FK a `usuarios`, `ON DELETE CASCADE` |
| `creado_en` | `timestamptz` | Por defecto `now()` |
| `vence_en` | `timestamptz` | Posterior a `creado_en` |

### `productos`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `id` | `integer` identidad | PK |
| `cooperativa_id` | `integer` | FK a `cooperativas`, `ON DELETE RESTRICT` |
| `nombre` | `varchar(120)` | Único por cooperativa entre los activos |
| `categoria` | `varchar(60)` | |
| `precio` | `numeric(10,2)` | `>= 0` |
| `stock` | `integer` | `>= 0` |
| `activo` | `boolean` | Por defecto `true`; baja lógica |
| `creado_en` | `timestamptz` | Por defecto `now()` |
| `actualizado_en` | `timestamptz` | Por defecto `now()`; lo actualiza cada modificación |

### `pedidos`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `id` | `integer` identidad | PK |
| `cooperativa_id` | `integer` | FK a `cooperativas`, `ON DELETE RESTRICT` |
| `comprador_id` | `integer` | FK a `usuarios`, `ON DELETE RESTRICT` |
| `estado` | `varchar(20)` | `recibido` (por defecto), `preparado` o `entregado` |
| `total` | `numeric(12,2)` | `>= 0` |
| `creado_en` | `timestamptz` | Por defecto `now()` |
| `actualizado_en` | `timestamptz` | Por defecto `now()`; lo actualiza cada cambio de estado |

### `items_pedido`

| Campo | Tipo | Restricción |
| --- | --- | --- |
| `id` | `integer` identidad | PK |
| `pedido_id` | `integer` | FK a `pedidos`, `ON DELETE CASCADE` |
| `producto_id` | `integer` | FK a `productos`, `ON DELETE RESTRICT`; único por pedido |
| `cantidad` | `integer` | `> 0` |
| `precio_unitario` | `numeric(10,2)` | `>= 0`; copia del precio al confirmar |
| `subtotal` | `numeric(12,2)` | Igual a `cantidad * precio_unitario` |

## Criterio de borrado

- `CASCADE` solo donde el hijo no tiene sentido sin el padre: sesiones de un usuario e ítems de un pedido.
- `RESTRICT` en el resto: no se borra una cooperativa con usuarios, productos o pedidos, ni un producto que figura en un pedido. Por eso los productos se dan de baja con `activo = false`.

## Reglas que quedan en los servicios

- El comprador de un pedido tiene rol `comprador` (H8).
- Todos los productos de un pedido son de la misma cooperativa (H8).
- El estado solo avanza de a un paso: `recibido -> preparado -> entregado` (H10).
- El stock se descuenta en la misma transacción que crea el pedido (H8).

## Acceso a datos

`api/data/cliente.ts` expone `ClienteDb`:

- `query(texto, valores)`: una sentencia parametrizada (`$1, $2...`). Devuelve `rows` y `filasAfectadas`.
- `transaccion(trabajo)`: confirma si `trabajo` resuelve y revierte todo si lanza.
- Los importes `NUMERIC` se devuelven como `number`.

## Datos de ejemplo

`api/data/semilla.json` carga 4 cooperativas, 12 productos, un usuario por cooperativa y dos
compradores. `npm run db:reset` vuelve la base a ese estado.
