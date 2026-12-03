import { Router } from 'express';
import * as tareaController from '../controllers/tarea.controller.js';
import { autenticarToken, requerirPerfil } from '../middlewares/auth.middleware.js';
import { validarSchema } from '../middlewares/validate.middleware.js';
import { crearTareaSchema, cambiarEstadoTareaSchema } from '../schemas/tarea.schema.js';

const router = Router();

router.use(autenticarToken);
router.use(requerirPerfil('ADMIN', 'VENDEDOR'));

router.get('/', tareaController.listar);
router.post('/', validarSchema(crearTareaSchema), tareaController.crear);
router.patch('/:id/estado', validarSchema(cambiarEstadoTareaSchema), tareaController.cambiarEstado);
router.delete('/:id', tareaController.eliminar);

export default router;
