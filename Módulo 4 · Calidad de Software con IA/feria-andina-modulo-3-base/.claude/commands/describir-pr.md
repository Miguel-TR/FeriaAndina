---
description: Redacta la descripción de un pull request de Feria Andina con el formato del equipo
argument-hint: [contexto, rama o resumen del cambio]
---

Redactá la descripción de un pull request para el cambio actual.

Antes de escribir, revisá la evidencia real del repositorio:

1. `git diff main...HEAD` como fuente principal del cambio, más `git status` y
   `git log --oneline main..HEAD` para contexto.
2. Los archivos tocados y sus tests.
3. El `AGENTS.md` del proyecto involucrado (reglas, stack y comandos).

Devolvé **solo** Markdown con estas cuatro secciones, en este orden:

## Qué cambia

- Lista de cambios concretos, agrupados por API, frontend, tests, docs y CI.
- Nombres de archivos y rutas reales cuando ayuden a ubicar el cambio.

## Por qué

- El problema o necesidad que motiva el cambio.
- La decisión técnica tomada y la alternativa descartada, si la hubo.
- Enlace al issue o a la consigna, si existe.

## Cómo probarlo

- Comandos exactos y en orden. Por defecto: `npm run check` (lint + tests) desde la
  carpeta del proyecto correspondiente.
- Pasos manuales para verificar el comportamiento (endpoint con `curl`, pantalla en
  el navegador, datos de ejemplo), incluyendo el resultado esperado.

## Riesgos

- Impacto en compatibilidad del contrato, datos o migraciones.
- Zonas sin cobertura de tests o revisadas solo a mano.
- Qué habría que vigilar después del merge y cómo revertir si falla.

Reglas:

- No inventes motivaciones ni resultados de pruebas: si no hay evidencia, decilo.
- No incluyas secretos, tokens ni datos personales.
- Si falta información para una sección, marcá el hueco con `TODO:` y explicá qué falta.
