import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { crearAutenticacionPorTokens } from "../src/auth.js";
import { crearServicioPedidos } from "../src/servicios/pedidos.js";
import { crearAlmacenFake, crearProducto } from "./ayudas/almacenFake.js";

const fechaFija = new Date("2026-12-10T12:00:00.000Z");
const TOKEN_COOP_10 = "token-cooperativa-10";
const TOKEN_COOP_20 = "token-cooperativa-20";

const autenticacion = crearAutenticacionPorTokens(
  new Map([
    [TOKEN_COOP_10, 10],
    [TOKEN_COOP_20, 20],
  ]),
);

const pedidoValido = {
  cooperativaId: 10,
  clienteNombre: "Rosa Mamani",
  clienteContacto: "388-5551234",
  items: [{ productoId: 1, cantidad: 2 }],
};

function appDePrueba(productos: Parameters<typeof crearAlmacenFake>[0]) {
  const almacen = crearAlmacenFake(productos);
  const servicio = crearServicioPedidos(almacen, { ahora: () => fechaFija });
  return {
    app: crearApp({ servicioPedidos: servicio, autenticacion }),
    almacen,
  };
}

describe("POST /pedidos (integración)", () => {
  it("crea el pedido y descuenta el stock (201)", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({
        id: 1,
        stock: 8,
        cooperativaId: 10,
        nombre: "Miel de monte",
        precio: 1200,
      }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send(pedidoValido);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 1,
      cooperativaId: 10,
      estado: "pendiente",
      clienteNombre: "Rosa Mamani",
      clienteContacto: "388-5551234",
      total: 2400,
      creadoEn: fechaFija.toISOString(),
      actualizadoEn: fechaFija.toISOString(),
    });
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      productoId: 1,
      nombreProducto: "Miel de monte",
      cantidad: 2,
      precioUnitario: 1200,
      subtotal: 2400,
    });
    expect(almacen.productos[0].stock).toBe(6);
    expect(almacen.pedidos).toHaveLength(1);
  });

  it("rechaza un payload inválido (400) sin tocar el almacén", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 8, cooperativaId: 10 }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ ...pedidoValido, items: [] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "El pedido no tiene productos" });
    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it("rechaza un pedido sin stock suficiente (409) sin crear nada", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 1, cooperativaId: 10 }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send(pedidoValido);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: "Stock insuficiente para el producto solicitado",
    });
    expect(almacen.productos[0].stock).toBe(1);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it("rechaza un producto de otra cooperativa (409) sin crear nada", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 8, cooperativaId: 20 }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send(pedidoValido);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: "El producto no pertenece a la cooperativa del pedido",
    });
    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it("rechaza crear un pedido sin credenciales (401) y no toca el stock", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 8, cooperativaId: 10 }),
    ]);

    const response = await request(app).post("/pedidos").send(pedidoValido);

    expect(response.status).toBe(401);
    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it("rechaza operar con otra cooperativa (403) y no toca el stock", async () => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 8, cooperativaId: 10 }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_20}`)
      .send(pedidoValido);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: "No autorizado para operar con otra cooperativa",
    });
    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });

  it.each([
    ["token desconocido", "Bearer token-desconocido"],
    ["esquema incorrecto", "Basic token-cooperativa-10"],
    ["cabecera malformada", "Bearer"],
  ])("rechaza %s (401) sin tocar el stock", async (_caso, authorization) => {
    const { app, almacen } = appDePrueba([
      crearProducto({ id: 1, stock: 8, cooperativaId: 10 }),
    ]);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", authorization)
      .send(pedidoValido);

    expect(response.status).toBe(401);
    expect(almacen.productos[0].stock).toBe(8);
    expect(almacen.pedidos).toHaveLength(0);
  });
});
