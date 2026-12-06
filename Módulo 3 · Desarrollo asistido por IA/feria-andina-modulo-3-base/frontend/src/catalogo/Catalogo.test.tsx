import { Provider } from "react-redux";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Catalogo } from "./Catalogo.js";
import { store } from "../store.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Catalogo", () => {
  it("muestra los productos recibidos por la API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          {
            id: 1,
            nombre: "Miel de monte",
            precio: 1200,
            stock: 8,
            categoria: "Almacén",
            cooperativaId: 10,
            imagenUrl: "/images/miel.jpg",
          },
        ],
      }),
    );

    render(
      <Provider store={store}>
        <Catalogo cooperativaId={10} />
      </Provider>,
    );

    expect(await screen.findByRole("heading", { name: "Miel de monte" })).toBeVisible();
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith("/productos?cooperativaId=10&pagina=1"),
    );
  });
});
