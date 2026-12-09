import { configureStore } from "@reduxjs/toolkit";
import saludReducer from "./salud/saludSlice.js";
import sesionReducer from "./sesion/sesionSlice.js";
import productosReducer from "./productos/productosSlice.js";
import catalogoReducer from "./catalogo/catalogoSlice.js";
import carritoReducer from "./carrito/carritoSlice.js";
import pedidosReducer from "./pedidos/pedidosSlice.js";
import panelReducer from "./panel/panelSlice.js";

export function crearStore() {
  return configureStore({
    reducer: {
      salud: saludReducer,
      sesion: sesionReducer,
      productos: productosReducer,
      catalogo: catalogoReducer,
      carrito: carritoReducer,
      pedidos: pedidosReducer,
      panel: panelReducer,
    },
  });
}

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
