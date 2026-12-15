import type { ItemPedido, Pedido, Producto } from "../tipos.js";

export interface ItemSolicitado {
  productoId: number;
  cantidad: number;
}

export interface DatosPedido {
  cooperativaId: number;
  clienteNombre: string;
  clienteContacto: string;
  items: ItemSolicitado[];
}

export interface AlmacenPedidos {
  obtenerProductos(productoIds: number[]): Promise<Producto[]>;
  siguienteIdPedido(): Promise<number>;
  confirmarPedido(
    pedido: Pedido,
    stockPorProducto: Map<number, number>,
  ): Promise<void>;
}

export interface OpcionesServicioPedidos {
  ahora?: () => Date;
}

export interface ServicioPedidos {
  crearPedido(datos: DatosPedido): Promise<Pedido>;
}

export class StockInsuficienteError extends Error {
  readonly productoId: number;

  constructor(productoId: number) {
    super("Stock insuficiente para el producto solicitado");
    this.name = "StockInsuficienteError";
    this.productoId = productoId;
  }
}

export class ProductoDeOtraCooperativaError extends Error {
  readonly productoId: number;

  constructor(productoId: number) {
    super("El producto no pertenece a la cooperativa del pedido");
    this.name = "ProductoDeOtraCooperativaError";
    this.productoId = productoId;
  }
}

export class ProductoNoEncontradoError extends Error {
  readonly productoId: number;

  constructor(productoId: number) {
    super("Producto no encontrado");
    this.name = "ProductoNoEncontradoError";
    this.productoId = productoId;
  }
}

export function crearServicioPedidos(
  almacen: AlmacenPedidos,
  opciones: OpcionesServicioPedidos = {},
): ServicioPedidos {
  const ahora = opciones.ahora ?? (() => new Date());
  let cola: Promise<void> = Promise.resolve();

  function enExclusiva<T>(tarea: () => Promise<T>): Promise<T> {
    const resultado = cola.then(tarea, tarea);
    cola = resultado.then(
      () => undefined,
      () => undefined,
    );
    return resultado;
  }

  return {
    crearPedido(datos) {
      return enExclusiva(async () => {
        const productos = await almacen.obtenerProductos(
          datos.items.map((item) => item.productoId),
        );
        const productoPorId = new Map(
          productos.map((producto) => [producto.id, producto]),
        );

        const stockPorProducto = new Map<number, number>();
        const lineas: { producto: Producto; cantidad: number }[] = [];
        let total = 0;

        for (const item of datos.items) {
          const producto = productoPorId.get(item.productoId);
          if (producto === undefined) {
            throw new ProductoNoEncontradoError(item.productoId);
          }
          if (producto.cooperativaId !== datos.cooperativaId) {
            throw new ProductoDeOtraCooperativaError(item.productoId);
          }
          if (item.cantidad > producto.stock) {
            throw new StockInsuficienteError(item.productoId);
          }

          stockPorProducto.set(producto.id, producto.stock - item.cantidad);
          lineas.push({ producto, cantidad: item.cantidad });
          total += producto.precio * item.cantidad;
        }

        const id = await almacen.siguienteIdPedido();
        const fecha = ahora().toISOString();
        const items: ItemPedido[] = lineas.map(
          ({ producto, cantidad }, indice) => ({
            id: id * 1000 + indice + 1,
            pedidoId: id,
            productoId: producto.id,
            nombreProducto: producto.nombre,
            cantidad,
            precioUnitario: producto.precio,
            subtotal: producto.precio * cantidad,
          }),
        );

        const pedido: Pedido = {
          id,
          cooperativaId: datos.cooperativaId,
          estado: "pendiente",
          clienteNombre: datos.clienteNombre,
          clienteContacto: datos.clienteContacto,
          total,
          creadoEn: fecha,
          actualizadoEn: fecha,
          items,
        };

        await almacen.confirmarPedido(pedido, stockPorProducto);
        return pedido;
      });
    },
  };
}
