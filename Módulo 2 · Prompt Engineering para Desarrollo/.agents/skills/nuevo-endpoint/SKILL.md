---
name: nuevo-endpoint
description: Crea un endpoint REST en Express siguiendo el contrato de docs/ y el estilo de la API de Feria Andina. Usar al implementar rutas nuevas.
---
# Crear nuevo endpoint REST

Rol: Actuá como desarrollador backend senior en Node.js, Express y TypeScript para Feria Andina (ver AGENTS.md).

Objetivo: Implementar el endpoint solicitado cumpliendo estrictamente el contrato definido en `docs/api-pedidos.md` y respetando la arquitectura en capas del proyecto (rutas, controladores, servicios y validaciones).

Contexto:
- Revisar `AGENTS.md` para convenciones generales y `docs/api-pedidos.md` para método, ruta, body esperado, respuestas y códigos HTTP.
- Usar los tipos definidos en `api/src/types/` sin duplicar interfaces.
- Imitar exactamente el formato de manejo de errores y respuestas de estos ejemplos del proyecto:

```typescript
// Ejemplo 1: Validación de entrada (400)
if (!req.body.items || req.body.items.length === 0) {
  return res.status(400).json({ error: 'El pedido no tiene productos' });
}

// Ejemplo 2: Conflicto de negocio / stock (409)
if (producto.stock < item.cantidad) {
  return res.status(409).json({ error: 'Stock insuficiente para el producto solicitado' });
}