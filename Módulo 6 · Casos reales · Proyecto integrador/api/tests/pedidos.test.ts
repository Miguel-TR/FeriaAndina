import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { usarBaseDePrueba } from "./ayudas/base.js";
import { iniciarSesionDePrueba, USUARIOS } from "./ayudas/sesion.js";

describe("pedidos", () => {
  const base = usarBaseDePrueba();

  it("crea un pedido, descuenta stock y devuelve 201", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productoId: 1, cantidad: 2 }, { productoId: 2, cantidad: 1 }] });

    expect(response.status).toBe(201);
    expect(response.body.cooperativaId).toBe(1);
    expect(response.body.compradorId).toBe(5);
    expect(response.body.estado).toBe("recibido");
    expect(response.body.total).toBe(3250);
    expect(response.body.items).toEqual([
      { id: 1, productoId: 1, cantidad: 2, precioUnitario: 1200, subtotal: 2400 },
      { id: 2, productoId: 2, cantidad: 1, precioUnitario: 850, subtotal: 850 },
    ]);

    const stock = await base().query<{ id: number; stock: number }>(
      "SELECT id, stock FROM productos WHERE id IN (1, 2) ORDER BY id",
    );
    expect(stock.rows).toEqual([
      { id: 1, stock: 6 },
      { id: 2, stock: 9 },
    ]);
  });

  it("rechaza stock insuficiente con 409 y mantiene el stock intacto", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productoId: 1, cantidad: 99 }] });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: "Stock insuficiente" });

    const stock = await base().query<{ stock: number }>(
      "SELECT stock FROM productos WHERE id = 1",
    );
    expect(stock.rows[0].stock).toBe(8);
    const pedidos = await base().query<{ total: number }>("SELECT count(*)::int AS total FROM pedidos");
    expect(pedidos.rows[0].total).toBe(0);
  });

  it("rechaza mezcla de cooperativas con 409 y no crea pedido", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }, { productoId: 4, cantidad: 1 }] });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: "El pedido debe ser de una sola cooperativa" });

    const stock = await base().query<{ id: number; stock: number }>(
      "SELECT id, stock FROM productos WHERE id IN (1, 4) ORDER BY id",
    );
    expect(stock.rows).toEqual([
      { id: 1, stock: 8 },
      { id: 4, stock: 12 },
    ]);
  });

  it("rechaza payload inválido con 400", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "items inválidos" });
  });

  it("rechaza items duplicados con 400", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }, { productoId: 1, cantidad: 2 }] });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "items inválidos" });
  });

  it("rechaza compra de cooperativa con 403", async () => {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);

    const response = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }] });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "No tenés permiso para esta acción" });
  });

  it("devuelve 404 al consultar pedido ajeno", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const bruno = await iniciarSesionDePrueba(app, USUARIOS.compradorBruno);

    const creado = await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${ana}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }] });

    const response = await request(app)
      .get(`/pedidos/${creado.body.id}`)
      .set("Authorization", `Bearer ${bruno}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });

  it("lista solo los pedidos del usuario autenticado", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const bruno = await iniciarSesionDePrueba(app, USUARIOS.compradorBruno);

    await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${ana}`)
      .send({ items: [{ productoId: 1, cantidad: 1 }] });
    await request(app)
      .post("/pedidos")
      .set("Authorization", `Bearer ${bruno}`)
      .send({ items: [{ productoId: 2, cantidad: 1 }] });

    const listadoAna = await request(app).get("/pedidos").set("Authorization", `Bearer ${ana}`);
    const listadoBruno = await request(app).get("/pedidos").set("Authorization", `Bearer ${bruno}`);

    expect(listadoAna.status).toBe(200);
    expect(listadoAna.body.pedidos).toHaveLength(1);
    expect(listadoAna.body.pedidos[0].compradorId).toBe(5);
    expect(listadoBruno.status).toBe(200);
    expect(listadoBruno.body.pedidos).toHaveLength(1);
    expect(listadoBruno.body.pedidos[0].compradorId).toBe(6);
  });
});
