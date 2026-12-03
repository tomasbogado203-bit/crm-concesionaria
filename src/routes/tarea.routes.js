import { Router } from 'express';
import * as tareaController from '../controllers/tarea.controller.js';
import { autenticarToken } from '../middlewares/auth.middleware.js';
import { validarSchema } from '../middlewares/validate.middleware.js';
import { actualizarTareaSchema, crearTareaSchema } from '../schemas/tarea.schema.js';

const router = Router();

router.use(autenticarToken);
router.get('/', tareaController.listarTareas);
router.post('/', validarSchema(crearTareaSchema), tareaController.crearTarea);
router.get('/:id', tareaController.obtenerTarea);
router.patch('/:id', validarSchema(actualizarTareaSchema), tareaController.actualizarTarea);
router.delete('/:id', tareaController.eliminarTarea);

export default router;
