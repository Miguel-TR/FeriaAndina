import express from "express";
import {
  crearAutenticacionDesdeEntorno,
  crearMiddlewareAutenticacion,
  type Autenticacion,
} from "./auth.js";
import { crearAlmacenPedidosArchivo } from "./db/almacenPedidos.js";
import { crearRouterPedidos } from "./rutas/pedidos.js";
import { productosRouter } from "./rutas/productos.js";
import {
  crearServicioPedidos,
  type ServicioPedidos,
} from "./servicios/pedidos.js";

export interface DependenciasApp {
  servicioPedidos?: ServicioPedidos;
  autenticacion?: Autenticacion;
}

export function crearApp(dependencias: DependenciasApp = {}) {
  const app = express();

  app.use(express.json());

  const servicioPedidos =
    dependencias.servicioPedidos ??
    crearServicioPedidos(crearAlmacenPedidosArchivo());
  const autenticacion =
    dependencias.autenticacion ?? crearAutenticacionDesdeEntorno();

  app.use("/productos", productosRouter);
  app.use(
    "/pedidos",
    crearMiddlewareAutenticacion(autenticacion),
    crearRouterPedidos(servicioPedidos),
  );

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

  return app;
}

export const app = crearApp();
