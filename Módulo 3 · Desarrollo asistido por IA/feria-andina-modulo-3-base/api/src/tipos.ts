export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  cooperativaId: number;
  imagenUrl: string;
}

export type ProductoCatalogo = Pick<
  Producto,
  "id" | "nombre" | "precio" | "stock" | "categoria"
>;

export interface Cooperativa {
  id: number;
  nombre: string;
}

export interface Cliente {
  id: number;
  nombre: string;
  email: string;
  cooperativaId: number;
}

export interface ErrorHttp extends Error {
  status: number;
}
