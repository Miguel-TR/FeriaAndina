import type { Pedido, Producto } from "../../src/tipos.js";
import type { AlmacenPedidos } from "../../src/servicios/pedidos.js";

export interface AlmacenFake extends AlmacenPedidos {
  readonly productos: Producto[];
  readonly pedidos: Pedido[];
}

export function crearProducto(
  datos: Pick<Producto, "id" | "stock" | "cooperativaId"> & Partial<Producto>,
): Producto {
  return {
    nombre: `Producto ${datos.id}`,
    precio: 1000,
    categoria: "Almacén",
    imagenUrl: `/images/${datos.id}.jpg`,
    ...datos,
  };
}

export function crearAlmacenFake(productos: Producto[]): AlmacenFake {
  const productosEstado = productos.map((producto) => ({ ...producto }));
  const pedidos: Pedido[] = [];
  let proximoId = 1;

  return {
    productos: productosEstado,
    pedidos,

    async obtenerProductos(productoIds) {
      return productosEstado
        .filter((producto) => productoIds.includes(producto.id))
        .map((producto) => ({ ...producto }));
    },

    async siguienteIdPedido() {
      return proximoId++;
    },

    async confirmarPedido(pedido, stockPorProducto) {
      for (const producto of productosEstado) {
        const stock = stockPorProducto.get(producto.id);
        if (stock !== undefined) {
          producto.stock = stock;
        }
      }
      pedidos.push(pedido);
    },
  };
}
