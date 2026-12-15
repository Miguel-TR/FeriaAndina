import { describe, expect, it } from "vitest";
import {
  crearAutenticacionDesdeEntorno,
  crearAutenticacionPorTokens,
  parsearTokens,
} from "../src/auth.js";

describe("parsearTokens", () => {
  it("parsea token:cooperativaId separados por coma", () => {
    const tokens = parsearTokens("token-a:10, token-b:20");

    expect(tokens.get("token-a")).toBe(10);
    expect(tokens.get("token-b")).toBe(20);
  });

  it("ignora entradas inválidas y un valor ausente", () => {
    expect(parsearTokens(undefined).size).toBe(0);
    expect(parsearTokens(":10,sinId,token-c:0,token-d:-1,token-e:abc").size).toBe(
      0,
    );
  });

  it("admite tokens con dos puntos y usa el último como separador", () => {
    const tokens = parsearTokens("a:b:30");

    expect(tokens.get("a:b")).toBe(30);
  });
});

describe("autenticación", () => {
  it("resuelve cooperativas desde un mapa y desde el entorno", () => {
    const porMapa = crearAutenticacionPorTokens(new Map([["token-a", 10]]));
    expect(porMapa.resolverCooperativa("token-a")).toBe(10);
    expect(porMapa.resolverCooperativa("otro")).toBeNull();

    const porEntorno = crearAutenticacionDesdeEntorno({
      COOPERATIVA_TOKENS: "token-b:20",
    });
    expect(porEntorno.resolverCooperativa("token-b")).toBe(20);
    expect(porEntorno.resolverCooperativa("token-a")).toBeNull();
  });
});
