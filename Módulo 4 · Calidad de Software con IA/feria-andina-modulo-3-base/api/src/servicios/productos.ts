import { db } from "../db/cliente.js";
import type { ProductoCatalogo } from "../tipos.js";

/**
 * Cantidad fija de productos que devuelve cada página del catálogo.
 *
 * @example
 * const offset = (pagina - 1) * PRODUCTOS_POR_PAGINA; // pagina 3 -> 40
 */
export const PRODUCTOS_POR_PAGINA = 20;

const CONSULTA_PRODUCTOS = `
  SELECT id, nombre, precio, stock, categoria
  FROM productos
  WHERE cooperativa_id = $1
  ORDER BY nombre
  LIMIT $2 OFFSET $3
`;

/**
 * Lista los productos de una cooperativa, ordenados por nombre y paginados
 * de a {@link PRODUCTOS_POR_PAGINA} resultados.
 *
 * Ejecuta una única consulta parametrizada ($1, $2, $3) y trae solo las
 * columnas que consume el frontend: id, nombre, precio, stock y categoria.
 * No valida sus argumentos: la ruta debe garantizar que ambos sean enteros
 * positivos antes de llamarla.
 *
 * @param cooperativaId - Identificador de la cooperativa (entero positivo).
 * @param pagina - Número de página, empezando en 1. Por defecto, 1.
 * @returns Los productos de la página pedida; un arreglo vacío si no hay más.
 * @throws Propaga el error del cliente de base de datos si la consulta falla.
 *
 * @example
 * // Primera página (hasta 20 productos) de la cooperativa 10
 * const productos = await listarProductos(10);
 * // [{ id: 9, nombre: "Harina de algarroba", precio: 2300, stock: 15, categoria: "Almacén" }, ...]
 *
 * @example
 * // Segunda página: productos 21 a 40
 * const siguientes = await listarProductos(10, 2);
 */
export async function listarProductos(
  cooperativaId: number,
  pagina = 1,
): Promise<ProductoCatalogo[]> {
  const offset = (pagina - 1) * PRODUCTOS_POR_PAGINA;
  const resultado = await db.query<ProductoCatalogo>(CONSULTA_PRODUCTOS, [
    cooperativaId,
    PRODUCTOS_POR_PAGINA,
    offset,
  ]);
  return resultado.rows;
}
