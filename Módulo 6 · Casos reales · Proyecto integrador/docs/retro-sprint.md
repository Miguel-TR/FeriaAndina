# Retro · Sprint del proyecto integrador

Fecha: 2026-12-15 · Formato: Empezar · Dejar · Seguir

## Empezar
- Asignar una persona revisora al abrir cada Pull Request: en los 24 PRs del repo (al 2026-12-15) no hay ninguna revisión formal registrada en GitHub.
- Abrir un issue por historia o bug y vincularlo con `Closes #N`: hoy solo el PR #23 cierra un issue (#22).
- Mantener los PRs acotados a un solo propósito (idealmente < 300 líneas, sin contar lockfiles): 15 de los 21 PRs mergeados superaron ese tamaño.
- Escribir el test que reproduce un bug antes del fix, como en el PR #23 (tests en rojo → verde).

## Dejar
- Dejar `docs/plan.md` desactualizado al mergear (H14 sigue "En revisión" aunque el PR #18 está mergeado).
- Mergear fixes sin test que reproduzca el bug (PR #19 solo toca `ConfirmarPedido.tsx`).
- Trabajar historias que tocan los mismos archivos en ramas paralelas sin integrarlas seguido (H6/H8: conflictos en `app.ts`, `openapi.yaml`, `bitacora.md` y `plan.md`).
- Editar documentación con herramientas que cambian la codificación (mojibake en `plan.md`, `impacto.md` y `bitacora.md`).
- Mantener ramas largas con miles de líneas abiertas como PR (PR #20).

## Seguir
- 1 historia = 1 rama = 1 PR con Conventional Commits, dividiendo por funcionalidades verticales (login, catálogo, carrito, pedidos, panel).
- CI con lint, tests y build en cada PR, y la misma verificación local antes de pedir revisión.
- Tests de integración y de componentes que atrapan bugs reales antes del merge (H9, H2).
- Usar las plantillas de issue y PR para que cualquiera pueda reproducir y probar sin reuniones extra.
- Validar con el recorrido real de compradores y cooperativas (usuarios y productos de la semilla).

## Acuerdos de acción
| Acuerdo | Responsable | Se revisa |
|---|---|---|
| Asignar revisor al abrir el PR y completar la revisión en un plazo máximo de 24 horas hábiles; se mide con la cantidad de PRs con al menos una revisión aprobada. | Quien abre el PR / Equipo Dev | Próxima retro (Clase 7) |
| Limitar cada PR a un único objetivo (< 300 líneas sin lockfile cuando sea posible), vinculado a su issue con `Closes #N` y con pasos claros en «Cómo probarlo». | Todo el equipo | Próxima retro (Clase 7) |
| Todo bug detectado suma un test automatizado que lo reproduce (en rojo) antes de mergear el fix. | Quien resuelve el issue | Próxima retro (Clase 7) |
