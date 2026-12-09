import { createHash, randomBytes } from "node:crypto";
import type { UsuarioAutenticado } from "../src/tipos.js";
import type { Consultor } from "./cliente.js";

const BYTES_TOKEN = 32;

/** SHA-256 del token: es lo único que se guarda en la tabla `sesiones`. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Crea una sesión para el usuario y devuelve su token opaco.
 * El token solo existe en la respuesta: en la base queda su hash.
 *
 * @example
 * const token = await crearSesion(db, usuario.id, 8 * 60 * 60);
 */
export async function crearSesion(
  db: Consultor,
  usuarioId: number,
  duracionSegundos: number,
): Promise<string> {
  const token = randomBytes(BYTES_TOKEN).toString("base64url");
  await db.query(
    `INSERT INTO sesiones (token_hash, usuario_id, vence_en)
     VALUES ($1, $2, now() + make_interval(secs => $3))`,
    [hashToken(token), usuarioId, duracionSegundos],
  );
  return token;
}

/**
 * Devuelve el usuario dueño de una sesión vigente.
 *
 * @returns `null` si el token no existe, la sesión venció o el usuario está inactivo.
 * @example
 * const usuario = await buscarUsuarioDeSesion(db, token);
 */
export async function buscarUsuarioDeSesion(
  db: Consultor,
  token: string,
): Promise<UsuarioAutenticado | null> {
  const resultado = await db.query<UsuarioAutenticado>(
    `SELECT u.id, u.nombre, u.email, u.rol,
            u.cooperativa_id AS "cooperativaId"
     FROM sesiones s
     JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = $1 AND s.vence_en > now() AND u.activo`,
    [hashToken(token)],
  );
  return resultado.rows[0] ?? null;
}

/**
 * Revoca la sesión del token.
 *
 * @returns `true` si había una sesión para revocar.
 */
export async function revocarSesion(db: Consultor, token: string): Promise<boolean> {
  const resultado = await db.query(
    "DELETE FROM sesiones WHERE token_hash = $1",
    [hashToken(token)],
  );
  return resultado.filasAfectadas > 0;
}

/** Borra las sesiones ya vencidas de un usuario. */
export async function borrarSesionesVencidas(
  db: Consultor,
  usuarioId: number,
): Promise<void> {
  await db.query(
    "DELETE FROM sesiones WHERE usuario_id = $1 AND vence_en <= now()",
    [usuarioId],
  );
}
