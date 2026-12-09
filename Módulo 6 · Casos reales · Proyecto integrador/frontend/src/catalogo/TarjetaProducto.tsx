import type { ProductoCatalogo } from "../api/cliente.js";
import styles from "./TarjetaProducto.module.css";

interface TarjetaProductoProps {
  producto: ProductoCatalogo;
  cantidadEnCarrito: number;
  cooperativaId: number;
  onAgregar: (producto: ProductoCatalogo, cooperativaId: number) => void;
}

const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

export function TarjetaProducto({
  producto,
  cantidadEnCarrito,
  cooperativaId,
  onAgregar,
}: TarjetaProductoProps) {
  const agotado = producto.stock === 0;
  const alLimite = cantidadEnCarrito >= producto.stock;

  return (
    <article className={styles.tarjeta}>
      <div className={styles.datos}>
        <h3 className={styles.nombre}>{producto.nombre}</h3>
        <p className={styles.detalle}>{producto.categoria}</p>
        <p className={styles.precio}>{formatoPesos.format(producto.precio)}</p>
        <p className={styles.stock}>
          {agotado ? "Sin stock" : `Stock: ${producto.stock}`}
          {cantidadEnCarrito > 0 ? ` · En tu pedido: ${cantidadEnCarrito}` : ""}
        </p>
      </div>
      <button
        type="button"
        className={styles.boton}
        disabled={agotado || alLimite}
        onClick={() => onAgregar(producto, cooperativaId)}
      >
        {agotado ? "Sin stock" : alLimite ? "En el pedido" : "Agregar"}
      </button>
    </article>
  );
}
