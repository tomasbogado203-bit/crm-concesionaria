import { jest } from '@jest/globals';
import { manejadorErrores } from '../src/middlewares/error.middleware.js';

const crearRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe('Manejador central de errores', () => {
  const entornoOriginal = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = entornoOriginal;
  });

  it('en producción oculta el mensaje interno de un error 500', () => {
    process.env.NODE_ENV = 'production';
    const res = crearRes();
    manejadorErrores(new Error('detalle interno de Prisma'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Error interno del servidor' });
  });

  it('respeta el statusCode y el mensaje de los errores de negocio', () => {
    process.env.NODE_ENV = 'production';
    const error = Object.assign(new Error('Vehículo ya reservado'), { statusCode: 409 });
    const res = crearRes();
    manejadorErrores(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'Vehículo ya reservado' });
  });
});
