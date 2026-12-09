import type { Consultor } from "./cliente.js";

export type EstadoPedido = "recibido" | "preparado" | "entregado";

export interface ItemPedidoInput {
  productoId: number;
  cantidad: number;
}

export interface ItemPedido {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  compradorId: number;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  items: ItemPedido[];
}

interface FilaProductoPedido extends Record<string, unknown> {
  id: number;
  cooperativa_id: number;
  precio: number;
  stock: number;
  activo: boolean;
}

interface FilaPedido extends Record<string, unknown> {
  id: number;
  cooperativa_id: number;
  comprador_id: number;
  estado: EstadoPedido;
  total: number;
  creado_en: Date | string;
}

interface FilaItemPedido extends Record<string, unknown> {
  id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

interface FilaPedidoConItems extends Record<string, unknown> {
  id: number;
  cooperativa_id: number;
  comprador_id: number;
  estado: EstadoPedido;
  total: number;
  creado_en: Date | string;
  items: unknown;
}

export interface ProductoParaPedido {
  id: number;
  cooperativaId: number;
  precio: number;
  stock: number;
  activo: boolean;
}

function aIso(valor: Date | string): string {
  return valor instanceof Date ? valor.toISOString() : new Date(valor).toISOString();
}

function mapearItem(fila: FilaItemPedido): ItemPedido {
  return {
    id: fila.id,
    productoId: fila.producto_id,
    cantidad: fila.cantidad,
    precioUnitario: fila.precio_unitario,
    subtotal: fila.subtotal,
  };
}

function mapearPedido(fila: FilaPedido, items: ItemPedido[]): Pedido {
  return {
    id: fila.id,
    cooperativaId: fila.cooperativa_id,
    compradorId: fila.comprador_id,
    estado: fila.estado,
    total: fila.total,
    creadoEn: aIso(fila.creado_en),
    items,
  };
}

export async function obtenerProductosParaPedido(
  db: Consultor,
  ids: number[],
): Promise<ProductoParaPedido[]> {
  const placeholders = ids.map((_, indice) => `$${indice + 1}`).join(", ");
  const resultado = await db.query<FilaProductoPedido>(
    `SELECT id, cooperativa_id, precio, stock, activo
     FROM productos
     WHERE id IN (${placeholders})
     FOR UPDATE`,
    ids,
  );
  return resultado.rows.map((fila) => ({
    id: fila.id,
    cooperativaId: fila.cooperativa_id,
    precio: fila.precio,
    stock: fila.stock,
    activo: fila.activo,
  }));
}

export async function descontarStock(
  db: Consultor,
  productoId: number,
  cantidad: number,
): Promise<number> {
  const resultado = await db.query(
    `UPDATE productos
     SET stock = stock - $1
     WHERE id = $2 AND activo = true AND stock >= $1`,
    [cantidad, productoId],
  );
  return resultado.filasAfectadas;
}

export async function insertarPedido(
  db: Consultor,
  datos: { cooperativaId: number; compradorId: number; total: number },
): Promise<FilaPedido> {
  const resultado = await db.query<FilaPedido>(
    `INSERT INTO pedidos (cooperativa_id, comprador_id, estado, total)
     VALUES ($1, $2, 'recibido', $3)
     RETURNING id, cooperativa_id, comprador_id, estado, total, creado_en`,
    [datos.cooperativaId, datos.compradorId, datos.total],
  );
  return resultado.rows[0];
}

export async function insertarItemPedido(
  db: Consultor,
  datos: {
    pedidoId: number;
    productoId: number;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  },
): Promise<ItemPedido> {
  const resultado = await db.query<FilaItemPedido>(
    `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, producto_id, cantidad, precio_unitario, subtotal`,
    [datos.pedidoId, datos.productoId, datos.cantidad, datos.precioUnitario, datos.subtotal],
  );
  return mapearItem(resultado.rows[0]);
}

export async function listarPedidos(
  db: Consultor,
  filtro: { rol: "comprador"; compradorId: number } | { rol: "cooperativa"; cooperativaId: number },
): Promise<Pedido[]> {
  const condicion =
    filtro.rol === "comprador" ? "p.comprador_id = $1" : "p.cooperativa_id = $1";
  const valor = filtro.rol === "comprador" ? filtro.compradorId : filtro.cooperativaId;
  const resultado = await db.query<FilaPedidoConItems>(
    `SELECT p.id, p.cooperativa_id, p.comprador_id, p.estado, p.total, p.creado_en,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', i.id,
                  'producto_id', i.producto_id,
                  'cantidad', i.cantidad,
                  'precio_unitario', i.precio_unitario,
                  'subtotal', i.subtotal
                ) ORDER BY i.id
              ) FILTER (WHERE i.id IS NOT NULL),
              '[]'::json
            ) AS items
     FROM pedidos p
     LEFT JOIN items_pedido i ON i.pedido_id = p.id
     WHERE ${condicion}
     GROUP BY p.id
     ORDER BY p.creado_en DESC, p.id DESC`,
    [valor],
  );

  return resultado.rows.map((fila) => {
    const items = (fila.items as FilaItemPedido[]).map(mapearItem);
    return mapearPedido(fila, items);
  });
}

export async function obtenerEstadoPedido(
  db: Consultor,
  pedidoId: number,
  cooperativaId: number,
): Promise<EstadoPedido | null> {
  const resultado = await db.query<{ estado: EstadoPedido }>(
    "SELECT estado FROM pedidos WHERE id = $1 AND cooperativa_id = $2",
    [pedidoId, cooperativaId],
  );
  return resultado.rows[0]?.estado ?? null;
}

export async function actualizarEstadoPedido(
  db: Consultor,
  pedidoId: number,
  cooperativaId: number,
  estado: EstadoPedido,
): Promise<FilaPedido | null> {
  const resultado = await db.query<FilaPedido>(
    `UPDATE pedidos
     SET estado = $1, actualizado_en = now()
     WHERE id = $2 AND cooperativa_id = $3
     RETURNING id, cooperativa_id, comprador_id, estado, total, creado_en`,
    [estado, pedidoId, cooperativaId],
  );
  return resultado.rows[0] ?? null;
}

export async function obtenerPedidoPorId(
  db: Consultor,
  id: number,
  filtro: { rol: "comprador"; compradorId: number } | { rol: "cooperativa"; cooperativaId: number },
): Promise<Pedido | null> {
  const condicion =
    filtro.rol === "comprador"
      ? "p.id = $1 AND p.comprador_id = $2"
      : "p.id = $1 AND p.cooperativa_id = $2";
  const valor = filtro.rol === "comprador" ? filtro.compradorId : filtro.cooperativaId;
  const resultado = await db.query<FilaPedidoConItems>(
    `SELECT p.id, p.cooperativa_id, p.comprador_id, p.estado, p.total, p.creado_en,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', i.id,
                  'producto_id', i.producto_id,
                  'cantidad', i.cantidad,
                  'precio_unitario', i.precio_unitario,
                  'subtotal', i.subtotal
                ) ORDER BY i.id
              ) FILTER (WHERE i.id IS NOT NULL),
              '[]'::json
            ) AS items
     FROM pedidos p
     LEFT JOIN items_pedido i ON i.pedido_id = p.id
     WHERE ${condicion}
     GROUP BY p.id`,
    [id, valor],
  );

  const fila = resultado.rows[0];
  if (fila === undefined) {
    return null;
  }
  const items = (fila.items as FilaItemPedido[]).map(mapearItem);
  return mapearPedido(fila, items);
}
