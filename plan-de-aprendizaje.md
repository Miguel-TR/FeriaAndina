# Mi plan de aprendizaje · 8 semanas

## Diagnóstico
- **Lo que ya sé hacer (con evidencia):** (rutas relativas a `Módulo 6 · Casos reales · Proyecto integrador/`)
  - API REST con Express y TypeScript estricto, separada en rutas, servicios y acceso a datos (`api/src/rutas/`, `api/src/servicios/`, `api/data/`).
  - SQL de PostgreSQL parametrizado y transacciones: el pedido descuenta stock con `FOR UPDATE` y `UPDATE ... WHERE stock >= $1`, con `CHECK (stock >= 0)` en el esquema (`api/data/pedidos.ts`, `api/data/esquema.sql`).
  - Autenticación y autorización: sesiones con token hasheado (SHA-256), claves con `scrypt`, roles y control de acceso A01 (404 si el recurso es de otra cooperativa).
  - Contrato de API documentado: 15 operaciones en `docs/openapi.yaml`, auditado contra el código.
  - Testing: 186 tests de la API (Vitest + Supertest contra PGlite) y 64 del frontend (Testing Library), con casos borde (409 por stock, transiciones de estado inválidas).
  - CI con GitHub Actions: lint, tests y build en cada PR (`.github/workflows/ci.yml`); Git con ramas por historia, PRs y Conventional Commits.
- **Lo que me falta para Backend Developer Junior:**
  - Tests end-to-end que prueben el sistema completo (navegador + API + base) como lo usa una persona: hoy no hay ninguno.
  - Contenerización (Docker / `docker compose`) y un PostgreSQL real con migraciones: hoy uso PostgreSQL embebido (PGlite).
  - Despliegue y observabilidad (logs, métricas) de la API.
  - Protecciones operativas como límite de intentos de login (deuda documentada en `docs/plan.md`).

## Objetivos
1. En 8 semanas (al 2027-02-09), Feria Andina tiene una suite E2E con Playwright de al menos 4 escenarios (comprador confirma un pedido y el stock baja; la API responde 409 si no alcanza el stock; la cooperativa avanza un pedido de recibido a entregado; otra cooperativa recibe 404 al intentar cambiarlo) que corre en un job del CI en cada PR en menos de 5 minutos. **Evidencia:** PR mergeado con el job E2E en verde, el reporte HTML de Playwright como artefacto del workflow y una sección «Tests E2E» en el README con el comando para correrlos.

## Recursos (verificados)
| Recurso | Link | Lo propuso | Verificado |
|---|---|---|---|
| Playwright · Installation | https://playwright.dev/docs/intro | Devin (IA) | Sí (2026-12-15) |
| Playwright · Web server (`webServer` para levantar API y frontend) | https://playwright.dev/docs/test-webserver | Devin (IA) | Sí (2026-12-15) |
| Playwright · API testing (`request` para preparar datos y validar 409/404) | https://playwright.dev/docs/api-testing | Devin (IA) | Sí (2026-12-15) |
| Playwright · Best Practices (locators por rol y label, aislamiento) | https://playwright.dev/docs/best-practices | Devin (IA) | Sí (2026-12-15) |
| Playwright · Setting up CI (GitHub Actions y reporte HTML) | https://playwright.dev/docs/ci-intro | Devin (IA) | Sí (2026-12-15) |
| GitHub · actions/upload-artifact (subir el reporte como artefacto) | https://github.com/actions/upload-artifact | Devin (IA) | Sí (2026-12-15) |

- **Descartados al verificar:**
  - `https://playwright.dev/docs/test-intro`: devuelve 404; es una URL vieja, reemplazada por `/docs/intro`.
  - El workflow de ejemplo de «Setting up CI» usa `actions/checkout@v6`, `actions/setup-node@v6` y `actions/upload-artifact@v5`: son más viejas que las `@v7` que ya usa el CI del repo; tomo la estructura, no las versiones.
  - La sección «Publishing report on the web» de la misma página: requiere Azure y secretos en el repo; fuera de alcance (alcanza con el artefacto).
  - La opción `port` de `webServer`: la documentación la marca como deprecada; uso `url`.
  - Blogs, cursos y videos de terceros: no van al plan (solo documentación oficial).

## Proyecto de práctica
Suite E2E de Feria Andina en `e2e/` (dentro de la carpeta del proyecto integrador), en ramas `m10/NN-...` con un PR por semana:
- **Semana 1:** instalar `@playwright/test` (verificando versión, licencia y antigüedad, como pide `AGENTS.md`), `playwright.config.ts` con `webServer` que levanta API y frontend sobre una base temporal (`DATOS_DIR` + `db:reset`), y un test de humo que abre el login.
- **Semana 2:** login de los dos roles con usuarios de la semilla, usando `getByRole` / `getByLabel`.
- **Semana 3:** escenario comprador: elige cooperativa, agrega productos, confirma y el stock baja (validado con `request` contra `GET /productos`).
- **Semana 4:** escenarios de API con `request`: 409 por stock insuficiente y 404 para pedido de otra cooperativa.
- **Semana 5:** escenario cooperativa: avanza un pedido `recibido → preparado → entregado` y el botón desaparece al final.
- **Semana 6:** job `e2e` en `.github/workflows/ci.yml` con `npx playwright install --with-deps chromium` y el reporte HTML con `actions/upload-artifact`.
- **Semana 7:** estabilizar (`retries` solo en CI, `trace: 'on-first-retry'`, sin `waitForTimeout`) y medir que el job dure < 5 min.
- **Semana 8:** sección «Tests E2E» en el README, PR final y explicarle lo aprendido a otra persona (post en el foro o charla corta con el equipo).

## Hábitos
- **Bloques:** martes y jueves de 19:00 a 20:00 h, sin redes ni otros temas; el martes leo la sección de la doc oficial que toca, el jueves la aplico en el repo y hago commit.
- **Revisión:** cada domingo a las 18:00 h miro los commits y el PR de la semana contra el plan, y practico recordando: escribo sin mirar 3 cosas que aprendí y después las contrasto con la documentación.
- **Si me atraso:** recorto alcance secundario (el escenario de la cooperativa pasa a la lista de espera y el objetivo queda en 3 escenarios), uso el domingo de 17:00 a 18:00 h como bloque extra de recuperación una sola vez y no abro ningún tema de la lista de espera hasta volver al ritmo.

## Lista de espera
- Docker y `docker compose` para levantar Feria Andina con un comando.
- PostgreSQL real (servidor) con migraciones, en lugar de PGlite.
- Despliegue de una demo pública.
- Límite de intentos de login por IP o por usuario.
- Logs estructurados y métricas de la API.
- Tests visuales y sharding de Playwright.
