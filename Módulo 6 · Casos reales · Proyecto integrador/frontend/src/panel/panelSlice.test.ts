import { describe, expect, it } from "vitest";
import reducer, { cargarPanelVentas } from "./panelSlice.js";
import type { ResumenVentas } from "../api/cliente.js";

const resumen: ResumenVentas = {
  porProducto: [
    {
      productoId: 1,
      nombre: "Miel de monte",
      unidadesVendidas: 2,
      importeTotal: 2400,
    },
  ],
  porMes: [
    {
      mes: "2026-01",
      cantidadPedidos: 1,
      unidadesVendidas: 2,
      importeTotal: 2400,
    },
  ],
};

const estadoInicial = reducer(undefined, { type: "@@init" });

describe("panelSlice", () => {
  it("carga el resumen con éxito", () => {
    const estado = reducer(
      estadoInicial,
      cargarPanelVentas.fulfilled(resumen, "req", undefined),
    );

    expect(estado.estado).toBe("exito");
    expect(estado.resumen).toEqual(resumen);
    expect(estado.error).toBeNull();
  });

  it("marca error y limpia el resumen al fallar la carga", () => {
    const conDatos = reducer(
      estadoInicial,
      cargarPanelVentas.fulfilled(resumen, "req", undefined),
    );

    const estado = reducer(
      conDatos,
      cargarPanelVentas.rejected(null, "req", undefined, "Sin conexión"),
    );

    expect(estado.estado).toBe("error");
    expect(estado.resumen).toEqual({ porProducto: [], porMes: [] });
    expect(estado.error).toBe("Sin conexión");
  });
});
