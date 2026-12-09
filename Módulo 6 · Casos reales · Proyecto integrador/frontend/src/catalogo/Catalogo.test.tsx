import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Catalogo } from "./Catalogo.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore } from "../store.js";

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

const cooperativas = [
  { id: 1, nombre: "Cooperativa Los Andes", localidad: "Mendoza" },
  { id: 2, nombre: "Cooperativa del Valle", localidad: null },
];

const productos = [
  { id: 1, nombre: "Miel de monte", precio: 2500, stock: 2, categoria: "Endulzantes" },
  { id: 2, nombre: "Queso cremoso", precio: 1800, stock: 0, categoria: "Lácteos" },
];

function respuestaJson(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(cuerpo),
  };
}

function fetchCatalogo() {
  return vi.fn((ruta: string) => {
    if (ruta === "/cooperativas") {
      return Promise.resolve(
        respuestaJson({ cooperativas, pagina: 1, total: 2, totalPaginas: 1 }),
      );
    }
    if (ruta.startsWith("/productos?")) {
      return Promise.resolve(
        respuestaJson({ productos, pagina: 1, total: 2, totalPaginas: 1 }),
      );
    }
    return Promise.reject(new Error(`ruta inesperada: ${ruta}`));
  });
}

function renderizarCatalogo() {
  const store = crearStore();
  store.dispatch(
    iniciarSesion.fulfilled(usuarioComprador, "req-sesion", {
      email: "ana@feriaandina.example",
      clave: "x",
    }),
  );
  render(
    <Provider store={store}>
      <Catalogo />
    </Provider>,
  );
  return store;
}

async function elegirPrimeraCooperativa() {
  const selector = await screen.findByLabelText("Cooperativa");
  fireEvent.change(selector, { target: { value: "1" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Catalogo", () => {
  it("carga cooperativas y productos de la elegida", async () => {
    const fetchSimulado = fetchCatalogo();
    vi.stubGlobal("fetch", fetchSimulado);
    renderizarCatalogo();

    await elegirPrimeraCooperativa();

    expect(await screen.findByText("Miel de monte")).toBeVisible();
    expect(screen.getByText("Queso cremoso")).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/productos?cooperativaId=1&pagina=1",
      expect.anything(),
    );
  });

  it("deshabilita el botón de un producto agotado", async () => {
    vi.stubGlobal("fetch", fetchCatalogo());
    renderizarCatalogo();
    await elegirPrimeraCooperativa();

    expect(await screen.findByRole("button", { name: "Sin stock" })).toBeDisabled();
  });

  it("bloquea el botón al llegar al stock del producto", async () => {
    vi.stubGlobal("fetch", fetchCatalogo());
    const store = renderizarCatalogo();
    await elegirPrimeraCooperativa();

    fireEvent.click(await screen.findByRole("button", { name: "Agregar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Agregar" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "En el pedido" })).toBeDisabled();
    });
    expect(store.getState().carrito.items[0].cantidad).toBe(2);
  });

  it("muestra aviso de error si la API falla", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((ruta: string) => {
        if (ruta === "/cooperativas") {
          return Promise.resolve(
            respuestaJson({ cooperativas, pagina: 1, total: 2, totalPaginas: 1 }),
          );
        }
        return Promise.resolve({
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: "Error interno" }),
        });
      }),
    );
    renderizarCatalogo();
    await elegirPrimeraCooperativa();

    expect(await screen.findByRole("alert")).toHaveTextContent("Error interno");
  });
});
