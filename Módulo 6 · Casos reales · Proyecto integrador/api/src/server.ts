import { CARPETA_DATOS_POR_DEFECTO, crearClienteDb } from "../data/cliente.js";
import { prepararBase } from "../data/preparar.js";
import { crearApp } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
const carpetaDatos = process.env.DATOS_DIR || CARPETA_DATOS_POR_DEFECTO;

const db = await crearClienteDb({ carpetaDatos });
await prepararBase(db);

crearApp(db).listen(port, () => {
  console.log(`API escuchando en http://localhost:${port}`);
});
