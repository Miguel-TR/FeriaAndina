import { Router } from "express";
import type { Consultor } from "../../data/cliente.js";
import { listarCooperativas } from "../servicios/cooperativas.js";
import { leerPagina } from "../servicios/paginacion.js";

export function crearRutasCooperativas(db: Consultor): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    const pagina = leerPagina(req.query.pagina);
    if (pagina === null) {
      return res.status(400).json({ error: "pagina inválida" });
    }

    try {
      const resultado = await listarCooperativas(db, pagina);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
