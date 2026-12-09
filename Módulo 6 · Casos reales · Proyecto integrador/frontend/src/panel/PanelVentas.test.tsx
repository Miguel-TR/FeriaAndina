import { Provider } from "react-redux";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PanelVentas } from "./PanelVentas.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore } from "../store.js";
import type { ResumenVentas } from "../api/cliente.js";

const usuarioCooperativa = {
  token: "token-coop",
  usuario: {
    id: 2,
    nombre: "Cooperativa Los Andes",
    email: "coop@feriaandina.example",
    rol: "cooperativa" as const,
    cooperativaId: 1,
  },
};

const resumen: ResumenVentas = {
  porProducto: [
    {
      productoId: 2,
      nombre: "Quinoa",
      unidadesVendidas: 5,
      importeTotal: 4250,
    },
    {
      productoId: 1,
      nombre: "Miel de monte",
      unidadesVendidas: 3,
      importeTotal: 3600,
    },
  ],
  porMes: [
    {
      mes: "2026-01",
      cantidadPedidos: 2,
      unidadesVendidas: 8,
      importeTotal: 7850,
    },
    {
      mes: "2026-02",
      cantidadPedidos: 1,
      unidadesVendidas: 4,
      importeTotal: 3000,
    },
  ],
};

function respuestaJson(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(cuerpo),
  };
}

function renderizar() {
  const store = crearStore();
  store.dispatch(
    iniciarSesion.fulfilled(usuarioCooperativa, "req-sesion", {
      email: "coop@feriaandina.example",
      clave: "feria-demo-2026",
    }),
  );
  render(
    <Provider store={store}>
      <PanelVentas />
    </Provider>,
  );
  return { store };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PanelVentas", () => {
  it("renderiza ambas tablas con importes en pesos y meses en orden", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/panel/ventas") {
          return Promise.resolve(respuestaJson(resumen));
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    expect(await screen.findByText("Ventas por producto")).toBeInTheDocument();
    expect(screen.getByText("Ventas por mes")).toBeInTheDocument();
    expect(screen.getByText("Miel de monte")).toBeInTheDocument();
    expect(screen.getByText("Quinoa")).toBeInTheDocument();
    expect(screen.getAllByText(/\$\s?4\.250|\$4\.250/).length).toBeGreaterThan(0);

    const celdasMes = screen
      .getAllByRole("cell")
      .map((celda) => celda.textContent)
      .filter((texto) => texto === "2026-01" || texto === "2026-02");
    expect(celdasMes).toEqual(["2026-01", "2026-02"]);
  });

  it("muestra el estado vacío cuando no hay ventas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/panel/ventas") {
          return Promise.resolve(
            respuestaJson({ porProducto: [], porMes: [] }),
          );
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    expect(
      await screen.findByText(/Todavía no hay ventas registradas/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("muestra el error de la API con role=alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/panel/ventas") {
          return Promise.resolve(
            respuestaJson({ error: "No tenés permiso para esta acción" }, 403),
          );
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No tenés permiso para esta acción",
    );
  });
});
