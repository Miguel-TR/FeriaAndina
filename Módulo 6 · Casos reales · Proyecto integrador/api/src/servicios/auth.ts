import { randomBytes } from "node:crypto";
import type { Consultor } from "../../data/cliente.js";
import {
  borrarSesionesVencidas,
  buscarUsuarioDeSesion,
  crearSesion,
  revocarSesion,
} from "../../data/sesiones.js";
import { buscarUsuarioPorEmail } from "../../data/usuarios.js";
import { hashClave, verificarClave } from "../seguridad/claves.js";
import type { UsuarioAutenticado } from "../tipos.js";

/** Duración de una sesión: 8 horas. */
export const DURACION_SESION_SEGUNDOS = 8 * 60 * 60;

export interface SesionIniciada {
  token: string;
  usuario: UsuarioAutenticado;
}

let hashSenuelo: Promise<string> | undefined;

function obtenerHashSenuelo(): Promise<string> {
  hashSenuelo ??= hashClave(randomBytes(16).toString("hex"));
  return hashSenuelo;
}

/**
 * Verifica las credenciales y abre una sesión.
 *
 * No distingue entre email inexistente y clave incorrecta: en ambos casos
 * devuelve `null` y hace el mismo trabajo de verificación, para que ni la
 * respuesta ni el tiempo revelen si el email está registrado.
 *
 * @param email - Email ya normalizado (sin espacios y en minúsculas).
 * @returns El token de la sesión y el usuario, o `null` si las credenciales no son válidas.
 * @example
 * const sesion = await iniciarSesion(db, "ana@feriaandina.example", clave);
 * if (sesion === null) { ... responder 401 ... }
 */
export async function iniciarSesion(
  db: Consultor,
  email: string,
  clave: string,
): Promise<SesionIniciada | null> {
  const encontrado = await buscarUsuarioPorEmail(db, email);
  const claveCorrecta = await verificarClave(
    clave,
    encontrado?.claveHash ?? (await obtenerHashSenuelo()),
  );

  if (encontrado === null || !claveCorrecta) {
    return null;
  }

  const usuario: UsuarioAutenticado = {
    id: encontrado.id,
    nombre: encontrado.nombre,
    email: encontrado.email,
    rol: encontrado.rol,
    cooperativaId: encontrado.cooperativaId,
  };

  await borrarSesionesVencidas(db, usuario.id);
  const token = await crearSesion(db, usuario.id, DURACION_SESION_SEGUNDOS);
  return { token, usuario };
}

/**
 * Cierra la sesión del token. Si ya no existía, no hace nada.
 *
 * @example
 * await cerrarSesion(db, token);
 */
export async function cerrarSesion(db: Consultor, token: string): Promise<void> {
  await revocarSesion(db, token);
}

/**
 * Devuelve el usuario de una sesión vigente.
 *
 * @returns `null` si el token no corresponde a una sesión vigente.
 * @example
 * const usuario = await obtenerUsuarioActual(db, token);
 */
export function obtenerUsuarioActual(
  db: Consultor,
  token: string,
): Promise<UsuarioAutenticado | null> {
  return buscarUsuarioDeSesion(db, token);
}
