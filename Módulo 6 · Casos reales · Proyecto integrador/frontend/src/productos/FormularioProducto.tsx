import { useState, type FormEvent } from "react";
import { useAppDispatch } from "../hooks.js";
import type { DatosProducto, ProductoPropio } from "../api/cliente.js";
import { crearProducto, editarProducto } from "./productosSlice.js";
import styles from "./FormularioProducto.module.css";

interface FormularioProductoProps {
  producto: ProductoPropio | null;
  guardando: boolean;
  onGuardado: () => void;
}

function numeroValido(texto: string, entero: boolean): number | null {
  if (texto.trim() === "") {
    return null;
  }
  const valor = Number(texto.replace(",", "."));
  if (!Number.isFinite(valor) || valor < 0) {
    return null;
  }
  if (entero && !Number.isInteger(valor)) {
    return null;
  }
  return valor;
}

function validar(datos: {
  nombre: string;
  categoria: string;
  precio: number | null;
  stock: number | null;
}): string | null {
  if (datos.nombre.trim() === "" || datos.nombre.length > 120) {
    return "El nombre es obligatorio (máximo 120 caracteres)";
  }
  if (datos.categoria.trim() === "" || datos.categoria.length > 60) {
    return "La categoría es obligatoria (máximo 60 caracteres)";
  }
  if (datos.precio === null) {
    return "El precio debe ser un número mayor o igual a 0";
  }
  if (datos.stock === null) {
    return "El stock debe ser un número entero mayor o igual a 0";
  }
  return null;
}

export function FormularioProducto({
  producto,
  guardando,
  onGuardado,
}: FormularioProductoProps) {
  const dispatch = useAppDispatch();
  const [nombre, setNombre] = useState(producto?.nombre ?? "");
  const [categoria, setCategoria] = useState(producto?.categoria ?? "");
  const [precio, setPrecio] = useState(producto ? String(producto.precio) : "");
  const [stock, setStock] = useState(producto ? String(producto.stock) : "");
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const editando = producto !== null;

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const precioNumerico = numeroValido(precio, false);
    const stockNumerico = numeroValido(stock, true);
    const problema = validar({
      nombre,
      categoria,
      precio: precioNumerico,
      stock: stockNumerico,
    });
    if (problema !== null || precioNumerico === null || stockNumerico === null) {
      setErrorLocal(problema ?? "Revisá los datos del producto");
      return;
    }

    const datos: DatosProducto = {
      nombre: nombre.trim(),
      categoria: categoria.trim(),
      precio: precioNumerico,
      stock: stockNumerico,
    };

    setErrorLocal(null);
    const resultado = producto
      ? await dispatch(editarProducto({ id: producto.id, datos }))
      : await dispatch(crearProducto(datos));
    if (resultado.meta.requestStatus === "fulfilled") {
      onGuardado();
    }
  }

  return (
    <form className={styles.formulario} onSubmit={manejarEnvio}>
      <h3 className={styles.titulo}>{editando ? "Editar producto" : "Nuevo producto"}</h3>
      <div className={styles.campo}>
        <label className={styles.etiqueta} htmlFor="producto-nombre">
          Nombre
        </label>
        <input
          className={styles.entrada}
          id="producto-nombre"
          name="nombre"
          type="text"
          required
          maxLength={120}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <div className={styles.campo}>
        <label className={styles.etiqueta} htmlFor="producto-categoria">
          Categoría
        </label>
        <input
          className={styles.entrada}
          id="producto-categoria"
          name="categoria"
          type="text"
          required
          maxLength={60}
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
        />
      </div>
      <div className={styles.fila}>
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="producto-precio">
            Precio
          </label>
          <input
            className={styles.entrada}
            id="producto-precio"
            name="precio"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </div>
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor="producto-stock">
            Stock
          </label>
          <input
            className={styles.entrada}
            id="producto-stock"
            name="stock"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            required
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </div>
      </div>
      {errorLocal ? (
        <p role="alert" className={styles.error}>
          {errorLocal}
        </p>
      ) : null}
      <button className={styles.boton} type="submit" disabled={guardando}>
        {guardando
          ? "Guardando..."
          : editando
            ? "Guardar cambios"
            : "Agregar producto"}
      </button>
    </form>
  );
}
