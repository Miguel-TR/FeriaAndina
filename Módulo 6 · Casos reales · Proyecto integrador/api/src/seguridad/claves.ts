import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const ALGORITMO = "scrypt";
const BYTES_SAL = 16;
const BYTES_DERIVADA = 64;

function derivar(clave: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(clave, sal, BYTES_DERIVADA, (error, derivada) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivada);
      }
    });
  });
}

/**
 * Deriva un hash de la clave con scrypt y una sal aleatoria.
 *
 * @returns Texto con la forma `scrypt$<sal en hex>$<hash en hex>`.
 * @example
 * const hash = await hashClave("mi-clave");
 */
export async function hashClave(clave: string): Promise<string> {
  const sal = randomBytes(BYTES_SAL);
  const derivada = await derivar(clave, sal);
  return `${ALGORITMO}$${sal.toString("hex")}$${derivada.toString("hex")}`;
}

/**
 * Indica si la clave coincide con un hash creado por {@link hashClave}.
 * Un hash con otro formato nunca coincide.
 *
 * @example
 * if (!(await verificarClave(clave, usuario.claveHash))) { ... }
 */
export async function verificarClave(clave: string, hash: string): Promise<boolean> {
  const [algoritmo, salHex, derivadaHex, ...resto] = hash.split("$");
  if (algoritmo !== ALGORITMO || !salHex || !derivadaHex || resto.length > 0) {
    return false;
  }

  const esperada = Buffer.from(derivadaHex, "hex");
  if (esperada.length !== BYTES_DERIVADA) {
    return false;
  }

  const derivada = await derivar(clave, Buffer.from(salHex, "hex"));
  return timingSafeEqual(derivada, esperada);
}
