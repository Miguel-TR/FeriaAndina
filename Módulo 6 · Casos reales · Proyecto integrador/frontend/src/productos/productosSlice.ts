import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  crearProductoApi,
  darDeBajaProductoApi,
  editarProductoApi,
  listarMisProductosApi,
  type DatosProducto,
  type ProductoPropio,
} from "../api/cliente.js";
import type { SesionState } from "../sesion/sesionSlice.js";

export type EstadoProductos = "inicial" | "cargando" | "exito" | "error";

export interface ProductosState {
  productos: ProductoPropio[];
  estado: EstadoProductos;
  error: string | null;
  guardando: boolean;
}

const initialState: ProductosState = {
  productos: [],
  estado: "inicial",
  error: null,
  guardando: false,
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

export const cargarMisProductos = createAsyncThunk<
  ProductoPropio[],
  void,
  { state: EstadoConSesion; rejectValue: string }
>("productos/cargar", async (_arg, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await listarMisProductosApi(token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos cargar tus productos"));
  }
});

export const crearProducto = createAsyncThunk<
  ProductoPropio,
  DatosProducto,
  { state: EstadoConSesion; rejectValue: string }
>("productos/crear", async (datos, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await crearProductoApi(datos, token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos crear el producto"));
  }
});

export interface EdicionProducto {
  id: number;
  datos: DatosProducto;
}

export const editarProducto = createAsyncThunk<
  ProductoPropio,
  EdicionProducto,
  { state: EstadoConSesion; rejectValue: string }
>("productos/editar", async ({ id, datos }, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await editarProductoApi(id, datos, token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos editar el producto"));
  }
});

export const darDeBajaProducto = createAsyncThunk<
  number,
  number,
  { state: EstadoConSesion; rejectValue: string }
>("productos/darDeBaja", async (id, { getState, rejectWithValue }) => {
  const token = tokenDe(getState());
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    await darDeBajaProductoApi(id, token);
    return id;
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos dar de baja el producto"));
  }
});

const productosSlice = createSlice({
  name: "productos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarMisProductos.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(cargarMisProductos.fulfilled, (state, action) => {
        state.estado = "exito";
        state.productos = action.payload;
        state.error = null;
      })
      .addCase(cargarMisProductos.rejected, (state, action) => {
        state.estado = "error";
        state.productos = [];
        state.error = action.payload ?? action.error.message ?? "No pudimos cargar tus productos";
      })
      .addCase(crearProducto.pending, (state) => {
        state.guardando = true;
        state.error = null;
      })
      .addCase(crearProducto.fulfilled, (state, action) => {
        state.guardando = false;
        state.productos = [...state.productos, action.payload];
      })
      .addCase(crearProducto.rejected, (state, action) => {
        state.guardando = false;
        state.error = action.payload ?? action.error.message ?? "No pudimos crear el producto";
      })
      .addCase(editarProducto.pending, (state) => {
        state.guardando = true;
        state.error = null;
      })
      .addCase(editarProducto.fulfilled, (state, action) => {
        state.guardando = false;
        state.productos = state.productos.map((producto) =>
          producto.id === action.payload.id ? action.payload : producto,
        );
      })
      .addCase(editarProducto.rejected, (state, action) => {
        state.guardando = false;
        state.error = action.payload ?? action.error.message ?? "No pudimos editar el producto";
      })
      .addCase(darDeBajaProducto.pending, (state) => {
        state.guardando = true;
        state.error = null;
      })
      .addCase(darDeBajaProducto.fulfilled, (state, action) => {
        state.guardando = false;
        state.productos = state.productos.filter(
          (producto) => producto.id !== action.payload,
        );
      })
      .addCase(darDeBajaProducto.rejected, (state, action) => {
        state.guardando = false;
        state.error = action.payload ?? action.error.message ?? "No pudimos dar de baja el producto";
      });
  },
});

export default productosSlice.reducer;
