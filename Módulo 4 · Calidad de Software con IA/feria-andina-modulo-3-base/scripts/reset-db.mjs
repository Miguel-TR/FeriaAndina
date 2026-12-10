import { copyFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raizProyecto = fileURLToPath(new URL("..", import.meta.url));
const carpetaDatos = join(raizProyecto, "api", "data");
const origen = join(carpetaDatos, "catalogo.inicial.json");
const destino = join(carpetaDatos, "catalogo.json");
const temporal = `${destino}.tmp`;

try {
  await copyFile(origen, temporal);
  await rename(temporal, destino);
  console.log("Datos restaurados desde api/data/catalogo.inicial.json.");
} catch (error) {
  console.error(
    "No se pudo restaurar api/data/catalogo.json:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
