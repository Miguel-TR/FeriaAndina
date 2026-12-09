import type { NextFunction, Request, Response } from "express";
import { ErrorDeDominio } from "../dominio/errores.js";

function esJsonInvalido(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

export function rutaNoEncontrada(_req: Request, res: Response) {
  return res.status(404).json({ error: "Ruta no encontrada" });
}

export function manejarErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (esJsonInvalido(error)) {
    return res.status(400).json({ error: "JSON inválido" });
  }

  if (error instanceof ErrorDeDominio) {
    return res.status(error.estado).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({ error: "Error interno" });
}
