import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { manejarErrores } from "../src/middleware/errores.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("base de la API", () => {
  it("GET /salud responde 200 con el estado", async () => {
    const response = await request(app).get("/salud");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ estado: "ok" });
  });

  it("no anuncia el framework en los encabezados", async () => {
    const response = await request(app).get("/salud");

    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("responde 404 con { error } en una ruta inexistente", async () => {
    const response = await request(app).get("/no-existe");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Ruta no encontrada" });
  });

  it("responde 400 con { error } si el cuerpo no es JSON válido", async () => {
    const response = await request(app)
      .post("/salud")
      .set("Content-Type", "application/json")
      .send("{ esto no es json");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "JSON inválido" });
  });
});

describe("manejarErrores", () => {
  it("responde 500 genérico sin exponer detalles internos", async () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});
    const appDePrueba = express();
    appDePrueba.get("/falla", () => {
      throw new Error('relation "productos" does not exist');
    });
    appDePrueba.use(manejarErrores);

    const response = await request(appDePrueba).get("/falla");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Error interno" });
    expect(response.text).not.toContain("relation");
    expect(registro).toHaveBeenCalledTimes(1);
  });
});
