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

export class ErrorRespuestaApi extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.name = "ErrorRespuestaApi";
    this.estado = estado;
  }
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
    throw new ErrorRespuestaApi(mensaje, respuesta.status);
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

export interface Cooperativa {
  id: number;
  nombre: string;
  localidad: string | null;
}

export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
}

interface ListadoCooperativas {
  cooperativas: Cooperativa[];
}

interface ListadoProductos {
  productos: ProductoCatalogo[];
  pagina: number;
  total: number;
  totalPaginas: number;
}

export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

export interface ItemPedidoDetalle {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export type EstadoPedido = "recibido" | "preparado" | "entregado";

export interface Pedido {
  id: number;
  cooperativaId: number;
  compradorId: number;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  items: ItemPedidoDetalle[];
}

interface ListadoPedidos {
  pedidos: Pedido[];
}

export function listarCooperativasApi(): Promise<Cooperativa[]> {
  return pedidoApi<ListadoCooperativas>("/cooperativas", {}).then(
    (listado) => listado.cooperativas,
  );
}

export function listarProductosApi(
  cooperativaId: number,
  pagina: number,
): Promise<ListadoProductos> {
  return pedidoApi<ListadoProductos>(
    `/productos?cooperativaId=${cooperativaId}&pagina=${pagina}`,
    {},
  );
}

export function crearPedidoApi(
  items: ItemPedido[],
  token: string,
): Promise<Pedido> {
  return pedidoApi<Pedido>(
    "/pedidos",
    { method: "POST", body: JSON.stringify({ items }) },
    token,
  );
}

export function listarPedidosApi(token: string): Promise<Pedido[]> {
  return pedidoApi<ListadoPedidos>("/pedidos", {}, token).then(
    (listado) => listado.pedidos,
  );
}

export function cambiarEstadoPedidoApi(
  pedidoId: number,
  estado: EstadoPedido,
  token: string,
): Promise<Pedido> {
  return pedidoApi<Pedido>(
    `/pedidos/${pedidoId}/estado`,
    { method: "PATCH", body: JSON.stringify({ estado }) },
    token,
  );
}

export interface VentaProducto {
  productoId: number;
  nombre: string;
  unidadesVendidas: number;
  importeTotal: number;
}

export interface VentaMes {
  mes: string;
  cantidadPedidos: number;
  unidadesVendidas: number;
  importeTotal: number;
}

export interface ResumenVentas {
  porProducto: VentaProducto[];
  porMes: VentaMes[];
}

export function obtenerPanelVentasApi(token: string): Promise<ResumenVentas> {
  return pedidoApi<ResumenVentas>("/panel/ventas", {}, token);
}
