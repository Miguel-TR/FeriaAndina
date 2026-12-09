import { afterAll, beforeAll, beforeEach } from "vitest";
import { crearClienteDb, type ClienteDb } from "../../data/cliente.js";
import { cargarSemilla, crearEsquema, vaciarDatos } from "../../data/preparar.js";

/**
 * Crea una base en memoria para el archivo de tests y la deja con los datos
 * de la semilla antes de cada test. Devuelve una función para obtenerla.
 *
 * @example
 * const base = usarBaseDePrueba();
 * it("lee productos", async () => {
 *   const { rows } = await base().query("SELECT id FROM productos");
 * });
 */
export function usarBaseDePrueba(): () => ClienteDb {
  let db: ClienteDb | undefined;

  function obtener(): ClienteDb {
    if (db === undefined) {
      throw new Error("La base de prueba todavía no está lista");
    }
    return db;
  }

  beforeAll(async () => {
    db = await crearClienteDb();
    await crearEsquema(db);
  });

  beforeEach(async () => {
    await vaciarDatos(obtener());
    await cargarSemilla(obtener());
  });

  afterAll(async () => {
    await db?.cerrar();
  });

  return obtener;
}
