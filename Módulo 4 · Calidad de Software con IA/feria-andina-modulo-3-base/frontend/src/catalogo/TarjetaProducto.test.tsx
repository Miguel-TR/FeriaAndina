import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TarjetaProducto } from "./TarjetaProducto.js";

describe("TarjetaProducto", () => {
  it("muestra el precio en pesos y la leyenda cuando no hay stock", () => {
    render(
      <TarjetaProducto
        producto={{
          id: 3,
          nombre: "Cerámica artesanal",
          precio: 2000,
          stock: 0,
          categoria: "Artesanías",
          cooperativaId: 20,
          imagenUrl: "/images/ceramica.jpg",
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Cerámica artesanal" }),
    ).toBeVisible();
    expect(screen.getByText(/2\.000/)).toBeVisible();
    expect(screen.getByText("Sin stock")).toBeVisible();
  });
});
