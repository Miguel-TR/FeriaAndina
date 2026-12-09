# Impacto de la IA · Proyecto integrador Feria Andina

Registro por historia de qué aportó la IA, qué hubo que corregir y qué se descartó.
Se completa al cerrar cada PR.

## Resumen por historia

| Historia | Qué aportó la IA | Qué se corrigió | Qué se descartó |
| --- | --- | --- | --- |
| H0 · Base del proyecto | Diagnóstico del repo, plan de 15 historias, estructura del monorepo, tests iniciales y contrato OpenAPI inicial | Rutas de datos (`api/data/`), nombres de ramas y documentos, para ajustarlos al `AGENTS.md` actualizado | El contrato sin autenticación y los estados `pendiente`/`cancelado` del Módulo 2 |
| H1 · CI con GitHub Actions | Workflow de CI y verificación de las versiones de las acciones | Carpeta de trabajo y ruta de la caché, porque el proyecto no está en la raíz del repo | Nada |
| Mantenimiento · Vitest 5 | Detección de las vulnerabilidades con `npm audit` y actualización verificada | Nada | `npm audit fix --force` sin revisar |

## Decisiones que tomó el equipo (y no la IA)

- Base de datos embebida (PGlite) en lugar de un servidor PostgreSQL.
- 403 para rol equivocado y 404 para recurso ajeno.
- El panel cuenta todo pedido confirmado.
- Fusionar `claude` en `main` antes de abrir las ramas de historia.

## Qué funcionó y qué no

Completar al cierre del MVP.
