import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { crearClienteDb } from "../data/cliente.js";
import { prepararBase } from "../data/preparar.js";
import { usarBaseDePrueba } from "./ayudas/base.js";

const PRODUCTO_MIEL = 1;
const PRODUCTO_QUINOA = 2;

describe("ClienteDb", () => {
  const base = usarBaseDePrueba();

  async function stockDe(productoId: number): Promise<number> {
    const resultado = await base().query<{ stock: number }>(
      "SELECT stock FROM productos WHERE id = $1",
      [productoId],
    );
    return resultado.rows[0].stock;
  }

  describe("query", () => {
    it("devuelve las filas de una consulta parametrizada", async () => {
      const resultado = await base().query<{ nombre: string }>(
        "SELECT nombre FROM productos WHERE cooperativa_id = $1 ORDER BY nombre LIMIT $2",
        [1, 2],
      );

      expect(resultado.rows).toEqual([
        { nombre: "Harina de algarroba" },
        { nombre: "Miel de monte" },
      ]);
    });

    it("trata un valor malicioso como dato y no como SQL", async () => {
      const resultado = await base().query(
        "SELECT id FROM productos WHERE nombre = $1",
        ["x' OR '1'='1"],
      );
      const total = await base().query<{ total: number }>(
        "SELECT count(*)::int AS total FROM productos",
      );

      expect(resultado.rows).toEqual([]);
      expect(total.rows[0].total).toBe(12);
    });

    it("devuelve los importes NUMERIC como number", async () => {
      const resultado = await base().query<{ precio: number }>(
        "SELECT precio FROM productos WHERE id = $1",
        [PRODUCTO_MIEL],
      );

      expect(resultado.rows[0].precio).toBe(1200);
    });

    it("conserva los decimales de un importe", async () => {
      await base().query("UPDATE productos SET precio = $1 WHERE id = $2", [
        1999.99,
        PRODUCTO_MIEL,
      ]);
      const resultado = await base().query<{ precio: number }>(
        "SELECT precio FROM productos WHERE id = $1",
        [PRODUCTO_MIEL],
      );

      expect(resultado.rows[0].precio).toBe(1999.99);
    });

    it("informa cuántas filas afectó una modificación", async () => {
      const existente = await base().query(
        "UPDATE productos SET stock = stock - 1 WHERE id = $1 AND cooperativa_id = $2",
        [PRODUCTO_MIEL, 1],
      );
      const ajeno = await base().query(
        "UPDATE productos SET stock = stock - 1 WHERE id = $1 AND cooperativa_id = $2",
        [PRODUCTO_MIEL, 2],
      );

      expect(existente.filasAfectadas).toBe(1);
      expect(ajeno.filasAfectadas).toBe(0);
      expect(await stockDe(PRODUCTO_MIEL)).toBe(7);
    });
  });

  describe("transaccion", () => {
    it("confirma los cambios y devuelve el resultado del trabajo", async () => {
      const devuelto = await base().transaccion(async (tx) => {
        await tx.query("UPDATE productos SET stock = stock - 2 WHERE id = $1", [
          PRODUCTO_MIEL,
        ]);
        await tx.query("UPDATE productos SET stock = stock - 3 WHERE id = $1", [
          PRODUCTO_QUINOA,
        ]);
        return "listo";
      });

      expect(devuelto).toBe("listo");
      expect(await stockDe(PRODUCTO_MIEL)).toBe(6);
      expect(await stockDe(PRODUCTO_QUINOA)).toBe(7);
    });

    it("revierte todo si el trabajo lanza y propaga el mismo error", async () => {
      const falla = new Error("falla a mitad de la transacción");

      await expect(
        base().transaccion(async (tx) => {
          await tx.query("UPDATE productos SET stock = stock - 2 WHERE id = $1", [
            PRODUCTO_MIEL,
          ]);
          throw falla;
        }),
      ).rejects.toBe(falla);

      expect(await stockDe(PRODUCTO_MIEL)).toBe(8);
    });

    it("revierte todo si una sentencia viola una restricción", async () => {
      await expect(
        base().transaccion(async (tx) => {
          await tx.query("UPDATE productos SET stock = stock - 2 WHERE id = $1", [
            PRODUCTO_MIEL,
          ]);
          await tx.query("UPDATE productos SET stock = stock - 99 WHERE id = $1", [
            PRODUCTO_QUINOA,
          ]);
        }),
      ).rejects.toMatchObject({ code: "23514" });

      expect(await stockDe(PRODUCTO_MIEL)).toBe(8);
      expect(await stockDe(PRODUCTO_QUINOA)).toBe(10);
    });

    it("la base sigue utilizable después de una transacción revertida", async () => {
      await base()
        .transaccion(async () => {
          throw new Error("revertir");
        })
        .catch(() => undefined);

      const resultado = await base().query(
        "UPDATE productos SET stock = stock - 1 WHERE id = $1",
        [PRODUCTO_MIEL],
      );

      expect(resultado.filasAfectadas).toBe(1);
      expect(await stockDe(PRODUCTO_MIEL)).toBe(7);
    });
  });
});

describe("crearClienteDb con carpeta de datos", () => {
  it("conserva los datos al cerrar y volver a abrir", async () => {
    const carpetaDatos = join(await mkdtemp(join(tmpdir(), "feria-andina-")), "pgdata");

    try {
      const primera = await crearClienteDb({ carpetaDatos });
      await prepararBase(primera);
      await primera.query("UPDATE productos SET stock = $1 WHERE id = $2", [
        3,
        PRODUCTO_MIEL,
      ]);
      await primera.cerrar();

      const segunda = await crearClienteDb({ carpetaDatos });
      await prepararBase(segunda);
      const resultado = await segunda.query<{ stock: number }>(
        "SELECT stock FROM productos WHERE id = $1",
        [PRODUCTO_MIEL],
      );
      await segunda.cerrar();

      expect(resultado.rows[0].stock).toBe(3);
    } finally {
      await rm(join(carpetaDatos, ".."), { recursive: true, force: true });
    }
  });
});
