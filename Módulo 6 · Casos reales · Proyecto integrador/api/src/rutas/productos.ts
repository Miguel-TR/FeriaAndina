import { Router, type Request } from "express";
import type { Consultor } from "../../data/cliente.js";
import { autenticar, usuarioDe } from "../middleware/autenticar.js";
import { exigirRol } from "../middleware/exigirRol.js";
import { leerIdPositivo, leerPagina } from "../servicios/paginacion.js";
import {
  crearProducto,
  darDeBajaProducto,
  editarProducto,
  leerDatosProducto,
  listarProductos,
  listarProductosPropios,
} from "../servicios/productos.js";

const SIN_COOPERATIVA = "El usuario no tiene una cooperativa asociada";

function cooperativaDelUsuario(req: Request): number | null {
  return usuarioDe(req).cooperativaId;
}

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

  router.post("/", autenticar(db), exigirRol("cooperativa"), async (req, res, next) => {
    const cooperativaId = cooperativaDelUsuario(req);
    if (cooperativaId === null) {
      return res.status(403).json({ error: SIN_COOPERATIVA });
    }

    const validacion = leerDatosProducto(req.body);
    if (!validacion.valido) {
      return res.status(400).json({ error: validacion.error });
    }

    try {
      const producto = await crearProducto(db, {
        cooperativaId,
        datos: validacion.datos,
      });
      return res.status(201).json(producto);
    } catch (error) {
      return next(error);
    }
  });

  router.put("/:id", autenticar(db), exigirRol("cooperativa"), async (req, res, next) => {
    const id = leerIdPositivo(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "id inválido" });
    }

    const cooperativaId = cooperativaDelUsuario(req);
    if (cooperativaId === null) {
      return res.status(403).json({ error: SIN_COOPERATIVA });
    }

    const validacion = leerDatosProducto(req.body);
    if (!validacion.valido) {
      return res.status(400).json({ error: validacion.error });
    }

    try {
      const producto = await editarProducto(db, {
        id,
        cooperativaId,
        datos: validacion.datos,
      });
      return res.status(200).json(producto);
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:id", autenticar(db), exigirRol("cooperativa"), async (req, res, next) => {
    const id = leerIdPositivo(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "id inválido" });
    }

    const cooperativaId = cooperativaDelUsuario(req);
    if (cooperativaId === null) {
      return res.status(403).json({ error: SIN_COOPERATIVA });
    }

    try {
      await darDeBajaProducto(db, { id, cooperativaId });
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

export function crearRutasMisProductos(db: Consultor): Router {
  const router = Router();

  router.get("/", autenticar(db), exigirRol("cooperativa"), async (req, res, next) => {
    const cooperativaId = cooperativaDelUsuario(req);
    if (cooperativaId === null) {
      return res.status(403).json({ error: SIN_COOPERATIVA });
    }

    try {
      const productos = await listarProductosPropios(db, cooperativaId);
      return res.status(200).json({ productos });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
