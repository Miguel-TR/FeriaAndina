export const TAMANO_PAGINA = 12;

export function leerPagina(valor: unknown): number | null {
  if (valor === undefined) {
    return 1;
  }
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }
  const pagina = Number(valor);
  return Number.isSafeInteger(pagina) && pagina > 0 ? pagina : null;
}

export function leerIdPositivo(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function calcularTotalPaginas(total: number, tamano: number): number {
  return Math.max(1, Math.ceil(total / tamano));
}
