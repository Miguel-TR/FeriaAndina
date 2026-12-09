import request from "supertest";
import { describe, expect, it } from "vitest";
import type { Express } from "express";
import { crearApp } from "../src/app.js";
import { usarBaseDePrueba } from "./ayudas/base.js";
import { iniciarSesionDePrueba, USUARIOS } from "./ayudas/sesion.js";

const COOPERATIVA_NORTE = "norte@feriaandina.example";

async function pedir(
  app: Express,
  token: string,
  items: { productoId: number; cantidad: number }[],
) {
  return request(app)
    .post("/pedidos")
    .set("Authorization", `Bearer ${token}`)
    .send({ items });
}

describe("panel de ventas", () => {
  const base = usarBaseDePrueba();

  it("resume ventas por producto y por mes con totales exactos", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);

    await pedir(app, ana, [
      { productoId: 1, cantidad: 2 },
      { productoId: 2, cantidad: 1 },
    ]);
    await pedir(app, ana, [{ productoId: 9, cantidad: 2 }]);

    const response = await request(app)
      .get("/panel/ventas")
      .set("Authorization", `Bearer ${quebrada}`);

    expect(response.status).toBe(200);
    expect(response.body.porProducto).toEqual([
      {
        productoId: 9,
        nombre: "Harina de algarroba",
        unidadesVendidas: 2,
        importeTotal: 4600,
      },
      {
        productoId: 1,
        nombre: "Miel de monte",
        unidadesVendidas: 2,
        importeTotal: 2400,
      },
      {
        productoId: 2,
        nombre: "Quinoa",
        unidadesVendidas: 1,
        importeTotal: 850,
      },
    ]);

    const meses = await base().query<{ mes: string }>(
      "SELECT DISTINCT TO_CHAR(creado_en, 'YYYY-MM') AS mes FROM pedidos",
    );
    expect(response.body.porMes).toEqual([
      {
        mes: meses.rows[0].mes,
        cantidadPedidos: 2,
        unidadesVendidas: 5,
        importeTotal: 7850,
      },
    ]);
  });

  it("no mezcla ventas entre cooperativas (A01)", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const valle = await iniciarSesionDePrueba(app, USUARIOS.cooperativaValle);

    await pedir(app, ana, [{ productoId: 1, cantidad: 1 }]);
    await pedir(app, ana, [{ productoId: 4, cantidad: 1 }]);

    const panelQuebrada = await request(app)
      .get("/panel/ventas")
      .set("Authorization", `Bearer ${quebrada}`);
    const panelValle = await request(app)
      .get("/panel/ventas")
      .set("Authorization", `Bearer ${valle}`);

    expect(panelQuebrada.body.porProducto).toEqual([
      {
        productoId: 1,
        nombre: "Miel de monte",
        unidadesVendidas: 1,
        importeTotal: 1200,
      },
    ]);
    expect(panelValle.body.porProducto).toEqual([
      {
        productoId: 4,
        nombre: "Dulce de cayote",
        unidadesVendidas: 1,
        importeTotal: 1450,
      },
    ]);
  });

  it("devuelve arreglos vacíos para una cooperativa sin pedidos", async () => {
    const app = crearApp(base());
    const norte = await iniciarSesionDePrueba(app, COOPERATIVA_NORTE);

    const response = await request(app)
      .get("/panel/ventas")
      .set("Authorization", `Bearer ${norte}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ porProducto: [], porMes: [] });
  });

  it("rechaza sin token con 401", async () => {
    const app = crearApp(base());

    const response = await request(app).get("/panel/ventas");

    expect(response.status).toBe(401);
  });

  it("rechaza a un comprador con 403", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .get("/panel/ventas")
      .set("Authorization", `Bearer ${ana}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "No tenés permiso para esta acción" });
  });
});
