# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

- Herramienta o agente: Devin CLI (modo Plan para revisar y modo Code para implementar).
- Prompt utilizado: rol de desarrollador backend senior; implementar `GET /productos` con validación en la puerta, servicio con SQL parametrizado, JSDoc y tests con Vitest y Supertest; solo columnas `id, nombre, precio, stock, categoria` ordenadas por nombre; sin `any`, sin dependencias nuevas y sin detalles de PostgreSQL en los 500.
- Rama, commit o Pull Request: rama `claude` (cambios todavía sin commit).

## Decisiones sobre el código de la IA

### 1. Servicio que arma el SQL interpolando valores y trae columnas de más

- Decisión: 🔴 descartar
- Por qué: `listarProductos` metía `cooperativaId`, `LIMIT` y `OFFSET` dentro del texto SQL, traía `cooperativa_id` e `imagen_url` y no ordenaba. Contradice las reglas de SQL parametrizado y de columnas mínimas de `AGENTS.md`. El test "consulta con SQL parametrizado" fallaba contra esa versión.
- Qué cambié: consulta fija `SELECT id, nombre, precio, stock, categoria ... WHERE cooperativa_id = $1 ORDER BY nombre LIMIT $2 OFFSET $3` con arreglo de valores, tipo de retorno `ProductoCatalogo` y JSDoc con ejemplos en `api/src/servicios/productos.ts`. La base simulada de `api/src/db/cliente.ts` pasó a resolver `$n`, el orden y la lista de columnas. Queda pendiente el frontend: `TarjetaProducto.tsx` usa `imagenUrl`, que la API ya no devuelve.

### 2. Validación de query params con `Number(...)`

- Decisión: 🟡 ajustar
- Por qué: validar en la ruta era correcto, pero `Number()` aceptaba `1e1` y ` 10` como enteros válidos, y `existeCooperativa` se esperaba fuera del `try`. Los tests `rechaza cooperativaId="1e1"`, `rechaza cooperativaId=" 10"` y `rechaza pagina="1e1"` fallaban contra la versión base.
- Qué cambié: en `api/src/rutas/productos.ts`, `parsearEnteroPositivo` exige una cadena de solo dígitos sin cero inicial y un entero seguro; los 400 se responden antes de cualquier acceso a datos y toda la lectura quedó dentro del `try`.

### 3. Middleware de errores de Express con tres argumentos

- Decisión: 🟡 ajustar
- Por qué: Express solo reconoce un manejador de errores si declara cuatro argumentos. Con tres nunca se ejecutaba y una falla de la base devolvía la página de error por defecto con el mensaje interno. El test "responde 500 genérico sin exponer detalles de la base" fallaba contra `api/src/app.ts` base.
- Qué cambié: agregué el cuarto argumento; la respuesta es siempre `{ "error": "Error interno" }`.

### 4. Respuesta 404 para cooperativa inexistente

- Decisión: 🟢 aceptar
- Por qué: distingue "la cooperativa no existe" de "no tiene productos en esta página" y ya tenía su test ("devuelve 404 si la cooperativa no existe").
- Qué cambié: nada en el contrato; solo quedó dentro del `try` (ver decisión 2).

### 5. Rutas de pedidos sin autenticación ni aislamiento por cooperativa

- Decisión: 🔴 descartar
- Por qué: cualquier cliente podía listar, leer y crear pedidos de cualquier cooperativa enviando `cooperativaId`; no había forma de saber a qué cooperativa pertenecía la sesión. Es A01 (Broken Access Control) y los tests de acceso fallaban contra la versión base.
- Qué cambié: `api/src/auth.ts` resuelve tokens opacos desde `COOPERATIVA_TOKENS` (`token:cooperativaId,...`), exige `Authorization: Bearer` en `/pedidos` y expone la cooperativa autenticada. `GET` y `POST` devuelven `403` si se intenta operar sobre otra cooperativa; `GET /:id` y `PATCH /:id/estado` devuelven `404` para no filtrar existencia. `GET /productos` sigue público.

## Prueba de los tests

Qué rompí a propósito y qué test falló:

```text
Rompí: en api/src/servicios/productos.ts reemplacé "cooperativa_id = $1" por
       "cooperativa_id = ${cooperativaId}" (interpolación del valor en el SQL).
Regla: SQL parametrizado; ningún valor recibido por HTTP dentro del texto SQL.
Falló: "consulta con SQL parametrizado y pagina de a 20" (páginas 1, 2 y 3):
       AssertionError: expected '...' to contain 'cooperativa_id = $1'
       Resultado: 3 fallidos | 23 aprobados (26).
Luego revertí el cambio y la suite volvió a 26 aprobados.
```

## Lo que sumaría al AGENTS.md

1. Los query params numéricos se validan como cadenas de solo dígitos; no alcanza con `Number()` + `Number.isInteger`.
2. Todo endpoint debe tener un test de error 500 que compruebe que la respuesta no incluye mensajes de la base ni rutas de archivos.
