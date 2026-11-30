import UserModel from '../models/user.model.js';
import { LIST_MAX_RESULTS } from '../constants/index.js';
import { AppError, ERRORS } from '../utils/errors.js';

// El hash de la contraseña queda fuera por el `select: false` del modelo; aquí se quita además __v
const PUBLIC_PROJECTION = '-__v';
const DEFAULT_SORT = { createdAt: -1, _id: -1 };
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
// Código con que MongoDB rechaza un valor repetido en un índice único
const DUPLICATE_KEY_CODE = 11000;

/**
 * Acceso a datos de usuarios. Es la única capa de usuarios que conoce Mongoose.
 * Ningún método devuelve el hash de la contraseña.
 */
export class UsersRepository {
  #model;

  /** @param {import('mongoose').Model} model modelo de Mongoose de usuarios */
  constructor(model) {
    this.#model = model;
  }

  /**
   * @param {unknown} id
   * @returns {boolean} true si el texto puede ser un identificador de usuario
   */
  isValidId(id) {
    return typeof id === 'string' && OBJECT_ID_PATTERN.test(id);
  }

  /**
   * Lista usuarios, del más nuevo al más antiguo.
   * @param {{ role?: string }} [criterios] sin `role` devuelve los de cualquier rol
   * @returns {Promise<object[]>}
   */
  async getAll({ role } = {}) {
    const filtro = role === undefined ? {} : { role };

    return this.#model
      .find(filtro)
      .select(PUBLIC_PROJECTION)
      .sort(DEFAULT_SORT)
      .limit(LIST_MAX_RESULTS)
      .lean();
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async getById(id) {
    return this.#model.findById(id).select(PUBLIC_PROJECTION).lean();
  }

  /**
   * @param {string} email email ya normalizado (minúsculas, sin espacios)
   * @returns {Promise<object|null>}
   */
  async getByEmail(email) {
    return this.#model.findOne({ email }).select(PUBLIC_PROJECTION).lean();
  }

  /**
   * @param {object} datos datos ya validados, con la contraseña hasheada
   * @returns {Promise<object>} el usuario creado, sin contraseña
   * @throws {AppError} USER_ALREADY_EXISTS si otro registro ganó la carrera por el mismo email
   */
  async create(datos) {
    try {
      const documento = await this.#model.create(datos);
      return await this.getById(documento._id);
    } catch (error) {
      // El índice único es la garantía final: dos altas simultáneas con el mismo email pasan
      // la verificación previa del service, pero solo una llega a guardarse.
      if (error?.code === DUPLICATE_KEY_CODE) throw new AppError(ERRORS.USER_ALREADY_EXISTS);
      throw error;
    }
  }

  /**
   * @param {string} id
   * @param {object} cambios
   * @returns {Promise<object|null>} el usuario actualizado o null si no existe
   */
  async updateById(id, cambios) {
    return this.#model
      .findByIdAndUpdate(id, { $set: cambios }, { returnDocument: 'after', runValidators: true })
      .select(PUBLIC_PROJECTION)
      .lean();
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>} el usuario eliminado o null si no existía
   */
  async deleteById(id) {
    return this.#model.findByIdAndDelete(id).select(PUBLIC_PROJECTION).lean();
  }
}

export const usersRepository = new UsersRepository(UserModel);
