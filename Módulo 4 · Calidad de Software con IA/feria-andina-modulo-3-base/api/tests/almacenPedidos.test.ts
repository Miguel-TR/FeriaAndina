import { mkdtemp, readFile, rm, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { crearAlmacenPedidosArchivo } from "../src/db/almacenPedidos.js";
import type { Pedido } from "../src/tipos.js";

const rutaCatalogo = fileURLToPath(
  new URL("../data/catalogo.json", import.meta.url),
);

const pedido: Pedido = {
  id: 1,
  cooperativaId: 10,
  estado: "pendiente",
  clienteNombre: "Rosa Mamani",
  clienteContacto: "388-5551234",
  total: 1200,
  creadoEn: "2026-12-10T12:00:00.000Z",
  actualizadoEn: "2026-12-10T12:00:00.000Z",
  items: [
    {
      id: 1001,
      pedidoId: 1,
      productoId: 1,
      nombreProducto: "Miel de monte",
      cantidad: 1,
      precioUnitario: 1200,
      subtotal: 1200,
    },
  ],
};

describe("almacén de pedidos en archivo", () => {
  let directorio: string;
  let rutaPrueba: string;

  beforeEach(async () => {
    directorio = await mkdtemp(join(tmpdir(), "feria-andina-"));
    rutaPrueba = join(directorio, "catalogo.json");
    await copyFile(rutaCatalogo, rutaPrueba);
  });

  afterEach(async () => {
    await rm(directorio, { recursive: true, force: true });
  });

  it("devuelve solo los productos pedidos", async () => {
    const almacen = crearAlmacenPedidosArchivo(rutaPrueba);

    const productos = await almacen.obtenerProductos([1, 9]);

    expect(productos.map((producto) => producto.id)).toEqual([1, 9]);
  });

  it("calcula el próximo id a partir de los pedidos existentes", async () => {
    const almacen = crearAlmacenPedidosArchivo(rutaPrueba);

    expect(await almacen.siguienteIdPedido()).toBe(1);

    await almacen.confirmarPedido(pedido, new Map());

    expect(await almacen.siguienteIdPedido()).toBe(2);
  });

  it("persiste stock y pedido y conserva el resto del catálogo", async () => {
    const almacen = crearAlmacenPedidosArchivo(rutaPrueba);

    await almacen.confirmarPedido(pedido, new Map([[1, 7]]));

    const datos = JSON.parse(await readFile(rutaPrueba, "utf8")) as {
      cooperativas: unknown[];
      clientes: unknown[];
      productos: { id: number; stock: number }[];
      pedidos: Pedido[];
    };

    expect(datos.productos.find((producto) => producto.id === 1)?.stock).toBe(7);
    expect(datos.productos.find((producto) => producto.id === 2)?.stock).toBe(10);
    expect(datos.pedidos).toHaveLength(1);
    expect(datos.pedidos[0].id).toBe(1);
    expect(datos.cooperativas).toHaveLength(4);
    expect(datos.clientes).toHaveLength(8);
  });
});
