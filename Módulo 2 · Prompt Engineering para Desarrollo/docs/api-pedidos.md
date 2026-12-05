# Especificación API de Pedidos - Feria Andina

## 1. Modelo de Datos

Modelo relacional sobre PostgreSQL para el MVP de pedidos. Quedan fuera de alcance pagos, envíos y gestión compleja de usuarios.

### 1.1 Convenciones generales

- Tablas en plural y `snake_case`; nombres del dominio en español.
- Clave primaria `id` de tipo `integer` autogenerado (identity) en todas las tablas.
- Importes en `numeric(10,2)`, en pesos; nunca punto flotante.
- Fechas en `timestamptz`.
- Los campos son obligatorios (`NOT NULL`) salvo que se indique lo contrario.

### 1.2 Diagrama de relaciones

```
+----------------+ 1      N +----------------+
|  cooperativas  |----------|   productos    |
+----------------+          +----------------+
        | 1                         | 1
        |                           |
        | N                         | N
+----------------+ 1      N +----------------+
|    pedidos     |----------|  items_pedido  |
+----------------+          +----------------+
```

- Una cooperativa tiene muchos productos y muchos pedidos.
- Un pedido pertenece a una única cooperativa y tiene uno o más ítems.
- Cada ítem referencia un producto; un producto puede aparecer en muchos ítems (de pedidos distintos).

### 1.3 Entidad `cooperativas`

| Campo       | Tipo           | Clave / Restricción | Descripción                          |
|-------------|----------------|---------------------|--------------------------------------|
| `id`        | `integer`      | PK                  | Identificador de la cooperativa.     |
| `nombre`    | `varchar(120)` | UNIQUE              | Nombre de la cooperativa.            |
| `localidad` | `varchar(120)` | Opcional            | Localidad de origen.                 |
| `activa`    | `boolean`      | Default `true`      | Si puede recibir pedidos.            |
| `creado_en` | `timestamptz`  | Default `now()`     | Fecha de alta.                       |

### 1.4 Entidad `productos`

| Campo            | Tipo            | Clave / Restricción             | Descripción                                   |
|------------------|-----------------|---------------------------------|-----------------------------------------------|
| `id`             | `integer`       | PK                              | Identificador del producto.                   |
| `cooperativa_id` | `integer`       | FK → `cooperativas.id`          | Cooperativa que ofrece el producto.           |
| `nombre`         | `varchar(120)`  | UNIQUE junto a `cooperativa_id` | Nombre del producto.                          |
| `descripcion`    | `text`          | Opcional                        | Descripción libre.                            |
| `precio`         | `numeric(10,2)` | CHECK `precio >= 0`             | Precio unitario vigente.                      |
| `stock`          | `integer`       | CHECK `stock >= 0`              | Unidades disponibles para la venta.           |
| `activo`         | `boolean`       | Default `true`                  | Si se puede incluir en pedidos nuevos.        |
| `creado_en`      | `timestamptz`   | Default `now()`                 | Fecha de alta.                                |
| `actualizado_en` | `timestamptz`   | Default `now()`                 | Última modificación (precio, stock, etc.).    |

### 1.5 Entidad `pedidos`

| Campo              | Tipo            | Clave / Restricción                         | Descripción                                        |
|--------------------|-----------------|---------------------------------------------|----------------------------------------------------|
| `id`               | `integer`       | PK                                          | Identificador del pedido.                          |
| `cooperativa_id`   | `integer`       | FK → `cooperativas.id`                      | Única cooperativa a la que pertenece el pedido.    |
| `estado`           | `varchar(20)`   | CHECK en lista de estados; default `pendiente` | Estado actual del pedido (ver 1.7).             |
| `cliente_nombre`   | `varchar(120)`  |                                             | Nombre de quien hace el pedido.                    |
| `cliente_contacto` | `varchar(120)`  |                                             | Teléfono o email de contacto.                      |
| `total`            | `numeric(10,2)` | CHECK `total >= 0`                          | Suma de los subtotales de los ítems.               |
| `creado_en`        | `timestamptz`   | Default `now()`                             | Fecha de creación.                                 |
| `actualizado_en`   | `timestamptz`   | Default `now()`                             | Último cambio de estado.                           |

Los datos del cliente se guardan como texto en el pedido porque la gestión de usuarios está fuera del MVP.

### 1.6 Entidad `items_pedido`

| Campo             | Tipo            | Clave / Restricción             | Descripción                                             |
|-------------------|-----------------|---------------------------------|---------------------------------------------------------|
| `id`              | `integer`       | PK                              | Identificador del ítem.                                 |
| `pedido_id`       | `integer`       | FK → `pedidos.id`               | Pedido al que pertenece el ítem.                        |
| `producto_id`     | `integer`       | FK → `productos.id`             | Producto pedido.                                        |
| `cantidad`        | `integer`       | CHECK `cantidad > 0`            | Unidades pedidas.                                       |
| `precio_unitario` | `numeric(10,2)` | CHECK `precio_unitario >= 0`    | Precio del producto al momento de crear el pedido.      |
| `subtotal`        | `numeric(10,2)` | CHECK `subtotal >= 0`           | `cantidad × precio_unitario`.                           |

- UNIQUE (`pedido_id`, `producto_id`): un producto aparece una sola vez por pedido; si se pide más, se aumenta `cantidad`.
- `precio_unitario` es una copia del precio: los cambios posteriores en `productos.precio` no alteran pedidos ya creados.

### 1.7 Estados del pedido

| Estado      | Significado                                   | Transiciones permitidas    |
|-------------|-----------------------------------------------|----------------------------|
| `pendiente` | Pedido creado, stock ya reservado.            | `preparado`, `cancelado`   |
| `preparado` | La cooperativa armó el pedido.                | `entregado`, `cancelado`   |
| `entregado` | Pedido entregado al cliente. Estado final.    | Ninguna                    |
| `cancelado` | Pedido anulado. Estado final.                 | Ninguna                    |

### 1.8 Reglas de integridad y de negocio

1. **Una sola cooperativa por pedido:** todo producto de `items_pedido` debe cumplir `productos.cooperativa_id = pedidos.cooperativa_id`.
2. **Pedido no vacío:** un pedido debe tener al menos un ítem.
3. **Control de stock:** al crear el pedido se descuenta `cantidad` de `productos.stock` por cada ítem; si algún producto no tiene stock suficiente, se rechaza el pedido completo.
4. **Devolución de stock:** al pasar a `cancelado` se devuelve a `productos.stock` la cantidad de cada ítem.
5. **Atomicidad:** la creación del pedido, sus ítems y el descuento de stock ocurren en una única transacción.
6. **Productos y cooperativas inactivos:** no se aceptan pedidos nuevos para una cooperativa con `activa = false` ni ítems de productos con `activo = false`.
7. **Borrado:** no se eliminan cooperativas ni productos con pedidos asociados; se desactivan.
8. **Inmutabilidad de ítems:** los ítems de un pedido no se modifican después de creado; para cambiarlo se cancela y se crea uno nuevo.

### 1.9 Decisiones a validar por el equipo

- **Garantía de la regla 1:** se propone validarla en la capa de aplicación dentro de la transacción. La alternativa es forzarla en la base con claves foráneas compuestas, a costa de duplicar `cooperativa_id` en `items_pedido`.
- **Momento del descuento de stock:** se propone descontar al crear el pedido (`pendiente`) y no al prepararlo, para no vender dos veces la misma unidad.
- **Descuentos por ítem:** el carrito del front ya maneja un `descuento` opcional por ítem; se deja fuera del modelo del MVP. Si se incluye, hay que agregar el campo a `items_pedido` y ajustar el cálculo de `subtotal`.

## 2. Contrato de Endpoints

### 2.1 Convenciones generales

- Prefijo base: `/api`.
- Cuerpos de solicitud y respuesta en JSON (`Content-Type: application/json`).
- Campos JSON en `camelCase` (`cooperativaId`, `precioUnitario`); se corresponden uno a uno con las columnas `snake_case` del modelo de datos.
- Importes como número JSON con hasta dos decimales; fechas en ISO 8601 UTC (`2026-12-05T14:30:00.000Z`).
- Toda respuesta de error tiene la forma `{ "error": "mensaje legible en español" }`.
- Sin autenticación en el MVP (la gestión de usuarios está fuera de alcance).
- El alta y la edición de cooperativas y productos no forman parte de este contrato.

### 2.2 Resumen

| Método  | Ruta                      | Descripción                         | Éxito |
|---------|---------------------------|-------------------------------------|-------|
| `POST`  | `/api/pedidos`            | Crea un pedido y descuenta stock.   | `201` |
| `GET`   | `/api/pedidos`            | Lista pedidos, con filtros.         | `200` |
| `GET`   | `/api/pedidos/:id`        | Devuelve un pedido con sus ítems.   | `200` |
| `PATCH` | `/api/pedidos/:id/estado` | Cambia el estado de un pedido.      | `200` |

### 2.3 Recurso `Pedido`

Forma del pedido en todas las respuestas que lo devuelven completo:

```json
{
  "id": 42,
  "cooperativaId": 3,
  "estado": "pendiente",
  "clienteNombre": "Rosa Mamaní",
  "clienteContacto": "388-5551234",
  "total": 7300.00,
  "creadoEn": "2026-12-05T14:30:00.000Z",
  "actualizadoEn": "2026-12-05T14:30:00.000Z",
  "items": [
    {
      "id": 101,
      "productoId": 12,
      "nombreProducto": "Queso de cabra",
      "cantidad": 2,
      "precioUnitario": 2900.00,
      "subtotal": 5800.00
    },
    {
      "id": 102,
      "productoId": 15,
      "nombreProducto": "Miel de monte 500 g",
      "cantidad": 1,
      "precioUnitario": 1500.00,
      "subtotal": 1500.00
    }
  ]
}
```

`nombreProducto` se lee de `productos.nombre` al armar la respuesta; no se guarda en `items_pedido`.

### 2.4 `POST /api/pedidos`

Crea el pedido, sus ítems y descuenta el stock en una única transacción. El pedido nace en estado `pendiente`.

Cuerpo de la solicitud:

| Campo                 | Tipo      | Obligatorio | Validación                                         |
|-----------------------|-----------|-------------|----------------------------------------------------|
| `cooperativaId`       | `integer` | Sí          | Entero positivo.                                   |
| `clienteNombre`       | `string`  | Sí          | No vacío, hasta 120 caracteres.                    |
| `clienteContacto`     | `string`  | Sí          | No vacío, hasta 120 caracteres.                    |
| `items`               | `array`   | Sí          | Al menos un elemento; sin `productoId` repetidos.  |
| `items[].productoId`  | `integer` | Sí          | Entero positivo.                                   |
| `items[].cantidad`    | `integer` | Sí          | Entero mayor que 0.                                |

```json
{
  "cooperativaId": 3,
  "clienteNombre": "Rosa Mamaní",
  "clienteContacto": "388-5551234",
  "items": [
    { "productoId": 12, "cantidad": 2 },
    { "productoId": 15, "cantidad": 1 }
  ]
}
```

El cliente no envía `precioUnitario`, `subtotal`, `total` ni `estado`: los calcula el servidor a partir de `productos.precio`.

Respuestas:

| Código | Cuándo                                                                 | Cuerpo                                                               |
|--------|------------------------------------------------------------------------|----------------------------------------------------------------------|
| `201`  | Pedido creado.                                                         | Recurso `Pedido` (2.3).                                              |
| `400`  | `items` ausente o vacío.                                               | `{ "error": "El pedido no tiene productos" }`                        |
| `400`  | Cualquier otro campo ausente o inválido, o `productoId` repetido.      | `{ "error": "<detalle del campo inválido>" }`                        |
| `404`  | La cooperativa no existe.                                              | `{ "error": "Cooperativa no encontrada" }`                           |
| `404`  | Algún producto no existe.                                              | `{ "error": "Producto no encontrado" }`                              |
| `409`  | La cooperativa está inactiva.                                          | `{ "error": "La cooperativa no está activa" }`                       |
| `409`  | Algún producto está inactivo.                                          | `{ "error": "El producto no está disponible" }`                      |
| `409`  | Algún producto pertenece a otra cooperativa.                           | `{ "error": "El producto no pertenece a la cooperativa del pedido" }`|
| `409`  | Stock insuficiente en algún producto.                                  | `{ "error": "Stock insuficiente para el producto solicitado" }`      |

Ante cualquier error no se crea nada ni se modifica stock.

### 2.5 `GET /api/pedidos`

Lista pedidos ordenados por `creadoEn` descendente. Sin paginación en el MVP.

Parámetros de consulta (todos opcionales y combinables):

| Parámetro       | Tipo      | Validación                                                  |
|-----------------|-----------|-------------------------------------------------------------|
| `cooperativaId` | `integer` | Entero positivo.                                            |
| `estado`        | `string`  | Uno de `pendiente`, `preparado`, `entregado`, `cancelado`.  |

Respuestas:

| Código | Cuándo                          | Cuerpo                                                    |
|--------|---------------------------------|-----------------------------------------------------------|
| `200`  | Siempre que los filtros valgan. | Arreglo de pedidos sin el campo `items`; puede ser `[]`.  |
| `400`  | Filtro inválido.                | `{ "error": "<detalle del filtro inválido>" }`            |

```json
[
  {
    "id": 42,
    "cooperativaId": 3,
    "estado": "pendiente",
    "clienteNombre": "Rosa Mamaní",
    "clienteContacto": "388-5551234",
    "total": 7300.00,
    "creadoEn": "2026-12-05T14:30:00.000Z",
    "actualizadoEn": "2026-12-05T14:30:00.000Z"
  }
]
```

Un `cooperativaId` que no existe no es un error: devuelve `[]`.

### 2.6 `GET /api/pedidos/:id`

| Código | Cuándo                              | Cuerpo                                          |
|--------|-------------------------------------|-------------------------------------------------|
| `200`  | El pedido existe.                   | Recurso `Pedido` (2.3), con `items`.            |
| `400`  | `:id` no es un entero positivo.     | `{ "error": "Identificador de pedido inválido" }` |
| `404`  | El pedido no existe.                | `{ "error": "Pedido no encontrado" }`           |

### 2.7 `PATCH /api/pedidos/:id/estado`

Cambia el estado respetando las transiciones de la sección 1.7. Al pasar a `cancelado` devuelve el stock de cada ítem en la misma transacción.

Cuerpo de la solicitud:

| Campo    | Tipo     | Obligatorio | Validación                                        |
|----------|----------|-------------|---------------------------------------------------|
| `estado` | `string` | Sí          | Uno de `preparado`, `entregado`, `cancelado`.     |

```json
{ "estado": "preparado" }
```

Respuestas:

| Código | Cuándo                                                        | Cuerpo                                                                  |
|--------|---------------------------------------------------------------|-------------------------------------------------------------------------|
| `200`  | Estado cambiado.                                              | Recurso `Pedido` (2.3) actualizado.                                     |
| `400`  | `:id` inválido.                                               | `{ "error": "Identificador de pedido inválido" }`                       |
| `400`  | `estado` ausente o fuera de la lista.                         | `{ "error": "Estado de pedido inválido" }`                              |
| `404`  | El pedido no existe.                                          | `{ "error": "Pedido no encontrado" }`                                   |
| `409`  | Transición no permitida desde el estado actual.               | `{ "error": "No se puede pasar el pedido de '<actual>' a '<nuevo>'" }`  |

Pedir el mismo estado que ya tiene el pedido cuenta como transición no permitida (`409`).

### 2.8 Criterio de códigos HTTP

| Código | Uso                                                                              |
|--------|----------------------------------------------------------------------------------|
| `200`  | Lectura o modificación exitosa.                                                  |
| `201`  | Recurso creado.                                                                  |
| `400`  | La solicitud está mal formada: campos ausentes, tipos o valores inválidos.       |
| `404`  | El recurso referenciado no existe.                                               |
| `409`  | La solicitud es válida pero choca con una regla de negocio o con el estado actual. |
| `500`  | Error inesperado: `{ "error": "Error interno del servidor" }`, sin detalles internos. |

Orden de validación: primero forma de la solicitud (`400`), después existencia (`404`), por último reglas de negocio (`409`).

### 2.9 Decisiones a validar por el equipo

- **`camelCase` en JSON:** se propone por ser lo idiomático en TypeScript y en el front; la alternativa es exponer `snake_case` igual que la base y evitar el mapeo.
- **Listado sin paginación ni ítems:** suficiente para el volumen del MVP; el detalle se pide con `GET /api/pedidos/:id`.
- **Un solo error por respuesta:** se devuelve el primer error encontrado, no la lista completa, para mantener la forma `{ "error": string }`.
- **Cancelación vía `PATCH .../estado`:** no hay `DELETE /api/pedidos/:id`; los pedidos nunca se borran.
