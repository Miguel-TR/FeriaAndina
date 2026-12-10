import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type {
  Cliente,
  Cooperativa,
  EstadoPedido,
  Pedido,
  PedidoResumen,
  Producto,
} from "../tipos.js";

export interface ResultadoConsulta<T> {
  rows: T[];
}

export interface ClienteDb {
  query<T>(texto: string, valores?: unknown[]): Promise<ResultadoConsulta<T>>;
}

export interface CatalogoData {
  cooperativas: Cooperativa[];
  clientes: Cliente[];
  productos: Producto[];
  pedidos: Pedido[];
}

const rutaDatos = fileURLToPath(new URL("../../data/catalogo.json", import.meta.url));

async function cargarDatos(): Promise<CatalogoData> {
  const contenido = await readFile(rutaDatos, "utf8");
  return JSON.parse(contenido) as CatalogoData;
}

type Fila = Record<string, unknown>;

function aCamelCase(columna: string): string {
  return columna.replace(/_([a-z])/g, (_, letra: string) => letra.toUpperCase());
}

function resolverNumero(
  texto: string,
  patron: RegExp,
  valores: unknown[],
): number | undefined {
  const token = texto.match(patron)?.[1];
  if (token === undefined) {
    return undefined;
  }

  return Number(token.startsWith("$") ? valores[Number(token.slice(1)) - 1] : token);
}

function compararPor(columna: string) {
  return (a: Fila, b: Fila): number => {
    const valorA = a[columna];
    const valorB = b[columna];
    return typeof valorA === "number" && typeof valorB === "number"
      ? valorA - valorB
      : String(valorA).localeCompare(String(valorB), "es");
  };
}

export function crearClienteDbArchivo(): ClienteDb {
  return {
    async query<T>(texto: string, valores: unknown[] = []) {
      const datos = await cargarDatos();
      const cooperativaId = resolverNumero(
        texto,
        /cooperativa_id\s*=\s*(\$\d+|\d+)/i,
        valores,
      );
      const limite =
        resolverNumero(texto, /LIMIT\s+(\$\d+|\d+)/i, valores) ?? datos.productos.length;
      const desplazamiento =
        resolverNumero(texto, /OFFSET\s+(\$\d+|\d+)/i, valores) ?? 0;
      const orden = texto.match(/ORDER\s+BY\s+(\w+)/i)?.[1];
      const columnas = (texto.match(/SELECT\s+([\s\S]+?)\s+FROM/i)?.[1] ?? "*")
        .split(",")
        .map((columna) => aCamelCase(columna.trim()));

      const filas: Fila[] = datos.productos
        .filter((producto) => producto.cooperativaId === cooperativaId)
        .map((producto) => ({ ...producto }));

      if (orden !== undefined) {
        filas.sort(compararPor(aCamelCase(orden)));
      }

      const pagina = filas.slice(desplazamiento, desplazamiento + limite);
      const rows = columnas.includes("*")
        ? pagina
        : pagina.map((fila) =>
            Object.fromEntries(columnas.map((columna) => [columna, fila[columna]])),
          );

      return { rows: rows as T[] };
    },
  };
}

export const db: ClienteDb = crearClienteDbArchivo();

export async function existeCooperativa(cooperativaId: number): Promise<boolean> {
  const datos = await cargarDatos();
  return datos.cooperativas.some(
    (cooperativa) => cooperativa.id === cooperativaId,
  );
}

export async function existeProducto(productoId: number): Promise<boolean> {
  const datos = await cargarDatos();
  return datos.productos.some((producto) => producto.id === productoId);
}

export interface FiltrosPedido {
  cooperativaId?: number;
  estado?: EstadoPedido;
}

/**
 * Lista pedidos ordenados por fecha de creación descendente.
 *
 * Los datos de ejemplo todavía no tienen pedidos; la función devuelve un
 * arreglo vacío hasta que se implemente la creación (ver `rutas/pedidos.ts`).
 */
export async function listarPedidos(
  filtros: FiltrosPedido = {},
): Promise<PedidoResumen[]> {
  const datos = await cargarDatos();
  return datos.pedidos
    .filter(
      (pedido) =>
        (filtros.cooperativaId === undefined ||
          pedido.cooperativaId === filtros.cooperativaId) &&
        (filtros.estado === undefined || pedido.estado === filtros.estado),
    )
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
    .map(({ items: _items, ...resumen }) => resumen);
}

export async function obtenerPedido(
  pedidoId: number,
): Promise<Pedido | null> {
  const datos = await cargarDatos();
  return datos.pedidos.find((pedido) => pedido.id === pedidoId) ?? null;
}
