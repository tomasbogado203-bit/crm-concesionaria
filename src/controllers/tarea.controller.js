import * as tareaService from '../services/tarea.service.js';

const esAdmin = (req) => req.user?.perfiles?.includes('ADMIN');

export const listarTareas = async (req, res, next) => {
  try {
    const tareas = await tareaService.listarTareas(req.user.id, esAdmin(req));
    res.status(200).json(tareas);
  } catch (error) {
    next(error);
  }
};

export const obtenerTarea = async (req, res, next) => {
  try {
    const tarea = await tareaService.obtenerTarea(req.params.id, req.user.id, esAdmin(req));
    res.status(200).json(tarea);
  } catch (error) {
    next(error);
  }
};

export const crearTarea = async (req, res, next) => {
  try {
    const tarea = await tareaService.crearTarea(req.body, req.user.id);
    res.status(201).json({ mensaje: 'Tarea creada exitosamente', tarea });
  } catch (error) {
    next(error);
  }
};

export const actualizarTarea = async (req, res, next) => {
  try {
    const tarea = await tareaService.actualizarTarea(
      req.params.id,
      req.body,
      req.user.id,
      esAdmin(req)
    );
    res.status(200).json({ mensaje: 'Tarea actualizada exitosamente', tarea });
  } catch (error) {
    next(error);
  }
};

export const eliminarTarea = async (req, res, next) => {
  try {
    await tareaService.eliminarTarea(req.params.id, req.user.id, esAdmin(req));
    res.status(200).json({ mensaje: 'Tarea eliminada exitosamente' });
  } catch (error) {
    next(error);
  }
};
