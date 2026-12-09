import { describe, expect, it } from "vitest";
import type { ProductoCatalogo } from "../api/cliente.js";
import reducer, {
  agregarItem,
  calcularTotal,
  confirmarPedido,
  decrementarItem,
  incrementarItem,
  quitarItem,
  type CarritoState,
  type ItemCarrito,
} from "./carritoSlice.js";

const estadoInicial: CarritoState = {
  cooperativaId: null,
  items: [],
  estado: "inicial",
  error: null,
};

const producto: ProductoCatalogo = {
  id: 1,
  nombre: "Miel de monte",
  precio: 2500.5,
  stock: 3,
  categoria: "Endulzantes",
};

const otroProducto: ProductoCatalogo = { ...producto, id: 2, nombre: "Queso", precio: 1000 };

function item(parcial: Partial<ItemCarrito> = {}): ItemCarrito {
  return {
    productoId: 1,
    nombre: "Miel de monte",
    precio: 100,
    stock: 5,
    cantidad: 1,
    ...parcial,
  };
}

describe("calcularTotal", () => {
  it("devuelve 0 con el carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("suma precio por cantidad y redondea a dos decimales", () => {
    expect(
      calcularTotal([item({ precio: 33.33, cantidad: 3 }), item({ productoId: 2, precio: 0.1, cantidad: 1 })]),
    ).toBe(100.09);
  });
});

describe("carritoSlice", () => {
  it("vuelve al estado inicial", () => {
    expect(reducer(undefined, { type: "desconocida" })).toEqual(estadoInicial);
  });

  it("agrega un producto y fija la cooperativa del carrito", () => {
    const estado = reducer(
      estadoInicial,
      agregarItem({ producto, cooperativaId: 7 }),
    );

    expect(estado.cooperativaId).toBe(7);
    expect(estado.items).toHaveLength(1);
    expect(estado.items[0]).toMatchObject({ productoId: 1, cantidad: 1 });
  });

  it("no agrega productos de otra cooperativa", () => {
    const conItem = reducer(
      estadoInicial,
      agregarItem({ producto, cooperativaId: 7 }),
    );

    const estado = reducer(
      conItem,
      agregarItem({ producto: otroProducto, cooperativaId: 9 }),
    );

    expect(estado.items).toHaveLength(1);
    expect(estado.cooperativaId).toBe(7);
  });

  it("incrementa hasta el stock y no lo supera", () => {
    let estado = reducer(estadoInicial, agregarItem({ producto, cooperativaId: 7 }));
    estado = reducer(estado, incrementarItem(1));
    estado = reducer(estado, incrementarItem(1));
    estado = reducer(estado, incrementarItem(1));
    estado = reducer(estado, incrementarItem(1));

    expect(estado.items[0].cantidad).toBe(3);
  });

  it("no agrega un producto sin stock", () => {
    const sinStock = { ...producto, stock: 0 };
    const estado = reducer(
      estadoInicial,
      agregarItem({ producto: sinStock, cooperativaId: 7 }),
    );

    // queda la cooperativa fijada pero sin items? no: stock 0 no agrega
    expect(estado.items).toHaveLength(0);
  });

  it("decrementa y quita el ítem al llegar a cero", () => {
    let estado = reducer(estadoInicial, agregarItem({ producto, cooperativaId: 7 }));
    estado = reducer(estado, incrementarItem(1));
    estado = reducer(estado, decrementarItem(1));
    expect(estado.items[0].cantidad).toBe(1);

    estado = reducer(estado, decrementarItem(1));
    expect(estado.items).toHaveLength(0);
    expect(estado.cooperativaId).toBeNull();
  });

  it("quita un ítem puntual", () => {
    let estado = reducer(estadoInicial, agregarItem({ producto, cooperativaId: 7 }));
    estado = reducer(estado, agregarItem({ producto: otroProducto, cooperativaId: 7 }));
    estado = reducer(estado, quitarItem(1));

    expect(estado.items.map((i) => i.productoId)).toEqual([2]);
  });

  it("marca carga al confirmar el pedido", () => {
    const conItems = {
      ...estadoInicial,
      items: [item()],
      cooperativaId: 7,
      estado: "inicial" as const,
    };
    const estado = reducer(conItems, confirmarPedido.pending("req-1", undefined));

    expect(estado.estado).toBe("cargando");
    expect(estado.error).toBeNull();
  });

  it("limpia el carrito cuando el pedido se confirma", () => {
    const conItems = {
      ...estadoInicial,
      items: [item()],
      cooperativaId: 7,
    };
    const estado = reducer(
      { ...conItems, estado: "cargando" as const },
      confirmarPedido.fulfilled(undefined, "req-1", undefined),
    );

    expect(estado.estado).toBe("exito");
    expect(estado.items).toEqual([]);
    expect(estado.cooperativaId).toBeNull();
  });

  it("conserva los ítems y registra el error ante un 409", () => {
    const conItems = {
      ...estadoInicial,
      items: [item()],
      cooperativaId: 7,
      estado: "cargando" as const,
    };
    const estado = reducer(
      conItems,
      confirmarPedido.rejected(new Error("falló"), "req-1", undefined, "Stock insuficiente"),
    );

    expect(estado.estado).toBe("error");
    expect(estado.items).toHaveLength(1);
    expect(estado.error).toBe("Stock insuficiente");
  });
});
