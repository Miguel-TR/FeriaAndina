import type { Consultor } from "./cliente.js";

export interface VentaProducto {
  productoId: number;
  nombre: string;
  unidadesVendidas: number;
  importeTotal: number;
}

export interface VentaMes {
  mes: string;
  cantidadPedidos: number;
  unidadesVendidas: number;
  importeTotal: number;
}

interface FilaVentaProducto extends Record<string, unknown> {
  producto_id: number;
  nombre: string;
  unidades_vendidas: number | string;
  importe_total: number | string;
}

interface FilaVentaMes extends Record<string, unknown> {
  mes: string;
  cantidad_pedidos: number | string;
  unidades_vendidas: number | string;
  importe_total: number | string;
}

export async function consultarVentasPorProducto(
  db: Consultor,
  cooperativaId: number,
): Promise<VentaProducto[]> {
  const resultado = await db.query<FilaVentaProducto>(
    `SELECT i.producto_id,
            p.nombre,
            SUM(i.cantidad)::int AS unidades_vendidas,
            SUM(i.subtotal) AS importe_total
     FROM items_pedido i
     JOIN pedidos ped ON ped.id = i.pedido_id
     JOIN productos p ON p.id = i.producto_id
     WHERE ped.cooperativa_id = $1
     GROUP BY i.producto_id, p.nombre
     ORDER BY importe_total DESC, unidades_vendidas DESC, p.nombre`,
    [cooperativaId],
  );

  return resultado.rows.map((fila) => ({
    productoId: fila.producto_id,
    nombre: fila.nombre,
    unidadesVendidas: Number(fila.unidades_vendidas),
    importeTotal: Number(fila.importe_total),
  }));
}

export async function consultarVentasPorMes(
  db: Consultor,
  cooperativaId: number,
): Promise<VentaMes[]> {
  const resultado = await db.query<FilaVentaMes>(
    `SELECT TO_CHAR(ped.creado_en, 'YYYY-MM') AS mes,
            COUNT(DISTINCT ped.id)::int AS cantidad_pedidos,
            COALESCE(SUM(i.cantidad), 0)::int AS unidades_vendidas,
            COALESCE(SUM(i.subtotal), 0) AS importe_total
     FROM pedidos ped
     LEFT JOIN items_pedido i ON i.pedido_id = ped.id
     WHERE ped.cooperativa_id = $1
     GROUP BY mes
     ORDER BY mes ASC`,
    [cooperativaId],
  );

  return resultado.rows.map((fila) => ({
    mes: fila.mes,
    cantidadPedidos: Number(fila.cantidad_pedidos),
    unidadesVendidas: Number(fila.unidades_vendidas),
    importeTotal: Number(fila.importe_total),
  }));
}
