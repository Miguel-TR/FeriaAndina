# Impacto de la IA Â· Proyecto integrador Feria Andina

Registro por historia de quÃ© aportÃ³ la IA, quÃ© hubo que corregir y quÃ© se descartÃ³.
Se completa al cerrar cada PR.

## Resumen por historia

| Historia | QuÃ© aportÃ³ la IA | QuÃ© se corrigiÃ³ | QuÃ© se descartÃ³ |
| --- | --- | --- | --- |
| H0 Â· Base del proyecto | DiagnÃ³stico del repo, plan de 15 historias, estructura del monorepo, tests iniciales y contrato OpenAPI inicial | Rutas de datos (`api/data/`), nombres de ramas y documentos, para ajustarlos al `AGENTS.md` actualizado | El contrato sin autenticaciÃ³n y los estados `pendiente`/`cancelado` del MÃ³dulo 2 |
| H1 Â· CI con GitHub Actions | Workflow de CI y verificaciÃ³n de las versiones de las acciones | Carpeta de trabajo y ruta de la cachÃ©, porque el proyecto no estÃ¡ en la raÃ­z del repo | Nada |
| H2 Â· Base de datos | VerificaciÃ³n de PGlite, esquema SQL, cliente con transacciones, semilla y 62 tests nuevos | CÃ³digo de error de `RESTRICT` en los tests, chequeo de tipos de la librerÃ­a y una base por archivo de tests en vez de una por test | Instalar la Ãºltima versiÃ³n de PGlite y guardar el token de sesiÃ³n sin hash |
| H3 Â· Login y roles (API) | Capas de datos, servicio, middlewares y rutas de autenticaciÃ³n; 47 tests y contrato OpenAPI | ValidaciÃ³n del cuerpo del login y un Ãºnico mensaje para token ausente, invÃ¡lido o vencido | Mensajes que distinguen email inexistente de clave incorrecta |
| Mantenimiento Â· Vitest 5 | DetecciÃ³n de las vulnerabilidades con `npm audit` y actualizaciÃ³n verificada | Nada | `npm audit fix --force` sin revisar |
| H4 - Login y sesion (frontend) | Cliente HTTP tipado, sesionSlice (login/logout con carga/exito/error), Login/Encabezado y proxy Vite para rutas API | Se limpia sesion local aunque falle logout de red; tests ajustados para no depender de estado intermedio fragil | Persistir token en storage y libreria de rutas (fuera de H4) |

## Decisiones que tomÃ³ el equipo (y no la IA)

- Base de datos embebida (PGlite) en lugar de un servidor PostgreSQL.
- 403 para rol equivocado y 404 para recurso ajeno.
- El panel cuenta todo pedido confirmado.
- Fusionar `claude` en `main` antes de abrir las ramas de historia.

## QuÃ© funcionÃ³ y quÃ© no

Completar al cierre del MVP.

