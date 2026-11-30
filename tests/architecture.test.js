import { expect } from 'chai';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as constants from '../src/constants/index.js';

// Reglas de dependencia entre capas, verificadas sobre el código fuente.
const SRC = new URL('../src/', import.meta.url).pathname;

function archivosDe(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDe(ruta);
    return entrada.name.endsWith('.js') ? [ruta] : [];
  });
}

const archivos = archivosDe(SRC).map((ruta) => ({
  nombre: relative(SRC, ruta),
  contenido: readFileSync(ruta, 'utf8'),
}));
const deCapa = (capa) => archivos.filter((archivo) => archivo.nombre.startsWith(`${capa}/`));
const importaciones = (archivo) =>
  [...archivo.contenido.matchAll(/from\s+'([^']+)'/g)].map((coincidencia) => coincidencia[1]);

describe('Arquitectura por capas', () => {
  it('existen las carpetas de cada capa', () => {
    for (const capa of ['config', 'constants', 'controllers', 'models', 'repositories', 'routes', 'services']) {
      expect(deCapa(capa), capa).to.not.be.empty;
    }
  });

  it('process.env solo se lee en config/env.config.js', () => {
    const conProcessEnv = archivos
      .filter((archivo) => archivo.contenido.includes('process.env'))
      .map((archivo) => archivo.nombre);

    expect(conProcessEnv).to.deep.equal(['config/env.config.js']);
  });

  it('mongoose solo se importa en models y en la conexión a la base', () => {
    const conMongoose = archivos
      .filter((archivo) => importaciones(archivo).includes('mongoose'))
      .map((archivo) => archivo.nombre)
      .sort();

    expect(conMongoose).to.deep.equal([
      'config/db.config.js',
      'models/product.model.js',
      'models/user.model.js',
    ]);
  });

  it('solo los repositories importan modelos', () => {
    const conModelos = archivos
      .filter((archivo) => importaciones(archivo).some((ruta) => ruta.includes('/models/')))
      .map((archivo) => archivo.nombre.split('/')[0]);

    expect([...new Set(conModelos)]).to.deep.equal(['repositories']);
  });

  it('los controllers dependen de services y nunca de repositories ni de modelos', () => {
    for (const archivo of deCapa('controllers')) {
      const rutas = importaciones(archivo);

      expect(rutas.some((ruta) => ruta.includes('/services/')), archivo.nombre).to.equal(true);
      expect(rutas.filter((ruta) => /\/(repositories|models)\//.test(ruta)), archivo.nombre).to.be
        .empty;
    }
  });

  it('los services no conocen Express: no usan req ni res ni importan controllers', () => {
    for (const archivo of deCapa('services')) {
      expect(importaciones(archivo), archivo.nombre).to.not.include('express');
      expect(importaciones(archivo).filter((ruta) => ruta.includes('/controllers/'))).to.be.empty;
      expect(archivo.contenido, archivo.nombre).to.not.match(/\b(req|res)\./);
    }
  });

  it('los routers de cada recurso solo conectan rutas con métodos del controller', () => {
    const routers = deCapa('routes').filter((archivo) => archivo.nombre.endsWith('.router.js'));
    expect(routers).to.not.be.empty;

    for (const archivo of routers) {
      const rutas = importaciones(archivo);
      expect(rutas.every((ruta) => ruta === 'express' || ruta.includes('/controllers/'))).to.equal(
        true,
        archivo.nombre,
      );
      expect(archivo.contenido, archivo.nombre).to.not.match(/=>|async|await|function/);
    }
  });
});

describe('Constantes del dominio', () => {
  it('los diccionarios están congelados', () => {
    for (const nombre of ['ENVIRONMENTS', 'USER_ROLES', 'PRODUCT_STATUS', 'PRODUCT_LIMITS', 'USER_LIMITS']) {
      expect(Object.isFrozen(constants[nombre]), nombre).to.equal(true);
    }
  });

  it('definen los roles ADMIN y USER y los estados de producto', () => {
    expect(constants.USER_ROLES).to.include({ ADMIN: 'admin', USER: 'user' });
    expect(constants.PRODUCT_STATUS).to.deep.equal({
      AVAILABLE: 'available',
      OUT_OF_STOCK: 'out_of_stock',
    });
  });

  it('los valores de roles y estados no aparecen escritos a mano fuera de las constantes', () => {
    const literales = [
      ...Object.values(constants.USER_ROLES),
      ...Object.values(constants.PRODUCT_STATUS),
    ].map((valor) => `'${valor}'`);

    for (const archivo of archivos.filter((a) => a.nombre !== 'constants/index.js')) {
      for (const literal of literales) {
        expect(archivo.contenido.includes(literal), `${archivo.nombre} contiene ${literal}`).to.equal(
          false,
        );
      }
    }
  });
});
