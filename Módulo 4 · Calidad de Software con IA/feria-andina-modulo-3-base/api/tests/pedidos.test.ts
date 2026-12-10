import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { crearAutenticacionPorTokens } from "../src/auth.js";

const TOKEN_COOP_10 = "token-cooperativa-10";
const TOKEN_COOP_999 = "token-cooperativa-999";

const app = crearApp({
  autenticacion: crearAutenticacionPorTokens(
    new Map([
      [TOKEN_COOP_10, 10],
      [TOKEN_COOP_999, 999],
    ]),
  ),
});

const pedidoValido = {
  cooperativaId: 10,
  clienteNombre: "Rosa Mamani",
  clienteContacto: "388-5551234",
  items: [{ productoId: 1, cantidad: 2 }],
};

describe("GET /pedidos", () => {
  it("devuelve un arreglo vacío cuando no hay pedidos", async () => {
    const response = await request(app)
      .get("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("acepta filtros válidos y no falla si no hay coincidencias", async () => {
    const response = await request(app)
      .get("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .query({ cooperativaId: 10, estado: "pendiente" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it.each(["0", "-1", "abc", "1e1", " 10", "1.5"])(
    "rechaza cooperativaId=%j",
    async (cooperativaId) => {
      const response = await request(app)
        .get("/pedidos")
        .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
        .query({ cooperativaId });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "cooperativaId inválido" });
    },
  );

  it.each(["enviado", "PENDIENTE", ""])(
    "rechaza estado=%j",
    async (estado) => {
      const response = await request(app)
        .get("/pedidos")
        .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
        .query({ estado });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "Estado de pedido inválido" });
    },
  );
});

describe("POST /pedidos", () => {
  it("rechaza un pedido sin ítems", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ ...pedidoValido, items: [] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "El pedido no tiene productos" });
  });

  it("rechaza un clienteNombre vacío", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ ...pedidoValido, clienteNombre: "   " });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "clienteNombre inválido" });
  });

  it("rechaza una cantidad que no es entero positivo", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ ...pedidoValido, items: [{ productoId: 1, cantidad: 0 }] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "cantidad inválida" });
  });

  it("rechaza un productoId repetido", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({
        ...pedidoValido,
        items: [
          { productoId: 1, cantidad: 1 },
          { productoId: 1, cantidad: 2 },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "productoId repetido" });
  });

  it("responde 404 si la cooperativa no existe", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_999}`)
      .send({ ...pedidoValido, cooperativaId: 999 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde 404 si algún producto no existe", async () => {
    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ ...pedidoValido, items: [{ productoId: 999, cantidad: 1 }] });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Producto no encontrado" });
  });

});

describe("GET /pedidos/:id", () => {
  it.each(["0", "abc", "1e1", "1.5"])(
    "rechaza id=%j",
    async (id) => {
      const response = await request(app)
        .get(`/pedidos/${id}`)
        .set("Authorization", `Bearer ${TOKEN_COOP_10}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: "Identificador de pedido inválido",
      });
    },
  );

  it("responde 404 si el pedido no existe", async () => {
    const response = await request(app)
      .get("/pedidos/42")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });
});

describe("PATCH /pedidos/:id/estado", () => {
  it("rechaza un id inválido", async () => {
    const response = await request(app)
      .patch("/pedidos/abc/estado")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Identificador de pedido inválido",
    });
  });

  it.each(["pendiente", "enviado", ""])(
    "rechaza estado=%j",
    async (estado) => {
      const response = await request(app)
        .patch("/pedidos/42/estado")
        .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
        .send({ estado });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "Estado de pedido inválido" });
    },
  );

  it("responde 404 si el pedido no existe", async () => {
    const response = await request(app)
      .patch("/pedidos/42/estado")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });
});
