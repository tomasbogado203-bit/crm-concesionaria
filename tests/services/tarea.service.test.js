import { jest } from '@jest/globals';

const mockPrisma = {
  tarea: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  contacto: { findFirst: jest.fn() },
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: mockPrisma }));

const {
  listarTareas,
  obtenerTarea,
  crearTarea,
  actualizarTarea,
  cambiarEstadoTarea,
  eliminarTarea,
  crearTareaSeguimientoTestDrive,
} = await import('../../src/services/tarea.service.js');

describe('Tarea Service - Tareas de seguimiento', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('listarTareas', () => {
    it('un vendedor solo ve sus propias tareas', async () => {
      mockPrisma.tarea.findMany.mockResolvedValue([]);
      await listarTareas(5, false);
      expect(mockPrisma.tarea.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: 5 } }));
    });

    it('un admin ve todas y puede filtrar por estado', async () => {
      mockPrisma.tarea.findMany.mockResolvedValue([]);
      await listarTareas(1, true, { estado: 'PENDIENTE' });
      expect(mockPrisma.tarea.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { estado: 'PENDIENTE' } }));
    });

    it('ignora filtros de estado inválidos', async () => {
      mockPrisma.tarea.findMany.mockResolvedValue([]);
      await listarTareas(1, true, { estado: 'CUALQUIERA' });
      expect(mockPrisma.tarea.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });
  });

  describe('crearTarea', () => {
    it('crea una tarea pendiente asignada al usuario', async () => {
      mockPrisma.tarea.create.mockResolvedValue({ id: 1 });
      await crearTarea({ descripcion: 'Llamar', fechaVencimiento: '2026-12-10T12:00:00.000Z' }, '4');

      const { data } = mockPrisma.tarea.create.mock.calls[0][0];
      expect(data).toMatchObject({ usuarioId: 4, clienteId: null, estado: 'PENDIENTE', descripcion: 'Llamar' });
      expect(data.fechaVencimiento).toBeInstanceOf(Date);
      expect(mockPrisma.contacto.findFirst).not.toHaveBeenCalled();
    });

    it('avisa a N8N cuando la integración está activa, sin bloquear la creación', async () => {
      process.env.N8N_WEBHOOK_BASE_URL = 'http://localhost:5678/webhook';
      const fetchOriginal = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
      mockPrisma.tarea.create.mockResolvedValue({
        id: 9,
        descripcion: 'Llamar',
        fechaVencimiento: new Date('2026-12-10T12:00:00.000Z'),
        usuario: { nombreUsuario: 'carlos', mail: 'carlos@concesionaria.com' },
        cliente: null,
      });

      const tarea = await crearTarea({ descripcion: 'Llamar', fechaVencimiento: '2026-12-10T12:00:00.000Z' }, 4);

      expect(tarea.id).toBe(9);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:5678/webhook/crm-tarea-creada',
        expect.objectContaining({ method: 'POST' })
      );
      delete process.env.N8N_WEBHOOK_BASE_URL;
      global.fetch = fetchOriginal;
    });

    it('valida que el cliente asociado exista y esté activo', async () => {
      mockPrisma.contacto.findFirst.mockResolvedValue(null);
      await expect(
        crearTarea({ descripcion: 'Llamar', fechaVencimiento: '2026-12-10', clienteId: 99 }, 4)
      ).rejects.toMatchObject({ statusCode: 404 });
      expect(mockPrisma.tarea.create).not.toHaveBeenCalled();
    });

    it('asocia el cliente cuando existe', async () => {
      mockPrisma.contacto.findFirst.mockResolvedValue({ id: 8 });
      mockPrisma.tarea.create.mockResolvedValue({ id: 2 });
      await crearTarea({ descripcion: 'Llamar', fechaVencimiento: '2026-12-10', clienteId: 8 }, 4);
      expect(mockPrisma.tarea.create.mock.calls[0][0].data.clienteId).toBe(8);
    });
  });

  describe('cambiarEstadoTarea', () => {
    it('devuelve 404 si la tarea no existe', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue(null);
      await expect(cambiarEstadoTarea(1, 'COMPLETADA', 4)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('devuelve 403 si un vendedor intenta modificar una tarea ajena', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 1, usuarioId: 9 });
      await expect(cambiarEstadoTarea(1, 'COMPLETADA', 4, false)).rejects.toMatchObject({ statusCode: 403 });
      expect(mockPrisma.tarea.update).not.toHaveBeenCalled();
    });

    it('permite al dueño y al admin cambiar el estado', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 1, usuarioId: 4 });
      mockPrisma.tarea.update.mockResolvedValue({ id: 1, estado: 'COMPLETADA' });

      await cambiarEstadoTarea(1, 'COMPLETADA', 4, false);
      await cambiarEstadoTarea(1, 'PENDIENTE', 99, true);
      expect(mockPrisma.tarea.update).toHaveBeenCalledTimes(2);
      expect(mockPrisma.tarea.update.mock.calls[1][0].data).toEqual({ estado: 'PENDIENTE' });
    });
  });

  describe('obtenerTarea', () => {
    it('rechaza un ID inválido con 400 sin consultar la base', async () => {
      await expect(obtenerTarea('abc', 4)).rejects.toMatchObject({ statusCode: 400 });
      expect(mockPrisma.tarea.findUnique).not.toHaveBeenCalled();
    });

    it('devuelve 403 si la tarea es de otro vendedor', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 1, usuarioId: 9 });
      await expect(obtenerTarea(1, 4, false)).rejects.toMatchObject({ statusCode: 403 });
    });

    it('devuelve la tarea propia con sus relaciones', async () => {
      mockPrisma.tarea.findUnique
        .mockResolvedValueOnce({ id: 1, usuarioId: 4 })
        .mockResolvedValueOnce({ id: 1, usuarioId: 4, cliente: null });
      const tarea = await obtenerTarea(1, 4, false);
      expect(tarea).toEqual({ id: 1, usuarioId: 4, cliente: null });
      expect(mockPrisma.tarea.findUnique.mock.calls[1][0]).toEqual(expect.objectContaining({ include: expect.any(Object) }));
    });
  });

  describe('actualizarTarea', () => {
    it('no permite modificar tareas de otro usuario', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 4, usuarioId: 9 });
      await expect(actualizarTarea(4, { estado: 'COMPLETADA' }, 7)).rejects.toMatchObject({ statusCode: 403 });
      expect(mockPrisma.tarea.update).not.toHaveBeenCalled();
    });

    it('actualiza los campos enviados y convierte la fecha', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 4, usuarioId: 7 });
      mockPrisma.tarea.update.mockResolvedValue({ id: 4 });

      await actualizarTarea(4, { descripcion: 'Llamar de nuevo', fechaVencimiento: '2030-12-20T15:00:00.000Z' }, 7);

      const { data } = mockPrisma.tarea.update.mock.calls[0][0];
      expect(data.descripcion).toBe('Llamar de nuevo');
      expect(data.fechaVencimiento).toEqual(new Date('2030-12-20T15:00:00.000Z'));
    });

    it('valida el cliente cuando se cambia', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 4, usuarioId: 7 });
      mockPrisma.contacto.findFirst.mockResolvedValue(null);
      await expect(actualizarTarea(4, { clienteId: 99 }, 7)).rejects.toMatchObject({ statusCode: 404 });
      expect(mockPrisma.tarea.update).not.toHaveBeenCalled();
    });

    it('permite quitar el cliente asociado', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 4, usuarioId: 7 });
      mockPrisma.tarea.update.mockResolvedValue({ id: 4 });
      await actualizarTarea(4, { clienteId: null }, 7);
      expect(mockPrisma.contacto.findFirst).not.toHaveBeenCalled();
      expect(mockPrisma.tarea.update.mock.calls[0][0].data).toEqual({ clienteId: null });
    });
  });

  describe('eliminarTarea', () => {
    it('devuelve 404 si no existe', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue(null);
      await expect(eliminarTarea(1, 4)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('devuelve 403 si la tarea es de otro usuario', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 1, usuarioId: 9 });
      await expect(eliminarTarea(1, 4, false)).rejects.toMatchObject({ statusCode: 403 });
      expect(mockPrisma.tarea.delete).not.toHaveBeenCalled();
    });

    it('elimina la tarea propia', async () => {
      mockPrisma.tarea.findUnique.mockResolvedValue({ id: 1, usuarioId: 4 });
      await eliminarTarea(1, 4, false);
      expect(mockPrisma.tarea.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  it('crearTareaSeguimientoTestDrive genera "llamar al cliente" a 2 días', async () => {
    mockPrisma.tarea.create.mockResolvedValue({ id: 3 });
    const antes = Date.now();

    await crearTareaSeguimientoTestDrive({ clienteId: 2, usuarioId: '4', nombreCliente: 'Ana Gómez', vehiculo: 'Ford Ranger' });

    const { data } = mockPrisma.tarea.create.mock.calls[0][0];
    expect(data.descripcion).toBe('Llamar a Ana Gómez para seguimiento del test drive del Ford Ranger');
    expect(data.usuarioId).toBe(4);
    const dias = (data.fechaVencimiento.getTime() - antes) / 86400000;
    expect(dias).toBeGreaterThan(1.9);
    expect(dias).toBeLessThan(2.1);
  });
});
