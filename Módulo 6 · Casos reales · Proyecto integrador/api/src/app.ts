import express from "express";
import { manejarErrores, rutaNoEncontrada } from "./middleware/errores.js";

export const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.get("/salud", (_req, res) => {
  return res.status(200).json({ estado: "ok" });
});

app.use(rutaNoEncontrada);
app.use(manejarErrores);
