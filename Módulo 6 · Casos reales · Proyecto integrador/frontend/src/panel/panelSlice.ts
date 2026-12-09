import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  obtenerPanelVentasApi,
  type ResumenVentas,
} from "../api/cliente.js";
import type { SesionState } from "../sesion/sesionSlice.js";

export type EstadoPanel = "inicial" | "cargando" | "exito" | "error";

export interface PanelState {
  resumen: ResumenVentas;
  estado: EstadoPanel;
  error: string | null;
}

const resumenVacio: ResumenVentas = { porProducto: [], porMes: [] };

const initialState: PanelState = {
  resumen: resumenVacio,
  estado: "inicial",
  error: null,
};

type EstadoConSesion = { sesion: SesionState };

export const cargarPanelVentas = createAsyncThunk<
  ResumenVentas,
  void,
  { state: EstadoConSesion; rejectValue: string }
>("panel/cargarVentas", async (_arg, { getState, rejectWithValue }) => {
  const token = getState().sesion.token;
  if (!token) {
    return rejectWithValue("No hay una sesión activa");
  }
  try {
    return await obtenerPanelVentasApi(token);
  } catch (error) {
    const mensaje =
      error instanceof Error && error.message.trim() !== ""
        ? error.message
        : "No pudimos cargar el panel de ventas";
    return rejectWithValue(mensaje);
  }
});

const panelSlice = createSlice({
  name: "panel",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarPanelVentas.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(cargarPanelVentas.fulfilled, (state, action) => {
        state.estado = "exito";
        state.resumen = action.payload;
        state.error = null;
      })
      .addCase(cargarPanelVentas.rejected, (state, action) => {
        state.estado = "error";
        state.resumen = resumenVacio;
        state.error =
          action.payload ?? action.error.message ?? "No pudimos cargar el panel de ventas";
      });
  },
});

export default panelSlice.reducer;
