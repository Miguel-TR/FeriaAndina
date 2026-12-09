import { configureStore } from "@reduxjs/toolkit";
import saludReducer from "./salud/saludSlice.js";

export function crearStore() {
  return configureStore({
    reducer: {
      salud: saludReducer,
    },
  });
}

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
