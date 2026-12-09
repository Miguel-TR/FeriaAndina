import { describe, expect, it } from "vitest";
import type { ProductoPropio } from "../api/cliente.js";
import reducer, {
  cargarMisProductos,
  crearProducto,
  darDeBajaProducto,
  editarProducto,
  type ProductosState,
} from "./productosSlice.js";

const estadoInicial: ProductosState = {
  productos: [],
  estado: "inicial",
  error: null,
  guardando: false,
};

const producto: ProductoPropio = {
  id: 1,
  nombre: "Miel de monte",
  precio: 2500,
  stock: 8,
  categoria: "Endulzantes",
  activo: true,
};

const datos = { nombre: "Queso", categoria: "Lácteos", precio: 1800, stock: 4 };

describe("productosSlice", () => {
  it("vuelve al estado inicial", () => {
    expect(reducer(undefined, { type: "desconocida" })).toEqual(estadoInicial);
  });

  it("marca carga al pedir los productos", () => {
    const estado = reducer(
      estadoInicial,
      cargarMisProductos.pending("req-1", undefined),
    );

    expect(estado.estado).toBe("cargando");
    expect(estado.error).toBeNull();
  });

  it("guarda la lista cuando la carga es exitosa", () => {
    const estado = reducer(
      { ...estadoInicial, estado: "cargando" },
      cargarMisProductos.fulfilled([producto], "req-1", undefined),
    );

    expect(estado.estado).toBe("exito");
    expect(estado.productos).toEqual([producto]);
    expect(estado.error).toBeNull();
  });

  it("registra el error y limpia la lista cuando la carga falla", () => {
    const estado = reducer(
      { ...estadoInicial, estado: "cargando", productos: [producto] },
      cargarMisProductos.rejected(new Error("falló"), "req-1", undefined, "sin red"),
    );

    expect(estado.estado).toBe("error");
    expect(estado.productos).toEqual([]);
    expect(estado.error).toBe("sin red");
  });

  it("agrega el producto creado al final de la lista", () => {
    const conLista = { ...estadoInicial, productos: [producto], estado: "exito" as const };
    const nuevo = { ...producto, id: 2, nombre: "Queso" };

    const estado = reducer(
      { ...conLista, guardando: true },
      crearProducto.fulfilled(nuevo, "req-2", datos),
    );

    expect(estado.guardando).toBe(false);
    expect(estado.productos.map((p) => p.id)).toEqual([1, 2]);
  });

  it("reemplaza el producto editado en la lista", () => {
    const otro = { ...producto, id: 2, nombre: "Queso" };
    const conLista = {
      ...estadoInicial,
      productos: [producto, otro],
      estado: "exito" as const,
    };
    const editado = { ...producto, nombre: "Miel orgánica", stock: 5 };

    const estado = reducer(
      { ...conLista, guardando: true },
      editarProducto.fulfilled(editado, "req-3", { id: 1, datos }),
    );

    expect(estado.guardando).toBe(false);
    expect(estado.productos[0]).toEqual(editado);
    expect(estado.productos[1]).toEqual(otro);
  });

  it("quita el producto dado de baja", () => {
    const otro = { ...producto, id: 2, nombre: "Queso" };
    const conLista = {
      ...estadoInicial,
      productos: [producto, otro],
      estado: "exito" as const,
    };

    const estado = reducer(
      { ...conLista, guardando: true },
      darDeBajaProducto.fulfilled(1, "req-4", 1),
    );

    expect(estado.guardando).toBe(false);
    expect(estado.productos).toEqual([otro]);
  });

  it("registra el error de la API sin tocar la lista al crear", () => {
    const conLista = { ...estadoInicial, productos: [producto], estado: "exito" as const };

    const estado = reducer(
      { ...conLista, guardando: true },
      crearProducto.rejected(new Error("falló"), "req-5", datos, "stock inválido"),
    );

    expect(estado.guardando).toBe(false);
    expect(estado.productos).toEqual([producto]);
    expect(estado.error).toBe("stock inválido");
  });
});
