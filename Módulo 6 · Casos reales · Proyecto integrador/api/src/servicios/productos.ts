import type { Consultor } from "../../data/cliente.js";
import {
  actualizarProducto,
  darDeBajaProducto as darDeBajaProductoEnBase,
  insertarProducto,
  listarPorCooperativa,
  listarProductosPorCooperativa,
  type DatosProducto,
  type ProductoCatalogo,
  type ProductoPropio,
} from "../../data/productos.js";
import { ErrorDeDominio } from "../dominio/errores.js";
import { calcularTotalPaginas, TAMANO_PAGINA } from "./paginacion.js";

const LARGO_MAXIMO_NOMBRE = 120;
const LARGO_MAXIMO_CATEGORIA = 60;

export interface ListadoProductos {
  productos: ProductoCatalogo[];
  pagina: number;
  total: number;
  totalPaginas: number;
}

export type ResultadoDatosProducto =
  | { valido: true; datos: DatosProducto }
  | { valido: false; error: string };

function leerCampo(cuerpo: unknown, campo: string): unknown {
  return typeof cuerpo === "object" && cuerpo !== null && campo in cuerpo
    ? (cuerpo as Record<string, unknown>)[campo]
    : undefined;
}

function leerTexto(cuerpo: unknown, campo: string, largoMaximo: number): string | null {
  const valor = leerCampo(cuerpo, campo);
  if (typeof valor !== "string") {
    return null;
  }

  const texto = valor.trim();
  return texto.length > 0 && texto.length <= largoMaximo ? texto : null;
}

export function leerDatosProducto(cuerpo: unknown): ResultadoDatosProducto {
  const nombre = leerTexto(cuerpo, "nombre", LARGO_MAXIMO_NOMBRE);
  if (nombre === null) {
    return { valido: false, error: "nombre inválido" };
  }

  const categoria = leerTexto(cuerpo, "categoria", LARGO_MAXIMO_CATEGORIA);
  if (categoria === null) {
    return { valido: false, error: "categoria inválida" };
  }

  const precio = leerCampo(cuerpo, "precio");
  if (typeof precio !== "number" || !Number.isFinite(precio) || precio < 0) {
    return { valido: false, error: "precio inválido" };
  }

  const stock = leerCampo(cuerpo, "stock");
  if (typeof stock !== "number" || !Number.isSafeInteger(stock) || stock < 0) {
    return { valido: false, error: "stock inválido" };
  }

  return { valido: true, datos: { nombre, categoria, precio, stock } };
}

export async function listarProductos(
  db: Consultor,
  opciones: { cooperativaId: number; pagina: number },
): Promise<ListadoProductos> {
  const offset = (opciones.pagina - 1) * TAMANO_PAGINA;
  const { items, total } = await listarProductosPorCooperativa(db, {
    cooperativaId: opciones.cooperativaId,
    limite: TAMANO_PAGINA,
    offset,
  });

  return {
    productos: items,
    pagina: opciones.pagina,
    total,
    totalPaginas: calcularTotalPaginas(total, TAMANO_PAGINA),
  };
}

export function listarProductosPropios(
  db: Consultor,
  cooperativaId: number,
): Promise<ProductoPropio[]> {
  return listarPorCooperativa(db, cooperativaId);
}

export function crearProducto(
  db: Consultor,
  opciones: { cooperativaId: number; datos: DatosProducto },
): Promise<ProductoPropio> {
  return insertarProducto(db, opciones.cooperativaId, opciones.datos);
}

export async function editarProducto(
  db: Consultor,
  opciones: { id: number; cooperativaId: number; datos: DatosProducto },
): Promise<ProductoPropio> {
  const actualizado = await actualizarProducto(db, opciones);
  if (actualizado === null) {
    throw new ErrorDeDominio("Producto no encontrado", 404);
  }
  return actualizado;
}

export async function darDeBajaProducto(
  db: Consultor,
  opciones: { id: number; cooperativaId: number },
): Promise<void> {
  const dadoDeBaja = await darDeBajaProductoEnBase(db, opciones);
  if (!dadoDeBaja) {
    throw new ErrorDeDominio("Producto no encontrado", 404);
  }
}
