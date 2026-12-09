import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";
import { crearStore } from "./store.js";

function renderizarApp() {
  return render(
    <Provider store={crearStore()}>
      <App />
    </Provider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("muestra el formulario de login cuando no hay sesión", async () => {
    const fetchSimulado = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ estado: "ok" }),
    });
    vi.stubGlobal("fetch", fetchSimulado);

    renderizarApp();

    expect(screen.getByRole("heading", { name: "Feria Andina" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    expect(screen.getByLabelText("Email")).toBeVisible();
    expect(screen.getByLabelText("Clave")).toBeVisible();
    await waitFor(() => {
      expect(fetchSimulado).toHaveBeenCalledWith("/salud");
    });
  });

  it("muestra un aviso si la API no responde", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sin red")));

    renderizarApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos conectar con la API",
    );
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });

  it("muestra la vista del comprador después de iniciar sesión", async () => {
    const fetchSimulado = vi.fn((ruta: string) => {
      if (ruta === "/salud") {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ estado: "ok" }),
        });
      }
      if (ruta === "/auth/login") {
        return Promise.resolve({
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              token: "token-1",
              usuario: {
                id: 5,
                nombre: "Ana Gómez",
                email: "ana@feriaandina.example",
                rol: "comprador",
                cooperativaId: null,
              },
            }),
        });
      }
      return Promise.reject(new Error(`ruta inesperada: ${ruta}`));
    });
    vi.stubGlobal("fetch", fetchSimulado);

    renderizarApp();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@feriaandina.example" },
    });
    fireEvent.change(screen.getByLabelText("Clave"), {
      target: { value: "feria-demo-2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByText("Ana Gómez")).toBeVisible();
    expect(screen.getByText("Comprador")).toBeVisible();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Iniciar sesión" })).not.toBeInTheDocument();
  });
});
