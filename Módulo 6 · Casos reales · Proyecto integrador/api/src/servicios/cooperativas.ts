import type { Consultor } from "../../data/cliente.js";
import {
  listarCooperativas as listarCooperativasDb,
  type CooperativaResumen,
} from "../../data/cooperativas.js";
import { calcularTotalPaginas, TAMANO_PAGINA } from "./paginacion.js";

export interface ListadoCooperativas {
  cooperativas: CooperativaResumen[];
  pagina: number;
  total: number;
  totalPaginas: number;
}

export async function listarCooperativas(
  db: Consultor,
  pagina: number,
): Promise<ListadoCooperativas> {
  const offset = (pagina - 1) * TAMANO_PAGINA;
  const { items, total } = await listarCooperativasDb(db, {
    limite: TAMANO_PAGINA,
    offset,
  });

  return {
    cooperativas: items,
    pagina,
    total,
    totalPaginas: calcularTotalPaginas(total, TAMANO_PAGINA),
  };
}
