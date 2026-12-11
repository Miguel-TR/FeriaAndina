import { describe, expect, it } from "vitest";
import {
  crearServicioPedidos,
  ProductoDeOtraCooperativaError,
  StockInsuficienteError,
} from "../src/servicios/pedidos.js";
import { crearAlmacenFake, crearProducto } from "./ayudas/almacenFake.js";

const fechaFija = new Date("2026-12-10T12:00:00.000Z");

const datosPedido = {
  cooperativaId: 10,
  clienteNombre: "Rosa Mamani",
  clienteContacto: "388-5551234",
};

function preparar(productos: Parameters<typeof crearAlmacenFake>[0]) {
  const almacen = crearAlmacenFake(productos);
  const servicio = crearServicioPedidos(almacen, { ahora: () => fechaFija });
  return { almacen, servicio };
}

describe("servicio de pedidos: cálculo del pedido", () => {
  it("arma los ítems con precios de la base y calcula el total", async () => {
    const { servicio } = preparar([
      crearProducto({ id: 1, stock: 8, cooperativaId: 10, precio: 1200 }),
      crearProducto({ id: 2, stock: 10, cooperativaId: 10, precio: 850 }),
    ]);

    const pedido = await servicio.crearPedido({
      ...datosPedido,
      items: [
        { productoId: 1, cantidad: 2 },
        { productoId: 2, cantidad: 3 },
      ],
    });

    expect(pedido.estado).toBe("pendiente");
    expect(pedido.creadoEn).toBe(fechaFija.toISOString());
    expect(pedido.total).toBe(2 * 1200 + 3 * 850);
    expect(pedido.items).toHaveLength(2);
    expect(pedido.items[0]).toMatchObject({
      productoId: 1,
      cantidad: 2,
      precioUnitario: 1200,
      subtotal: 2400,
    });
    expect(pedido.items[1]).toMatchObject({
      productoId: 2,
      cantidad: 3,
      precioUnitario: 850,
      subtotal: 2550,
    });
  });
});

describe("caso borde #1: límite exacto del stock", () => {
  it("acepta cantidad igual al stock y lo deja en cero", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 2, cooperativaId: 10 }),
    ]);

    const pedido = await servicio.crearPedido({
      ...datosPedido,
      items: [{ productoId: 1, cantidad: 2 }],
    });

    expect(pedido.items[0].cantidad).toBe(2);
    expect(almacen.productos[0].stock).toBe(0);
    expect(almacen.pedidos).toHaveLength(1);
  });

  it("rechaza cantidad stock + 1 sin descontar ni crear el pedido", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 2, cooperativaId: 10 }),
    ]);

    await expect(
      servicio.crearPedido({
        ...datosPedido,
        items: [{ productoId: 1, cantidad: 3 }],
      }),
    ).rejects.toBeInstanceOf(StockInsuficienteError);

    expect(almacen.productos[0].stock).toBe(2);
    expect(almacen.pedidos).toHaveLength(0);
  });
});

describe("caso borde #2: stock en cero", () => {
  it("rechaza cualquier cantidad cuando no hay unidades", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 0, cooperativaId: 10 }),
    ]);

    await expect(
      servicio.crearPedido({
        ...datosPedido,
        items: [{ productoId: 1, cantidad: 1 }],
      }),
    ).rejects.toMatchObject({
      name: "StockInsuficienteError",
      productoId: 1,
    });

    expect(almacen.productos[0].stock).toBe(0);
    expect(almacen.pedidos).toHaveLength(0);
  });
});

describe("caso borde #3: atomicidad multi-ítem", () => {
  it("no descuenta el ítem válido si otro no tiene stock", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 5, cooperativaId: 10 }),
      crearProducto({ id: 2, stock: 1, cooperativaId: 10 }),
    ]);

    await expect(
      servicio.crearPedido({
        ...datosPedido,
        items: [
          { productoId: 1, cantidad: 2 },
          { productoId: 2, cantidad: 2 },
        ],
      }),
    ).rejects.toBeInstanceOf(StockInsuficienteError);

    const productoValido = almacen.productos.find(
      (producto) => producto.id === 1,
    );
    expect(productoValido?.stock).toBe(5);
    expect(almacen.productos[1].stock).toBe(1);
    expect(almacen.pedidos).toHaveLength(0);
  });
});

describe("caso borde #4: concurrencia por la última unidad", () => {
  it("con stock 1, uno de dos pedidos simultáneos gana y el otro es rechazado", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 1, cooperativaId: 10 }),
    ]);

    const resultados = await Promise.allSettled([
      servicio.crearPedido({
        ...datosPedido,
        clienteNombre: "Cliente A",
        items: [{ productoId: 1, cantidad: 1 }],
      }),
      servicio.crearPedido({
        ...datosPedido,
        clienteNombre: "Cliente B",
        items: [{ productoId: 1, cantidad: 1 }],
      }),
    ]);

    const exitosos = resultados.filter(
      (resultado) => resultado.status === "fulfilled",
    );
    const rechazados = resultados.filter(
      (resultado) => resultado.status === "rejected",
    );

    expect(exitosos).toHaveLength(1);
    expect(rechazados).toHaveLength(1);
    const rechazado = rechazados[0];
    if (rechazado.status === "rejected") {
      expect(rechazado.reason).toBeInstanceOf(StockInsuficienteError);
    }
    expect(almacen.productos[0].stock).toBe(0);
    expect(almacen.pedidos).toHaveLength(1);
  });
});

describe("caso borde #5: producto de otra cooperativa", () => {
  it("rechaza un producto que no pertenece a la cooperativa del pedido", async () => {
    const { almacen, servicio } = preparar([
      crearProducto({ id: 1, stock: 8, cooperativaId: 20 }),
    ]);

    await expect(
      servicio.crearPedido({
        ...datosPedido,
        items: [{ productoId: 1, cantidad: 1 }],
      }),
    ).rejects.toBeInstanceOf(ProductoDeOtraCooperativaError);

    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });
});
