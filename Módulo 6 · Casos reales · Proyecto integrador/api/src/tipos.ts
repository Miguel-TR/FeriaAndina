export type Rol = "cooperativa" | "comprador";

export interface UsuarioAutenticado {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  cooperativaId: number | null;
}

declare global {
  namespace Express {
    interface Request {
      /** Lo completa el middleware `autenticar`. */
      usuario?: UsuarioAutenticado;
      /** Token de la sesión en curso; lo completa el middleware `autenticar`. */
      tokenSesion?: string;
    }
  }
}
