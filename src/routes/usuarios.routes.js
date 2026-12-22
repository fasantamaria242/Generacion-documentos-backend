import { Router } from 'express';
import { autenticar, requerirRol, propioOAdmin } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import * as c from '../controllers/usuarios.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';
import { esquemaPerfil, esquemaCambiosAdmin, esquemaListadoUsuarios } from '../schemas/usuarios.schemas.js';

const router = Router();
router.use(autenticar);

// Perfil propio (antes de /:id)
router.get('/me', c.me);
router.patch('/me', validar({ body: esquemaPerfil }), c.actualizarMe);
router.get('/me/companeros', c.companeros);

// Administración
router.get('/', requerirRol('admin'), validar({ query: esquemaListadoUsuarios }), c.listar);
router.get('/:id', validar({ params: paramId }), propioOAdmin(), c.obtener);
router.get('/:id/trabajos', validar({ params: paramId }), propioOAdmin(), c.trabajos);
router.patch('/:id', requerirRol('admin'), validar({ params: paramId, body: esquemaCambiosAdmin }), c.actualizarComoAdmin);

export default router;
