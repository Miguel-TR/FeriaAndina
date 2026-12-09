import { useAppDispatch, useAppSelector } from "../hooks.js";
import type { EstadoPedido as Estado, Pedido } from "../api/cliente.js";
import { avanzarEstadoPedido } from "./pedidosSlice.js";
import styles from "./EstadoPedido.module.css";

const ETIQUETAS: Record<Estado, string> = {
  recibido: "Recibido",
  preparado: "Preparado",
  entregado: "Entregado",
};

const SIGUIENTE: Partial<Record<Estado, { estado: Estado; texto: string }>> = {
  recibido: { estado: "preparado", texto: "Marcar como preparado" },
  preparado: { estado: "entregado", texto: "Marcar como entregado" },
};

interface Props {
  pedido: Pedido;
}

export function EstadoPedido({ pedido }: Props) {
  const dispatch = useAppDispatch();
  const avanzando = useAppSelector(
    (state) => state.pedidos.avanzandoId === pedido.id,
  );
  const siguiente = SIGUIENTE[pedido.estado];

  return (
    <div className={styles.contenedor}>
      <span className={`${styles.insignia} ${styles[pedido.estado]}`}>
        {ETIQUETAS[pedido.estado]}
      </span>
      {siguiente ? (
        <button
          type="button"
          className={styles.boton}
          disabled={avanzando}
          onClick={() =>
            void dispatch(
              avanzarEstadoPedido({ pedidoId: pedido.id, estado: siguiente.estado }),
            )
          }
        >
          {avanzando ? "Actualizando..." : siguiente.texto}
        </button>
      ) : null}
    </div>
  );
}
