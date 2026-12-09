import { Provider } from "react-redux";
import { render, screen } from "@testing-library/react";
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
  it("consulta /salud y avisa cuando la API está conectada", async () => {
    const fetchSimulado = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ estado: "ok" }),
    });
    vi.stubGlobal("fetch", fetchSimulado);

    renderizarApp();

    expect(screen.getByRole("heading", { name: "Feria Andina" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Conectando con la API...");
    expect(await screen.findByText("API conectada")).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledWith("/salud");
  });

  it("muestra un aviso si la API no responde", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sin red")));

    renderizarApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos conectar con la API",
    );
  });

  it("muestra un aviso si la API responde con error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }),
    );

    renderizarApp();

    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("muestra un aviso si la respuesta no tiene la forma esperada", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ estado: "caida" }) }),
    );

    renderizarApp();

    expect(await screen.findByRole("alert")).toBeVisible();
  });
});
