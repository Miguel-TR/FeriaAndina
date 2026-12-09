import request from "supertest";
import { describe, expect, it } from "vitest";
import type { Express } from "express";
import { crearApp } from "../src/app.js";
import { usarBaseDePrueba } from "./ayudas/base.js";
import { iniciarSesionDePrueba, USUARIOS } from "./ayudas/sesion.js";

async function crearPedidoDeAna(app: Express): Promise<number> {
  const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
  const response = await request(app)
    .post("/pedidos")
    .set("Authorization", `Bearer ${ana}`)
    .send({ items: [{ productoId: 1, cantidad: 1 }] });
  return response.body.id as number;
}

describe("cambio de estado de pedido", () => {
  const base = usarBaseDePrueba();

  it("recorre el flujo completo recibido -> preparado -> entregado", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const pedidoId = await crearPedidoDeAna(app);

    const preparado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "preparado" });
    expect(preparado.status).toBe(200);
    expect(preparado.body.estado).toBe("preparado");
    expect(preparado.body.id).toBe(pedidoId);

    const entregado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "entregado" });
    expect(entregado.status).toBe(200);
    expect(entregado.body.estado).toBe("entregado");
    expect(entregado.body.items).toHaveLength(1);
  });

  it("rechaza saltar de recibido a entregado con 409", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const pedidoId = await crearPedidoDeAna(app);

    const response = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "entregado" });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: "Transición de estado no válida" });
  });

  it("rechaza retroceder de preparado a recibido con 409 y repetir estado", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const pedidoId = await crearPedidoDeAna(app);

    await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "preparado" });

    const retroceso = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "recibido" });
    expect(retroceso.status).toBe(409);

    const repetido = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "preparado" });
    expect(repetido.status).toBe(409);

    const estado = await base().query<{ estado: string }>(
      "SELECT estado FROM pedidos WHERE id = $1",
      [pedidoId],
    );
    expect(estado.rows[0].estado).toBe("preparado");
  });

  it("rechaza cualquier cambio desde entregado con 409", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const pedidoId = await crearPedidoDeAna(app);

    for (const estado of ["preparado", "entregado"] as const) {
      await request(app)
        .patch(`/pedidos/${pedidoId}/estado`)
        .set("Authorization", `Bearer ${quebrada}`)
        .send({ estado });
    }

    const response = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "preparado" });
    expect(response.status).toBe(409);
  });

  it("responde 400 con id o estado inválidos", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);
    const pedidoId = await crearPedidoDeAna(app);

    for (const id of ["abc", "0", "-1", "1.5"]) {
      const response = await request(app)
        .patch(`/pedidos/${id}/estado`)
        .set("Authorization", `Bearer ${quebrada}`)
        .send({ estado: "preparado" });
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "Solicitud inválida" });
    }

    for (const cuerpo of [{ estado: "cancelado" }, {}, { estado: 1 }, "preparado"]) {
      const response = await request(app)
        .patch(`/pedidos/${pedidoId}/estado`)
        .set("Authorization", `Bearer ${quebrada}`)
        .send(cuerpo);
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "Solicitud inválida" });
    }
  });

  it("responde 404 ante un pedido inexistente", async () => {
    const app = crearApp(base());
    const quebrada = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);

    const response = await request(app)
      .patch("/pedidos/999/estado")
      .set("Authorization", `Bearer ${quebrada}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });
  });

  it("rechaza el cambio de estado a un comprador con 403", async () => {
    const app = crearApp(base());
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const pedidoId = await crearPedidoDeAna(app);

    const response = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${ana}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "No tenés permiso para esta acción" });
  });

  it("una cooperativa no puede cambiar el estado de un pedido ajeno (404, estado intacto)", async () => {
    const app = crearApp(base());
    const valle = await iniciarSesionDePrueba(app, USUARIOS.cooperativaValle);
    const ana = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
    const pedidoId = await crearPedidoDeAna(app);

    const response = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set("Authorization", `Bearer ${valle}`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Pedido no encontrado" });

    const consulta = await request(app)
      .get(`/pedidos/${pedidoId}`)
      .set("Authorization", `Bearer ${ana}`);
    expect(consulta.body.estado).toBe("recibido");
  });

  it("rechaza sin token con 401", async () => {
    const app = crearApp(base());
    const pedidoId = await crearPedidoDeAna(app);

    const response = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .send({ estado: "preparado" });

    expect(response.status).toBe(401);
  });
});
