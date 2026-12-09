import { useEffect } from "react";
import styles from "./App.module.css";
import { useAppDispatch, useAppSelector } from "./hooks.js";
import { Login } from "./sesion/Login.js";
import { Encabezado } from "./sesion/Encabezado.js";
import { GestionProductos } from "./productos/GestionProductos.js";
import { Catalogo } from "./catalogo/Catalogo.js";
import { Carrito } from "./carrito/Carrito.js";
import { PedidosCooperativa } from "./pedidos/PedidosCooperativa.js";
import { PanelVentas } from "./panel/PanelVentas.js";
import { comprobarApi } from "./salud/saludSlice.js";

export function App() {
  const dispatch = useAppDispatch();
  const estadoApi = useAppSelector((state) => state.salud.estado);
  const { usuario, estado: estadoSesion } = useAppSelector((state) => state.sesion);

  useEffect(() => {
    dispatch(comprobarApi());
  }, [dispatch]);

  return (
    <div className={styles.pagina}>
      <header className={styles.encabezado}>
        <h1 className={styles.titulo}>Feria Andina</h1>
        <p className={styles.bajada}>Productos de cooperativas, directo de la feria</p>
      </header>
      <main className={styles.contenido}>
        {estadoApi === "error" ? (
          <p role="alert" className={styles.avisoApi}>
            No pudimos conectar con la API
          </p>
        ) : null}

        {estadoSesion === "autenticada" && usuario ? (
          <>
            <Encabezado />
            <section className={styles.panel}>
              {usuario.rol === "cooperativa" ? (
                <>
                  <GestionProductos />
                  <PedidosCooperativa />
                  <PanelVentas />
                </>
              ) : (
                <>
                  <Catalogo />
                  <Carrito />
                </>
              )}
            </section>
          </>
        ) : (
          <Login />
        )}
      </main>
    </div>
  );
}

