import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Login } from "./Login.js";
import { crearStore } from "../store.js";

function renderizarLogin() {
  return render(
    <Provider store={crearStore()}>
      <Login />
    </Provider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Login", () => {
  it("envía las credenciales al iniciar sesión", async () => {
    const fetchSimulado = vi.fn().mockResolvedValue({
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
    vi.stubGlobal("fetch", fetchSimulado);

    renderizarLogin();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@feriaandina.example" },
    });
    fireEvent.change(screen.getByLabelText("Clave"), {
      target: { value: "feria-demo-2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    await waitFor(() => {
      expect(fetchSimulado).toHaveBeenCalledWith(
        "/auth/login",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            email: "ana@feriaandina.example",
            clave: "feria-demo-2026",
          }),
        }),
      );
    });
  });

  it("muestra el error de la API con role alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: "Credenciales inválidas" }),
      }),
    );

    renderizarLogin();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@feriaandina.example" },
    });
    fireEvent.change(screen.getByLabelText("Clave"), {
      target: { value: "mal" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Credenciales inválidas");
  });
});
