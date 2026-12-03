import { jest } from '@jest/globals';

/**
 * Pruebas de la capa de controladores.
 * Cada controlador se prueba aislado: el service se reemplaza por mocks, así se verifica
 * que el controlador (1) delega al service con los datos del request, (2) responde con el
 * código HTTP correcto y (3) propaga los errores al manejador central con next(error).
 */

const SERVICES = {
  auth: ['registrarUsuario', 'crearUsuarioPorAdmin', 'listarUsuarios', 'cambiarEstadoUsuario', 'iniciarSesion', 'obtenerMenuUsuario'],
  cliente: ['listarClientes', 'crearCliente', 'obtenerClientePorId', 'actualizarCliente', 'eliminarCliente', 'registrarInteraccion', 'enviarCorreoACliente'],
  factura: ['listarFacturas', 'obtenerFacturaPorId', 'emitirFactura', 'registrarPago', 'anularFactura'],
  oportunidad: ['listarOportunidades', 'crearOportunidad', 'cambiarEtapa', 'registrarSenia'],
  tarea: ['listarTareas', 'obtenerTarea', 'crearTarea', 'actualizarTarea', 'cambiarEstadoTarea', 'eliminarTarea', 'crearTareaSeguimientoTestDrive'],
  tasacion: ['listarTasaciones', 'solicitarTasacion', 'registrarPeritaje', 'resolverTasacion'],
  testdrive: ['listarTestDrives', 'agendarTestDrive', 'registrarFeedback'],
  vehiculo: ['listarVehiculos', 'listarCatalogoPublico', 'obtenerVehiculoPorId', 'crearVehiculo', 'actualizarVehiculo', 'crearSolicitudPublica'],
};

const mocks = {};
for (const [modulo, funciones] of Object.entries(SERVICES)) {
  mocks[modulo] = Object.fromEntries(funciones.map((fn) => [fn, jest.fn()]));
  jest.unstable_mockModule(`../src/services/${modulo}.service.js`, () => mocks[modulo]);
}

const controladores = {};
for (const modulo of Object.keys(SERVICES)) {
  controladores[modulo] = await import(`../src/controllers/${modulo}.controller.js`);
}

const RESULTADO = {
  id: 1,
  estado: 'APROBADA',
  cliente: { nombres: 'Juan', apellido: 'Pérez', email: 'juan@mail.com', tipoPersona: 'FISICA' },
  vehiculo: { marca: 'Toyota', modelo: 'Corolla', anio: 2024 },
};

const crearRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const crearReq = (perfiles = ['VENDEDOR']) => ({
  user: { id: 7, perfiles },
  params: { id: '3' },
  query: { estado: 'PENDIENTE' },
  body: { etapa: 'NEGOCIACION', estado: 'COMPLETADA', snActivo: false },
});

const todosLosMocks = () => Object.values(mocks).flatMap((m) => Object.values(m));

describe('Controladores - delegación al service y códigos HTTP', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    todosLosMocks().forEach((fn) => fn.mockResolvedValue(RESULTADO));
  });

  for (const [modulo, controlador] of Object.entries(SERVICES).map(([m]) => [m, m])) {
    describe(`${modulo}.controller`, () => {
      const handlers = () => Object.entries(controladores[controlador]).filter(([, fn]) => typeof fn === 'function');

      it.each(['VENDEDOR', 'ADMIN'])('responde 2xx en todos los handlers (perfil %s)', async (perfil) => {
        for (const [nombre, handler] of handlers()) {
          const res = crearRes();
          const next = jest.fn();
          await handler(crearReq([perfil]), res, next);

          expect(next).not.toHaveBeenCalled();
          const codigo = res.status.mock.calls[0]?.[0];
          expect([nombre, codigo >= 200 && codigo < 300]).toEqual([nombre, true]);
        }
      });

      it('propaga los errores del service con next(error)', async () => {
        const fallo = new Error('fallo del service');
        todosLosMocks().forEach((fn) => fn.mockRejectedValue(fallo));

        for (const [, handler] of handlers()) {
          const next = jest.fn();
          await handler(crearReq(), crearRes(), next);
          expect(next).toHaveBeenCalledWith(fallo);
        }
      });
    });
  }
});

describe('Controladores - reglas específicas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    todosLosMocks().forEach((fn) => fn.mockResolvedValue(RESULTADO));
  });

  it('registro público rechaza con 403 un intento de crear un ADMIN', async () => {
    const res = crearRes();
    await controladores.auth.registro({ body: { rol: 'admin' } }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(mocks.auth.registrarUsuario).not.toHaveBeenCalled();
  });

  it('registro público fuerza el rol VENDEDOR', async () => {
    await controladores.auth.registro({ body: { email: 'x@y.com', rol: 'FACTURADOR' } }, crearRes(), jest.fn());
    expect(mocks.auth.registrarUsuario).toHaveBeenCalledWith(expect.objectContaining({ rol: 'VENDEDOR' }));
  });

  it('tareas: un vendedor lista solo las propias y un admin todas', async () => {
    await controladores.tarea.listar(crearReq(['VENDEDOR']), crearRes(), jest.fn());
    expect(mocks.tarea.listarTareas).toHaveBeenLastCalledWith(7, false, { estado: 'PENDIENTE' });

    await controladores.tarea.listar(crearReq(['ADMIN']), crearRes(), jest.fn());
    expect(mocks.tarea.listarTareas).toHaveBeenLastCalledWith(7, true, { estado: 'PENDIENTE' });
  });

  it('tareas: crear responde 201 y cambiar estado pasa el estado del body', async () => {
    const res = crearRes();
    await controladores.tarea.crear(crearReq(), res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(201);

    await controladores.tarea.cambiarEstado(crearReq(), crearRes(), jest.fn());
    expect(mocks.tarea.cambiarEstadoTarea).toHaveBeenCalledWith('3', 'COMPLETADA', 7, false);
  });

  it('tasaciones: el mensaje distingue una tasación rechazada', async () => {
    mocks.tasacion.resolverTasacion.mockResolvedValue({ ...RESULTADO, estado: 'RECHAZADA' });
    const res = crearRes();
    await controladores.tasacion.resolver(crearReq(), res, jest.fn());
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ mensaje: 'Tasación rechazada' }));
  });

  it('oportunidades: responde 201 antes de avisar a N8N y el aviso lleva los datos del cliente', async () => {
    const fetchOriginal = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    process.env.N8N_WEBHOOK_BASE_URL = 'http://localhost:5678/webhook';

    const res = crearRes();
    await controladores.oportunidad.crear(crearReq(), res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(201);
    const [url, opciones] = global.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:5678/webhook/crm-oportunidad-creada');
    expect(JSON.parse(opciones.body)).toMatchObject({ nombreCliente: 'Juan Pérez', emailCliente: 'juan@mail.com' });

    delete process.env.N8N_WEBHOOK_BASE_URL;
    global.fetch = fetchOriginal;
  });

  it('oportunidades: sin N8N configurado no se hace ninguna llamada externa', async () => {
    const fetchOriginal = global.fetch;
    global.fetch = jest.fn();
    await controladores.oportunidad.crear(crearReq(), crearRes(), jest.fn());
    expect(global.fetch).not.toHaveBeenCalled();
    global.fetch = fetchOriginal;
  });
});
