import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import {
  cambiarPagina,
  cargarCooperativas,
  cargarProductos,
  elegirCooperativa,
} from "./catalogoSlice.js";
import { agregarItem } from "../carrito/carritoSlice.js";
import { TarjetaProducto } from "./TarjetaProducto.js";
import styles from "./Catalogo.module.css";

export function Catalogo() {
  const dispatch = useAppDispatch();
  const {
    cooperativas,
    cooperativaId,
    productos,
    pagina,
    totalPaginas,
    estadoCooperativas,
    estadoProductos,
    error,
  } = useAppSelector((state) => state.catalogo);
  const itemsCarrito = useAppSelector((state) => state.carrito.items);

  useEffect(() => {
    void dispatch(cargarCooperativas());
  }, [dispatch]);

  useEffect(() => {
    if (cooperativaId !== null) {
      void dispatch(cargarProductos({ cooperativaId, pagina }));
    }
  }, [dispatch, cooperativaId, pagina]);

  const cantidadPorProducto = new Map(
    itemsCarrito.map((item) => [item.productoId, item.cantidad]),
  );
  const carritoOcupado = itemsCarrito.length > 0;

  return (
    <section className={styles.seccion} aria-labelledby="titulo-catalogo">
      <h2 id="titulo-catalogo" className={styles.titulo}>
        Catálogo
      </h2>

      <div className={styles.campo}>
        <label className={styles.etiqueta} htmlFor="cooperativa">
          Cooperativa
        </label>
        <select
          className={styles.entrada}
          id="cooperativa"
          value={cooperativaId ?? ""}
          disabled={estadoCooperativas === "cargando" || carritoOcupado}
          onChange={(e) => {
            const id = Number(e.target.value);
            if (id > 0) {
              dispatch(elegirCooperativa(id));
            }
          }}
        >
          <option value="">Elegí una cooperativa</option>
          {cooperativas.map((cooperativa) => (
            <option key={cooperativa.id} value={cooperativa.id}>
              {cooperativa.nombre}
              {cooperativa.localidad ? ` · ${cooperativa.localidad}` : ""}
            </option>
          ))}
        </select>
        {carritoOcupado ? (
          <p className={styles.aviso}>
            Para cambiar de cooperativa primero tenés que vaciar el carrito.
          </p>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {cooperativaId === null ? (
        <p className={styles.vacio}>
          Seleccioná una cooperativa para ver sus productos.
        </p>
      ) : estadoProductos === "cargando" ? (
        <p role="status" className={styles.vacio}>
          Cargando productos...
        </p>
      ) : productos.length === 0 ? (
        <p className={styles.vacio}>Esta cooperativa no tiene productos.</p>
      ) : (
        <>
          <ul className={styles.lista}>
            {productos.map((producto) => (
              <li key={producto.id}>
                <TarjetaProducto
                  producto={producto}
                  cantidadEnCarrito={cantidadPorProducto.get(producto.id) ?? 0}
                  cooperativaId={cooperativaId}
                  onAgregar={(p, coopId) =>
                    dispatch(agregarItem({ producto: p, cooperativaId: coopId }))
                  }
                />
              </li>
            ))}
          </ul>

          {totalPaginas > 1 ? (
            <nav className={styles.paginacion} aria-label="Paginación del catálogo">
              <button
                type="button"
                className={styles.botonSecundario}
                disabled={pagina <= 1}
                onClick={() => dispatch(cambiarPagina(pagina - 1))}
              >
                Anterior
              </button>
              <span className={styles.paginaActual}>
                Página {pagina} de {totalPaginas}
              </span>
              <button
                type="button"
                className={styles.botonSecundario}
                disabled={pagina >= totalPaginas}
                onClick={() => dispatch(cambiarPagina(pagina + 1))}
              >
                Siguiente
              </button>
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
