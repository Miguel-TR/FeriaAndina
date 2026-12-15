# Bitácora M7 · Antes y después

## Issue (link: https://github.com/Miguel-TR/FeriaAndina/issues/22)
- Mi borrador: "En el panel de la cooperativa no se ve cuándo un producto tiene poco stock. Habría que avisar de alguna forma."
- Prompt de revisión: Revisá este issue como si lo tuvieras que resolver vos. Marcá qué falta para poder reproducirlo y qué frases son ambiguas. No lo reescribas: devolveme una lista de preguntas.
- Qué le sumé por la IA: la revisión devolvió preguntas que convertí en datos concretos:
  - "¿Qué es *el panel*?" → la pantalla exacta es **Tus productos** (`GestionProductos`), no el Panel de ventas.
  - "¿Qué es *poco stock*?" → umbral explícito: **menos de 5**; el 5 no se marca (caso borde).
  - "¿Qué pasa con 0 unidades?" → se muestra **"Sin stock"**.
  - "¿Con qué usuario y producto lo reproduzco?" → `norte@feriaandina.example` / `feria-demo-2026`, **Poncho de lana** (stock 3 en la semilla), previo `npm run db:reset`.
  - "¿*Avisar* cómo? ¿Color, mensaje, mail?" → etiqueta de **texto** + borde de color (no solo color, por accesibilidad).
  - "¿Se actualiza al editar el stock?" → sí, sin recargar (paso 5 del issue).
  - "¿En qué rama y dispositivo?" → `main` @ `ffd86a3`, escritorio y vista móvil 390 px.
  - Título reescrito con qué y dónde, y resultado esperado vs. obtenido separados.
- Qué descarté y por qué:
  - Notificaciones por email/push: requieren API y servicio de envío; no es un cambio chico.
  - Umbral configurable por cooperativa: implica cambiar esquema SQL, API y contrato OpenAPI.
  - Marcar stock bajo también en el catálogo del comprador: es otro rol y otra historia; el catálogo ya muestra "Sin stock".
  - Ordenar la lista por stock: agrega alcance que nadie pidió.
  - Dejé esos tres primeros puntos escritos como "Fuera de alcance" en el issue para que nadie los asuma incluidos.

## PR (link: https://github.com/Miguel-TR/FeriaAndina/pull/23)
- Qué tuve que aclarar para que se entienda sin mí:
  - Desde qué carpeta correr los comandos (`Módulo 6 · Casos reales · Proyecto integrador/`, ruta con espacios) y el resultado esperado (186 tests API + 64 frontend, 3 tests nuevos que fallan sin el cambio).
  - Usuarios, clave y productos concretos de la semilla para la prueba manual (Poncho de lana 3, Taza pintada a mano 4, Cerámica artesanal 0).
  - Por qué el diff reindenta todo el `<li>` (el `map` pasó a tener cuerpo con `return`) y que la lógica de Editar/Dar de baja no cambió.
  - Que es un cambio solo de frontend: no toca API, base de datos ni `docs/openapi.yaml`.
  - La decisión de producto a validar: el 5 no se marca.
  - `Closes #22` para que el issue se cierre al mergear.

## Mensaje a Rosa
- Borrador: "Hola Rosa, cerramos el issue #22 con un PR que agrega un badge de stock bajo en el componente GestionProductos cuando el stock es < 5 (y 'Sin stock' en 0). Ya pasó los tests y el CI, queda pendiente el merge y el deploy a producción para que lo vean las cooperativas."
- Versión final: "Hola Rosa: ahora, cuando una cooperativa entra a ver sus productos, los que tienen menos de 5 unidades aparecen marcados con el aviso «Stock bajo», y los que se quedaron sin unidades dicen «Sin stock». Así saben qué reponer antes de que se agote para los compradores. Ni vos ni las cooperativas tienen que hacer nada: el aviso aparece solo, y los compradores no ven ningún cambio. Lo van a ver cuando terminemos de revisarlo y lo publiquemos en la tienda; te escribo apenas esté disponible."
- Jerga que saqué: issue, PR, badge, componente, GestionProductos, el símbolo "< 5", tests, CI, merge, deploy, producción.
