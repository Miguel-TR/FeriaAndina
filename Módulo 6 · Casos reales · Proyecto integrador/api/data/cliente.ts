import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite, types } from "@electric-sql/pglite";

export type ValorSql = string | number | boolean | Date | null;

export type Fila = Record<string, unknown>;

export interface ResultadoConsulta<T extends object> {
  rows: T[];
  /** Filas afectadas por INSERT, UPDATE o DELETE; 0 en un SELECT. */
  filasAfectadas: number;
}

/** Lo mínimo para consultar: lo cumplen el cliente y una transacción abierta. */
export interface Consultor {
  query<T extends object = Fila>(
    texto: string,
    valores?: readonly ValorSql[],
  ): Promise<ResultadoConsulta<T>>;
}

export interface ClienteDb extends Consultor {
  /**
   * Ejecuta `trabajo` en una transacción: confirma si resuelve y
   * revierte todo si lanza, propagando el mismo error.
   */
  transaccion<T>(trabajo: (tx: Consultor) => Promise<T>): Promise<T>;
  cerrar(): Promise<void>;
}

export interface OpcionesClienteDb {
  /** Carpeta de datos; si se omite, la base vive en memoria. */
  carpetaDatos?: string;
}

export const CARPETA_DATOS_POR_DEFECTO = fileURLToPath(
  new URL("../.pgdata", import.meta.url),
);

interface EjecutorPg {
  query<T>(
    texto: string,
    valores?: ValorSql[],
  ): Promise<{ rows: T[]; affectedRows?: number }>;
}

function crearConsultor(ejecutor: EjecutorPg): Consultor {
  return {
    async query<T extends object = Fila>(
      texto: string,
      valores: readonly ValorSql[] = [],
    ) {
      const resultado = await ejecutor.query<T>(texto, [...valores]);
      return {
        rows: resultado.rows,
        filasAfectadas: resultado.affectedRows ?? 0,
      };
    },
  };
}

export async function crearClienteDb(
  opciones: OpcionesClienteDb = {},
): Promise<ClienteDb> {
  if (opciones.carpetaDatos !== undefined) {
    await mkdir(opciones.carpetaDatos, { recursive: true });
  }

  const pg = await PGlite.create(opciones.carpetaDatos, {
    parsers: {
      [types.NUMERIC]: (valor: string) => Number(valor),
    },
  });

  return {
    ...crearConsultor(pg),
    transaccion<T>(trabajo: (tx: Consultor) => Promise<T>) {
      return pg.transaction((tx) => trabajo(crearConsultor(tx)));
    },
    cerrar() {
      return pg.close();
    },
  };
}
