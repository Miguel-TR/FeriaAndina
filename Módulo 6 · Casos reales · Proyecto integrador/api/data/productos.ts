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

export interface ProductoPropio extends ProductoCatalogo {
  activo: boolean;
}

export interface DatosProducto {
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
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

export async function listarPorCooperativa(
  db: Consultor,
  cooperativaId: number,
): Promise<ProductoPropio[]> {
  const resultado = await db.query<ProductoPropio>(
    `SELECT id, nombre, precio, stock, categoria, activo
     FROM productos
     WHERE cooperativa_id = $1 AND activo = true
     ORDER BY nombre ASC, id ASC`,
    [cooperativaId],
  );
  return resultado.rows;
}

export async function insertarProducto(
  db: Consultor,
  cooperativaId: number,
  datos: DatosProducto,
): Promise<ProductoPropio> {
  const resultado = await db.query<ProductoPropio>(
    `INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nombre, precio, stock, categoria, activo`,
    [cooperativaId, datos.nombre, datos.categoria, datos.precio, datos.stock],
  );
  return resultado.rows[0];
}

export async function actualizarProducto(
  db: Consultor,
  opciones: { id: number; cooperativaId: number; datos: DatosProducto },
): Promise<ProductoPropio | null> {
  const { id, cooperativaId, datos } = opciones;
  const resultado = await db.query<ProductoPropio>(
    `UPDATE productos
     SET nombre = $3, categoria = $4, precio = $5, stock = $6, actualizado_en = now()
     WHERE id = $1 AND cooperativa_id = $2 AND activo = true
     RETURNING id, nombre, precio, stock, categoria, activo`,
    [id, cooperativaId, datos.nombre, datos.categoria, datos.precio, datos.stock],
  );

  if (resultado.filasAfectadas === 0) {
    return null;
  }
  return resultado.rows[0];
}

export async function darDeBajaProducto(
  db: Consultor,
  opciones: { id: number; cooperativaId: number },
): Promise<boolean> {
  const resultado = await db.query(
    `UPDATE productos
     SET activo = false, actualizado_en = now()
     WHERE id = $1 AND cooperativa_id = $2 AND activo = true`,
    [opciones.id, opciones.cooperativaId],
  );
  return resultado.filasAfectadas > 0;
}
