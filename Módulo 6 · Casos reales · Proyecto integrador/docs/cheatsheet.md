# Cheatsheet · Feria Andina — Proyecto integrador

Guía de una página para sumarse al proyecto. Todo vive en
`Módulo 6 · Casos reales · Proyecto integrador/` (Node 24, npm).

## Comandos

```bash
npm ci                 # instalar (versiones exactas del lockfile)
npm run dev            # API :3001 + frontend :5173 con hot reload
npm test               # tests API (Supertest+PGlite) y frontend (Testing Library)
npm run lint           # tsc --noEmit estricto en api/ y frontend/
npm run build          # api/dist + frontend/dist
npm run db:reset       # vuelve la base a la semilla (API detenida)
```

## Mapa rápido

| Capa | Dónde | Regla |
| --- | --- | --- |
| Datos | `api/data/` | SQL 100% parametrizado (`$1, $2`), solo columnas necesarias |
| Servicios | `api/src/servicios/` | Reglas de negocio, `ErrorDeDominio(msg, estado)` |
| Rutas | `api/src/rutas/` | Validar entrada en la puerta; `{ error }` con 400/401/403/404/409 |
| Frontend | `frontend/src/<modulo>/` | Slice RTK + componente + CSS Module por funcionalidad |
| Contrato | `docs/openapi.yaml` | Se actualiza en la misma historia que la ruta |

## Las 5 skills/prompts más usados

No hay skills propias en el repo (`.agents/` no existe en este módulo); el
flujo real fue **un prompt-rol por historia**:

1. **Dev Backend + Seguridad** (H2, H3, H5, H6, H8, H10, H12): capas
   `data → servicios → rutas`, parametrización, A01.
2. **Dev Frontend + QA** (H4, H7, H9, H11, H13): slice + componentes +
   tests de Testing Library.
3. **DevOps/QA/Tech Lead** (H0, H1, H14): CI, auditoría de contrato y docs.
4. **Revisor de merges** (conflictos de H6 y plan.md): resolver a mano,
   nunca dejar marcadores.
5. **Reparador de codificación**: `iconv`-style round-trip UTF-8↔Latin-1
   cuando un editor externo corrompe acentos.

## Reglas clave de `AGENTS.md`

- TypeScript estricto: **sin `any`**, sin `key={index}`, props tipadas.
- **A01**: toda lectura/mutación privada filtra por `cooperativa_id` del
  token; recurso ajeno → **404** (no 403, para no revelar que existe).
- Errores: `{ "error": "mensaje en español" }`; 400 forma, 401 sesión,
  403 rol, 404 recurso, 409 conflicto de negocio.
- Tests obligatorios: unitarios de reglas, integración Supertest, y
  componentes que **hagan algo** (no solo render).
- Dependencias: ninguna nueva sin justificarla y verificarla.
- Secretos: ninguno en el repo ni en workflows.

## Errores típicos de la IA en este proyecto (y cómo detectarlos)

| Error visto | Detección |
| --- | --- |
| Asumir códigos de error de Postgres (`23503` vs `23001` en PG18) | Correr el test contra la base real |
| `POST /productos` documentado en el path equivocado de OpenAPI | Auditoría ruta por ruta al cierre |
| Componente que se desmonta al vaciar su estado (mensaje de éxito invisible) | Test que verifica el mensaje post-acción |
| jsdom + validación HTML5: `fireEvent.submit` para probar validación propia; `type="number"` sanea comas | Escribir el test y ver qué evento llega |
| Mojibake por editores con otra codificación | `grep` de `Ã`/`Â`/caracteres de control en docs |
| Tipo de API incompleto (`Pedido` sin `items`) | Comparar cliente.ts contra `openapi.yaml` |
| Stock de semilla en 0 rompe fixtures de test | Revisar `semilla.json` antes de elegir `productoId` |

## Cuándo NO usar la IA

- **Tareas deterministas ya resueltas por scripts**: `npm run db:reset`,
  builds, migraciones de esquema — un comando hace más que un prompt.
- **Decisiones de producto/seguridad**: qué estados son válidos, si un
  recurso ajeno da 404 o 403, retención de tokens — las toma el equipo.
- **Recuperar bytes perdidos**: el mojibake reversible se arregla con
  scripts; los caracteres irrecuperables hay que reescribirlos a mano.
- **Resolver merges con conflictos semánticos** (`app.ts` con dos rutas
  nuevas): la IA propone, el humano decide el orden y la coherencia.
