// Errores de la aplicación. Cada error conocido tiene un código estable, un status HTTP y un
// mensaje por defecto; el middleware de errores los convierte en la respuesta al cliente.

/** Catálogo de errores conocidos. */
export const ERRORS = Object.freeze({
  VALIDATION_ERROR: Object.freeze({
    code: 'VALIDATION_ERROR',
    statusCode: 400,
    message: 'Los datos enviados no son válidos',
  }),
  INVALID_ID: Object.freeze({
    code: 'INVALID_ID',
    statusCode: 400,
    message: 'El identificador no tiene un formato válido',
  }),
  INVALID_JSON: Object.freeze({
    code: 'INVALID_JSON',
    statusCode: 400,
    message: 'El cuerpo de la petición no es un JSON válido',
  }),
  BAD_REQUEST: Object.freeze({
    code: 'BAD_REQUEST',
    statusCode: 400,
    message: 'La petición no se pudo procesar',
  }),
  PRODUCT_NOT_FOUND: Object.freeze({
    code: 'PRODUCT_NOT_FOUND',
    statusCode: 404,
    message: 'No se encontró el producto solicitado',
  }),
  USER_NOT_FOUND: Object.freeze({
    code: 'USER_NOT_FOUND',
    statusCode: 404,
    message: 'No se encontró el usuario solicitado',
  }),
  ROUTE_NOT_FOUND: Object.freeze({
    code: 'ROUTE_NOT_FOUND',
    statusCode: 404,
    message: 'La ruta solicitada no existe',
  }),
  USER_ALREADY_EXISTS: Object.freeze({
    code: 'USER_ALREADY_EXISTS',
    statusCode: 409,
    message: 'Ya existe un usuario registrado con ese email',
  }),
  PAYLOAD_TOO_LARGE: Object.freeze({
    code: 'PAYLOAD_TOO_LARGE',
    statusCode: 413,
    message: 'El cuerpo de la petición supera el tamaño permitido',
  }),
  UNSUPPORTED_MEDIA_TYPE: Object.freeze({
    code: 'UNSUPPORTED_MEDIA_TYPE',
    statusCode: 415,
    message: 'La codificación del cuerpo de la petición no está soportada',
  }),
  INTERNAL_SERVER_ERROR: Object.freeze({
    code: 'INTERNAL_SERVER_ERROR',
    statusCode: 500,
    message: 'Error interno del servidor',
  }),
});

/**
 * Error esperado de la aplicación. No depende de Express: los services y repositories
 * lo lanzan y el middleware de errores decide cómo responder.
 */
export class AppError extends Error {
  /**
   * @param {{ code: string, statusCode: number, message: string }} definicion entrada de ERRORS
   * @param {string} [message] mensaje específico; si se omite se usa el del catálogo
   */
  constructor(definicion, message) {
    super(message ?? definicion.message);
    this.name = 'AppError';
    this.code = definicion.code;
    this.statusCode = definicion.statusCode;
  }
}
