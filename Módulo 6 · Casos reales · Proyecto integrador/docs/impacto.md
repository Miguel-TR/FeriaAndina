# Impacto de la IA · Proyecto integrador Feria Andina

Registro por historia de qué aportó la IA, qué hubo que corregir y qué se descartó.
Se completa al cerrar cada PR.

## Resumen por historia

| Historia | Qué aportó la IA | Qué se corrigió | Qué se descartó |
| --- | --- | --- | --- |
| H0 · Base del proyecto | Diagnóstico del repo, plan de 15 historias, estructura del monorepo, tests iniciales y contrato OpenAPI inicial | Rutas de datos (`api/data/`), nombres de ramas y documentos, para ajustarlos al `AGENTS.md` actualizado | El contrato sin autenticación y los estados `pendiente`/`cancelado` del Módulo 2 |
| H1 · CI con GitHub Actions | Workflow de CI y verificación de las versiones de las acciones | Carpeta de trabajo y ruta de la caché, porque el proyecto no está en la raíz del repo | Nada |
| H2 · Base de datos | Verificación de PGlite, esquema SQL, cliente con transacciones, semilla y 62 tests nuevos | Código de error de `RESTRICT` en los tests, chequeo de tipos de la librería y una base por archivo de tests en vez de una por test | Instalar la última versión de PGlite y guardar el token de sesión sin hash |
| H3 · Login y roles (API) | Capas de datos, servicio, middlewares y rutas de autenticación; 47 tests y contrato OpenAPI | Validación del cuerpo del login y un único mensaje para token ausente, inválido o vencido | Mensajes que distinguen email inexistente de clave incorrecta |
| Mantenimiento · Vitest 5 | Detección de las vulnerabilidades con `npm audit` y actualización verificada | Nada | `npm audit fix --force` sin revisar |
| H4 - Login y sesion (frontend) | Cliente HTTP tipado, sesionSlice (login/logout con carga/exito/error), Login/Encabezado y proxy Vite para rutas API | Se limpia sesion local aunque falle logout de red; tests ajustados para no depender de estado intermedio fragil | Persistir token en storage y libreria de rutas (fuera de H4) |

## Decisiones que tomó el equipo (y no la IA)

- Base de datos embebida (PGlite) en lugar de un servidor PostgreSQL.
- 403 para rol equivocado y 404 para recurso ajeno.
- El panel cuenta todo pedido confirmado.
- Fusionar `claude` en `main` antes de abrir las ramas de historia.

## Qué funcionó y qué no

Completar al cierre del MVP.

