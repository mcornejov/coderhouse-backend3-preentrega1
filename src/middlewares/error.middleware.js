import { RESPONSE_STATUS } from '../constants/index.js';
import { AppError, ERRORS } from '../utils/errors.js';

// Errores que el lector de JSON de Express atribuye al cliente, según su status HTTP
const CLIENT_ERRORS_BY_STATUS = new Map([
  [ERRORS.PAYLOAD_TOO_LARGE.statusCode, ERRORS.PAYLOAD_TOO_LARGE],
  [ERRORS.UNSUPPORTED_MEDIA_TYPE.statusCode, ERRORS.UNSUPPORTED_MEDIA_TYPE],
]);
const JSON_SYNTAX_ERROR_TYPE = 'entity.parse.failed';

/**
 * Busca en el catálogo el error que corresponde a un fallo ajeno a AppError.
 * @param {unknown} error
 * @returns {{ code: string, statusCode: number, message: string } | null}
 *   null si el error no es atribuible al cliente
 */
function clientErrorFor(error) {
  // Express lanza URIError cuando la ruta trae un %XX que no se puede decodificar
  if (error instanceof URIError) return ERRORS.BAD_REQUEST;
  if (error?.type === JSON_SYNTAX_ERROR_TYPE) return ERRORS.INVALID_JSON;

  // El lector de JSON marca con `expose` y un status 4xx los problemas de la petición:
  // cuerpo demasiado grande, codificación no soportada, cuerpo comprimido ilegible, etc.
  const status = error?.status;
  if (error?.expose === true && status >= 400 && status < 500) {
    return CLIENT_ERRORS_BY_STATUS.get(status) ?? ERRORS.BAD_REQUEST;
  }
  return null;
}

/**
 * Único lugar que arma respuestas de error. Los errores esperados (AppError) salen con su
 * código y mensaje; los problemas de la petición detectados por Express, con el error del
 * catálogo que les corresponde; cualquier otro se registra en el servidor y se responde con
 * un 500 genérico, sin detalles internos.
 */
// Express reconoce un middleware de errores por sus cuatro parámetros, aunque `next` no se use
export const errorHandler = (error, req, res, next) => {
  let definicion;
  let message;

  if (error instanceof AppError) {
    definicion = error;
    message = error.message;
  } else {
    definicion = clientErrorFor(error);
    if (!definicion) {
      definicion = ERRORS.INTERNAL_SERVER_ERROR;
      console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
    }
    message = definicion.message;
  }

  res.status(definicion.statusCode).json({
    status: RESPONSE_STATUS.ERROR,
    error: definicion.code,
    message,
  });
};
