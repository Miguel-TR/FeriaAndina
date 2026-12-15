/**
 * Convierte un query param a entero positivo.
 *
 * Acepta solo una cadena de dígitos sin ceros a la izquierda que quepa en un
 * entero seguro. Devuelve `null` cuando el valor no cumple la regla.
 *
 * @example
 * parsearEnteroPositivo("10"); // 10
 * parsearEnteroPositivo("1e1"); // null
 */
export function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }

  const numero = Number(valor);
  return Number.isSafeInteger(numero) ? numero : null;
}

/** Valida un entero positivo recibido en un cuerpo JSON (ya numérico). */
export function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}
