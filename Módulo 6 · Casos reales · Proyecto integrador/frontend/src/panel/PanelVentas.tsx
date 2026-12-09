import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import { cargarPanelVentas } from "./panelSlice.js";
import styles from "./PanelVentas.module.css";

const formatoPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

const formatoUnidades = new Intl.NumberFormat("es-AR");

export function PanelVentas() {
  const dispatch = useAppDispatch();
  const { resumen, estado, error } = useAppSelector((state) => state.panel);

  useEffect(() => {
    void dispatch(cargarPanelVentas());
  }, [dispatch]);

  const sinVentas =
    resumen.porProducto.length === 0 && resumen.porMes.length === 0;

  return (
    <section className={styles.seccion} aria-labelledby="titulo-panel">
      <h2 id="titulo-panel" className={styles.titulo}>
        Panel de ventas
      </h2>

      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {estado === "cargando" ? (
        <p role="status" className={styles.estado}>
          Cargando panel de ventas...
        </p>
      ) : null}

      {estado === "exito" && sinVentas ? (
        <p className={styles.vacio}>
          Todavía no hay ventas registradas. Cuando recibas pedidos, acá vas a ver
          el resumen.
        </p>
      ) : null}

      {estado === "exito" && !sinVentas ? (
        <>
          {resumen.porProducto.length > 0 ? (
            <div className={styles.tablaContenedor}>
              <table className={styles.tabla}>
                <caption className={styles.caption}>
                  Ventas por producto
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className={styles.num}>
                      Unidades vendidas
                    </th>
                    <th scope="col" className={styles.num}>
                      Importe total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.porProducto.map((item) => (
                    <tr key={item.productoId}>
                      <td>{item.nombre}</td>
                      <td className={styles.num}>
                        {formatoUnidades.format(item.unidadesVendidas)}
                      </td>
                      <td className={styles.num}>
                        {formatoPesos.format(item.importeTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {resumen.porMes.length > 0 ? (
            <div className={styles.tablaContenedor}>
              <table className={styles.tabla}>
                <caption className={styles.caption}>Ventas por mes</caption>
                <thead>
                  <tr>
                    <th scope="col">Mes</th>
                    <th scope="col" className={styles.num}>
                      Pedidos
                    </th>
                    <th scope="col" className={styles.num}>
                      Unidades vendidas
                    </th>
                    <th scope="col" className={styles.num}>
                      Importe total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.porMes.map((item) => (
                    <tr key={item.mes}>
                      <td>{item.mes}</td>
                      <td className={styles.num}>
                        {formatoUnidades.format(item.cantidadPedidos)}
                      </td>
                      <td className={styles.num}>
                        {formatoUnidades.format(item.unidadesVendidas)}
                      </td>
                      <td className={styles.num}>
                        {formatoPesos.format(item.importeTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
