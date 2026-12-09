import { configureStore } from "@reduxjs/toolkit";
import saludReducer from "./salud/saludSlice.js";
import sesionReducer from "./sesion/sesionSlice.js";

export function crearStore() {
  return configureStore({
    reducer: {
      salud: saludReducer,
      sesion: sesionReducer,
    },
  });
}

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
