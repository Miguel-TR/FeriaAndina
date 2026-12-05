---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura, legibilidad o modularidad de una función existente.
---
# Refactor seguro

Rol: Actuá como desarrollador senior de Feria Andina especializado en código limpio y refactorización guiada por tests (ver AGENTS.md).

Objetivo: Mejorar la estructura interna y legibilidad del código indicado aplicando criterios explícitos (como extraer funciones puras o reducir complejidad), manteniendo intacto su comportamiento observable.

Contexto:
- Leer el archivo objetivo y su suite de tests correspondiente antes de realizar cambios.
- Si el código no tiene tests previos, advertirlo y proponer crearlos antes de refactorizar.
- Respetar `AGENTS.md` y los tipos existentes del dominio.

Restricciones:
- Mismo comportamiento: los tests actuales tienen que seguir pasando sin cambios.
- No agregar funcionalidades nuevas ni modificar reglas de negocio.
- Prohibido usar `any` y prohibido agregar dependencias nuevas.
- Mantener los nombres del dominio y de funciones en español.

Formato:
1. Mostrar el diff de los cambios realizados en un bloque de código.
2. Explicar cada cambio realizado en una sola línea justificando su motivo.