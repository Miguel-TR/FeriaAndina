import type { Consultor } from "../../data/cliente.js";
import {
  listarProductosPorCooperativa,
  type ProductoCatalogo,
} from "../../data/productos.js";
import { calcularTotalPaginas, TAMANO_PAGINA } from "./paginacion.js";

export interface ListadoProductos {
  productos: ProductoCatalogo[];
  pagina: number;
  total: number;
  totalPaginas: number;
}

export async function listarProductos(
  db: Consultor,
  opciones: { cooperativaId: number; pagina: number },
): Promise<ListadoProductos> {
  const offset = (opciones.pagina - 1) * TAMANO_PAGINA;
  const { items, total } = await listarProductosPorCooperativa(db, {
    cooperativaId: opciones.cooperativaId,
    limite: TAMANO_PAGINA,
    offset,
  });

  return {
    productos: items,
    pagina: opciones.pagina,
    total,
    totalPaginas: calcularTotalPaginas(total, TAMANO_PAGINA),
  };
}
