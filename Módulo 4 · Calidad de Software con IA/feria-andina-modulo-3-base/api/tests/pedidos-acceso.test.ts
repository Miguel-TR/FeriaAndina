import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import type { Pedido } from "../src/tipos.js";

const TOKEN_COOP_10 = "token-cooperativa-10";
const TOKEN_COOP_20 = "token-cooperativa-20";

vi.mock("../src/db/cliente.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/db/cliente.js")>();
  const pedido: Pedido = {
    id: 1,
    cooperativaId: 20,
    estado: "pendiente",
    clienteNombre: "Cliente Ajeno",
    clienteContacto: "000-0000000",
    total: 1000,
    creadoEn: "2026-12-10T12:00:00.000Z",
    actualizadoEn: "2026-12-10T12:00:00.000Z",
    items: [],
  };
  const { items: _items, ...resumen } = pedido;

  return {
    ...actual,
    obtenerPedido: vi.fn(async () => pedido),
    listarPedidos: vi.fn(async () => [resumen]),
  };
});

import { crearApp } from "../src/app.js";
import { crearAutenticacionPorTokens } from "../src/auth.js";

const autenticacion = crearAutenticacionPorTokens(
  new Map([
    [TOKEN_COOP_10, 10],
    [TOKEN_COOP_20, 20],
  ]),
);

function appDePrueba() {
  return crearApp({ autenticacion });
}

describe("control de acceso en pedidos (integración)", () => {
  it("no permite listar pedidos de otra cooperativa (403)", async () => {
    const response = await request(appDePrueba())
      .get("/pedidos")
      .query({ cooperativaId: 20 })
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: "No autorizado para operar con otra cooperativa",
    });
  });

  it("oculta un pedido de otra cooperativa con 404 (anti-enumeración)", async () => {
    const response = await request(appDePrueba())
      .get("/pedidos/1")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });

  it("oculta el cambio de estado de un pedido ajeno con 404", async () => {
    const response = await request(appDePrueba())
      .patch("/pedidos/1/estado")
      .set("Authorization", `Bearer ${TOKEN_COOP_10}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });

  it("permite leer un pedido de la propia cooperativa (200)", async () => {
    const response = await request(appDePrueba())
      .get("/pedidos/1")
      .set("Authorization", `Bearer ${TOKEN_COOP_20}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 1, cooperativaId: 20 });
  });
});
