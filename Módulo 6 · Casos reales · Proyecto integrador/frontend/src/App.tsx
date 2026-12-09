import { useEffect } from "react";
import styles from "./App.module.css";
import { useAppDispatch, useAppSelector } from "./hooks.js";
import { Login } from "./sesion/Login.js";
import { Encabezado } from "./sesion/Encabezado.js";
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
                <p className={styles.bienvenida}>
                  Gestión de tu cooperativa. Próximamente vas a ver tus productos y pedidos.
                </p>
              ) : (
                <p className={styles.bienvenida}>
                  Catálogo y pedidos. Próximamente vas a poder armar tu compra.
                </p>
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

