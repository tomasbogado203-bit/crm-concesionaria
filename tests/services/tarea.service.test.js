import { jest } from '@jest/globals';

const mockPrisma = {
  tarea: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  contacto: {
    findFirst: jest.fn(),
  },
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

const {
  listarTareas,
  crearTarea,
  actualizarTarea,
  eliminarTarea,
} = await import('../../src/services/tarea.service.js');

describe('Tarea Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('limita el listado a las tareas del usuario no administrador', async () => {
    mockPrisma.tarea.findMany.mockResolvedValue([]);

    await listarTareas(7);

    expect(mockPrisma.tarea.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { usuarioId: 7 } })
    );
  });

  it('asigna la tarea al usuario autenticado al crearla', async () => {
    mockPrisma.tarea.create.mockResolvedValue({ id: 4, usuarioId: 7 });

    await crearTarea(
      { descripcion: 'Llamar al cliente', fechaVencimiento: new Date('2030-12-20T15:00:00.000Z') },
      7
    );

    expect(mockPrisma.tarea.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ usuarioId: 7, clienteId: null }),
      })
    );
  });

  it('no permite modificar ni eliminar tareas de otro usuario', async () => {
    mockPrisma.tarea.findFirst.mockResolvedValue(null);

    await expect(actualizarTarea(4, { estado: 'COMPLETADA' }, 7)).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(eliminarTarea(4, 7)).rejects.toMatchObject({ statusCode: 404 });
    expect(mockPrisma.tarea.update).not.toHaveBeenCalled();
    expect(mockPrisma.tarea.delete).not.toHaveBeenCalled();
  });
});
