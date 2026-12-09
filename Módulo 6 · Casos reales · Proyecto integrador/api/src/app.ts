import express from "express";
import type { ClienteDb } from "../data/cliente.js";
import { manejarErrores, rutaNoEncontrada } from "./middleware/errores.js";
import { crearRutasAuth } from "./rutas/auth.js";

export function crearApp(db: ClienteDb) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json());

  app.get("/salud", async (_req, res, next) => {
    try {
      await db.query("SELECT 1");
      return res.status(200).json({ estado: "ok" });
    } catch (error) {
      return next(error);
    }
  });

  app.use("/auth", crearRutasAuth(db));

  app.use(rutaNoEncontrada);
  app.use(manejarErrores);

  return app;
}
