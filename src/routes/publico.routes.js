import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { validar } from '../middleware/validar.js';
import { autenticarOpcional } from '../middleware/auth.js';
import * as c from '../controllers/publico.controller.js';
import { esquemaConsultaPublica, esquemaTrabajosPublicos } from '../schemas/publico.schemas.js';
import { paramId } from '../schemas/comunes.schemas.js';
import { noEncontrado } from '../utils/errores.js';

/**
 * Consulta pública del estado de las edificaciones. No requiere sesión; si viene
 * una, cada resultado indica si el usuario puede abrir el documento completo.
 */
const router = Router();

router.use((_req, _res, next) => {
  if (!env.CONSULTA_PUBLICA) throw noEncontrado('La consulta pública está desactivada');
  next();
});
router.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    message: { error: { mensaje: 'Demasiadas consultas, espere un momento', codigo: 'DEMASIADAS_CONSULTAS' } },
  }),
);

router.get('/documentos', autenticarOpcional, validar({ query: esquemaConsultaPublica }), c.buscar);
router.get('/trabajos', validar({ query: esquemaTrabajosPublicos }), c.trabajos);
router.get('/trabajos/:id', validar({ params: paramId }), c.trabajo);
router.get('/tipos', c.tipos);
router.get('/estadisticas', c.estadisticas);

export default router;
