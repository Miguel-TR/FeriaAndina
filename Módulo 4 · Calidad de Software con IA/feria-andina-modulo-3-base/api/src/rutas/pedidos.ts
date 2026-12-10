import { Router, type Request, type Response } from "express";
import { cooperativaAutenticada } from "../auth.js";
import {
  existeCooperativa,
  existeProducto,
  listarPedidos,
  obtenerPedido,
  type FiltrosPedido,
} from "../db/cliente.js";
import {
  ProductoDeOtraCooperativaError,
  ProductoNoEncontradoError,
  StockInsuficienteError,
  type ServicioPedidos,
} from "../servicios/pedidos.js";
import type { EstadoPedido } from "../tipos.js";
import { esEnteroPositivo, parsearEnteroPositivo } from "../validacion.js";

const ESTADOS: readonly EstadoPedido[] = [
  "pendiente",
  "preparado",
  "entregado",
  "cancelado",
];

const ESTADOS_DE_CAMBIO: readonly EstadoPedido[] = [
  "preparado",
  "entregado",
  "cancelado",
];

const LARGO_MAXIMO_TEXTO = 120;

function esEstadoPedido(valor: unknown): valor is EstadoPedido {
  return (
    typeof valor === "string" &&
    (ESTADOS as readonly string[]).includes(valor)
  );
}

function esEstadoDeCambio(valor: unknown): valor is EstadoPedido {
  return (
    typeof valor === "string" &&
    (ESTADOS_DE_CAMBIO as readonly string[]).includes(valor)
  );
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esTextoNoVacio(valor: unknown): valor is string {
  return (
    typeof valor === "string" &&
    valor.trim().length > 0 &&
    valor.length <= LARGO_MAXIMO_TEXTO
  );
}

interface ItemPedidoEntrada {
  productoId: number;
  cantidad: number;
}

interface PedidoEntrada {
  cooperativaId?: number;
  clienteNombre: string;
  clienteContacto: string;
  items: ItemPedidoEntrada[];
}

type ResultadoEntrada =
  | { ok: true; pedido: PedidoEntrada }
  | { ok: false; error: string };

function parsearPedido(cuerpo: unknown): ResultadoEntrada {
  if (!esObjeto(cuerpo)) {
    return { ok: false, error: "El cuerpo del pedido es inválido" };
  }

  if (!Array.isArray(cuerpo.items) || cuerpo.items.length === 0) {
    return { ok: false, error: "El pedido no tiene productos" };
  }

  const cooperativaId = cuerpo.cooperativaId;
  if (cooperativaId !== undefined && !esEnteroPositivo(cooperativaId)) {
    return { ok: false, error: "cooperativaId inválido" };
  }

  if (!esTextoNoVacio(cuerpo.clienteNombre)) {
    return { ok: false, error: "clienteNombre inválido" };
  }

  if (!esTextoNoVacio(cuerpo.clienteContacto)) {
    return { ok: false, error: "clienteContacto inválido" };
  }

  const items: ItemPedidoEntrada[] = [];
  const productosVistos = new Set<number>();

  for (const item of cuerpo.items) {
    if (!esObjeto(item)) {
      return { ok: false, error: "items inválido" };
    }
    if (!esEnteroPositivo(item.productoId)) {
      return { ok: false, error: "productoId inválido" };
    }
    if (!esEnteroPositivo(item.cantidad)) {
      return { ok: false, error: "cantidad inválida" };
    }
    if (productosVistos.has(item.productoId)) {
      return { ok: false, error: "productoId repetido" };
    }

    productosVistos.add(item.productoId);
    items.push({ productoId: item.productoId, cantidad: item.cantidad });
  }

  return {
    ok: true,
    pedido: {
      cooperativaId,
      clienteNombre: cuerpo.clienteNombre,
      clienteContacto: cuerpo.clienteContacto,
      items,
    },
  };
}

function leerIdPedido(req: Request, res: Response): number | null {
  const pedidoId = parsearEnteroPositivo(req.params.id);
  if (pedidoId === null) {
    res.status(400).json({ error: "Identificador de pedido inválido" });
    return null;
  }
  return pedidoId;
}

interface ErrorMapeado {
  estado: number;
  mensaje: string;
}

function mapearErrorPedido(error: unknown): ErrorMapeado | null {
  if (error instanceof StockInsuficienteError) {
    return { estado: 409, mensaje: error.message };
  }
  if (error instanceof ProductoDeOtraCooperativaError) {
    return { estado: 409, mensaje: error.message };
  }
  if (error instanceof ProductoNoEncontradoError) {
    return { estado: 404, mensaje: error.message };
  }
  return null;
}

export function crearRouterPedidos(servicio: ServicioPedidos): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    const cooperativaId = cooperativaAutenticada(req);
    const filtros: FiltrosPedido = { cooperativaId };

    if (req.query.cooperativaId !== undefined) {
      const solicitada = parsearEnteroPositivo(req.query.cooperativaId);
      if (solicitada === null) {
        return res.status(400).json({ error: "cooperativaId inválido" });
      }
      if (solicitada !== cooperativaId) {
        return res
          .status(403)
          .json({ error: "No autorizado para operar con otra cooperativa" });
      }
    }

    if (req.query.estado !== undefined) {
      if (!esEstadoPedido(req.query.estado)) {
        return res.status(400).json({ error: "Estado de pedido inválido" });
      }
      filtros.estado = req.query.estado;
    }

    try {
      const pedidos = await listarPedidos(filtros);
      return res.status(200).json(pedidos);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", async (req, res, next) => {
    const cooperativaId = cooperativaAutenticada(req);
    const resultado = parsearPedido(req.body);
    if (!resultado.ok) {
      return res.status(400).json({ error: resultado.error });
    }

    const { pedido } = resultado;
    if (
      pedido.cooperativaId !== undefined &&
      pedido.cooperativaId !== cooperativaId
    ) {
      return res
        .status(403)
        .json({ error: "No autorizado para operar con otra cooperativa" });
    }

    const datosPedido = { ...pedido, cooperativaId };

    try {
      if (!(await existeCooperativa(cooperativaId))) {
        return res.status(404).json({ error: "Cooperativa no encontrada" });
      }

      for (const item of datosPedido.items) {
        if (!(await existeProducto(item.productoId))) {
          return res.status(404).json({ error: "Producto no encontrado" });
        }
      }

      const creado = await servicio.crearPedido(datosPedido);
      return res.status(201).json(creado);
    } catch (error) {
      const mapeado = mapearErrorPedido(error);
      if (mapeado !== null) {
        return res.status(mapeado.estado).json({ error: mapeado.mensaje });
      }
      return next(error);
    }
  });

  router.get("/:id", async (req, res, next) => {
    const cooperativaId = cooperativaAutenticada(req);
    const pedidoId = leerIdPedido(req, res);
    if (pedidoId === null) {
      return;
    }

    try {
      const pedido = await obtenerPedido(pedidoId);
      if (pedido === null || pedido.cooperativaId !== cooperativaId) {
        return res.status(404).json({ error: "Pedido no encontrado" });
      }
      return res.status(200).json(pedido);
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:id/estado", async (req, res, next) => {
    const cooperativaId = cooperativaAutenticada(req);
    const pedidoId = leerIdPedido(req, res);
    if (pedidoId === null) {
      return;
    }

    const cuerpo: unknown = req.body;
    const estado = esObjeto(cuerpo) ? cuerpo.estado : undefined;
    if (!esEstadoDeCambio(estado)) {
      return res.status(400).json({ error: "Estado de pedido inválido" });
    }

    try {
      const pedido = await obtenerPedido(pedidoId);
      if (pedido === null || pedido.cooperativaId !== cooperativaId) {
        return res.status(404).json({ error: "Pedido no encontrado" });
      }

      // TODO: validar la transición de estado (409) y devolver el stock al
      // cancelar, dentro de la misma transacción.
      return res
        .status(501)
        .json({ error: "Cambio de estado no implementado" });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
