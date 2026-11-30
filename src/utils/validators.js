// Comprobaciones de tipo reutilizables. No conocen el dominio: las reglas de negocio
// que las combinan viven en los services.

/** @returns {boolean} true si es un objeto literal (no null, no arreglo). */
export const isPlainObject = (valor) =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** @returns {boolean} true si es un texto cuyo largo, sin espacios en los extremos, está en el rango. */
export const isTextBetween = (valor, min, max) =>
  typeof valor === 'string' && valor.trim().length >= min && valor.trim().length <= max;

/** @returns {boolean} true si es un número finito mayor o igual a cero. */
export const isNonNegativeNumber = (valor) =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;

/** @returns {boolean} true si es un entero mayor o igual a cero. */
export const isNonNegativeInteger = (valor) => Number.isSafeInteger(valor) && valor >= 0;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @returns {boolean} true si el texto tiene forma de email. */
export const isEmail = (valor) => typeof valor === 'string' && EMAIL_PATTERN.test(valor);

/**
 * Copia solo los campos permitidos que vengan definidos en el origen.
 * Lo que el cliente envíe de más se descarta en vez de llegar a la base de datos.
 * @param {object} origen
 * @param {readonly string[]} campos
 * @returns {object}
 */
export const pickDefined = (origen, campos) =>
  Object.fromEntries(
    campos.filter((campo) => origen[campo] !== undefined).map((campo) => [campo, origen[campo]]),
  );
