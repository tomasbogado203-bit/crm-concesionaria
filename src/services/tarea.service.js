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

const validarId = (id) => {
  const idNumerico = Number(id);
  if (!Number.isInteger(idNumerico) || idNumerico <= 0) throw crearError('ID de tarea inválido', 400);
  return idNumerico;
};

const validarCliente = async (clienteId) => {
  if (clienteId == null) return;
  const cliente = await prisma.contacto.findFirst({ where: { id: clienteId, snActivo: true } });
  if (!cliente) throw crearError('Cliente no encontrado o inactivo', 404);
};

/**
 * Busca una tarea y verifica que el usuario pueda operar sobre ella:
 * 404 si no existe, 403 si es de otro vendedor (un ADMIN accede a todas).
 */
const buscarTareaAccesible = async (id, usuarioId, esAdmin, accion) => {
  const tarea = await prisma.tarea.findUnique({ where: { id: validarId(id) } });
  if (!tarea) throw crearError('Tarea no encontrada', 404);
  if (!esAdmin && tarea.usuarioId !== Number(usuarioId)) {
    throw crearError(`No tiene permisos para ${accion} esta tarea`, 403);
  }
  return tarea;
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

export const obtenerTarea = async (id, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin, 'ver');
  return await prisma.tarea.findUnique({ where: { id: tarea.id }, include: includeTarea });
};

export const crearTarea = async (datos, usuarioId) => {
  await validarCliente(datos.clienteId);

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

export const actualizarTarea = async (id, datos, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin, 'modificar');
  if (Object.hasOwn(datos, 'clienteId')) await validarCliente(datos.clienteId);

  const data = { ...datos };
  if (data.fechaVencimiento) data.fechaVencimiento = new Date(data.fechaVencimiento);

  return await prisma.tarea.update({
    where: { id: tarea.id },
    data,
    include: includeTarea,
  });
};

export const cambiarEstadoTarea = async (id, estado, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin, 'modificar');

  return await prisma.tarea.update({
    where: { id: tarea.id },
    data: { estado },
    include: includeTarea,
  });
};

export const eliminarTarea = async (id, usuarioId, esAdmin = false) => {
  const tarea = await buscarTareaAccesible(id, usuarioId, esAdmin, 'eliminar');
  await prisma.tarea.delete({ where: { id: tarea.id } });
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
