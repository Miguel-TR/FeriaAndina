import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { usarBaseDePrueba } from "./ayudas/base.js";

describe("GET /cooperativas", () => {
  const base = usarBaseDePrueba();

  it("lista cooperativas activas ordenadas por nombre", async () => {
    const response = await request(crearApp(base())).get("/cooperativas");

    expect(response.status).toBe(200);
    expect(response.body.pagina).toBe(1);
    expect(response.body.total).toBe(4);
    expect(response.body.totalPaginas).toBe(1);
    expect(response.body.cooperativas).toHaveLength(4);
    expect(response.body.cooperativas[0]).toEqual({
      id: 1,
      nombre: "Manos de la Quebrada",
      localidad: "Tilcara",
    });
    expect(response.body.cooperativas.map((c: { nombre: string }) => c.nombre)).toEqual([
      "Manos de la Quebrada",
      "Raíces del Monte",
      "Sabores del Valle",
      "Textiles del Norte",
    ]);
  });

  it("rechaza pagina inválida", async () => {
    const response = await request(crearApp(base())).get("/cooperativas?pagina=0");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "pagina inválida" });
  });
});

describe("GET /productos", () => {
  const base = usarBaseDePrueba();

  it("lista productos activos de una cooperativa con las columnas del catálogo", async () => {
    const response = await request(crearApp(base())).get(
      "/productos?cooperativaId=1&pagina=1",
    );

    expect(response.status).toBe(200);
    expect(response.body.pagina).toBe(1);
    expect(response.body.total).toBe(3);
    expect(response.body.totalPaginas).toBe(1);
    expect(response.body.productos).toHaveLength(3);
    expect(response.body.productos[0]).toEqual({
      id: 9,
      nombre: "Harina de algarroba",
      precio: 2300,
      stock: 15,
      categoria: "Almacén",
    });
    for (const producto of response.body.productos) {
      expect(Object.keys(producto).sort()).toEqual([
        "categoria",
        "id",
        "nombre",
        "precio",
        "stock",
      ]);
    }
  });

  it("excluye productos inactivos", async () => {
    await base().query("UPDATE productos SET activo = false WHERE id = 1");

    const response = await request(crearApp(base())).get("/productos?cooperativaId=1");

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(2);
    expect(response.body.productos.map((p: { id: number }) => p.id)).not.toContain(1);
  });

  it("pagina productos y mantiene el total", async () => {
    for (let i = 1; i <= 10; i++) {
      await base().query(
        `INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock, activo)
         VALUES ($1, $2, $3, $4, $5, true)`,
        [1, `Producto extra ${i}`, "Almacén", 100 + i, 5],
      );
    }

    const pagina1 = await request(crearApp(base())).get("/productos?cooperativaId=1&pagina=1");
    const pagina2 = await request(crearApp(base())).get("/productos?cooperativaId=1&pagina=2");

    expect(pagina1.status).toBe(200);
    expect(pagina1.body.productos).toHaveLength(12);
    expect(pagina1.body.total).toBe(13);
    expect(pagina1.body.totalPaginas).toBe(2);
    expect(pagina2.status).toBe(200);
    expect(pagina2.body.productos).toHaveLength(1);
    expect(pagina2.body.total).toBe(13);
  });

  it("rechaza cuando falta cooperativaId", async () => {
    const response = await request(crearApp(base())).get("/productos?pagina=1");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "cooperativaId inválido" });
  });

  it.each(["0", "-1", "abc", "1.5", ""])(
    "rechaza cooperativaId inválido (%s)",
    async (cooperativaId) => {
      const response = await request(crearApp(base())).get(
        `/productos?cooperativaId=${encodeURIComponent(cooperativaId)}`,
      );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "cooperativaId inválido" });
    },
  );

  it.each(["0", "-1", "abc", "1.5"])("rechaza pagina inválida (%s)", async (pagina) => {
    const response = await request(crearApp(base())).get(
      `/productos?cooperativaId=1&pagina=${encodeURIComponent(pagina)}`,
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "pagina inválida" });
  });
});
