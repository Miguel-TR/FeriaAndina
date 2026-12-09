export class ErrorDeDominio extends Error {
  readonly estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.name = "ErrorDeDominio";
    this.estado = estado;
  }
}
