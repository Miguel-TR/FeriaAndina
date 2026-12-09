import { Router } from "express";
import type { ClienteDb } from "../../data/cliente.js";
import { autenticar, usuarioDe } from "../middleware/autenticar.js";
import { exigirRol } from "../middleware/exigirRol.js";
import { obtenerResumenVentas } from "../servicios/panel.js";

export function crearRutasPanel(db: ClienteDb): Router {
  const router = Router();

  router.get("/ventas", autenticar(db), exigirRol("cooperativa"), async (req, res, next) => {
    const cooperativaId = usuarioDe(req).cooperativaId;
    if (cooperativaId === null) {
      return res.status(403).json({ error: "Rol no autorizado" });
    }

    try {
      const resumen = await obtenerResumenVentas(db, cooperativaId);
      return res.status(200).json(resumen);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
