import type { Express } from "express";
import request from "supertest";
import semilla from "../../data/semilla.json" with { type: "json" };

/** Clave de los usuarios de ejemplo de la semilla. */
export const CLAVE_DE_EJEMPLO = semilla.usuarios[0].clave;

export const USUARIOS = {
  cooperativaQuebrada: "quebrada@feriaandina.example",
  cooperativaValle: "valle@feriaandina.example",
  compradoraAna: "ana@feriaandina.example",
  compradorBruno: "bruno@feriaandina.example",
} as const;

/**
 * Inicia sesión con un usuario de la semilla y devuelve su token.
 *
 * @example
 * const token = await iniciarSesionDePrueba(app, USUARIOS.compradoraAna);
 * await request(app).get("/auth/yo").set("Authorization", `Bearer ${token}`);
 */
export async function iniciarSesionDePrueba(app: Express, email: string): Promise<string> {
  const response = await request(app)
    .post("/auth/login")
    .send({ email, clave: CLAVE_DE_EJEMPLO });

  if (response.status !== 200 || typeof response.body.token !== "string") {
    throw new Error(`No se pudo iniciar sesión de prueba con ${email}`);
  }

  return response.body.token;
}
