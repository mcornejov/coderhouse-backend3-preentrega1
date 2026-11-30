import { RESPONSE_STATUS } from '../constants/index.js';
import { AppError, ERRORS } from '../utils/errors.js';

// Tipos con que el lector de JSON de Express identifica sus errores
const BODY_PARSER_ERRORS = Object.freeze({
  'entity.parse.failed': ERRORS.INVALID_JSON,
  'entity.too.large': ERRORS.PAYLOAD_TOO_LARGE,
});

/**
 * Único lugar que arma respuestas de error. Los errores esperados (AppError) salen con su
 * código y mensaje; cualquier otro se registra en el servidor y se responde con un 500
 * genérico, sin detalles internos.
 */
// Express reconoce un middleware de errores por sus cuatro parámetros, aunque `next` no se use
export const errorHandler = (error, req, res, next) => {
  let definicion = ERRORS.INTERNAL_SERVER_ERROR;
  let message = definicion.message;

  if (error instanceof AppError) {
    definicion = error;
    message = error.message;
  } else if (BODY_PARSER_ERRORS[error?.type]) {
    definicion = BODY_PARSER_ERRORS[error.type];
    message = definicion.message;
  } else if (error instanceof URIError) {
    // Express lanza URIError cuando la ruta trae un %XX que no se puede decodificar
    definicion = ERRORS.VALIDATION_ERROR;
    message = 'La URL de la petición está mal codificada';
  } else {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  }

  res.status(definicion.statusCode).json({
    status: RESPONSE_STATUS.ERROR,
    error: definicion.code,
    message,
  });
};
