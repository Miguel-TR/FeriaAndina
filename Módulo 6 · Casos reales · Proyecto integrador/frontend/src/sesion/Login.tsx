import { useState, type FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import { iniciarSesion } from "./sesionSlice.js";
import styles from "./Login.module.css";

export function Login() {
  const dispatch = useAppDispatch();
  const { estado, error } = useAppSelector((state) => state.sesion);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");

  const cargando = estado === "cargando";

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    await dispatch(iniciarSesion({ email, clave }));
  }

  return (
    <section className={styles.contenedor} aria-labelledby="titulo-login">
      <h2 id="titulo-login" className={styles.titulo}>
        Iniciar sesión
      </h2>
      <form className={styles.formulario} onSubmit={manejarEnvio}>
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="email">
            Email
          </label>
          <input
            className={styles.entrada}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="clave">
            Clave
          </label>
          <input
            className={styles.entrada}
            id="clave"
            name="clave"
            type="password"
            autoComplete="current-password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        </div>
        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}
        <button className={styles.boton} type="submit" disabled={cargando}>
          {cargando ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
    </section>
  );
}
