import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import type { ProductoPropio } from "../api/cliente.js";
import {
  cargarMisProductos,
  darDeBajaProducto,
} from "./productosSlice.js";
import { FormularioProducto } from "./FormularioProducto.js";
import styles from "./GestionProductos.module.css";

const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

export const UMBRAL_STOCK_BAJO = 5;

function avisoDeStock(stock: number): string | null {
  if (stock === 0) {
    return "Sin stock";
  }
  return stock < UMBRAL_STOCK_BAJO ? "Stock bajo" : null;
}

export function GestionProductos() {
  const dispatch = useAppDispatch();
  const { productos, estado, error, guardando } = useAppSelector(
    (state) => state.productos,
  );
  const [editando, setEditando] = useState<ProductoPropio | null>(null);

  useEffect(() => {
    void dispatch(cargarMisProductos());
  }, [dispatch]);

  function manejarBaja(producto: ProductoPropio) {
    const confirmado = window.confirm(
      `¿Dar de baja "${producto.nombre}"? Dejará de aparecer en el catálogo.`,
    );
    if (confirmado) {
      void dispatch(darDeBajaProducto(producto.id));
    }
  }

  return (
    <section className={styles.seccion} aria-labelledby="titulo-productos">
      <h2 id="titulo-productos" className={styles.titulo}>
        Tus productos
      </h2>

      <FormularioProducto
        key={editando?.id ?? "nuevo"}
        producto={editando}
        guardando={guardando}
        onGuardado={() => setEditando(null)}
      />

      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {estado === "cargando" && productos.length === 0 ? (
        <p role="status" className={styles.estado}>
          Cargando productos...
        </p>
      ) : null}

      {estado === "exito" && productos.length === 0 ? (
        <p className={styles.vacio}>Todavía no cargaste productos.</p>
      ) : null}

      {productos.length > 0 ? (
        <ul className={styles.lista}>
          {productos.map((producto) => {
            const aviso = avisoDeStock(producto.stock);
            return (
              <li
                key={producto.id}
                className={aviso ? `${styles.item} ${styles.itemStockBajo}` : styles.item}
              >
                <div className={styles.datos}>
                  <p className={styles.nombre}>{producto.nombre}</p>
                  <p className={styles.detalle}>
                    {producto.categoria} · {formatoPesos.format(producto.precio)} · Stock:{" "}
                    {producto.stock}
                  </p>
                  {aviso ? <p className={styles.avisoStock}>{aviso}</p> : null}
                </div>
                <div className={styles.acciones}>
                  <button
                    type="button"
                    className={styles.botonSecundario}
                    disabled={guardando}
                    onClick={() => setEditando(producto)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={styles.botonPeligro}
                    disabled={guardando}
                    onClick={() => manejarBaja(producto)}
                  >
                    Dar de baja
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
