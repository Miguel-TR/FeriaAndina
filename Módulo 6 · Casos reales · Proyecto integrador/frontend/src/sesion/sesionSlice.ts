import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  cerrarSesionApi,
  iniciarSesionApi,
  type SesionIniciada,
  type UsuarioAutenticado,
} from "../api/cliente.js";

export type EstadoSesion = "anonima" | "cargando" | "autenticada" | "error";

export interface SesionState {
  usuario: UsuarioAutenticado | null;
  token: string | null;
  estado: EstadoSesion;
  error: string | null;
}

const initialState: SesionState = {
  usuario: null,
  token: null,
  estado: "anonima",
  error: null,
};

interface Credenciales {
  email: string;
  clave: string;
}

function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== "") {
    return error.message;
  }
  return "No pudimos iniciar sesión";
}

export const iniciarSesion = createAsyncThunk<
  SesionIniciada,
  Credenciales,
  { rejectValue: string }
>("sesion/iniciarSesion", async (credenciales, { rejectWithValue }) => {
  try {
    return await iniciarSesionApi(credenciales.email, credenciales.clave);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

export const cerrarSesion = createAsyncThunk<
  void,
  void,
  { state: { sesion: SesionState }; rejectValue: string }
>("sesion/cerrarSesion", async (_arg, { getState, rejectWithValue }) => {
  const token = getState().sesion.token;
  if (!token) {
    return;
  }
  try {
    await cerrarSesionApi(token);
  } catch (error) {
    return rejectWithValue(mensajeDeError(error));
  }
});

const sesionSlice = createSlice({
  name: "sesion",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(iniciarSesion.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(iniciarSesion.fulfilled, (state, action) => {
        state.estado = "autenticada";
        state.usuario = action.payload.usuario;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(iniciarSesion.rejected, (state, action) => {
        state.estado = "error";
        state.usuario = null;
        state.token = null;
        state.error = action.payload ?? action.error.message ?? "No pudimos iniciar sesión";
      })
      .addCase(cerrarSesion.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(cerrarSesion.fulfilled, (state) => {
        state.estado = "anonima";
        state.usuario = null;
        state.token = null;
        state.error = null;
      })
      .addCase(cerrarSesion.rejected, (state) => {
        state.estado = "anonima";
        state.usuario = null;
        state.token = null;
        state.error = null;
      });
  },
});

export default sesionSlice.reducer;
