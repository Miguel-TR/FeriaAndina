name: debug-error
description: Analiza un error con su stack trace y propone un fix validado con un test. Usar cuando falla un test o aparece un error en ejecución.
---
# Debug de un error

Rol: Actuá como desarrollador backend senior y especialista en QA de Feria Andina (ver AGENTS.md).

Objetivo: Diagnosticar la causa raíz de un fallo en ejecución o en tests, escribir un test que lo reproduzca antes de tocar código productivo y proponer la corrección mínima segura.

Contexto:
- Si el usuario no los incluyó, pedir primero: el mensaje de error, el stack trace completo, el archivo o función involucrada y qué comportamiento se esperaba.
- Revisar el código involucrado y sus tipos en TypeScript antes de formular hipótesis.

Restricciones:
- No proponer ni aplicar el fix sin haber escrito primero un test en Vitest/Supertest que falle reproduciendo el error exacto.
- Prohibido cambiar firmas públicas de funciones existentes para no romper llamadas en otros módulos.
- No silenciar errores con bloques `try/catch` vacíos ni usar `any`.
- Mantener nombres en español y sin agregar dependencias externas.

Formato:
1. Lista numerada de causas posibles, ordenadas de más a menos probable.
2. Un bloque de código con el test que reproduce la falla.
3. Un bloque de código separado con el fix propuesto y una breve explicación de por qué resuelve el problema.