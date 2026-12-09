import { ErrorDeDominio } from "../dominio/errores.js";
import type { ClienteDb, Consultor } from "../../data/cliente.js";
import {
  actualizarEstadoPedido,
  descontarStock,
  insertarItemPedido,
  insertarPedido,
  listarPedidos as listarPedidosDb,
  obtenerPedidoPorId as obtenerPedidoPorIdDb,
  obtenerProductosParaPedido,
  type EstadoPedido,
  type ItemPedido,
  type ItemPedidoInput,
  type Pedido,
} from "../../data/pedidos.js";
import type { UsuarioAutenticado } from "../tipos.js";

export interface ItemPedidoCalculado {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export function calcularSubtotal(cantidad: number, precioUnitario: number): number {
  return cantidad * precioUnitario;
}

export function calcularTotal(items: readonly ItemPedidoCalculado[]): number {
  return items.reduce((acumulado, item) => acumulado + item.subtotal, 0);
}

function armarItems(
  solicitados: readonly ItemPedidoInput[],
  productos: Awaited<ReturnType<typeof obtenerProductosParaPedido>>,
): { cooperativaId: number; items: ItemPedidoCalculado[] } {
  const productosPorId = new Map(productos.map((producto) => [producto.id, producto]));

  if (productosPorId.size !== solicitados.length) {
    throw new ErrorDeDominio("Producto no disponible", 409);
  }

  const cooperativaId = productos[0]?.cooperativaId;
  if (cooperativaId === undefined) {
    throw new ErrorDeDominio("Producto no disponible", 409);
  }

  const items: ItemPedidoCalculado[] = [];
  for (const solicitado of solicitados) {
    const producto = productosPorId.get(solicitado.productoId);
    if (producto === undefined || !producto.activo) {
      throw new ErrorDeDominio("Producto no disponible", 409);
    }
    if (producto.cooperativaId !== cooperativaId) {
      throw new ErrorDeDominio("El pedido debe ser de una sola cooperativa", 409);
    }
    if (producto.stock < solicitado.cantidad) {
      throw new ErrorDeDominio("Stock insuficiente", 409);
    }
    items.push({
      productoId: solicitado.productoId,
      cantidad: solicitado.cantidad,
      precioUnitario: producto.precio,
      subtotal: calcularSubtotal(solicitado.cantidad, producto.precio),
    });
  }

  return { cooperativaId, items };
}

async function crearPedidoEnTx(
  tx: Consultor,
  compradorId: number,
  itemsSolicitados: readonly ItemPedidoInput[],
): Promise<Pedido> {
  const ids = itemsSolicitados.map((item) => item.productoId);
  const productos = await obtenerProductosParaPedido(tx, ids);
  const { cooperativaId, items } = armarItems(itemsSolicitados, productos);
  const total = calcularTotal(items);

  for (const item of items) {
    const afectados = await descontarStock(tx, item.productoId, item.cantidad);
    if (afectados !== 1) {
      throw new ErrorDeDominio("Stock insuficiente", 409);
    }
  }

  const pedido = await insertarPedido(tx, { cooperativaId, compradorId, total });
  const itemsInsertados: ItemPedido[] = [];
  for (const item of items) {
    itemsInsertados.push(
      await insertarItemPedido(tx, {
        pedidoId: pedido.id,
        productoId: item.productoId,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario,
        subtotal: item.subtotal,
      }),
    );
  }

  return {
    id: pedido.id,
    cooperativaId: pedido.cooperativa_id,
    compradorId: pedido.comprador_id,
    estado: pedido.estado,
    total: pedido.total,
    creadoEn: pedido.creado_en instanceof Date ? pedido.creado_en.toISOString() : new Date(pedido.creado_en).toISOString(),
    items: itemsInsertados,
  };
}

export function crearPedido(
  db: ClienteDb,
  compradorId: number,
  items: readonly ItemPedidoInput[],
): Promise<Pedido> {
  return db.transaccion((tx) => crearPedidoEnTx(tx, compradorId, items));
}

export async function listarPedidos(
  db: Consultor,
  usuario: UsuarioAutenticado,
): Promise<Pedido[]> {
  if (usuario.rol === "comprador") {
    return listarPedidosDb(db, { rol: "comprador", compradorId: usuario.id });
  }
  if (usuario.cooperativaId === null) {
    return [];
  }
  return listarPedidosDb(db, { rol: "cooperativa", cooperativaId: usuario.cooperativaId });
}

const TRANSICIONES_ESTADO: Record<EstadoPedido, readonly EstadoPedido[]> = {
  recibido: ["preparado"],
  preparado: ["entregado"],
  entregado: [],
};

export function esTransicionValida(actual: EstadoPedido, siguiente: EstadoPedido): boolean {
  return TRANSICIONES_ESTADO[actual].includes(siguiente);
}

export async function cambiarEstadoPedido(
  db: Consultor,
  pedidoId: number,
  cooperativaId: number,
  nuevoEstado: EstadoPedido,
): Promise<Pedido> {
  const pedido = await obtenerPedidoPorIdDb(db, pedidoId, {
    rol: "cooperativa",
    cooperativaId,
  });

  if (pedido === null) {
    throw new ErrorDeDominio("Pedido no encontrado", 404);
  }
  if (!esTransicionValida(pedido.estado, nuevoEstado)) {
    throw new ErrorDeDominio("Transición de estado no válida", 409);
  }

  const actualizado = await actualizarEstadoPedido(db, pedidoId, cooperativaId, nuevoEstado);
  if (actualizado === null) {
    throw new ErrorDeDominio("Pedido no encontrado", 404);
  }

  const completo = await obtenerPedidoPorIdDb(db, pedidoId, {
    rol: "cooperativa",
    cooperativaId,
  });
  return completo ?? pedido;
}

export async function obtenerPedido(
  db: Consultor,
  usuario: UsuarioAutenticado,
  pedidoId: number,
): Promise<Pedido> {
  const pedido =
    usuario.rol === "comprador"
      ? await obtenerPedidoPorIdDb(db, pedidoId, { rol: "comprador", compradorId: usuario.id })
      : usuario.cooperativaId === null
        ? null
        : await obtenerPedidoPorIdDb(db, pedidoId, {
            rol: "cooperativa",
            cooperativaId: usuario.cooperativaId,
          });

  if (pedido === null) {
    throw new ErrorDeDominio("Pedido no encontrado", 404);
  }
  return pedido;
}
