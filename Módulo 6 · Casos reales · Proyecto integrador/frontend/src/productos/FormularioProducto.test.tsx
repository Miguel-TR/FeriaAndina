import { Provider } from "react-redux";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormularioProducto } from "./FormularioProducto.js";
import { iniciarSesion } from "../sesion/sesionSlice.js";
import { crearStore } from "../store.js";

function renderizarFormulario(onGuardado = vi.fn()) {
  const store = crearStore();
  store.dispatch(
    iniciarSesion.fulfilled(
      {
        token: "token-coop",
        usuario: {
          id: 2,
          nombre: "Cooperativa Los Andes",
          email: "coop@feriaandina.example",
          rol: "cooperativa",
          cooperativaId: 1,
        },
      },
      "req-sesion",
      { email: "coop@feriaandina.example", clave: "x" },
    ),
  );
  render(
    <Provider store={store}>
      <FormularioProducto producto={null} guardando={false} onGuardado={onGuardado} />
    </Provider>,
  );
  return onGuardado;
}

function respuestaJson(cuerpo: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(cuerpo),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FormularioProducto", () => {
  it("valida los datos antes de llamar a la API", () => {
    const fetchSimulado = vi.fn();
    vi.stubGlobal("fetch", fetchSimulado);
    renderizarFormulario();

    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "  " } });
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Lácteos" } });
    fireEvent.change(screen.getByLabelText("Precio"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "2" } });
    fireEvent.submit(screen.getByRole("button", { name: "Agregar producto" }).closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent("El nombre es obligatorio");
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("rechaza un stock que no sea entero", () => {
    const fetchSimulado = vi.fn();
    vi.stubGlobal("fetch", fetchSimulado);
    renderizarFormulario();

    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Queso" } });
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Lácteos" } });
    fireEvent.change(screen.getByLabelText("Precio"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "2.5" } });
    fireEvent.submit(screen.getByRole("button", { name: "Agregar producto" }).closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent("número entero");
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("envía el alta a la API y avisa cuando se guardó", async () => {
    const fetchSimulado = vi.fn().mockResolvedValue(
      respuestaJson(
        { id: 7, nombre: "Queso", precio: 100, stock: 2, categoria: "Lácteos", activo: true },
        201,
      ),
    );
    vi.stubGlobal("fetch", fetchSimulado);
    const onGuardado = renderizarFormulario();

    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Queso" } });
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Lácteos" } });
    fireEvent.change(screen.getByLabelText("Precio"), { target: { value: "100.5" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));

    await vi.waitFor(() => {
      expect(onGuardado).toHaveBeenCalled();
    });
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/productos",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          nombre: "Queso",
          categoria: "Lácteos",
          precio: 100.5,
          stock: 2,
        }),
      }),
    );
  });
});
