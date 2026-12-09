import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Carrito } from "./Carrito.js";
import { agregarItem } from "./carritoSlice.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore } from "../store.js";
import type { ProductoCatalogo } from "../api/cliente.js";

const usuarioComprador = {
  token: "token-ana",
  usuario: {
    id: 5,
    nombre: "Ana Gómez",
    email: "ana@feriaandina.example",
    rol: "comprador" as const,
    cooperativaId: null,
  },
};

const producto: ProductoCatalogo = {
  id: 1,
  nombre: "Miel de monte",
  precio: 1000,
  stock: 5,
  categoria: "Endulzantes",
};

function respuestaJson(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(cuerpo),
  };
}

function renderizarCarrito(conProducto = true) {
  const store = crearStore();
  store.dispatch(
    iniciarSesion.fulfilled(usuarioComprador, "req-sesion", {
      email: "ana@feriaandina.example",
      clave: "x",
    }),
  );
  if (conProducto) {
    store.dispatch(agregarItem({ producto, cooperativaId: 1 }));
    store.dispatch(agregarItem({ producto, cooperativaId: 1 }));
  }
  render(
    <Provider store={store}>
      <Carrito />
    </Provider>,
  );
  return store;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Carrito", () => {
  it("muestra el total derivado al agregar y quitar", () => {
    const store = renderizarCarrito();

    expect(screen.getByText(/Total:/)).toHaveTextContent("$ 2.000");

    fireEvent.click(screen.getByRole("button", { name: "Quitar uno de Miel de monte" }));
    expect(screen.getByText(/Total:/)).toHaveTextContent("$ 1.000");

    fireEvent.click(screen.getByRole("button", { name: "Quitar" }));
    expect(screen.getByText("Todavía no agregaste productos.")).toBeVisible();
    expect(store.getState().carrito.items).toEqual([]);
  });

  it("confirma el pedido y muestra el éxito", async () => {
    const fetchSimulado = vi.fn().mockResolvedValue(
      respuestaJson(
        {
          id: 10,
          cooperativaId: 1,
          compradorId: 5,
          estado: "recibido",
          total: 2000,
          creadoEn: "2026-12-09T00:00:00Z",
          items: [],
        },
        201,
      ),
    );
    vi.stubGlobal("fetch", fetchSimulado);
    const store = renderizarCarrito();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Pedido confirmado",
    );
    expect(store.getState().carrito.items).toEqual([]);
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/pedidos",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ items: [{ productoId: 1, cantidad: 2 }] }),
      }),
    );
  });

  it("muestra role=alert cuando la API responde 409", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        text: async () => JSON.stringify({ error: "Stock insuficiente" }),
      }),
    );
    const store = renderizarCarrito();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Stock insuficiente");
    expect(store.getState().carrito.items).toHaveLength(1);
  });

  it("mantiene el botón deshabilitado con el carrito vacío", () => {
    renderizarCarrito(false);

    expect(screen.getByRole("button", { name: "Confirmar pedido" })).toBeDisabled();
  });
});
