import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { hashClave } from "../src/seguridad/claves.js";
import type { ClienteDb, Consultor } from "./cliente.js";
import semilla from "./semilla.json" with { type: "json" };

const RUTA_ESQUEMA = fileURLToPath(new URL("./esquema.sql", import.meta.url));

const TABLAS = [
  "items_pedido",
  "pedidos",
  "productos",
  "sesiones",
  "usuarios",
  "cooperativas",
].join(", ");

const hashesDeSemilla = new Map<string, string>();

async function hashDeSemilla(email: string, clave: string): Promise<string> {
  const guardado = hashesDeSemilla.get(email);
  if (guardado !== undefined) {
    return guardado;
  }

  const hash = await hashClave(clave);
  hashesDeSemilla.set(email, hash);
  return hash;
}

export async function existeEsquema(db: Consultor): Promise<boolean> {
  const resultado = await db.query<{ existe: boolean }>(
    "SELECT to_regclass('public.cooperativas') IS NOT NULL AS existe",
  );
  return resultado.rows[0]?.existe === true;
}

export async function crearEsquema(db: ClienteDb): Promise<void> {
  const contenido = await readFile(RUTA_ESQUEMA, "utf8");
  const sentencias = contenido
    .split(";")
    .map((sentencia) => sentencia.trim())
    .filter((sentencia) => sentencia.length > 0);

  await db.transaccion(async (tx) => {
    for (const sentencia of sentencias) {
      await tx.query(sentencia);
    }
  });
}

export async function borrarEsquema(db: Consultor): Promise<void> {
  await db.query(`DROP TABLE IF EXISTS ${TABLAS} CASCADE`);
}

export async function vaciarDatos(db: Consultor): Promise<void> {
  await db.query(`TRUNCATE ${TABLAS} RESTART IDENTITY CASCADE`);
}

export async function cargarSemilla(db: ClienteDb): Promise<void> {
  await db.transaccion(async (tx) => {
    const idPorCooperativa = new Map<string, number>();

    for (const cooperativa of semilla.cooperativas) {
      const resultado = await tx.query<{ id: number }>(
        "INSERT INTO cooperativas (nombre, localidad) VALUES ($1, $2) RETURNING id",
        [cooperativa.nombre, cooperativa.localidad],
      );
      idPorCooperativa.set(cooperativa.nombre, resultado.rows[0].id);
    }

    for (const usuario of semilla.usuarios) {
      await tx.query(
        `INSERT INTO usuarios (email, nombre, clave_hash, rol, cooperativa_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          usuario.email,
          usuario.nombre,
          await hashDeSemilla(usuario.email, usuario.clave),
          usuario.rol,
          usuario.cooperativa === null
            ? null
            : (idPorCooperativa.get(usuario.cooperativa) ?? null),
        ],
      );
    }

    for (const producto of semilla.productos) {
      const cooperativaId = idPorCooperativa.get(producto.cooperativa);
      if (cooperativaId === undefined) {
        throw new Error(
          `La semilla referencia una cooperativa inexistente: ${producto.cooperativa}`,
        );
      }

      await tx.query(
        `INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          cooperativaId,
          producto.nombre,
          producto.categoria,
          producto.precio,
          producto.stock,
        ],
      );
    }
  });
}

/** Crea el esquema y carga la semilla solo si la base está vacía. */
export async function prepararBase(db: ClienteDb): Promise<void> {
  if (await existeEsquema(db)) {
    return;
  }

  await crearEsquema(db);
  await cargarSemilla(db);
}

/** Deja la base como recién creada: esquema nuevo y datos de la semilla. */
export async function reiniciarBase(db: ClienteDb): Promise<void> {
  await borrarEsquema(db);
  await crearEsquema(db);
  await cargarSemilla(db);
}
