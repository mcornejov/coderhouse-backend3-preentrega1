import bcrypt from 'bcrypt';
import { usersRepository } from '../repositories/users.repository.js';
import {
  DEFAULT_USER_ROLE,
  PASSWORD_SALT_ROUNDS,
  USER_LIMITS,
  USER_ROLES,
} from '../constants/index.js';
import { AppError, ERRORS } from '../utils/errors.js';
import { isEmail, isPlainObject, isTextBetween, pickDefined } from '../utils/validators.js';

const CREATE_FIELDS = Object.freeze(['firstName', 'lastName', 'email', 'password', 'role']);
// El email identifica al usuario y la contraseña tiene su propio flujo: no se editan por aquí
const UPDATE_FIELDS = Object.freeze(['firstName', 'lastName', 'role']);
const REQUIRED_FIELDS = Object.freeze(['firstName', 'lastName', 'email', 'password']);
const ROLES = Object.values(USER_ROLES);

const hashWithBcrypt = (password) => bcrypt.hash(password, PASSWORD_SALT_ROUNDS);

/**
 * Reglas de negocio de usuarios. No conoce Express ni Mongoose.
 */
export class UsersService {
  #repository;
  #hashPassword;

  /**
   * @param {object} repository objeto con la interfaz de UsersRepository
   * @param {{ hashPassword?: (password: string) => Promise<string> }} [opciones]
   *   función de hash; se puede reemplazar en pruebas para no pagar el costo de bcrypt
   */
  constructor(repository, { hashPassword = hashWithBcrypt } = {}) {
    this.#repository = repository;
    this.#hashPassword = hashPassword;
  }

  /**
   * @param {{ role?: string }} [query] rol por el que filtrar; sin él devuelve todos
   * @returns {Promise<object[]>}
   */
  async list(query = {}) {
    const { role } = query;
    if (role === undefined) return this.#repository.getAll();
    if (!ROLES.includes(role)) {
      throw new AppError(ERRORS.VALIDATION_ERROR, `El filtro role debe ser uno de: ${ROLES.join(', ')}`);
    }
    return this.#repository.getAll({ role });
  }

  /**
   * @param {string} id
   * @returns {Promise<object>}
   * @throws {AppError} INVALID_ID o USER_NOT_FOUND
   */
  async getById(id) {
    this.#assertValidId(id);
    const usuario = await this.#repository.getById(id);
    if (!usuario) throw new AppError(ERRORS.USER_NOT_FOUND);
    return usuario;
  }

  /**
   * Registra un usuario: normaliza el email, rechaza duplicados y guarda solo el hash
   * de la contraseña.
   * @param {unknown} body
   * @returns {Promise<object>} el usuario creado, sin contraseña
   * @throws {AppError} VALIDATION_ERROR o USER_ALREADY_EXISTS
   */
  async create(body) {
    if (!isPlainObject(body)) {
      throw new AppError(ERRORS.VALIDATION_ERROR, 'El cuerpo de la petición debe ser un objeto JSON');
    }

    const datos = pickDefined(body, CREATE_FIELDS);
    const faltantes = REQUIRED_FIELDS.filter((campo) => datos[campo] === undefined);
    if (faltantes.length > 0) {
      throw new AppError(
        ERRORS.VALIDATION_ERROR,
        `Faltan campos obligatorios: ${faltantes.join(', ')}`,
      );
    }
    if (typeof datos.email === 'string') datos.email = datos.email.trim().toLowerCase();
    this.#assertValidFields(datos);

    if (await this.#repository.getByEmail(datos.email)) {
      throw new AppError(ERRORS.USER_ALREADY_EXISTS);
    }

    return this.#repository.create({
      ...datos,
      role: datos.role ?? DEFAULT_USER_ROLE,
      password: await this.#hashPassword(datos.password),
    });
  }

  /**
   * @param {string} id
   * @param {unknown} body
   * @returns {Promise<object>} el usuario actualizado
   * @throws {AppError} INVALID_ID, VALIDATION_ERROR o USER_NOT_FOUND
   */
  async update(id, body) {
    this.#assertValidId(id);
    if (!isPlainObject(body)) {
      throw new AppError(ERRORS.VALIDATION_ERROR, 'El cuerpo de la petición debe ser un objeto JSON');
    }

    const cambios = pickDefined(body, UPDATE_FIELDS);
    if (Object.keys(cambios).length === 0) {
      throw new AppError(
        ERRORS.VALIDATION_ERROR,
        `Debes enviar al menos un campo para actualizar: ${UPDATE_FIELDS.join(', ')}`,
      );
    }
    this.#assertValidFields(cambios);

    const actualizado = await this.#repository.updateById(id, cambios);
    if (!actualizado) throw new AppError(ERRORS.USER_NOT_FOUND);
    return actualizado;
  }

  /**
   * @param {string} id
   * @returns {Promise<object>} el usuario eliminado
   * @throws {AppError} INVALID_ID o USER_NOT_FOUND
   */
  async remove(id) {
    this.#assertValidId(id);
    const eliminado = await this.#repository.deleteById(id);
    if (!eliminado) throw new AppError(ERRORS.USER_NOT_FOUND);
    return eliminado;
  }

  #assertValidId(id) {
    if (!this.#repository.isValidId(id)) throw new AppError(ERRORS.INVALID_ID);
  }

  /** Valida solo los campos presentes; sirve para crear y para actualizar. */
  #assertValidFields(datos) {
    const problemas = [];
    const { NAME_MAX_LENGTH, EMAIL_MAX_LENGTH, PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES } = USER_LIMITS;

    for (const campo of ['firstName', 'lastName']) {
      if (datos[campo] !== undefined && !isTextBetween(datos[campo], 1, NAME_MAX_LENGTH)) {
        problemas.push(`${campo} debe ser un texto de 1 a ${NAME_MAX_LENGTH} caracteres`);
      }
    }
    if (
      datos.email !== undefined &&
      !(isEmail(datos.email) && datos.email.length <= EMAIL_MAX_LENGTH)
    ) {
      problemas.push('email debe ser una dirección de correo válida');
    }
    if (datos.password !== undefined) {
      const esTexto = typeof datos.password === 'string';
      if (
        !esTexto ||
        datos.password.length < PASSWORD_MIN_LENGTH ||
        Buffer.byteLength(datos.password, 'utf8') > PASSWORD_MAX_BYTES
      ) {
        problemas.push(
          `password debe ser un texto de al menos ${PASSWORD_MIN_LENGTH} caracteres y a lo más ${PASSWORD_MAX_BYTES} bytes`,
        );
      }
    }
    if (datos.role !== undefined && !ROLES.includes(datos.role)) {
      problemas.push(`role debe ser uno de: ${ROLES.join(', ')}`);
    }

    if (problemas.length > 0) {
      throw new AppError(ERRORS.VALIDATION_ERROR, `Datos inválidos: ${problemas.join('; ')}`);
    }
  }
}

export const usersService = new UsersService(usersRepository);
