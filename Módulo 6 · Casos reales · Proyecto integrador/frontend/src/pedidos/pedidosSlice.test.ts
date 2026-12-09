import { describe, expect, it } from "vitest";
import reducer, {
  avanzarEstadoPedido,
  cargarPedidosCooperativa,
} from "./pedidosSlice.js";
import type { Pedido } from "../api/cliente.js";

const pedido: Pedido = {
  id: 1,
  cooperativaId: 1,
  compradorId: 5,
  estado: "recibido",
  total: 1000,
  creadoEn: "2026-01-10T12:00:00.000Z",
  items: [
    { id: 1, productoId: 1, cantidad: 1, precioUnitario: 1000, subtotal: 1000 },
  ],
};

const estadoInicial = reducer(undefined, { type: "@@init" });

describe("pedidosSlice", () => {
  it("carga pedidos con éxito", () => {
    const estado = reducer(
      estadoInicial,
      cargarPedidosCooperativa.fulfilled([pedido], "req", undefined),
    );

    expect(estado.estado).toBe("exito");
    expect(estado.pedidos).toEqual([pedido]);
    expect(estado.error).toBeNull();
  });

  it("marca error al fallar la carga", () => {
    const estado = reducer(
      estadoInicial,
      cargarPedidosCooperativa.rejected(null, "req", undefined, "Sin conexión"),
    );

    expect(estado.estado).toBe("error");
    expect(estado.pedidos).toEqual([]);
    expect(estado.error).toBe("Sin conexión");
  });

  it("actualiza el pedido en la lista al avanzar su estado", () => {
    const conPedidos = reducer(
      estadoInicial,
      cargarPedidosCooperativa.fulfilled([pedido], "req", undefined),
    );
    const actualizado: Pedido = { ...pedido, estado: "preparado" };

    const estado = reducer(
      conPedidos,
      avanzarEstadoPedido.fulfilled(actualizado, "req", {
        pedidoId: 1,
        estado: "preparado",
      }),
    );

    expect(estado.pedidos[0].estado).toBe("preparado");
    expect(estado.avanzandoId).toBeNull();
  });

  it("registra el error de la API al fallar el avance", () => {
    const conPedidos = reducer(
      estadoInicial,
      cargarPedidosCooperativa.fulfilled([pedido], "req", undefined),
    );

    const estado = reducer(
      conPedidos,
      avanzarEstadoPedido.rejected(null, "req", { pedidoId: 1, estado: "preparado" }, "Transición inválida"),
    );

    expect(estado.avanzandoId).toBeNull();
    expect(estado.error).toBe("Transición inválida");
    expect(estado.pedidos[0].estado).toBe("recibido");
  });
});
