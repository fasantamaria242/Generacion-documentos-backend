import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { validar } from '../middleware/validar.js';
import { autenticar } from '../middleware/auth.js';
import * as c from '../controllers/auth.controller.js';
import { esquemaRegistro, esquemaLogin, esquemaRefresh, esquemaCambioClave } from '../schemas/auth.schemas.js';

const router = Router();

// Limita intentos de login/registro por IP (fuerza bruta).
const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: { mensaje: 'Demasiados intentos, espere unos minutos', codigo: 'DEMASIADOS_INTENTOS' } },
});

router.post('/registro', limitador, validar({ body: esquemaRegistro }), c.registro);
router.post('/login', limitador, validar({ body: esquemaLogin }), c.login);
router.post('/refresh', limitador, validar({ body: esquemaRefresh }), c.refresh);
router.post('/logout', validar({ body: esquemaRefresh }), c.logout);
router.post('/logout-todas', autenticar, c.logoutTodas);
router.get('/me', autenticar, c.me);
router.post('/cambiar-clave', autenticar, validar({ body: esquemaCambioClave }), c.cambiarClave);

export default router;
