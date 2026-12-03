import prisma from '../config/prisma.js';

const incluirRelaciones = {
  cliente: {
    select: {
      id: true,
      nombres: true,
      apellido: true,
      email: true,
      telefono: true,
    },
  },
  usuario: {
    select: {
      id: true,
      nombreUsuario: true,
    },
  },
};

const validarId = (id) => {
  const idNumerico = Number(id);
  if (!Number.isInteger(idNumerico) || idNumerico <= 0) {
    const error = new Error('ID de tarea inválido');
    error.statusCode = 400;
    throw error;
  }
  return idNumerico;
};

const validarCliente = async (clienteId) => {
  if (clienteId == null) return;

  const cliente = await prisma.contacto.findFirst({
    where: { id: clienteId, snActivo: true },
    select: { id: true },
  });

  if (!cliente) {
    const error = new Error('Cliente no encontrado o inactivo');
    error.statusCode = 404;
    throw error;
  }
};

const buscarTareaAccesible = async (id, usuarioId, esAdmin) => {
  const tarea = await prisma.tarea.findFirst({
    where: {
      id: validarId(id),
      ...(esAdmin ? {} : { usuarioId: Number(usuarioId) }),
    },
  });

  if (!tarea) {
    const error = new Error('Tarea no encontrada');
    error.statusCode = 404;
    throw error;
  }

  return tarea;
};

export const listarTareas = async (usuarioId, esAdmin = false) =>
  prisma.tarea.findMany({
    where: esAdmin ? {} : { usuarioId: Number(usuarioId) },
    include: incluirRelaciones,
    orderBy: [{ estado: 'asc' }, { fechaVencimiento: 'asc' }],
  });

export const obtenerTarea = async (id, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin);
  return prisma.tarea.findUnique({
    where: { id: tarea.id },
    include: incluirRelaciones,
  });
};

export const crearTarea = async (datos, usuarioId) => {
  await validarCliente(datos.clienteId);

  return prisma.tarea.create({
    data: {
      descripcion: datos.descripcion,
      fechaVencimiento: datos.fechaVencimiento,
      clienteId: datos.clienteId ?? null,
      usuarioId: Number(usuarioId),
    },
    include: incluirRelaciones,
  });
};

export const actualizarTarea = async (id, datos, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin);
  if (Object.hasOwn(datos, 'clienteId')) {
    await validarCliente(datos.clienteId);
  }

  return prisma.tarea.update({
    where: { id: tarea.id },
    data: datos,
    include: incluirRelaciones,
  });
};

export const eliminarTarea = async (id, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin);
  await prisma.tarea.delete({ where: { id: tarea.id } });
};
