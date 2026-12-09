import { describe, expect, it } from "vitest";
import { hashClave, verificarClave } from "../src/seguridad/claves.js";

describe("hashClave y verificarClave", () => {
  it("verifica la clave con la que se creó el hash", async () => {
    const hash = await hashClave("feria-2026");

    expect(await verificarClave("feria-2026", hash)).toBe(true);
  });

  it.each(["feria-2027", "Feria-2026", "feria-2026 ", ""])(
    "rechaza la clave %j",
    async (clave) => {
      const hash = await hashClave("feria-2026");

      expect(await verificarClave(clave, hash)).toBe(false);
    },
  );

  it("no incluye la clave en el hash y usa una sal nueva cada vez", async () => {
    const primero = await hashClave("feria-2026");
    const segundo = await hashClave("feria-2026");

    expect(primero).not.toContain("feria-2026");
    expect(primero).not.toBe(segundo);
  });

  it.each([
    "",
    "feria-2026",
    "scrypt$abcd",
    "scrypt$abcd$1234",
    "bcrypt$00112233445566778899aabbccddeeff$" + "0".repeat(128),
    "scrypt$00112233445566778899aabbccddeeff$" + "0".repeat(128) + "$extra",
  ])("rechaza un hash con formato inválido: %j", async (hash) => {
    expect(await verificarClave("feria-2026", hash)).toBe(false);
  });
});
