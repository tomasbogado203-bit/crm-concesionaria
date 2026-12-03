import prisma from '../config/prisma.js';
import { notificarN8n, nombreContacto, n8nHabilitado, EVENTOS_N8N } from './n8n.service.js';

const DIAS_SEGUIMIENTO_TEST_DRIVE = 2;

const includeTarea = {
  cliente: {
    select: { id: true, nombres: true, apellido: true, razonSocial: true, telefono: true, email: true },
  },
  usuario: {
    select: { id: true, nombreUsuario: true, mail: true, contacto: { select: { nombres: true, apellido: true } } },
  },
};

/**
 * Avisa a N8N que se creó una tarea, para que programe el recordatorio por correo
 * al vendedor responsable el día del vencimiento. Se ejecuta en segundo plano.
 */
const avisarTareaCreada = (tarea) => {
  if (!n8nHabilitado() || !tarea) return;
  try {
    void notificarN8n(EVENTOS_N8N.TAREA_CREADA, armarAvisoTarea(tarea));
  } catch (error) {
    console.error('[N8N] No se pudo armar el aviso de la tarea:', error.message);
  }
};

export const armarAvisoTarea = (tarea) => ({
  tareaId: tarea.id,
  descripcion: tarea.descripcion,
  fechaVencimiento: new Date(tarea.fechaVencimiento).toISOString(),
  vendedor: {
    nombre: nombreContacto(tarea.usuario?.contacto) || tarea.usuario?.nombreUsuario || '',
    email: tarea.usuario?.mail || '',
  },
  cliente: tarea.cliente
    ? {
        nombre: nombreContacto(tarea.cliente),
        telefono: tarea.cliente.telefono || '',
        email: tarea.cliente.email || '',
      }
    : null,
});

const crearError = (mensaje, statusCode) => {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  return error;
};

/**
 * Lista las tareas. Un ADMIN ve todas; el resto de los perfiles solo las propias.
 * Ordena primero las pendientes y por vencimiento más próximo.
 */
export const listarTareas = async (usuarioId, esAdmin = false, filtros = {}) => {
  const where = {};
  if (!esAdmin) where.usuarioId = Number(usuarioId);
  if (filtros.estado === 'PENDIENTE' || filtros.estado === 'COMPLETADA') where.estado = filtros.estado;

  return await prisma.tarea.findMany({
    where,
    include: includeTarea,
    orderBy: [{ estado: 'asc' }, { fechaVencimiento: 'asc' }],
  });
};

export const crearTarea = async (datos, usuarioId) => {
  if (datos.clienteId) {
    const cliente = await prisma.contacto.findFirst({
      where: { id: datos.clienteId, snActivo: true },
    });
    if (!cliente) throw crearError('Cliente no encontrado o inactivo', 404);
  }

  const tarea = await prisma.tarea.create({
    data: {
      usuarioId: Number(usuarioId),
      clienteId: datos.clienteId || null,
      descripcion: datos.descripcion,
      fechaVencimiento: new Date(datos.fechaVencimiento),
      estado: 'PENDIENTE',
    },
    include: includeTarea,
  });

  avisarTareaCreada(tarea);
  return tarea;
};

export const cambiarEstadoTarea = async (id, estado, usuarioId, esAdmin = false) => {
  const tarea = await prisma.tarea.findUnique({ where: { id: Number(id) } });

  if (!tarea) throw crearError('Tarea no encontrada', 404);
  if (!esAdmin && tarea.usuarioId !== Number(usuarioId)) {
    throw crearError('No tiene permisos para modificar esta tarea', 403);
  }

  return await prisma.tarea.update({
    where: { id: Number(id) },
    data: { estado },
    include: includeTarea,
  });
};

export const eliminarTarea = async (id, usuarioId, esAdmin = false) => {
  const tarea = await prisma.tarea.findUnique({ where: { id: Number(id) } });

  if (!tarea) throw crearError('Tarea no encontrada', 404);
  if (!esAdmin && tarea.usuarioId !== Number(usuarioId)) {
    throw crearError('No tiene permisos para eliminar esta tarea', 403);
  }

  await prisma.tarea.delete({ where: { id: Number(id) } });
};

/**
 * Genera automáticamente la tarea "llamar al cliente" luego de un test drive completado.
 */
export const crearTareaSeguimientoTestDrive = async ({ clienteId, usuarioId, nombreCliente, vehiculo }) => {
  const vencimiento = new Date();
  vencimiento.setDate(vencimiento.getDate() + DIAS_SEGUIMIENTO_TEST_DRIVE);

  const tarea = await prisma.tarea.create({
    data: {
      usuarioId: Number(usuarioId),
      clienteId,
      descripcion: `Llamar a ${nombreCliente} para seguimiento del test drive del ${vehiculo}`,
      fechaVencimiento: vencimiento,
      estado: 'PENDIENTE',
    },
    include: includeTarea,
  });

  avisarTareaCreada(tarea);
  return tarea;
};
