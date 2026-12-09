import { describe, expect, it } from "vitest";
import type { ClienteDb } from "../data/cliente.js";
import { usarBaseDePrueba } from "./ayudas/base.js";

const VIOLACION_NOT_NULL = "23502";
const VIOLACION_FK = "23503";
const VIOLACION_RESTRICT = "23001";
const VIOLACION_UNICO = "23505";
const VIOLACION_CHECK = "23514";

const COOPERATIVA_QUEBRADA = 1;
const COOPERATIVA_VALLE = 2;
const PRODUCTO_MIEL = 1;
const COMPRADORA_ANA = 5;

async function crearPedidoConItem(db: ClienteDb): Promise<number> {
  const pedido = await db.query<{ id: number }>(
    "INSERT INTO pedidos (cooperativa_id, comprador_id, total) VALUES ($1, $2, $3) RETURNING id",
    [COOPERATIVA_QUEBRADA, COMPRADORA_ANA, 2400],
  );
  const pedidoId = pedido.rows[0].id;
  await db.query(
    `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
     VALUES ($1, $2, $3, $4, $5)`,
    [pedidoId, PRODUCTO_MIEL, 2, 1200, 2400],
  );
  return pedidoId;
}

describe("esquema de la base", () => {
  const base = usarBaseDePrueba();

  describe("productos", () => {
    it("rechaza stock negativo", async () => {
      await expect(
        base().query("UPDATE productos SET stock = $1 WHERE id = $2", [-1, PRODUCTO_MIEL]),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("acepta stock en cero", async () => {
      const resultado = await base().query(
        "UPDATE productos SET stock = $1 WHERE id = $2",
        [0, PRODUCTO_MIEL],
      );

      expect(resultado.filasAfectadas).toBe(1);
    });

    it("rechaza precio negativo", async () => {
      await expect(
        base().query(
          "INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock) VALUES ($1, $2, $3, $4, $5)",
          [COOPERATIVA_QUEBRADA, "Api morada", "Almacén", -0.01, 1],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza un producto de una cooperativa inexistente", async () => {
      await expect(
        base().query(
          "INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock) VALUES ($1, $2, $3, $4, $5)",
          [999, "Api morada", "Almacén", 100, 1],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_FK });
    });

    it("nace activo y con fechas de alta y de modificación", async () => {
      const resultado = await base().query<{
        activo: boolean;
        creado_en: Date;
        actualizado_en: Date;
      }>(
        `INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING activo, creado_en, actualizado_en`,
        [COOPERATIVA_QUEBRADA, "Api morada", "Almacén", 100, 1],
      );

      expect(resultado.rows[0].activo).toBe(true);
      expect(resultado.rows[0].creado_en).toBeInstanceOf(Date);
      expect(resultado.rows[0].actualizado_en).toBeInstanceOf(Date);
    });

    it("no permite dos productos activos con el mismo nombre en una cooperativa", async () => {
      await expect(
        base().query(
          "INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock) VALUES ($1, $2, $3, $4, $5)",
          [COOPERATIVA_QUEBRADA, "Miel de monte", "Almacén", 1300, 2],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_UNICO });
    });

    it("permite repetir el nombre en otra cooperativa o después de una baja lógica", async () => {
      const enOtraCooperativa = await base().query(
        "INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock) VALUES ($1, $2, $3, $4, $5)",
        [COOPERATIVA_VALLE, "Miel de monte", "Almacén", 1300, 2],
      );
      await base().query("UPDATE productos SET activo = false WHERE id = $1", [
        PRODUCTO_MIEL,
      ]);
      const despuesDeLaBaja = await base().query(
        "INSERT INTO productos (cooperativa_id, nombre, categoria, precio, stock) VALUES ($1, $2, $3, $4, $5)",
        [COOPERATIVA_QUEBRADA, "Miel de monte", "Almacén", 1300, 2],
      );

      expect(enOtraCooperativa.filasAfectadas).toBe(1);
      expect(despuesDeLaBaja.filasAfectadas).toBe(1);
    });
  });

  describe("pedidos e ítems", () => {
    it("crea el pedido en estado recibido", async () => {
      const pedidoId = await crearPedidoConItem(base());

      const resultado = await base().query<{ estado: string }>(
        "SELECT estado FROM pedidos WHERE id = $1",
        [pedidoId],
      );

      expect(resultado.rows).toEqual([{ estado: "recibido" }]);
    });

    it.each(["preparado", "entregado"])("acepta el estado %s", async (estado) => {
      const pedidoId = await crearPedidoConItem(base());

      const resultado = await base().query(
        "UPDATE pedidos SET estado = $1 WHERE id = $2",
        [estado, pedidoId],
      );

      expect(resultado.filasAfectadas).toBe(1);
    });

    it.each(["pendiente", "cancelado", "RECIBIDO", ""])(
      "rechaza el estado %j",
      async (estado) => {
        const pedidoId = await crearPedidoConItem(base());

        await expect(
          base().query("UPDATE pedidos SET estado = $1 WHERE id = $2", [estado, pedidoId]),
        ).rejects.toMatchObject({ code: VIOLACION_CHECK });
      },
    );

    it.each([0, -1])("rechaza un ítem con cantidad %s", async (cantidad) => {
      const pedidoId = await crearPedidoConItem(base());

      await expect(
        base().query(
          `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [pedidoId, 2, cantidad, 850, 0],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza un subtotal que no es cantidad por precio unitario", async () => {
      const pedidoId = await crearPedidoConItem(base());

      await expect(
        base().query(
          `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [pedidoId, 2, 3, 850, 1000],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("no permite repetir un producto dentro del mismo pedido", async () => {
      const pedidoId = await crearPedidoConItem(base());

      await expect(
        base().query(
          `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [pedidoId, PRODUCTO_MIEL, 1, 1200, 1200],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_UNICO });
    });

    it("rechaza un pedido sin comprador", async () => {
      await expect(
        base().query(
          "INSERT INTO pedidos (cooperativa_id, comprador_id, total) VALUES ($1, $2, $3)",
          [COOPERATIVA_QUEBRADA, null, 100],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_NOT_NULL });
    });
  });

  describe("borrados", () => {
    it("no deja borrar una cooperativa con usuarios o productos", async () => {
      await expect(
        base().query("DELETE FROM cooperativas WHERE id = $1", [COOPERATIVA_QUEBRADA]),
      ).rejects.toMatchObject({ code: VIOLACION_RESTRICT });
    });

    it("no deja borrar un producto que figura en un pedido", async () => {
      await crearPedidoConItem(base());

      await expect(
        base().query("DELETE FROM productos WHERE id = $1", [PRODUCTO_MIEL]),
      ).rejects.toMatchObject({ code: VIOLACION_RESTRICT });
    });

    it("no deja borrar un comprador con pedidos", async () => {
      await crearPedidoConItem(base());

      await expect(
        base().query("DELETE FROM usuarios WHERE id = $1", [COMPRADORA_ANA]),
      ).rejects.toMatchObject({ code: VIOLACION_RESTRICT });
    });

    it("al borrar un pedido se borran sus ítems", async () => {
      const pedidoId = await crearPedidoConItem(base());

      await base().query("DELETE FROM pedidos WHERE id = $1", [pedidoId]);
      const items = await base().query(
        "SELECT id FROM items_pedido WHERE pedido_id = $1",
        [pedidoId],
      );

      expect(items.rows).toEqual([]);
    });

    it("al borrar un usuario se borran sus sesiones", async () => {
      await base().query(
        "INSERT INTO sesiones (token_hash, usuario_id, vence_en) VALUES ($1, $2, now() + interval '1 hour')",
        ["a".repeat(64), COMPRADORA_ANA],
      );

      await base().query("DELETE FROM usuarios WHERE id = $1", [COMPRADORA_ANA]);
      const sesiones = await base().query("SELECT token_hash FROM sesiones");

      expect(sesiones.rows).toEqual([]);
    });
  });

  describe("usuarios y sesiones", () => {
    it("rechaza un rol desconocido", async () => {
      await expect(
        base().query(
          "INSERT INTO usuarios (email, nombre, clave_hash, rol) VALUES ($1, $2, $3, $4)",
          ["admin@feriaandina.example", "Admin", "x", "admin"],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza un usuario de cooperativa sin cooperativa", async () => {
      await expect(
        base().query(
          "INSERT INTO usuarios (email, nombre, clave_hash, rol) VALUES ($1, $2, $3, $4)",
          ["nueva@feriaandina.example", "Nueva", "x", "cooperativa"],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza un comprador asociado a una cooperativa", async () => {
      await expect(
        base().query(
          "INSERT INTO usuarios (email, nombre, clave_hash, rol, cooperativa_id) VALUES ($1, $2, $3, $4, $5)",
          ["carla@feriaandina.example", "Carla", "x", "comprador", COOPERATIVA_QUEBRADA],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza un email repetido", async () => {
      await expect(
        base().query(
          "INSERT INTO usuarios (email, nombre, clave_hash, rol) VALUES ($1, $2, $3, $4)",
          ["ana@feriaandina.example", "Otra Ana", "x", "comprador"],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_UNICO });
    });

    it("rechaza un email con mayúsculas para que no haya duplicados por tipeo", async () => {
      await expect(
        base().query(
          "INSERT INTO usuarios (email, nombre, clave_hash, rol) VALUES ($1, $2, $3, $4)",
          ["Ana@FeriaAndina.example", "Otra Ana", "x", "comprador"],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza una sesión que vence antes de crearse", async () => {
      await expect(
        base().query(
          "INSERT INTO sesiones (token_hash, usuario_id, vence_en) VALUES ($1, $2, now() - interval '1 minute')",
          ["b".repeat(64), COMPRADORA_ANA],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_CHECK });
    });

    it("rechaza una sesión de un usuario inexistente", async () => {
      await expect(
        base().query(
          "INSERT INTO sesiones (token_hash, usuario_id, vence_en) VALUES ($1, $2, now() + interval '1 hour')",
          ["c".repeat(64), 999],
        ),
      ).rejects.toMatchObject({ code: VIOLACION_FK });
    });
  });
});
