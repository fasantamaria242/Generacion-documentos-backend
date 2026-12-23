import { Router } from 'express';
import { autenticar, autenticarLectura, requerirRol } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import * as c from '../controllers/trabajos.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';
import {
  esquemaTrabajo, esquemaCambiosTrabajo, esquemaListadoTrabajos, esquemaFiltroSolicitudes, paramSolicitud, esquemaResolucion,
} from '../schemas/trabajos.schemas.js';

const router = Router();

// Datos de los documentos enviados de un trabajo: públicos si DOCUMENTOS_PUBLICOS=true.
router.get('/:id/personas', autenticarLectura, validar({ params: paramId }), c.personas);
router.get('/:id/csv', autenticarLectura, validar({ params: paramId }), c.csv);
router.get('/:id/fotos', autenticarLectura, validar({ params: paramId }), c.fotosZip);

// El resto exige sesión.
router.use(autenticar);

router.get('/', validar({ query: esquemaListadoTrabajos }), c.listar);
// Cualquier usuario crea trabajos; editar/cerrar: el creador o un admin (se revisa en el servicio).
router.post('/', validar({ body: esquemaTrabajo }), c.crear);
router.patch('/:id', validar({ params: paramId, body: esquemaCambiosTrabajo }), c.actualizar);

// Solicitudes de acceso (flujo antiguo; hoy los trabajos son abiertos)
router.post('/:id/solicitudes', validar({ params: paramId }), c.solicitarAcceso);
router.get('/:id/solicitudes', requerirRol('admin'), validar({ params: paramId, query: esquemaFiltroSolicitudes }), c.listarSolicitudes);
router.patch('/:id/solicitudes/:usuarioId', requerirRol('admin'), validar({ params: paramSolicitud, body: esquemaResolucion }), c.resolverSolicitud);

router.get('/:id/miembros', validar({ params: paramId }), c.miembros);

export default router;
