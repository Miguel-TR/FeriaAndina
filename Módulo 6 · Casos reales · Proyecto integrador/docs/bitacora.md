# Bitácora · Proyecto integrador Feria Andina

Una entrada por historia. Cada hallazgo lleva evidencia y veredicto:
🟢 aceptar / 🟡 ajustar / 🔴 descartar.

## Herramienta usada

- Herramienta o agente: Devin CLI (modo Plan para el diagnóstico y el plan; modo Code para implementar).
- Reglas: `AGENTS.md` de esta carpeta.

## H0 · Base del proyecto (`feature/00-base-proyecto`)

### 1. Reutilizar la estructura del Módulo 3 (workspaces `api` + `frontend`)

- Decisión: 🟢 aceptar
- Por qué: ya separa rutas, servicios y datos, y trae Vitest, Supertest y Testing Library configurados. Se usó el mismo `package-lock.json` como punto de partida para no cambiar de versiones.
- Qué cambié: nombres de los paquetes, script `build` (no existía) y `dev:api` con recarga.

### 2. Manejador de errores de Express copiado del proyecto base original

- Decisión: 🟡 ajustar
- Por qué: en el Módulo 3 el manejador original tenía tres argumentos y Express no lo ejecutaba. Acá nace con cuatro, en `api/src/middleware/errores.ts`, y además responde 400 ante JSON inválido y 404 en rutas inexistentes, siempre con `{ error }`.
- Evidencia: tests "responde 500 genérico sin exponer detalles internos", "responde 400 ... si el cuerpo no es JSON válido" y "responde 404 ... en una ruta inexistente" en `api/tests/salud.test.ts`.

### 3. Store de Redux compartido entre tests

- Decisión: 🔴 descartar
- Por qué: el Módulo 3 exportaba un único `store` y los tests de componentes lo compartían, así que el estado de un test podía filtrarse al siguiente.
- Qué cambié: `frontend/src/store.ts` exporta `crearStore()`; cada test crea el suyo.

### 4. Pantalla inicial que solo renderiza un título

- Decisión: 🟡 ajustar
- Por qué: un test de solo render no prueba nada (regla de `AGENTS.md`). `App` consulta `GET /salud` con un thunk que maneja carga, éxito y error.
- Evidencia: `frontend/src/App.test.tsx` cubre API conectada, sin red, respuesta con error y respuesta con forma inesperada.

## H1 · CI con GitHub Actions (`feature/01-ci`)

### 1. Workflow de CI del manual del Módulo 5

- Decisión: 🟡 ajustar
- Por qué: el ejemplo asume que el proyecto está en la raíz del repositorio. Acá vive en la carpeta del Módulo 6, así que sin `working-directory` y `cache-dependency-path` el `npm ci` no encuentra el `package-lock.json`.
- Qué cambié: `defaults.run.working-directory` y la ruta del lock para la caché, ambas entre comillas porque el nombre de la carpeta tiene espacios, tildes y `·`.

### 2. Nombre del job y comentarios del workflow

- Decisión: 🟡 ajustar
- Por qué: la primera versión llamaba `verificar` al job y no explicaba los pasos. La consigna pide el job `test` y un comentario breve por paso.
- Qué cambié: el identificador del job pasó a `test` y cada bloque tiene su comentario. Se mantuvo `name: Lint, tests y build`, porque es el nombre del check que exige la regla de protección de `main`.

### 3. Versiones de las acciones

- Decisión: 🟢 aceptar
- Por qué: `actions/checkout@v7` y `actions/setup-node@v7` son las del manual; se comprobó contra las etiquetas publicadas en los repositorios oficiales que `v7` es la última versión mayor de las dos.
- Evidencia: `git ls-remote --tags` sobre `github.com/actions/checkout` y `github.com/actions/setup-node`.

### 4. Permisos, secretos y fallas silenciosas

- Decisión: 🟢 aceptar
- Por qué: el workflow solo necesita leer el repositorio (`permissions: contents: read`), no usa secretos y no tiene `|| true` ni `continue-on-error`: si falla lint, tests o build, el PR queda en rojo.

## Prueba de los tests

Qué rompí a propósito y qué test falló:

```text
Completar en cada historia.
```

## Lo que sumaría al AGENTS.md

1.
2.
