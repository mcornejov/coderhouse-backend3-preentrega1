import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';

describe('Aplicación', () => {
  it('GET / responde con el mensaje de bienvenida', async () => {
    const response = await request(app).get('/');

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal({
      status: 'success',
      message: 'Bienvenido a ShipNow API',
    });
  });

  it('una ruta inexistente responde 404 ROUTE_NOT_FOUND con el formato de error común', async () => {
    for (const ruta of ['/api/ruta-que-no-existe', '/otra', '/api/products/1/2/3']) {
      const response = await request(app).get(ruta);

      expect(response.status, ruta).to.equal(404);
      expect(response.body).to.deep.equal({
        status: 'error',
        error: 'ROUTE_NOT_FOUND',
        message: 'La ruta solicitada no existe',
      });
    }
  });

  it('una URL mal codificada responde 400 y no un error interno', async () => {
    const response = await request(app).get('/api/products/%E0%A4%A');

    expect(response.status).to.equal(400);
    expect(response.body.status).to.equal('error');
    expect(response.body.error).to.equal('VALIDATION_ERROR');
  });

  it('no anuncia la tecnología del servidor en las cabeceras', async () => {
    const response = await request(app).get('/');
    expect(response.headers).to.not.have.property('x-powered-by');
  });
});
