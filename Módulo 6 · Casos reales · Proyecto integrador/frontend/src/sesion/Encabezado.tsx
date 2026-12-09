import { useAppDispatch, useAppSelector } from "../hooks.js";
import { cerrarSesion } from "./sesionSlice.js";
import styles from "./Encabezado.module.css";

export function Encabezado() {
  const dispatch = useAppDispatch();
  const usuario = useAppSelector((state) => state.sesion.usuario);

  if (!usuario) {
    return null;
  }

  const etiquetaRol = usuario.rol === "cooperativa" ? "Cooperativa" : "Comprador";

  return (
    <div className={styles.barra}>
      <p className={styles.usuario}>
        <span className={styles.nombre}>{usuario.nombre}</span>
        <span className={styles.rol}>{etiquetaRol}</span>
      </p>
      <button
        type="button"
        className={styles.botonSalir}
        onClick={() => void dispatch(cerrarSesion())}
      >
        Cerrar sesión
      </button>
    </div>
  );
}
