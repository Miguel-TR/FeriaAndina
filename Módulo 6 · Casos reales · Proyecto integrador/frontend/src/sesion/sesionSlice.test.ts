import { describe, expect, it } from "vitest";
import reducer, {
  cerrarSesion,
  iniciarSesion,
  type SesionState,
} from "./sesionSlice.js";

const estadoInicial: SesionState = {
  usuario: null,
  token: null,
  estado: "anonima",
  error: null,
};

const sesionDeAna = {
  token: "token-ana",
  usuario: {
    id: 5,
    nombre: "Ana Gómez",
    email: "ana@feriaandina.example",
    rol: "comprador" as const,
    cooperativaId: null,
  },
};

describe("sesionSlice", () => {
  it("vuelve al estado inicial", () => {
    expect(reducer(undefined, { type: "desconocida" })).toEqual(estadoInicial);
  });

  it("marca carga al iniciar sesión", () => {
    const estado = reducer(estadoInicial, iniciarSesion.pending("req-1", {
      email: "ana@feriaandina.example",
      clave: "feria-demo-2026",
    }));

    expect(estado.estado).toBe("cargando");
    expect(estado.error).toBeNull();
  });

  it("guarda usuario y token cuando el login es exitoso", () => {
    const estado = reducer(
      { ...estadoInicial, estado: "cargando" },
      iniciarSesion.fulfilled(sesionDeAna, "req-1", {
        email: "ana@feriaandina.example",
        clave: "feria-demo-2026",
      }),
    );

    expect(estado.estado).toBe("autenticada");
    expect(estado.usuario).toEqual(sesionDeAna.usuario);
    expect(estado.token).toBe("token-ana");
    expect(estado.error).toBeNull();
  });

  it("registra el error cuando el login falla", () => {
    const estado = reducer(
      { ...estadoInicial, estado: "cargando" },
      iniciarSesion.rejected(new Error("falló"), "req-1", {
        email: "ana@feriaandina.example",
        clave: "mala",
      }, "Credenciales inválidas"),
    );

    expect(estado.estado).toBe("error");
    expect(estado.usuario).toBeNull();
    expect(estado.token).toBeNull();
    expect(estado.error).toBe("Credenciales inválidas");
  });

  it("limpia la sesión al cerrar sesión con éxito", () => {
    const autenticada: SesionState = {
      usuario: sesionDeAna.usuario,
      token: "token-ana",
      estado: "autenticada",
      error: null,
    };

    const estado = reducer(autenticada, cerrarSesion.fulfilled(undefined, "req-2", undefined));

    expect(estado).toEqual(estadoInicial);
  });

  it("limpia la sesión aunque el logout falle en la red", () => {
    const autenticada: SesionState = {
      usuario: sesionDeAna.usuario,
      token: "token-ana",
      estado: "autenticada",
      error: null,
    };

    const estado = reducer(
      autenticada,
      cerrarSesion.rejected(new Error("sin red"), "req-2", undefined, "sin red"),
    );

    expect(estado.estado).toBe("anonima");
    expect(estado.usuario).toBeNull();
    expect(estado.token).toBeNull();
  });
});
