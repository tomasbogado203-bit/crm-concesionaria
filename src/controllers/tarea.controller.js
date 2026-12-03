import * as tareaService from '../services/tarea.service.js';

const esAdmin = (req) => Boolean(req.user?.perfiles?.includes('ADMIN'));

export const listar = async (req, res, next) => {
  try {
    const tareas = await tareaService.listarTareas(req.user.id, esAdmin(req), { estado: req.query.estado });
    res.status(200).json(tareas);
  } catch (error) {
    next(error);
  }
};

export const obtener = async (req, res, next) => {
  try {
    const tarea = await tareaService.obtenerTarea(req.params.id, req.user.id, esAdmin(req));
    res.status(200).json(tarea);
  } catch (error) {
    next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const tarea = await tareaService.crearTarea(req.body, req.user.id);
    res.status(201).json({ mensaje: 'Tarea creada exitosamente', tarea });
  } catch (error) {
    next(error);
  }
};

export const actualizar = async (req, res, next) => {
  try {
    const tarea = await tareaService.actualizarTarea(req.params.id, req.body, req.user.id, esAdmin(req));
    res.status(200).json({ mensaje: 'Tarea actualizada exitosamente', tarea });
  } catch (error) {
    next(error);
  }
};

export const cambiarEstado = async (req, res, next) => {
  try {
    const tarea = await tareaService.cambiarEstadoTarea(req.params.id, req.body.estado, req.user.id, esAdmin(req));
    res.status(200).json({ mensaje: 'Estado de la tarea actualizado', tarea });
  } catch (error) {
    next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    await tareaService.eliminarTarea(req.params.id, req.user.id, esAdmin(req));
    res.status(200).json({ mensaje: 'Tarea eliminada' });
  } catch (error) {
    next(error);
  }
};
