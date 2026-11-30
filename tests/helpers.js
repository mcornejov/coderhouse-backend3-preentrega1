import mongoose from 'mongoose';

/** Vacía todas las colecciones de la base de pruebas (en memoria). */
export async function clearDatabase() {
  const colecciones = Object.values(mongoose.connection.collections);
  await Promise.all(colecciones.map((coleccion) => coleccion.deleteMany({})));
}

/** Identificador con formato válido que no corresponde a ningún documento. */
export const UNKNOWN_ID = '665f4d0a8f9a1b001234abcd';

export const validProduct = (cambios = {}) => ({
  name: 'Caja mediana',
  description: 'Caja de cartón de 40 x 30 x 30 cm',
  price: 1500,
  stock: 10,
  ...cambios,
});

export const validUser = (cambios = {}) => ({
  firstName: 'Camila',
  lastName: 'Torres',
  email: 'camila.torres@test.com',
  password: 'clave-segura-123',
  ...cambios,
});
