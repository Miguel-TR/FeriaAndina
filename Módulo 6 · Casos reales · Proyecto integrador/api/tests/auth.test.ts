import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { ClienteDb } from "../data/cliente.js";
import { hashToken } from "../data/sesiones.js";
import { crearApp } from "../src/app.js";
import { autenticar, usuarioDe } from "../src/middleware/autenticar.js";
import { exigirRol } from "../src/middleware/exigirRol.js";
import type { Rol } from "../src/tipos.js";
import { usarBaseDePrueba } from "./ayudas/base.js";
import { CLAVE_DE_EJEMPLO, iniciarSesionDePrueba, USUARIOS } from "./ayudas/sesion.js";

const SESION_INVALIDA = { error: "Sesión inválida o vencida" };
const CREDENCIALES_INVALIDAS = { error: "Credenciales inválidas" };

const ANA = {
  id: 5,
  nombre: "Ana Gómez",
  email: "ana@feriaandina.example",
  rol: "comprador",
  cooperativaId: null,
};

const QUEBRADA = {
  id: 1,
  nombre: "Manos de la Quebrada",
  email: "quebrada@feriaandina.example",
  rol: "cooperativa",
  cooperativaId: 1,
};

function appSoloPara(db: ClienteDb, rol: Rol) {
  const app = express();
  app.get("/solo", autenticar(db), exigirRol(rol), (req, res) => {
    return res.status(200).json({ email: usuarioDe(req).email });
  });
  return app;
}

describe("autenticación", () => {
  const base = usarBaseDePrueba();

  async function contarSesiones(): Promise<number> {
    const resultado = await base().query<{ total: number }>(
      "SELECT count(*)::int AS total FROM sesiones",
    );
    return resultado.rows[0].total;
  }

  describe("POST /auth/login", () => {
    it("inicia sesión de un comprador y devuelve token y usuario", async () => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: USUARIOS.compradoraAna, clave: CLAVE_DE_EJEMPLO });

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual(["token", "usuario"]);
      expect(response.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(response.body.usuario).toEqual(ANA);
      expect(response.headers["cache-control"]).toBe("no-store");
    });

    it("inicia sesión de una cooperativa con su cooperativaId", async () => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: USUARIOS.cooperativaQuebrada, clave: CLAVE_DE_EJEMPLO });

      expect(response.status).toBe(200);
      expect(response.body.usuario).toEqual(QUEBRADA);
    });

    it("nunca devuelve la clave ni su hash", async () => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: USUARIOS.compradoraAna, clave: CLAVE_DE_EJEMPLO });

      expect(response.text).not.toContain(CLAVE_DE_EJEMPLO);
      expect(response.text).not.toContain("scrypt$");
      expect(response.text).not.toMatch(/clave/i);
    });

    it("acepta el email con mayúsculas y espacios alrededor", async () => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: "  Ana@FeriaAndina.example ", clave: CLAVE_DE_EJEMPLO });

      expect(response.status).toBe(200);
      expect(response.body.usuario.email).toBe("ana@feriaandina.example");
    });

    it("guarda en la base el hash del token y no el token", async () => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: USUARIOS.compradoraAna, clave: CLAVE_DE_EJEMPLO });
      const sesiones = await base().query<{ token_hash: string; vigente: boolean }>(
        "SELECT token_hash, vence_en > now() AS vigente FROM sesiones",
      );

      expect(sesiones.rows).toEqual([
        { token_hash: hashToken(response.body.token), vigente: true },
      ]);
      expect(sesiones.rows[0].token_hash).not.toBe(response.body.token);
    });

    it("entrega un token distinto en cada inicio de sesión", async () => {
      const app = crearApp(base());

      const primero = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      const segundo = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

      expect(primero).not.toBe(segundo);
      expect(await contarSesiones()).toBe(2);
    });

    it.each([
      { caso: "clave incorrecta", email: USUARIOS.compradoraAna, clave: "otra-clave" },
      { caso: "email inexistente", email: "nadie@feriaandina.example", clave: CLAVE_DE_EJEMPLO },
      { caso: "inyección en el email", email: "x'OR'1'='1@feriaandina.example", clave: CLAVE_DE_EJEMPLO },
      { caso: "inyección en la clave", email: USUARIOS.compradoraAna, clave: "' OR '1'='1" },
    ])("responde el mismo 401 ante $caso", async ({ email, clave }) => {
      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email, clave });

      expect(response.status).toBe(401);
      expect(response.body).toEqual(CREDENCIALES_INVALIDAS);
      expect(await contarSesiones()).toBe(0);
    });

    it("responde el mismo 401 si el usuario está inactivo", async () => {
      await base().query("UPDATE usuarios SET activo = false WHERE email = $1", [
        USUARIOS.compradoraAna,
      ]);

      const response = await request(crearApp(base()))
        .post("/auth/login")
        .send({ email: USUARIOS.compradoraAna, clave: CLAVE_DE_EJEMPLO });

      expect(response.status).toBe(401);
      expect(response.body).toEqual(CREDENCIALES_INVALIDAS);
    });

    it.each([
      { caso: "sin cuerpo", cuerpo: undefined },
      { caso: "sin email", cuerpo: { clave: CLAVE_DE_EJEMPLO } },
      { caso: "email vacío", cuerpo: { email: "", clave: CLAVE_DE_EJEMPLO } },
      { caso: "email sin arroba", cuerpo: { email: "ana", clave: CLAVE_DE_EJEMPLO } },
      { caso: "email numérico", cuerpo: { email: 123, clave: CLAVE_DE_EJEMPLO } },
      { caso: "email como objeto", cuerpo: { email: { $ne: null }, clave: CLAVE_DE_EJEMPLO } },
      { caso: "email demasiado largo", cuerpo: { email: `${"a".repeat(250)}@x.ar`, clave: CLAVE_DE_EJEMPLO } },
      { caso: "cuerpo que es una lista", cuerpo: [USUARIOS.compradoraAna, CLAVE_DE_EJEMPLO] },
    ])("responde 400 por email inválido: $caso", async ({ cuerpo }) => {
      const response = await request(crearApp(base())).post("/auth/login").send(cuerpo);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "email inválido" });
    });

    it.each([
      { caso: "sin clave", cuerpo: { email: USUARIOS.compradoraAna } },
      { caso: "clave vacía", cuerpo: { email: USUARIOS.compradoraAna, clave: "" } },
      { caso: "clave numérica", cuerpo: { email: USUARIOS.compradoraAna, clave: 12345678 } },
      { caso: "clave nula", cuerpo: { email: USUARIOS.compradoraAna, clave: null } },
      { caso: "clave demasiado larga", cuerpo: { email: USUARIOS.compradoraAna, clave: "a".repeat(201) } },
    ])("responde 400 por clave inválida: $caso", async ({ cuerpo }) => {
      const response = await request(crearApp(base())).post("/auth/login").send(cuerpo);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "clave inválida" });
      expect(await contarSesiones()).toBe(0);
    });
  });

  describe("GET /auth/yo", () => {
    it("devuelve el usuario de la sesión", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.cooperativaQuebrada);

      const response = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(QUEBRADA);
    });

    it("responde 401 sin encabezado Authorization", async () => {
      const response = await request(crearApp(base())).get("/auth/yo");

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
      expect(response.headers["www-authenticate"]).toBe("Bearer");
    });

    it.each([
      "Bearer",
      "Bearer ",
      "Bearer corto",
      "Bearer token-que-no-existe-en-la-base-0123456789abcdef",
      "Basic YW5hOmZlcmlh",
      "bearer token-en-minusculas-0123456789abcdef0123456789",
      "Bearer ' OR '1'='1' -- 0123456789abcdef",
    ])("responde 401 con Authorization: %j", async (encabezado) => {
      const response = await request(crearApp(base()))
        .get("/auth/yo")
        .set("Authorization", encabezado);

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("responde 401 si el token se manda sin el prefijo Bearer", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

      const response = await request(app).get("/auth/yo").set("Authorization", token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("responde 401 si la sesión venció", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      await base().query(
        `UPDATE sesiones
         SET creado_en = now() - interval '9 hours', vence_en = now() - interval '1 second'
         WHERE token_hash = $1`,
        [hashToken(token)],
      );

      const response = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("responde 401 si el usuario fue desactivado después de iniciar sesión", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      await base().query("UPDATE usuarios SET activo = false WHERE email = $1", [
        USUARIOS.compradoraAna,
      ]);

      const response = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("no acepta el hash guardado en la base como si fuera el token", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

      const response = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${hashToken(token)}`);

      expect(response.status).toBe(401);
    });
  });

  describe("POST /auth/logout", () => {
    it("cierra la sesión y el token deja de servir", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);

      const cierre = await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${token}`);
      const despues = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${token}`);

      expect(cierre.status).toBe(204);
      expect(cierre.text).toBe("");
      expect(despues.status).toBe(401);
      expect(await contarSesiones()).toBe(0);
    });

    it("cierra solo la sesión del token usado", async () => {
      const app = crearApp(base());
      const celular = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      const computadora = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      const deBruno = await iniciarSesionDePrueba(app, USUARIOS.compradorBruno);

      await request(app).post("/auth/logout").set("Authorization", `Bearer ${celular}`);
      const otraDeAna = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${computadora}`);
      const bruno = await request(app)
        .get("/auth/yo")
        .set("Authorization", `Bearer ${deBruno}`);

      expect(otraDeAna.status).toBe(200);
      expect(bruno.status).toBe(200);
      expect(await contarSesiones()).toBe(2);
    });

    it("responde 401 sin token", async () => {
      const response = await request(crearApp(base())).post("/auth/logout");

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("responde 401 al cerrar dos veces la misma sesión", async () => {
      const app = crearApp(base());
      const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      await request(app).post("/auth/logout").set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
    });
  });

  describe("limpieza de sesiones", () => {
    it("al iniciar sesión borra las sesiones vencidas de ese usuario", async () => {
      const app = crearApp(base());
      const vieja = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      const deBruno = await iniciarSesionDePrueba(app, USUARIOS.compradorBruno);
      await base().query(
        `UPDATE sesiones
         SET creado_en = now() - interval '9 hours', vence_en = now() - interval '1 second'
         WHERE token_hash = ANY($1::text[])`,
        [`{${hashToken(vieja)},${hashToken(deBruno)}}`],
      );

      await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
      const sesiones = await base().query<{ usuario_id: number; vigente: boolean }>(
        "SELECT usuario_id, vence_en > now() AS vigente FROM sesiones ORDER BY usuario_id",
      );

      expect(sesiones.rows).toEqual([
        { usuario_id: 5, vigente: true },
        { usuario_id: 6, vigente: false },
      ]);
    });
  });

  describe("exigirRol", () => {
    it("deja pasar al usuario con el rol requerido", async () => {
      const token = await iniciarSesionDePrueba(
        crearApp(base()),
        USUARIOS.cooperativaQuebrada,
      );

      const response = await request(appSoloPara(base(), "cooperativa"))
        .get("/solo")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ email: USUARIOS.cooperativaQuebrada });
    });

    it.each([
      { email: USUARIOS.compradoraAna, requerido: "cooperativa" as const },
      { email: USUARIOS.cooperativaQuebrada, requerido: "comprador" as const },
    ])("responde 403 a $email en una ruta de $requerido", async ({ email, requerido }) => {
      const token = await iniciarSesionDePrueba(crearApp(base()), email);

      const response = await request(appSoloPara(base(), requerido))
        .get("/solo")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: "No tenés permiso para esta acción" });
    });

    it("responde 401, y no 403, si no hay sesión", async () => {
      const response = await request(appSoloPara(base(), "cooperativa")).get("/solo");

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });

    it("responde 401 si se usa sin autenticar antes", async () => {
      const app = express();
      app.get("/solo", exigirRol("cooperativa"), (_req, res) => res.sendStatus(200));

      const response = await request(app).get("/solo");

      expect(response.status).toBe(401);
      expect(response.body).toEqual(SESION_INVALIDA);
    });
  });
});
