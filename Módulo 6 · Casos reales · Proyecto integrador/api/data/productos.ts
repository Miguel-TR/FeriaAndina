import type { Consultor } from "./cliente.js";

export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
}

interface FilaProducto extends Record<string, unknown> {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  total: number;
}

export interface ResultadoPaginado<T> {
  items: T[];
  total: number;
}

export async function listarProductosPorCooperativa(
  db: Consultor,
  opciones: { cooperativaId: number; limite: number; offset: number },
): Promise<ResultadoPaginado<ProductoCatalogo>> {
  const resultado = await db.query<FilaProducto>(
    `SELECT id, nombre, precio, stock, categoria, COUNT(*) OVER()::int AS total
     FROM productos
     WHERE activo = true AND cooperativa_id = $1
     ORDER BY nombre ASC, id ASC
     LIMIT $2 OFFSET $3`,
    [opciones.cooperativaId, opciones.limite, opciones.offset],
  );

  const total = resultado.rows[0]?.total ?? 0;
  const items = resultado.rows.map(({ id, nombre, precio, stock, categoria }) => ({
    id,
    nombre,
    precio,
    stock,
    categoria,
  }));

  return { items, total };
}
