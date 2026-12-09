import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  cambiarEstadoPedidoApi,
  listarPedidosApi,
  type EstadoPedido,
  type Pedido,
} from "../api/cliente.js";
import type { SesionState } from "../sesion/sesionSlice.js";

export type EstadoPedidos = "inicial" | "cargando" | "exito" | "error";

export interface PedidosState {
  pedidos: Pedido[];
  estado: EstadoPedidos;
  error: string | null;
  avanzandoId: number | null;
}

const initialState: PedidosState = {
  pedidos: [],
  estado: "inicial",
  error: null,
  avanzandoId: null,
};

type EstadoConSesion = { sesion: SesionState };

function tokenDe(state: EstadoConSesion): string | null {
  return state.sesion.token;
}

function mensajeDeError(error: unknown, respaldo: string): string {
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return respaldo;
}

export const cargarPedidosCooperativa = createAsyncThunk<
  Pedido[],
  void,
  { state: EstadoConSesion; rejectValue: string }
>("pedidos/cargar", async (_arg, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await listarPedidosApi(token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos cargar los pedidos"));
  }
});

export interface AvanceEstado {
  pedidoId: number;
  estado: EstadoPedido;
}

export const avanzarEstadoPedido = createAsyncThunk<
  Pedido,
  AvanceEstado,
  { state: EstadoConSesion; rejectValue: string }
>("pedidos/avanzarEstado", async ({ pedidoId, estado }, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await cambiarEstadoPedidoApi(pedidoId, estado, token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos actualizar el pedido"));
  }
});

const pedidosSlice = createSlice({
  name: "pedidos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarPedidosCooperativa.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(cargarPedidosCooperativa.fulfilled, (state, action) => {
        state.estado = "exito";
        state.pedidos = action.payload;
        state.error = null;
      })
      .addCase(cargarPedidosCooperativa.rejected, (state, action) => {
        state.estado = "error";
        state.pedidos = [];
        state.error =
          action.payload ?? action.error.message ?? "No pudimos cargar los pedidos";
      })
      .addCase(avanzarEstadoPedido.pending, (state, action) => {
        state.avanzandoId = action.meta.arg.pedidoId;
        state.error = null;
      })
      .addCase(avanzarEstadoPedido.fulfilled, (state, action) => {
        state.avanzandoId = null;
        state.pedidos = state.pedidos.map((pedido) =>
          pedido.id === action.payload.id ? action.payload : pedido,
        );
      })
      .addCase(avanzarEstadoPedido.rejected, (state, action) => {
        state.avanzandoId = null;
        state.error =
          action.payload ?? action.error.message ?? "No pudimos actualizar el pedido";
      });
  },
});

export default pedidosSlice.reducer;
