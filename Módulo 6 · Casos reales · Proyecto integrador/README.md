# Feria Andina · Proyecto integrador

MVP de Feria Andina: cooperativas que publican productos y compradores que arman pedidos.
El alcance y las historias están en `docs/plan.md`.

## Requisitos

- Node 24 y npm.

## Preparar el proyecto

```bash
npm install
```

## Comandos

```bash
npm run dev     # API en http://localhost:3001 y frontend en http://localhost:5173
npm test        # tests de la API y del frontend
npm run lint    # chequeo de tipos de ambos proyectos
npm run build   # compila la API (api/dist) y el frontend (frontend/dist)
```

El puerto de la API se puede cambiar con la variable de entorno `PORT` (ver `.env.example`).

## Integración continua

Cada PR hacia `main` corre `npm ci`, `npm run lint`, `npm test` y `npm run build` con
GitHub Actions. El workflow está en `.github/workflows/ci.yml`, en la raíz del repositorio.

## Estructura

```text
api/        API en Express (rutas, servicios y datos)
frontend/   Aplicación React con Redux Toolkit
docs/       Plan, contrato OpenAPI, bitácora e impacto
```

## Documentación

- `docs/plan.md`: historias del MVP y su estado.
- `docs/openapi.yaml`: contrato de la API.
- `docs/bitacora.md`: decisiones de revisión por historia.
- `docs/impacto.md`: qué aportó la IA y qué se corrigió.
