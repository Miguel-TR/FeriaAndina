import { copyFile, mkdir } from "node:fs/promises";

const origen = new URL("../data/esquema.sql", import.meta.url);
const destino = new URL("../dist/data/esquema.sql", import.meta.url);

await mkdir(new URL("./", destino), { recursive: true });
await copyFile(origen, destino);
