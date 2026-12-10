# Feria Andina - Módulo 3

Proyecto independiente y consecuente del Módulo 2 para la clase **Revisión crítica de código generado**.

El catálogo funciona y los tests iniciales pasan, pero el código contiene problemas intencionales para revisar durante el live coding. La clase muestra que un resultado verde no alcanza para aceptar código generado por IA.

## Preparar el proyecto

```bash
npm install
```

## Comandos para la clase

```bash
npm test
npm run lint
npm run dev
```

`npm run dev` inicia el backend en `http://localhost:3001` y el frontend en `http://localhost:5173`.

## Material para el equipo

- `docs/checklist-revision.md`: tablas de revisión.
- `docs/consigna-revision-cruzada.md`: consigna del trabajo en equipos.
- `docs/bitacora-m3.md`: plantilla de decisiones y pruebas.
- `docs/plantilla-hallazgos.md`: formato para registrar la revisión.
- `postman/Feria-Andina-Modulo-3.postman_collection.json`: requests listas para probar la API.

## Datos de ejemplo

La API lee cooperativas, clientes, productos y pedidos desde `api/data/catalogo.json`.
Para probar el endpoint directamente:

```text
GET http://localhost:3001/productos?cooperativaId=10&pagina=1
```

## Contrato de `GET /productos`

| Query param | Obligatorio | Regla |
| --- | --- | --- |
| `cooperativaId` | Sí | Entero positivo (solo dígitos, sin ceros a la izquierda) |
| `pagina` | No | Entero >= 1; por defecto `1`. Cada página trae hasta 20 productos |

| Respuesta | Cuándo | Cuerpo |
| --- | --- | --- |
| `200` | Parámetros válidos y cooperativa existente | Arreglo de productos ordenados por nombre (vacío si la página no tiene resultados) |
| `400` | `cooperativaId` ausente o inválido | `{ "error": "cooperativaId inválido" }` |
| `400` | `pagina` inválida | `{ "error": "pagina inválida" }` |
| `404` | La cooperativa no existe | `{ "error": "Cooperativa no encontrada" }` |
| `500` | Falla interna (sin detalles de la base) | `{ "error": "Error interno" }` |

Cada producto incluye únicamente `id`, `nombre`, `precio`, `stock` y `categoria`:

```json
[{ "id": 9, "nombre": "Harina de algarroba", "precio": 2300, "stock": 15, "categoria": "Almacén" }]
```

La validación ocurre en `api/src/rutas/productos.ts` antes de tocar la base y la
consulta parametrizada (`$1`, `$2`, `$3`) vive en `api/src/servicios/productos.ts`.
Para ejecutar solo los tests de la API: `npm run test:api`.

El proyecto base representa una primera propuesta generada con IA: tiene la
estructura pedida por la plataforma, pero conserva hallazgos intencionales para
la revisión crítica. La implementación final del ejercicio debe corregirlos y
registrar las decisiones en `docs/bitacora-m3.md`.
