import { Router } from 'express';
import { autenticar, autenticarLectura } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import * as c from '../controllers/documentos.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';

const router = Router();

router.get('/:id/archivo', autenticarLectura, validar({ params: paramId }), c.verFoto);
router.delete('/:id', autenticar, validar({ params: paramId }), c.eliminarFoto);

export default router;
