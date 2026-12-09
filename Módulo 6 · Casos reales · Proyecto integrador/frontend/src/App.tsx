import { useEffect } from "react";
import styles from "./App.module.css";
import { useAppDispatch, useAppSelector } from "./hooks.js";
import { comprobarApi } from "./salud/saludSlice.js";

export function App() {
  const dispatch = useAppDispatch();
  const estado = useAppSelector((state) => state.salud.estado);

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
        {estado === "error" ? (
          <p role="alert" className={styles.aviso}>
            No pudimos conectar con la API
          </p>
        ) : (
          <p role="status" className={styles.estado}>
            {estado === "conectada" ? "API conectada" : "Conectando con la API..."}
          </p>
        )}
      </main>
    </div>
  );
}
