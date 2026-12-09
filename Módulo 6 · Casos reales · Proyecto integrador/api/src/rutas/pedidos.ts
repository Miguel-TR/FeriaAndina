import { Router } from "express";
import type { ClienteDb } from "../../data/cliente.js";
import { autenticar, usuarioDe } from "../middleware/autenticar.js";
import { exigirRol } from "../middleware/exigirRol.js";
import { leerIdPositivo } from "../servicios/paginacion.js";
import { crearPedido, listarPedidos, obtenerPedido } from "../servicios/pedidos.js";

interface ItemPedidoBody {
  productoId: unknown;
  cantidad: unknown;
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}

function leerItems(cuerpo: unknown): { productoId: number; cantidad: number }[] | null {
  if (typeof cuerpo !== "object" || cuerpo === null || !("items" in cuerpo)) {
    return null;
  }
  const items = (cuerpo as { items: unknown }).items;
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const vistos = new Set<number>();
  const resultado: { productoId: number; cantidad: number }[] = [];
  for (const item of items) {
    if (typeof item !== "object" || item === null) {
      return null;
    }
    const { productoId, cantidad } = item as ItemPedidoBody;
    if (!esEnteroPositivo(productoId) || !esEnteroPositivo(cantidad)) {
      return null;
    }
    if (vistos.has(productoId)) {
      return null;
    }
    vistos.add(productoId);
    resultado.push({ productoId, cantidad });
  }
  return resultado;
}

export function crearRutasPedidos(db: ClienteDb): Router {
  const router = Router();

  router.post("/", autenticar(db), exigirRol("comprador"), async (req, res, next) => {
    const items = leerItems(req.body);
    if (items === null) {
      return res.status(400).json({ error: "items inválidos" });
    }

    try {
      const pedido = await crearPedido(db, usuarioDe(req).id, items);
      return res.status(201).json(pedido);
    } catch (error) {
      return next(error);
    }
  });

  router.get("/", autenticar(db), async (req, res, next) => {
    try {
      const pedidos = await listarPedidos(db, usuarioDe(req));
      return res.status(200).json({ pedidos });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:id", autenticar(db), async (req, res, next) => {
    const pedidoId = leerIdPositivo(req.params.id);
    if (pedidoId === null) {
      return res.status(404).json({ error: "Pedido no encontrado" });
    }

    try {
      const pedido = await obtenerPedido(db, usuarioDe(req), pedidoId);
      return res.status(200).json(pedido);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
