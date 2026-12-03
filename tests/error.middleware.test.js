import { jest } from '@jest/globals';
import { manejadorErrores, esErrorDeConexionBD } from '../src/middlewares/error.middleware.js';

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

  it('responde 503 con un mensaje claro si la base de datos no está disponible', () => {
    process.env.NODE_ENV = 'development';
    const espia = jest.spyOn(console, 'error').mockImplementation(() => {});
    const error = Object.assign(new Error("Can't reach database server at `localhost:3306`"), {
      name: 'PrismaClientInitializationError',
      errorCode: 'P1001',
    });
    const res = crearRes();
    manejadorErrores(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json.mock.calls[0][0].error).toMatch(/base de datos no está disponible/);
    expect(res.json.mock.calls[0][0].error).not.toMatch(/localhost:3306/);
    espia.mockRestore();
  });

  it('detecta por código los errores de conexión de Prisma', () => {
    expect(esErrorDeConexionBD({ code: 'P1001' })).toBe(true);
    expect(esErrorDeConexionBD({ code: 'P2002' })).toBe(false);
    expect(esErrorDeConexionBD(new Error('otro'))).toBe(false);
  });
});
