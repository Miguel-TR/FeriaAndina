import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import type { Pedido } from "../api/cliente.js";
import { cargarPedidosCooperativa } from "./pedidosSlice.js";
import { EstadoPedido } from "./EstadoPedido.js";
import styles from "./PedidosCooperativa.module.css";

const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

const formatoFecha = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "medium",
  timeStyle: "short",
});

function fechaLegible(creadoEn: string): string {
  const fecha = new Date(creadoEn);
  return Number.isNaN(fecha.getTime()) ? creadoEn : formatoFecha.format(fecha);
}

export function PedidosCooperativa() {
  const dispatch = useAppDispatch();
  const { pedidos, estado, error } = useAppSelector((state) => state.pedidos);

  useEffect(() => {
    void dispatch(cargarPedidosCooperativa());
  }, [dispatch]);

  return (
    <section className={styles.seccion} aria-labelledby="titulo-pedidos">
      <h2 id="titulo-pedidos" className={styles.titulo}>
        Pedidos recibidos
      </h2>

      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {estado === "cargando" && pedidos.length === 0 ? (
        <p role="status" className={styles.estado}>
          Cargando pedidos...
        </p>
      ) : null}

      {estado === "exito" && pedidos.length === 0 ? (
        <p className={styles.vacio}>Todavía no recibiste pedidos.</p>
      ) : null}

      {pedidos.length > 0 ? (
        <ul className={styles.lista}>
          {pedidos.map((pedido) => (
            <li key={pedido.id} className={styles.item}>
              <PedidoResumen pedido={pedido} />
              <EstadoPedido pedido={pedido} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function PedidoResumen({ pedido }: { pedido: Pedido }) {
  return (
    <div className={styles.datos}>
      <p className={styles.nombre}>
        Pedido N° {pedido.id} · {fechaLegible(pedido.creadoEn)}
      </p>
      <p className={styles.detalle}>Comprador {pedido.compradorId}</p>
      <ul className={styles.items}>
        {pedido.items.map((item) => (
          <li key={item.id} className={styles.itemLinea}>
            {item.cantidad} × Producto #{item.productoId} ·{" "}
            {formatoPesos.format(item.subtotal)}
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        Total: {formatoPesos.format(pedido.total)}
      </p>
    </div>
  );
}
