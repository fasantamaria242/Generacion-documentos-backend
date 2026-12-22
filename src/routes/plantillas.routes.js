import { Router } from 'express';
import { z } from 'zod';
import { autenticar, requerirRol } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import * as c from '../controllers/plantillas.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';

const router = Router();
router.use(autenticar);

router.get('/tipos', c.tipos);
router.get('/', requerirRol('admin'), c.listarTodas);
router.get('/activa/:codigo', validar({ params: z.object({ codigo: z.string().max(40) }) }), c.obtenerActiva);
router.get('/:id', validar({ params: paramId }), c.obtener);
router.post('/:id/previsualizar', validar({ params: paramId, body: z.object({ respuestas: z.record(z.string(), z.any()) }) }), c.previsualizar);
router.post('/:id/activar', requerirRol('admin'), validar({ params: paramId }), c.activar);

export default router;
