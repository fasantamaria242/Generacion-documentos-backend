/** Error con código HTTP que el manejador central transforma en respuesta JSON. */
export class ErrorHttp extends Error {
  constructor(status, mensaje, { codigo, detalles } = {}) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export const noAutorizado = (msg = 'No autenticado', codigo = 'NO_AUTENTICADO') =>
  new ErrorHttp(401, msg, { codigo });
export const prohibido = (msg = 'No tiene permiso para esta acción') =>
  new ErrorHttp(403, msg, { codigo: 'PROHIBIDO' });
export const noEncontrado = (msg = 'No encontrado') =>
  new ErrorHttp(404, msg, { codigo: 'NO_ENCONTRADO' });
export const conflicto = (msg, codigo = 'CONFLICTO') => new ErrorHttp(409, msg, { codigo });
export const solicitudInvalida = (msg, detalles) =>
  new ErrorHttp(400, msg, { codigo: 'SOLICITUD_INVALIDA', detalles });
