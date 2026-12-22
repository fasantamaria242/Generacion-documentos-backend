import { Router } from 'express';
import { autenticar, requerirRol, requerirMiembro } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import * as c from '../controllers/trabajos.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';
import {
  esquemaTrabajo, esquemaCambiosTrabajo, esquemaListadoTrabajos, esquemaFiltroSolicitudes, paramSolicitud, esquemaResolucion,
} from '../schemas/trabajos.schemas.js';

const router = Router();
router.use(autenticar);

router.get('/', validar({ query: esquemaListadoTrabajos }), c.listar);
router.post('/', requerirRol('admin'), validar({ body: esquemaTrabajo }), c.crear);
router.patch('/:id', requerirRol('admin'), validar({ params: paramId, body: esquemaCambiosTrabajo }), c.actualizar);

// Solicitudes de acceso
router.post('/:id/solicitudes', validar({ params: paramId }), c.solicitarAcceso);
router.get('/:id/solicitudes', requerirRol('admin'), validar({ params: paramId, query: esquemaFiltroSolicitudes }), c.listarSolicitudes);
router.patch('/:id/solicitudes/:usuarioId', requerirRol('admin'), validar({ params: paramSolicitud, body: esquemaResolucion }), c.resolverSolicitud);

router.get('/:id/miembros', validar({ params: paramId }), requerirMiembro((req) => req.datos.params.id), c.miembros);

export default router;
