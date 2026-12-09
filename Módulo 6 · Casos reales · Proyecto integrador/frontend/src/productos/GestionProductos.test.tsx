import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GestionProductos } from "./GestionProductos.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore, type AppStore } from "../store.js";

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

const productosIniciales = [
  {
    id: 1,
    nombre: "Miel de monte",
    precio: 2500,
    stock: 8,
    categoria: "Endulzantes",
    activo: true,
  },
];

function respuestaJson(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(cuerpo),
  };
}

function renderizar(): { store: AppStore } {
  const store = crearStore();
  store.dispatch(
    iniciarSesion.fulfilled(usuarioCooperativa, "req-sesion", {
      email: "coop@feriaandina.example",
      clave: "feria-demo-2026",
    }),
  );
  render(
    <Provider store={store}>
      <GestionProductos />
    </Provider>,
  );
  return { store };
}

function fetchConProductos(productos = productosIniciales) {
  return vi.fn((ruta: string, init?: RequestInit) => {
    if (ruta === "/mis-productos") {
      return Promise.resolve(respuestaJson({ productos }));
    }
    if (ruta === "/productos" && init?.method === "POST") {
      const datos = JSON.parse(String(init.body)) as Record<string, unknown>;
      return Promise.resolve(
        respuestaJson({ id: 99, ...datos, activo: true }, 201),
      );
    }
    const coincidenciaPut = /^\/productos\/(\d+)$/.exec(ruta);
    if (coincidenciaPut && init?.method === "PUT") {
      const datos = JSON.parse(String(init.body)) as Record<string, unknown>;
      return Promise.resolve(
        respuestaJson({ id: Number(coincidenciaPut[1]), ...datos, activo: true }),
      );
    }
    if (coincidenciaPut && init?.method === "DELETE") {
      return Promise.resolve({ ok: true, status: 204, text: async () => "" });
    }
    return Promise.reject(new Error(`ruta inesperada: ${ruta}`));
  });
}

function llenarFormulario(nombre: string, categoria: string, precio: string, stock: string) {
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: nombre } });
  fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: categoria } });
  fireEvent.change(screen.getByLabelText("Precio"), { target: { value: precio } });
  fireEvent.change(screen.getByLabelText("Stock"), { target: { value: stock } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GestionProductos", () => {
  it("carga y muestra los productos de la cooperativa", async () => {
    const fetchSimulado = fetchConProductos();
    vi.stubGlobal("fetch", fetchSimulado);

    renderizar();

    expect(await screen.findByText("Miel de monte")).toBeVisible();
    expect(screen.getByText(/Endulzantes/)).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/mis-productos",
      expect.objectContaining({
        headers: expect.any(Headers),
      }),
    );
  });

  it("muestra un aviso si la carga falla", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => JSON.stringify({ error: "Error interno" }),
      }),
    );

    renderizar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Error interno");
  });

  it("da de alta un producto y lo muestra en la lista", async () => {
    const fetchSimulado = fetchConProductos([]);
    vi.stubGlobal("fetch", fetchSimulado);

    renderizar();

    expect(await screen.findByText("Todavía no cargaste productos.")).toBeVisible();
    llenarFormulario("Queso cremoso", "Lácteos", "1800", "4");
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));

    expect(await screen.findByText("Queso cremoso")).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/productos",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          nombre: "Queso cremoso",
          categoria: "Lácteos",
          precio: 1800,
          stock: 4,
        }),
      }),
    );
  });

  it("edita un producto existente", async () => {
    const fetchSimulado = fetchConProductos();
    vi.stubGlobal("fetch", fetchSimulado);

    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));

    expect(screen.getByRole("heading", { name: "Editar producto" })).toBeVisible();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Miel de monte");

    llenarFormulario("Miel orgánica", "Endulzantes", "3000", "10");
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Miel orgánica")).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/productos/1",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({
          nombre: "Miel orgánica",
          categoria: "Endulzantes",
          precio: 3000,
          stock: 10,
        }),
      }),
    );
  });

  it("da de baja un producto tras confirmar", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchSimulado = fetchConProductos();
    vi.stubGlobal("fetch", fetchSimulado);

    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));

    await waitFor(() => {
      expect(screen.queryByText("Miel de monte")).not.toBeInTheDocument();
    });
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/productos/1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("no da de baja si el usuario cancela la confirmación", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchSimulado = fetchConProductos();
    vi.stubGlobal("fetch", fetchSimulado);

    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));

    expect(screen.getByText("Miel de monte")).toBeVisible();
    expect(fetchSimulado).not.toHaveBeenCalledWith(
      "/productos/1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
