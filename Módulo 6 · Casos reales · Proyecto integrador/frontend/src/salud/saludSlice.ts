import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export type EstadoConexion = "inicial" | "cargando" | "conectada" | "error";

interface SaludState {
  estado: EstadoConexion;
}

const initialState: SaludState = {
  estado: "inicial",
};

function esSaludOk(cuerpo: unknown): boolean {
  return (
    typeof cuerpo === "object" &&
    cuerpo !== null &&
    "estado" in cuerpo &&
    cuerpo.estado === "ok"
  );
}

export const comprobarApi = createAsyncThunk(
  "salud/comprobarApi",
  async (): Promise<void> => {
    const response = await fetch("/salud");

    if (!response.ok) {
      throw new Error("La API respondió con error");
    }

    const cuerpo: unknown = await response.json();
    if (!esSaludOk(cuerpo)) {
      throw new Error("Respuesta inesperada de la API");
    }
  },
);

const saludSlice = createSlice({
  name: "salud",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(comprobarApi.pending, (state) => {
        state.estado = "cargando";
      })
      .addCase(comprobarApi.fulfilled, (state) => {
        state.estado = "conectada";
      })
      .addCase(comprobarApi.rejected, (state) => {
        state.estado = "error";
      });
  },
});

export default saludSlice.reducer;
