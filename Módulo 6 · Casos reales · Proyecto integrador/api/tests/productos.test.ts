import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import { usarBaseDePrueba } from "./ayudas/base.js";
import { iniciarSesionDePrueba, USUARIOS } from "./ayudas/sesion.js";

const PRODUCTO_VALIDO = {
  nombre: "Nuevo producto",
  categoria: "Almacén",
  precio: 1500,
  stock: 4,
};

type MetodoProtegido = "get" | "post" | "put" | "delete";

function peticionProtegida(
  app: ReturnType<typeof crearApp>,
  metodo: MetodoProtegido,
  ruta: string,
  cuerpo: object = PRODUCTO_VALIDO,
) {
  const cliente = request(app);
  switch (metodo) {
    case "get":
      return cliente.get(ruta);
    case "post":
      return cliente.post(ruta).send(cuerpo);
    case "put":
      return cliente.put(ruta).send(cuerpo);
    case "delete":
      return cliente.delete(ruta);
  }
}

describe("ABM de productos", () => {
  const base = usarBaseDePrueba();

  async function appConSesion(email: string) {
    const app = crearApp(base());
    const token = await iniciarSesionDePrueba(app, email);
    return { app, token };
  }

  describe("POST /productos", () => {
    it("crea un producto propio y lo devuelve en mis-productos y en el catálogo", async () => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaQuebrada);

      const creado = await request(app)
        .post("/productos")
        .set("Authorization", `Bearer ${token}`)
        .send(PRODUCTO_VALIDO);

      expect(creado.status).toBe(201);
      expect(creado.body).toEqual({
        id: expect.any(Number),
        nombre: "Nuevo producto",
        precio: 1500,
        stock: 4,
        categoria: "Almacén",
        activo: true,
      });

      const propios = await request(app)
        .get("/mis-productos")
        .set("Authorization", `Bearer ${token}`);

      expect(propios.status).toBe(200);
      expect(propios.body.productos).toHaveLength(4);
      expect(propios.body.productos.map((p: { id: number }) => p.id)).toContain(
        creado.body.id,
      );

      const catalogo = await request(app).get("/productos?cooperativaId=1");
      expect(catalogo.status).toBe(200);
      expect(catalogo.body.total).toBe(4);
    });

    const casosInvalidos = [
      {
        descripcion: "stock negativo",
        cuerpo: { ...PRODUCTO_VALIDO, stock: -1 },
        error: "stock inválido",
      },
      {
        descripcion: "stock decimal",
        cuerpo: { ...PRODUCTO_VALIDO, stock: 1.5 },
        error: "stock inválido",
      },
      {
        descripcion: "precio negativo",
        cuerpo: { ...PRODUCTO_VALIDO, precio: -1 },
        error: "precio inválido",
      },
      {
        descripcion: "nombre vacío",
        cuerpo: { ...PRODUCTO_VALIDO, nombre: "   " },
        error: "nombre inválido",
      },
    ];

    it.each(casosInvalidos)("responde 400 con $descripcion", async ({ cuerpo, error }) => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaQuebrada);

      const response = await request(app)
        .post("/productos")
        .set("Authorization", `Bearer ${token}`)
        .send(cuerpo);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error });
    });
  });

  describe("PUT /productos/:id", () => {
    it("edita un producto propio", async () => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaQuebrada);

      const response = await request(app)
        .put("/productos/1")
        .set("Authorization", `Bearer ${token}`)
        .send({
          nombre: "Miel de monte premium",
          categoria: "Almacén",
          precio: 1400,
          stock: 9,
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 1,
        nombre: "Miel de monte premium",
        precio: 1400,
        stock: 9,
        categoria: "Almacén",
        activo: true,
      });

      const fila = await base().query<{ nombre: string; precio: number; stock: number }>(
        "SELECT nombre, precio, stock FROM productos WHERE id = 1",
      );
      expect(fila.rows[0]).toEqual({
        nombre: "Miel de monte premium",
        precio: 1400,
        stock: 9,
      });
    });

    it.each(["0", "-1", "abc", "1.5"])("responde 400 con id inválido (%s)", async (id) => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaQuebrada);

      const response = await request(app)
        .put(`/productos/${id}`)
        .set("Authorization", `Bearer ${token}`)
        .send(PRODUCTO_VALIDO);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "id inválido" });
    });
  });

  describe("DELETE /productos/:id", () => {
    it("da de baja lógica y el producto deja de aparecer", async () => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaQuebrada);

      const baja = await request(app)
        .delete("/productos/1")
        .set("Authorization", `Bearer ${token}`);

      expect(baja.status).toBe(204);
      expect(baja.text).toBe("");

      const fila = await base().query<{ activo: boolean }>(
        "SELECT activo FROM productos WHERE id = 1",
      );
      expect(fila.rows[0].activo).toBe(false);

      const catalogo = await request(app).get("/productos?cooperativaId=1");
      expect(catalogo.body.productos.map((p: { id: number }) => p.id)).not.toContain(1);
      expect(catalogo.body.total).toBe(2);

      const propios = await request(app)
        .get("/mis-productos")
        .set("Authorization", `Bearer ${token}`);
      expect(propios.body.productos.map((p: { id: number }) => p.id)).not.toContain(1);
      expect(propios.body.productos).toHaveLength(2);
    });
  });

  describe("control de acceso", () => {
    it.each([
      ["get", "/mis-productos"],
      ["post", "/productos"],
      ["put", "/productos/1"],
      ["delete", "/productos/1"],
    ] as const)("responde 401 sin token (%s %s)", async (metodo, ruta) => {
      const app = crearApp(base());

      const response = await peticionProtegida(app, metodo, ruta);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: "Sesión inválida o vencida" });
    });

    it.each([
      ["get", "/mis-productos"],
      ["post", "/productos"],
      ["put", "/productos/1"],
      ["delete", "/productos/1"],
    ] as const)("responde 403 con rol comprador (%s %s)", async (metodo, ruta) => {
      const { app, token } = await appConSesion(USUARIOS.compradoraAna);

      const response = await peticionProtegida(app, metodo, ruta).set(
        "Authorization",
        `Bearer ${token}`,
      );

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: "No tenés permiso para esta acción" });
    });

    it("responde 404 al editar un producto de otra cooperativa y no lo modifica", async () => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaValle);

      const response = await request(app)
        .put("/productos/1")
        .set("Authorization", `Bearer ${token}`)
        .send({
          nombre: "Producto ajeno",
          categoria: "Almacén",
          precio: 1,
          stock: 1,
        });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: "Producto no encontrado" });

      const fila = await base().query<{
        nombre: string;
        precio: number;
        stock: number;
        activo: boolean;
      }>("SELECT nombre, precio, stock, activo FROM productos WHERE id = 1");
      expect(fila.rows[0]).toEqual({
        nombre: "Miel de monte",
        precio: 1200,
        stock: 8,
        activo: true,
      });
    });

    it("responde 404 al dar de baja un producto de otra cooperativa y lo deja intacto", async () => {
      const { app, token } = await appConSesion(USUARIOS.cooperativaValle);

      const response = await request(app)
        .delete("/productos/1")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: "Producto no encontrado" });

      const fila = await base().query<{ activo: boolean }>(
        "SELECT activo FROM productos WHERE id = 1",
      );
      expect(fila.rows[0].activo).toBe(true);

      const catalogo = await request(app).get("/productos?cooperativaId=1");
      expect(catalogo.body.productos.map((p: { id: number }) => p.id)).toContain(1);
    });
  });
});
