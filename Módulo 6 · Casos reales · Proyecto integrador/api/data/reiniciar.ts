import { CARPETA_DATOS_POR_DEFECTO, crearClienteDb } from "./cliente.js";
import { reiniciarBase } from "./preparar.js";

const carpetaDatos = process.env.DATOS_DIR || CARPETA_DATOS_POR_DEFECTO;
const db = await crearClienteDb({ carpetaDatos });

try {
  await reiniciarBase(db);
  console.log(`Base reiniciada con los datos de ejemplo en ${carpetaDatos}`);
} finally {
  await db.cerrar();
}
