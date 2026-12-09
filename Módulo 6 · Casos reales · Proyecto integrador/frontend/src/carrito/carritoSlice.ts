import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  crearPedidoApi,
  type ProductoCatalogo,
} from "../api/cliente.js";
import type { SesionState } from "../sesion/sesionSlice.js";
import type { RootState } from "../store.js";

export interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  stock: number;
  cantidad: number;
}

export type EstadoCarrito = "inicial" | "cargando" | "exito" | "error";

export interface CarritoState {
  cooperativaId: number | null;
  items: ItemCarrito[];
  estado: EstadoCarrito;
  error: string | null;
}

const initialState: CarritoState = {
  cooperativaId: null,
  items: [],
  estado: "inicial",
  error: null,
};

/** Réplica de la función pura del Módulo 1 (`web/src/carrito/calcularTotal.ts`). */
export function calcularTotal(items: readonly ItemCarrito[]): number {
  const total = items.reduce(
    (acumulado, item) => acumulado + item.precio * item.cantidad,
    0,
  );
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

export const selectTotalCarrito = (state: RootState): number =>
  calcularTotal(state.carrito.items);

function mensajeDeError(error: unknown, respaldo: string): string {
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return respaldo;
}

const carritoSlice = createSlice({
  name: "carrito",
  initialState,
  reducers: {
    agregarItem(state, action: { payload: { producto: ProductoCatalogo; cooperativaId: number } }) {
      const { producto, cooperativaId } = action.payload;
      if (state.cooperativaId !== null && state.cooperativaId !== cooperativaId) {
        return;
      }
      state.cooperativaId = cooperativaId;
      const existente = state.items.find((item) => item.productoId === producto.id);
      if (existente) {
        if (existente.cantidad < producto.stock) {
          existente.cantidad += 1;
        }
        return;
      }
      if (producto.stock > 0) {
        state.items.push({
          productoId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          stock: producto.stock,
          cantidad: 1,
        });
      }
    },
    incrementarItem(state, action: { payload: number }) {
      const item = state.items.find((i) => i.productoId === action.payload);
      if (item && item.cantidad < item.stock) {
        item.cantidad += 1;
      }
    },
    decrementarItem(state, action: { payload: number }) {
      const indice = state.items.findIndex((i) => i.productoId === action.payload);
      if (indice === -1) {
        return;
      }
      const item = state.items[indice];
      if (item.cantidad <= 1) {
        state.items.splice(indice, 1);
      } else {
        item.cantidad -= 1;
      }
      if (state.items.length === 0) {
        state.cooperativaId = null;
      }
    },
    quitarItem(state, action: { payload: number }) {
      state.items = state.items.filter((i) => i.productoId !== action.payload);
      if (state.items.length === 0) {
        state.cooperativaId = null;
      }
    },
    limpiarCarrito(state) {
      state.cooperativaId = null;
      state.items = [];
      state.estado = "inicial";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(confirmarPedido.fulfilled, (state) => {
        state.estado = "exito";
        state.cooperativaId = null;
        state.items = [];
        state.error = null;
      })
      .addCase(confirmarPedido.rejected, (state, action) => {
        state.estado = "error";
        state.error =
          action.payload ?? action.error.message ?? "No pudimos confirmar el pedido";
      });
  },
});

export const {
  agregarItem,
  incrementarItem,
  decrementarItem,
  quitarItem,
  limpiarCarrito,
} = carritoSlice.actions;

export const confirmarPedido = createAsyncThunk<
  void,
  void,
  { state: { sesion: SesionState; carrito: CarritoState }; rejectValue: string }
>("carrito/confirmarPedido", async (_arg, { getState, rejectWithValue }) => {
  const { sesion, carrito } = getState();
  const token = sesion.token;
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  if (carrito.items.length === 0) {
    return rejectWithValue("El carrito está vacío");
  }
  const items = carrito.items.map((item) => ({
    productoId: item.productoId,
    cantidad: item.cantidad,
  }));
  try {
    await crearPedidoApi(items, token);
  } catch (error) {
    return rejectWithValue(
      mensajeDeError(error, "No pudimos confirmar el pedido"),
    );
  }
});

export default carritoSlice.reducer;
