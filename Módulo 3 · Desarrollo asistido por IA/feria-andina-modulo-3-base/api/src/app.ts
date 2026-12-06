import express from "express";
import { productosRouter } from "./rutas/productos.js";

export const app = express();

app.use(express.json());
app.use("/productos", productosRouter);

app.use(
  (
    _error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    return res.status(500).json({ error: "Error interno" });
  },
);
