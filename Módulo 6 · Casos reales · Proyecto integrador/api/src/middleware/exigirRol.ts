import type { RequestHandler } from "express";
import type { Rol } from "../tipos.js";

/**
 * Exige que el usuario autenticado tenga el rol indicado; si no, responde 403.
 * Va siempre después de `autenticar`.
 */
export function exigirRol(rol: Rol): RequestHandler {
  return (req, res, next) => {
    if (req.usuario === undefined) {
      return res
        .status(401)
        .set("WWW-Authenticate", "Bearer")
        .json({ error: "Sesión inválida o vencida" });
    }

    if (req.usuario.rol !== rol) {
      return res.status(403).json({ error: "No tenés permiso para esta acción" });
    }

    return next();
  };
}
