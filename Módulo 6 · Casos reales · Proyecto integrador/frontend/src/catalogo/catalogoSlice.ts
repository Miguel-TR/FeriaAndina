import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  listarCooperativasApi,
  listarProductosApi,
  type Cooperativa,
  type ProductoCatalogo,
} from "../api/cliente.js";

export type EstadoCatalogo = "inicial" | "cargando" | "exito" | "error";

export interface CatalogoState {
  cooperativas: Cooperativa[];
  cooperativaId: number | null;
  productos: ProductoCatalogo[];
  pagina: number;
  totalPaginas: number;
  estadoCooperativas: EstadoCatalogo;
  estadoProductos: EstadoCatalogo;
  error: string | null;
}

const initialState: CatalogoState = {
  cooperativas: [],
  cooperativaId: null,
  productos: [],
  pagina: 1,
  totalPaginas: 1,
  estadoCooperativas: "inicial",
  estadoProductos: "inicial",
  error: null,
};

function mensajeDeError(error: unknown, respaldo: string): string {
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return respaldo;
}

export const cargarCooperativas = createAsyncThunk<
  Cooperativa[],
  void,
  { rejectValue: string }
>("catalogo/cooperativas", async (_arg, { rejectWithValue }) => {
  try {
    return await listarCooperativasApi();
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos cargar las cooperativas"));
  }
});

export interface PeticionProductos {
  cooperativaId: number;
  pagina: number;
}

export const cargarProductos = createAsyncThunk<
  { productos: ProductoCatalogo[]; pagina: number; totalPaginas: number },
  PeticionProductos,
  { rejectValue: string }
>("catalogo/productos", async ({ cooperativaId, pagina }, { rejectWithValue }) => {
  try {
    const listado = await listarProductosApi(cooperativaId, pagina);
    return {
      productos: listado.productos,
      pagina: listado.pagina,
      totalPaginas: listado.totalPaginas,
    };
  } catch (error) {
    return rejectWithValue(mensajeDeError(error, "No pudimos cargar los productos"));
  }
});

const catalogoSlice = createSlice({
  name: "catalogo",
  initialState,
  reducers: {
    elegirCooperativa(state, action: { payload: number }) {
      if (state.cooperativaId === action.payload) {
        return;
      }
      state.cooperativaId = action.payload;
      state.productos = [];
      state.pagina = 1;
      state.totalPaginas = 1;
      state.estadoProductos = "inicial";
      state.error = null;
    },
    cambiarPagina(state, action: { payload: number }) {
      if (
        action.payload >= 1 &&
        action.payload <= state.totalPaginas &&
        action.payload !== state.pagina
      ) {
        state.pagina = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarCooperativas.pending, (state) => {
        state.estadoCooperativas = "cargando";
        state.error = null;
      })
      .addCase(cargarCooperativas.fulfilled, (state, action) => {
        state.estadoCooperativas = "exito";
        state.cooperativas = action.payload;
      })
      .addCase(cargarCooperativas.rejected, (state, action) => {
        state.estadoCooperativas = "error";
        state.error =
          action.payload ?? action.error.message ?? "No pudimos cargar las cooperativas";
      })
      .addCase(cargarProductos.pending, (state) => {
        state.estadoProductos = "cargando";
        state.error = null;
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        state.estadoProductos = "exito";
        state.productos = action.payload.productos;
        state.pagina = action.payload.pagina;
        state.totalPaginas = action.payload.totalPaginas;
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        state.estadoProductos = "error";
        state.error =
          action.payload ?? action.error.message ?? "No pudimos cargar los productos";
      });
  },
});

export const { elegirCooperativa, cambiarPagina } = catalogoSlice.actions;
export default catalogoSlice.reducer;
