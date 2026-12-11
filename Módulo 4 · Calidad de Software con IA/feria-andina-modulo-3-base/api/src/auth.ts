import type { NextFunction, Request, Response } from "express";

const SEPARADOR_ENTRADAS = ",";
const SEPARADOR_TOKEN_COOPERATIVA = ":";

export interface Autenticacion {
  resolverCooperativa(token: string): number | null;
}

/**
 * Parsea `token:cooperativaId` separados por coma. Las entradas inválidas se
 * ignoran para que una variable de entorno mal formada no habilite accesos.
 */
export function parsearTokens(valor: string | undefined): Map<string, number> {
  const tokens = new Map<string, number>();

  if (valor === undefined) {
    return tokens;
  }

  for (const entrada of valor.split(SEPARADOR_ENTRADAS)) {
    const texto = entrada.trim();
    if (texto.length === 0) {
      continue;
    }

    const separador = texto.lastIndexOf(SEPARADOR_TOKEN_COOPERATIVA);
    if (separador <= 0 || separador === texto.length - 1) {
      continue;
    }

    const token = texto.slice(0, separador).trim();
    const cooperativaId = Number(texto.slice(separador + 1).trim());

    if (
      token.length === 0 ||
      !Number.isSafeInteger(cooperativaId) ||
      cooperativaId <= 0
    ) {
      continue;
    }

    tokens.set(token, cooperativaId);
  }

  return tokens;
}

export function crearAutenticacionPorTokens(
  tokens: ReadonlyMap<string, number>,
): Autenticacion {
  return {
    resolverCooperativa(token) {
      return tokens.get(token) ?? null;
    },
  };
}

export function crearAutenticacionDesdeEntorno(
  entorno: NodeJS.ProcessEnv = process.env,
): Autenticacion {
  return {
    resolverCooperativa(token) {
      return parsearTokens(entorno.COOPERATIVA_TOKENS).get(token) ?? null;
    },
  };
}

function leerToken(req: Request): string | null {
  const cabecera = req.header("authorization");
  if (cabecera === undefined) {
    return null;
  }

  const coincidencia = /^Bearer\s+(\S+)$/i.exec(cabecera.trim());
  return coincidencia?.[1] ?? null;
}

export function crearMiddlewareAutenticacion(autenticacion: Autenticacion) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = leerToken(req);
    const cooperativaId =
      token === null ? null : autenticacion.resolverCooperativa(token);

    if (cooperativaId === null) {
      res.setHeader("WWW-Authenticate", "Bearer");
      res.status(401).json({ error: "No autenticado" });
      return;
    }

    req.cooperativaAutenticada = cooperativaId;
    next();
  };
}

/** Devuelve la cooperativa que dejó el middleware; falla si no se ejecutó. */
export function cooperativaAutenticada(req: Request): number {
  const cooperativaId = req.cooperativaAutenticada;
  if (cooperativaId === undefined) {
    throw new Error("La ruta de pedidos requiere autenticación");
  }
  return cooperativaId;
}

declare global {
  namespace Express {
    interface Request {
      cooperativaAutenticada?: number;
    }
  }
}
