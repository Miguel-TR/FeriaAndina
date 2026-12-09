import { describe, expect, it } from "vitest";
import {
  calcularSubtotal,
  calcularTotal,
  esTransicionValida,
} from "../src/servicios/pedidos.js";
import type { EstadoPedido } from "../data/pedidos.js";

describe("cálculos de pedidos", () => {
  it("calcula el subtotal de un ítem", () => {
    expect(calcularSubtotal(3, 1200)).toBe(3600);
  });

  it("calcula el total sumando los subtotales", () => {
    const total = calcularTotal([
      { productoId: 1, cantidad: 2, precioUnitario: 1200, subtotal: 2400 },
      { productoId: 2, cantidad: 1, precioUnitario: 850, subtotal: 850 },
    ]);

    expect(total).toBe(3250);
  });

  it("permite cantidad igual al stock disponible en el cálculo", () => {
    expect(calcularSubtotal(8, 1200)).toBe(9600);
  });

  it("devuelve 0 cuando la cantidad es 0 para un producto sin stock", () => {
    expect(calcularSubtotal(0, 2000)).toBe(0);
    expect(calcularTotal([{ productoId: 3, cantidad: 0, precioUnitario: 2000, subtotal: 0 }])).toBe(0);
  });
});

describe("transiciones de estado de pedido", () => {
  const estados: EstadoPedido[] = ["recibido", "preparado", "entregado"];

  it.each([
    ["recibido", "preparado"],
    ["preparado", "entregado"],
  ] as const)("permite avanzar un paso: %s -> %s", (actual, siguiente) => {
    expect(esTransicionValida(actual, siguiente)).toBe(true);
  });

  it.each([
    ["recibido", "entregado"],
    ["preparado", "recibido"],
    ["entregado", "preparado"],
    ["entregado", "recibido"],
    ["recibido", "recibido"],
    ["preparado", "preparado"],
    ["entregado", "entregado"],
  ] as const)("rechaza transición inválida: %s -> %s", (actual, siguiente) => {
    expect(esTransicionValida(actual, siguiente)).toBe(false);
  });

  it("no permite ninguna transición desde entregado", () => {
    for (const siguiente of estados) {
      expect(esTransicionValida("entregado", siguiente)).toBe(false);
    }
  });
});
