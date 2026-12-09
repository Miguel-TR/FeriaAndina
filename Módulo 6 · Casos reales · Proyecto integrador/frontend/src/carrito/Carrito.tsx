import { useAppDispatch, useAppSelector } from "../hooks.js";
import {
  decrementarItem,
  incrementarItem,
  quitarItem,
  selectTotalCarrito,
} from "./carritoSlice.js";
import { ConfirmarPedido } from "./ConfirmarPedido.js";
import styles from "./Carrito.module.css";

const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

export function Carrito() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.carrito.items);
  const total = useAppSelector(selectTotalCarrito);

  return (
    <section className={styles.seccion} aria-labelledby="titulo-carrito">
      <h2 id="titulo-carrito" className={styles.titulo}>
        Tu pedido
      </h2>

      {items.length === 0 ? (
        <p className={styles.vacio}>Todavía no agregaste productos.</p>
      ) : (
        <>
          <ul className={styles.lista}>
            {items.map((item) => (
              <li key={item.productoId} className={styles.item}>
                <div className={styles.datos}>
                  <p className={styles.nombre}>{item.nombre}</p>
                  <p className={styles.detalle}>
                    {formatoPesos.format(item.precio)} · Stock: {item.stock}
                  </p>
                </div>
                <div className={styles.controles}>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Quitar uno de ${item.nombre}`}
                    onClick={() => dispatch(decrementarItem(item.productoId))}
                  >
                    −
                  </button>
                  <span className={styles.cantidad} aria-live="polite">
                    {item.cantidad}
                  </span>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Agregar uno de ${item.nombre}`}
                    disabled={item.cantidad >= item.stock}
                    onClick={() => dispatch(incrementarItem(item.productoId))}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className={styles.botonQuitar}
                    onClick={() => dispatch(quitarItem(item.productoId))}
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className={styles.total}>
            Total: <strong>{formatoPesos.format(total)}</strong>
          </p>
        </>
      )}

      <ConfirmarPedido />
    </section>
  );
}
