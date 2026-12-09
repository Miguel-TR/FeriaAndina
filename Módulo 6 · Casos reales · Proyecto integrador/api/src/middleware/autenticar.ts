import type { Request, RequestHandler } from "express";
import type { Consultor } from "../../data/cliente.js";
import { obtenerUsuarioActual } from "../servicios/auth.js";
import type { UsuarioAutenticado } from "../tipos.js";

const PATRON_BEARER = /^Bearer ([A-Za-z0-9_-]{20,200})$/;

function leerTokenBearer(encabezado: string | undefined): string | null {
  return encabezado?.match(PATRON_BEARER)?.[1] ?? null;
}

/**
 * Exige `Authorization: Bearer <token>` con una sesión vigente y deja el
 * usuario en `req.usuario`. Si falta, es inválido o venció, responde 401
 * con el mismo mensaje en los tres casos.
 */
export function autenticar(db: Consultor): RequestHandler {
  return async (req, res, next) => {
    try {
      const token = leerTokenBearer(req.headers.authorization);
      const usuario = token === null ? null : await obtenerUsuarioActual(db, token);

      if (token === null || usuario === null) {
        return res
          .status(401)
          .set("WWW-Authenticate", "Bearer")
          .json({ error: "Sesión inválida o vencida" });
      }

      req.usuario = usuario;
      req.tokenSesion = token;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * Devuelve el usuario que dejó `autenticar`. Lanza si la ruta no pasó por
 * ese middleware, porque es un error de programación y no del cliente.
 */
export function usuarioDe(req: Request): UsuarioAutenticado {
  if (req.usuario === undefined) {
    throw new Error("La ruta usa usuarioDe sin el middleware autenticar");
  }
  return req.usuario;
}
