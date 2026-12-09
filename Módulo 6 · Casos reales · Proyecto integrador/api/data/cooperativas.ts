import type { Consultor } from "./cliente.js";

export interface CooperativaResumen {
  id: number;
  nombre: string;
  localidad: string | null;
}

interface FilaCooperativa extends Record<string, unknown> {
  id: number;
  nombre: string;
  localidad: string | null;
  total: number;
}

export interface ResultadoPaginado<T> {
  items: T[];
  total: number;
}

export async function listarCooperativas(
  db: Consultor,
  opciones: { limite: number; offset: number },
): Promise<ResultadoPaginado<CooperativaResumen>> {
  const resultado = await db.query<FilaCooperativa>(
    `SELECT id, nombre, localidad, COUNT(*) OVER()::int AS total
     FROM cooperativas
     WHERE activa = true
     ORDER BY nombre ASC, id ASC
     LIMIT $1 OFFSET $2`,
    [opciones.limite, opciones.offset],
  );

  const total = resultado.rows[0]?.total ?? 0;
  const items = resultado.rows.map(({ id, nombre, localidad }) => ({
    id,
    nombre,
    localidad,
  }));

  return { items, total };
}
