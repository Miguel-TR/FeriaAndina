import { readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { CatalogoData } from "./cliente.js";
import type { AlmacenPedidos } from "../servicios/pedidos.js";

const rutaDatosPorDefecto = fileURLToPath(
  new URL("../../data/catalogo.json", import.meta.url),
);

async function cargarDatos(ruta: string): Promise<CatalogoData> {
  const contenido = await readFile(ruta, "utf8");
  return JSON.parse(contenido) as CatalogoData;
}

export function crearAlmacenPedidosArchivo(
  ruta: string = rutaDatosPorDefecto,
): AlmacenPedidos {
  const rutaTemporal = `${ruta}.tmp`;

  return {
    async obtenerProductos(productoIds) {
      const datos = await cargarDatos(ruta);
      return datos.productos.filter((producto) =>
        productoIds.includes(producto.id),
      );
    },

    async siguienteIdPedido() {
      const datos = await cargarDatos(ruta);
      return datos.pedidos.reduce(
        (maximo, pedido) => Math.max(maximo, pedido.id),
        0,
      ) + 1;
    },

    async confirmarPedido(pedido, stockPorProducto) {
      const datos = await cargarDatos(ruta);
      datos.productos = datos.productos.map((producto) => {
        const stock = stockPorProducto.get(producto.id);
        return stock === undefined ? producto : { ...producto, stock };
      });
      datos.pedidos.push(pedido);
      await writeFile(rutaTemporal, JSON.stringify(datos, null, 2), "utf8");
      await rename(rutaTemporal, ruta);
    },
  };
}
