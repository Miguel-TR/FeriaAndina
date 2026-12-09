import express from "express";
import type { ClienteDb } from "../data/cliente.js";
import { manejarErrores, rutaNoEncontrada } from "./middleware/errores.js";
import { crearRutasAuth } from "./rutas/auth.js";
import { crearRutasCooperativas } from "./rutas/cooperativas.js";
import { crearRutasPedidos } from "./rutas/pedidos.js";
import { crearRutasMisProductos, crearRutasProductos } from "./rutas/productos.js";
import { crearRutasPanel } from "./rutas/panel.js";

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
  app.use("/cooperativas", crearRutasCooperativas(db));
  app.use("/productos", crearRutasProductos(db));
  app.use("/mis-productos", crearRutasMisProductos(db));
  app.use("/pedidos", crearRutasPedidos(db));
  app.use("/panel", crearRutasPanel(db));

  app.use(rutaNoEncontrada);
  app.use(manejarErrores);

  return app;
}
