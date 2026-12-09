import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PedidosCooperativa } from "./PedidosCooperativa.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore } from "../store.js";
import type { Pedido } from "../api/cliente.js";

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

function pedido(estado: Pedido["estado"], id = 1): Pedido {
  return {
    id,
    cooperativaId: 1,
    compradorId: 5,
    estado,
    total: 2400,
    creadoEn: "2026-01-10T12:00:00.000Z",
    items: [
      { id: 1, productoId: 1, cantidad: 2, precioUnitario: 1200, subtotal: 2400 },
    ],
  };
}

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
      <PedidosCooperativa />
    </Provider>,
  );
  return { store };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PedidosCooperativa", () => {
  it("un pedido recibido muestra el botón para pasarlo a preparado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/pedidos") {
          return Promise.resolve(respuestaJson({ pedidos: [pedido("recibido")] }));
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    expect(await screen.findByText("Recibido")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Marcar como preparado" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Marcar como entregado" }),
    ).not.toBeInTheDocument();
  });

  it("al avanzar el estado, el botón pasa a ofrecer entregado", async () => {
    const fetchMock = vi.fn((ruta: string, init?: RequestInit) => {
      if (ruta === "/pedidos" && (!init || init.method === undefined)) {
        return Promise.resolve(respuestaJson({ pedidos: [pedido("recibido")] }));
      }
      if (ruta === "/pedidos/1/estado" && init?.method === "PATCH") {
        return Promise.resolve(respuestaJson(pedido("preparado")));
      }
      return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
    });
    vi.stubGlobal("fetch", fetchMock);
    renderizar();

    fireEvent.click(
      await screen.findByRole("button", { name: "Marcar como preparado" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Marcar como entregado" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Preparado")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/pedidos/1/estado",
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("un pedido entregado no muestra botón de avance", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/pedidos") {
          return Promise.resolve(respuestaJson({ pedidos: [pedido("entregado")] }));
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    expect(await screen.findByText("Entregado")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("muestra el error de la API con role=alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string, init?: RequestInit) => {
        if (ruta === "/pedidos" && (!init || init.method === undefined)) {
          return Promise.resolve(respuestaJson({ pedidos: [pedido("recibido")] }));
        }
        if (ruta === "/pedidos/1/estado" && init?.method === "PATCH") {
          return Promise.resolve(
            respuestaJson({ error: "Transición de estado no válida" }, 409),
          );
        }
        return Promise.reject(new Error(`Ruta inesperada: ${ruta}`));
      }),
    );
    renderizar();

    fireEvent.click(
      await screen.findByRole("button", { name: "Marcar como preparado" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Transición de estado no válida",
    );
    expect(screen.getByText("Recibido")).toBeInTheDocument();
  });
});
