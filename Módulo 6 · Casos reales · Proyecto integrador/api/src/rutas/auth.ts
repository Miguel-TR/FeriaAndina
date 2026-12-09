import { Router } from "express";
import type { Consultor } from "../../data/cliente.js";
import { autenticar, usuarioDe } from "../middleware/autenticar.js";
import { cerrarSesion, iniciarSesion } from "../servicios/auth.js";

const LARGO_MAXIMO_EMAIL = 254;
const LARGO_MAXIMO_CLAVE = 200;
const PATRON_EMAIL = /^[^\s@]+@[^\s@]+$/;

function leerCampo(cuerpo: unknown, campo: string): unknown {
  return typeof cuerpo === "object" && cuerpo !== null && campo in cuerpo
    ? (cuerpo as Record<string, unknown>)[campo]
    : undefined;
}

function leerEmail(cuerpo: unknown): string | null {
  const valor = leerCampo(cuerpo, "email");
  if (typeof valor !== "string") {
    return null;
  }

  const email = valor.trim().toLowerCase();
  return email.length <= LARGO_MAXIMO_EMAIL && PATRON_EMAIL.test(email) ? email : null;
}

function leerClave(cuerpo: unknown): string | null {
  const valor = leerCampo(cuerpo, "clave");
  return typeof valor === "string" &&
    valor.length > 0 &&
    valor.length <= LARGO_MAXIMO_CLAVE
    ? valor
    : null;
}

export function crearRutasAuth(db: Consultor): Router {
  const router = Router();

  router.post("/login", async (req, res, next) => {
    const email = leerEmail(req.body);
    const clave = leerClave(req.body);

    if (email === null) {
      return res.status(400).json({ error: "email inválido" });
    }

    if (clave === null) {
      return res.status(400).json({ error: "clave inválida" });
    }

    try {
      const sesion = await iniciarSesion(db, email, clave);
      if (sesion === null) {
        return res.status(401).json({ error: "Credenciales inválidas" });
      }

      return res.status(200).set("Cache-Control", "no-store").json(sesion);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/logout", autenticar(db), async (req, res, next) => {
    try {
      if (req.tokenSesion !== undefined) {
        await cerrarSesion(db, req.tokenSesion);
      }
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  router.get("/yo", autenticar(db), (req, res) => {
    return res.status(200).set("Cache-Control", "no-store").json(usuarioDe(req));
  });

  return router;
}
