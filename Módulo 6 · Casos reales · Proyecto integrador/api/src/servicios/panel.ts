import type { Consultor } from "../../data/cliente.js";
import {
  consultarVentasPorMes,
  consultarVentasPorProducto,
  type VentaMes,
  type VentaProducto,
} from "../../data/panel.js";

export interface ResumenVentas {
  porProducto: VentaProducto[];
  porMes: VentaMes[];
}

export async function obtenerResumenVentas(
  db: Consultor,
  cooperativaId: number,
): Promise<ResumenVentas> {
  const [porProducto, porMes] = await Promise.all([
    consultarVentasPorProducto(db, cooperativaId),
    consultarVentasPorMes(db, cooperativaId),
  ]);
  return { porProducto, porMes };
}
