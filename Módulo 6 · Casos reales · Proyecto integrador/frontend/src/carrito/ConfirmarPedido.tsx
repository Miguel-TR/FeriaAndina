import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import { confirmarPedido, limpiarCarrito } from "./carritoSlice.js";
import { cargarProductos } from "../catalogo/catalogoSlice.js";
import styles from "./ConfirmarPedido.module.css";

export function ConfirmarPedido() {
  const dispatch = useAppDispatch();
  const { estado, error, items } = useAppSelector((state) => state.carrito);
  const { cooperativaId, pagina } = useAppSelector((state) => state.catalogo);

  useEffect(() => {
    if (estado === "exito" && cooperativaId !== null) {
      void dispatch(cargarProductos({ cooperativaId, pagina }));
    }
  }, [estado, cooperativaId, pagina, dispatch]);

  const enviando = estado === "cargando";
  const deshabilitado = enviando || items.length === 0;

  return (
    <div className={styles.contenedor}>
      {estado === "exito" ? (
        <p role="status" className={styles.exito}>
          Pedido confirmado. La cooperativa ya lo recibió.
        </p>
      ) : null}
      {estado === "error" && error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className={styles.boton}
        disabled={deshabilitado}
        onClick={() => void dispatch(confirmarPedido())}
      >
        {enviando ? "Confirmando..." : "Confirmar pedido"}
      </button>
      {estado === "exito" ? (
        <button
          type="button"
          className={styles.botonSecundario}
          onClick={() => dispatch(limpiarCarrito())}
        >
          Nueva compra
        </button>
      ) : null}
    </div>
  );
}
