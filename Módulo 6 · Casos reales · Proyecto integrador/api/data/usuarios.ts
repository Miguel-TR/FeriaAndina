import type { UsuarioAutenticado } from "../src/tipos.js";
import type { Consultor } from "./cliente.js";

export interface UsuarioConClave extends UsuarioAutenticado {
  claveHash: string;
}

/**
 * Busca un usuario activo por su email (ya normalizado a minúsculas).
 *
 * @returns El usuario con el hash de su clave, o `null` si no existe o está inactivo.
 * @example
 * const usuario = await buscarUsuarioPorEmail(db, "ana@feriaandina.example");
 */
export async function buscarUsuarioPorEmail(
  db: Consultor,
  email: string,
): Promise<UsuarioConClave | null> {
  const resultado = await db.query<UsuarioConClave>(
    `SELECT id, nombre, email, rol,
            cooperativa_id AS "cooperativaId",
            clave_hash AS "claveHash"
     FROM usuarios
     WHERE email = $1 AND activo`,
    [email],
  );
  return resultado.rows[0] ?? null;
}
