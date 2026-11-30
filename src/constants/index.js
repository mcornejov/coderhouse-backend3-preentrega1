// Valores fijos del dominio de ShipNow. Todo rol, estado o límite que el código necesite comparar
// se importa desde aquí; ningún archivo escribe estos textos a mano.
// Los objetos están congelados: un cambio accidental en tiempo de ejecución lanza un error.

/** Entornos de ejecución admitidos en NODE_ENV. */
export const ENVIRONMENTS = Object.freeze({
  DEVELOPMENT: 'development',
  TEST: 'test',
  PRODUCTION: 'production',
});

/** Roles de usuario. */
export const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  USER: 'user',
  DRIVER: 'driver',
  STORE: 'store',
});

/** Rol que recibe un usuario cuando no se indica otro. */
export const DEFAULT_USER_ROLE = USER_ROLES.USER;

/** Estados de un producto. El estado se deriva del stock: no se recibe desde el cliente. */
export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'available',
  OUT_OF_STOCK: 'out_of_stock',
});

/** Valor del filtro ?status= que pide los productos de todos los estados. */
export const PRODUCT_STATUS_FILTER_ALL = 'all';

/** Límites de los datos de un producto. */
export const PRODUCT_LIMITS = Object.freeze({
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
});

/** Límites de los datos de un usuario. */
export const USER_LIMITS = Object.freeze({
  NAME_MAX_LENGTH: 100,
  EMAIL_MAX_LENGTH: 254,
  PASSWORD_MIN_LENGTH: 8,
  // bcrypt solo considera los primeros 72 bytes de la contraseña
  PASSWORD_MAX_BYTES: 72,
});

/** Costo del hash de contraseñas (rondas de bcrypt). */
export const PASSWORD_SALT_ROUNDS = 10;

/** Cantidad máxima de documentos que devuelve un listado. */
export const LIST_MAX_RESULTS = 100;

/** Tamaño máximo del cuerpo JSON de una petición. */
export const JSON_BODY_LIMIT = '100kb';

/** Valor del campo `status` en las respuestas de la API. */
export const RESPONSE_STATUS = Object.freeze({
  SUCCESS: 'success',
  ERROR: 'error',
});
