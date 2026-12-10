export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  cooperativaId: number;
  imagenUrl: string;
}

export type ProductoCatalogo = Pick<
  Producto,
  "id" | "nombre" | "precio" | "stock" | "categoria"
>;

export interface Cooperativa {
  id: number;
  nombre: string;
}

export interface Cliente {
  id: number;
  nombre: string;
  email: string;
  cooperativaId: number;
}

export interface ErrorHttp extends Error {
  status: number;
}

export type EstadoPedido = "pendiente" | "preparado" | "entregado" | "cancelado";

export interface ItemPedido {
  id: number;
  pedidoId: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  estado: EstadoPedido;
  clienteNombre: string;
  clienteContacto: string;
  total: number;
  creadoEn: string;
  actualizadoEn: string;
  items: ItemPedido[];
}

export type PedidoResumen = Omit<Pedido, "items">;
