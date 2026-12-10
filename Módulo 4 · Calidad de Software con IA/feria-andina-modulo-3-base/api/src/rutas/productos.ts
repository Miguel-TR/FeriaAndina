import { Router } from "express";
import { existeCooperativa } from "../db/cliente.js";
import { listarProductos } from "../servicios/productos.js";

export const productosRouter = Router();

function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) {
    return null;
  }

  const numero = Number(valor);
  return Number.isSafeInteger(numero) ? numero : null;
}

productosRouter.get("/", async (req, res, next) => {
  const cooperativaId = parsearEnteroPositivo(req.query.cooperativaId);
  const pagina =
    req.query.pagina === undefined ? 1 : parsearEnteroPositivo(req.query.pagina);

  if (cooperativaId === null) {
    return res.status(400).json({ error: "cooperativaId inválido" });
  }

  if (pagina === null) {
    return res.status(400).json({ error: "pagina inválida" });
  }

  try {
    if (!(await existeCooperativa(cooperativaId))) {
      return res.status(404).json({ error: "Cooperativa no encontrada" });
    }

    const productos = await listarProductos(cooperativaId, pagina);
    return res.status(200).json(productos);
  } catch (error) {
    return next(error);
  }
});
