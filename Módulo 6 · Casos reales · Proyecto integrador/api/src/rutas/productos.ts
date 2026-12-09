import { Router } from "express";
import type { Consultor } from "../../data/cliente.js";
import { leerIdPositivo, leerPagina } from "../servicios/paginacion.js";
import { listarProductos } from "../servicios/productos.js";

export function crearRutasProductos(db: Consultor): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    const cooperativaId = leerIdPositivo(req.query.cooperativaId);
    if (cooperativaId === null) {
      return res.status(400).json({ error: "cooperativaId inválido" });
    }

    const pagina = leerPagina(req.query.pagina);
    if (pagina === null) {
      return res.status(400).json({ error: "pagina inválida" });
    }

    try {
      const resultado = await listarProductos(db, { cooperativaId, pagina });
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
