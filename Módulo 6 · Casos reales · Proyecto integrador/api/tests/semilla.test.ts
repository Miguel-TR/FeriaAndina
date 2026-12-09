import { describe, expect, it } from "vitest";
import { crearClienteDb } from "../data/cliente.js";
import { existeEsquema, prepararBase, reiniciarBase } from "../data/preparar.js";
import semilla from "../data/semilla.json" with { type: "json" };
import { verificarClave } from "../src/seguridad/claves.js";
import { usarBaseDePrueba } from "./ayudas/base.js";

describe("datos de ejemplo", () => {
  const base = usarBaseDePrueba();

  async function contar(tabla: "cooperativas" | "usuarios" | "productos" | "pedidos") {
    const resultado = await base().query<{ total: number }>(
      `SELECT count(*)::int AS total FROM ${tabla}`,
    );
    return resultado.rows[0].total;
  }

  it("carga cooperativas, usuarios y productos, sin pedidos", async () => {
    expect(await contar("cooperativas")).toBe(4);
    expect(await contar("usuarios")).toBe(6);
    expect(await contar("productos")).toBe(12);
    expect(await contar("pedidos")).toBe(0);
  });

  it("asocia cada producto a su cooperativa", async () => {
    const resultado = await base().query<{ cooperativa: string; productos: number }>(
      `SELECT c.nombre AS cooperativa, count(p.id)::int AS productos
       FROM cooperativas c
       JOIN productos p ON p.cooperativa_id = c.id
       GROUP BY c.nombre
       ORDER BY c.nombre`,
    );

    expect(resultado.rows).toEqual([
      { cooperativa: "Manos de la Quebrada", productos: 3 },
      { cooperativa: "Raíces del Monte", productos: 3 },
      { cooperativa: "Sabores del Valle", productos: 3 },
      { cooperativa: "Textiles del Norte", productos: 3 },
    ]);
  });

  it("crea un usuario por cooperativa y dos compradores", async () => {
    const resultado = await base().query<{ rol: string; total: number; conCooperativa: number }>(
      `SELECT rol, count(*)::int AS total, count(cooperativa_id)::int AS "conCooperativa"
       FROM usuarios GROUP BY rol ORDER BY rol`,
    );

    expect(resultado.rows).toEqual([
      { rol: "comprador", total: 2, conCooperativa: 0 },
      { rol: "cooperativa", total: 4, conCooperativa: 4 },
    ]);
  });

  it("guarda las claves como hash y nunca en texto plano", async () => {
    const claveDeEjemplo = semilla.usuarios[0].clave;
    const resultado = await base().query<{ clave_hash: string }>(
      "SELECT clave_hash FROM usuarios WHERE email = $1",
      ["ana@feriaandina.example"],
    );
    const hash = resultado.rows[0].clave_hash;

    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(hash).not.toContain(claveDeEjemplo);
    expect(await verificarClave(claveDeEjemplo, hash)).toBe(true);
    expect(await verificarClave("otra-clave", hash)).toBe(false);
  });

  it("usa una sal distinta para cada usuario", async () => {
    const resultado = await base().query<{ clave_hash: string }>(
      "SELECT clave_hash FROM usuarios",
    );
    const hashes = new Set(resultado.rows.map((fila) => fila.clave_hash));

    expect(hashes.size).toBe(6);
  });

  it("prepararBase no duplica datos si la base ya está preparada", async () => {
    await base().query("UPDATE productos SET stock = 1 WHERE id = 1");

    await prepararBase(base());
    const stock = await base().query<{ stock: number }>(
      "SELECT stock FROM productos WHERE id = 1",
    );

    expect(await contar("productos")).toBe(12);
    expect(stock.rows[0].stock).toBe(1);
  });

  it("reiniciarBase vuelve a los datos de la semilla", async () => {
    await base().query("UPDATE productos SET stock = 1 WHERE id = 1");
    await base().query("DELETE FROM productos WHERE id = 12");

    await reiniciarBase(base());
    const stock = await base().query<{ stock: number }>(
      "SELECT stock FROM productos WHERE id = 1",
    );

    expect(await contar("productos")).toBe(12);
    expect(stock.rows[0].stock).toBe(8);
  });
});

describe("prepararBase en una base nueva", () => {
  it("crea el esquema y carga la semilla", async () => {
    const db = await crearClienteDb();

    try {
      expect(await existeEsquema(db)).toBe(false);

      await prepararBase(db);
      const cooperativas = await db.query<{ total: number }>(
        "SELECT count(*)::int AS total FROM cooperativas",
      );

      expect(await existeEsquema(db)).toBe(true);
      expect(cooperativas.rows[0].total).toBe(4);
    } finally {
      await db.cerrar();
    }
  });
});
