import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { db } from "../src/db/cliente.js";

const COLUMNAS_FRONTEND = ["categoria", "id", "nombre", "precio", "stock"];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /productos", () => {
  describe("casos válidos (200)", () => {
    it("devuelve los productos de una cooperativa ordenados por nombre", async () => {
      const response = await request(app)
        .get("/productos")
        .query({ cooperativaId: 10, pagina: 1 });

      expect(response.status).toBe(200);
      expect(
        response.body.map((producto: { nombre: string }) => producto.nombre),
      ).toEqual(["Harina de algarroba", "Miel de monte", "Quinoa"]);
    });

    it("devuelve únicamente las columnas que usa el frontend", async () => {
      const response = await request(app)
        .get("/productos")
        .query({ cooperativaId: 10 });

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(3);
      for (const producto of response.body) {
        expect(Object.keys(producto).sort()).toEqual(COLUMNAS_FRONTEND);
      }
      expect(response.body[1]).toEqual({
        id: 1,
        nombre: "Miel de monte",
        precio: 1200,
        stock: 8,
        categoria: "Almacén",
      });
    });

    it("usa la página 1 cuando no se envía pagina", async () => {
      const sinPagina = await request(app)
        .get("/productos")
        .query({ cooperativaId: 10 });
      const conPagina = await request(app)
        .get("/productos")
        .query({ cooperativaId: 10, pagina: 1 });

      expect(sinPagina.status).toBe(200);
      expect(sinPagina.body).toEqual(conPagina.body);
    });

    it("devuelve una lista vacía en una página sin resultados", async () => {
      const response = await request(app)
        .get("/productos")
        .query({ cooperativaId: 10, pagina: 2 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it.each([
      { pagina: 1, valores: [10, 20, 0] },
      { pagina: 2, valores: [10, 20, 20] },
      { pagina: 3, valores: [10, 20, 40] },
    ])(
      "consulta con SQL parametrizado y pagina de a 20 (pagina $pagina)",
      async ({ pagina, valores }) => {
        const consulta = vi.spyOn(db, "query");

        await request(app).get("/productos").query({ cooperativaId: 10, pagina });

        expect(consulta).toHaveBeenCalledTimes(1);
        const [texto, valoresEnviados] = consulta.mock.calls[0];
        expect(texto).toContain("cooperativa_id = $1");
        expect(texto).toContain("ORDER BY nombre");
        expect(texto).toContain("LIMIT $2");
        expect(texto).toContain("OFFSET $3");
        expect(texto).not.toMatch(/=\s*\d|LIMIT\s+\d|OFFSET\s+\d/i);
        expect(texto).not.toMatch(/cooperativa_id\s*,|imagen_url|\*/);
        expect(valoresEnviados).toEqual(valores);
      },
    );
  });

  describe("casos inválidos (400)", () => {
    it("rechaza la ausencia de cooperativaId", async () => {
      const consulta = vi.spyOn(db, "query");

      const response = await request(app).get("/productos");

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "cooperativaId inválido" });
      expect(consulta).not.toHaveBeenCalled();
    });

    it.each(["abc", "0", "-3", "1.5", "1e1", "", " 10", "1 OR 1=1", "10; DROP TABLE productos"])(
      "rechaza cooperativaId=%j sin tocar la base",
      async (cooperativaId) => {
        const consulta = vi.spyOn(db, "query");

        const response = await request(app)
          .get("/productos")
          .query({ cooperativaId });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: "cooperativaId inválido" });
        expect(consulta).not.toHaveBeenCalled();
      },
    );

    it("rechaza cooperativaId repetido", async () => {
      const response = await request(app).get(
        "/productos?cooperativaId=10&cooperativaId=20",
      );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "cooperativaId inválido" });
    });

    it.each(["0", "-1", "abc", "2.5", "1e1", ""])(
      "rechaza pagina=%j sin tocar la base",
      async (pagina) => {
        const consulta = vi.spyOn(db, "query");

        const response = await request(app)
          .get("/productos")
          .query({ cooperativaId: 10, pagina });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: "pagina inválida" });
        expect(consulta).not.toHaveBeenCalled();
      },
    );
  });

  it("devuelve 404 si la cooperativa no existe", async () => {
    const response = await request(app)
      .get("/productos")
      .query({ cooperativaId: 999 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde 500 genérico sin exponer detalles de la base", async () => {
    vi.spyOn(db, "query").mockRejectedValue(
      new Error('relation "productos" does not exist'),
    );

    const response = await request(app)
      .get("/productos")
      .query({ cooperativaId: 10 });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Error interno" });
    expect(response.text).not.toContain("relation");
    expect(response.text).not.toContain("productos.ts");
  });
});
