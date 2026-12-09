export type Rol = "cooperativa" | "comprador";

export interface UsuarioAutenticado {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  cooperativaId: number | null;
}

export interface SesionIniciada {
  token: string;
  usuario: UsuarioAutenticado;
}

export interface ProductoPropio {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  activo: boolean;
}

export interface DatosProducto {
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
}

interface ListadoProductosPropios {
  productos: ProductoPropio[];
}

interface ErrorApi {
  error: string;
}

function esErrorApi(cuerpo: unknown): cuerpo is ErrorApi {
  return (
    typeof cuerpo === "object" &&
    cuerpo !== null &&
    "error" in cuerpo &&
    typeof cuerpo.error === "string"
  );
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  if (respuesta.status === 204) {
    return undefined;
  }
  const texto = await respuesta.text();
  if (texto === "") {
    return undefined;
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return undefined;
  }
}

export async function pedidoApi<T>(
  ruta: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const respuesta = await fetch(ruta, { ...init, headers });
  const cuerpo = await leerCuerpo(respuesta);

  if (!respuesta.ok) {
    const mensaje = esErrorApi(cuerpo)
      ? cuerpo.error
      : "No pudimos completar la operación";
    throw new Error(mensaje);
  }

  return cuerpo as T;
}

export function iniciarSesionApi(email: string, clave: string): Promise<SesionIniciada> {
  return pedidoApi<SesionIniciada>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, clave }),
  });
}

export function cerrarSesionApi(token: string): Promise<void> {
  return pedidoApi<void>("/auth/logout", { method: "POST" }, token);
}

export function obtenerUsuarioActualApi(token: string): Promise<UsuarioAutenticado> {
  return pedidoApi<UsuarioAutenticado>("/auth/yo", { method: "GET" }, token);
}

export function listarMisProductosApi(token: string): Promise<ProductoPropio[]> {
  return pedidoApi<ListadoProductosPropios>("/mis-productos", {}, token).then(
    (listado) => listado.productos,
  );
}

export function crearProductoApi(
  datos: DatosProducto,
  token: string,
): Promise<ProductoPropio> {
  return pedidoApi<ProductoPropio>(
    "/productos",
    { method: "POST", body: JSON.stringify(datos) },
    token,
  );
}

export function editarProductoApi(
  id: number,
  datos: DatosProducto,
  token: string,
): Promise<ProductoPropio> {
  return pedidoApi<ProductoPropio>(
    `/productos/${id}`,
    { method: "PUT", body: JSON.stringify(datos) },
    token,
  );
}

export function darDeBajaProductoApi(id: number, token: string): Promise<void> {
  return pedidoApi<void>(`/productos/${id}`, { method: "DELETE" }, token);
}
