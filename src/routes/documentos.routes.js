import { Router } from 'express';
import { autenticar, requerirMiembro } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { recibirImagen } from '../middleware/subida.js';
import * as c from '../controllers/documentos.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';
import {
  esquemaNuevoDocumento, esquemaCambiosDocumento, esquemaEnvio, esquemaBusquedaDocumentos, esquemaResumen, esquemaFotoCampos,
} from '../schemas/documentos.schemas.js';

const router = Router();
router.use(autenticar);

// Búsqueda (por usuario, tipo, fecha y más) e informes
router.get('/', validar({ query: esquemaBusquedaDocumentos }), c.buscar);
router.get('/autores', c.autores);
router.get('/resumen', validar({ query: esquemaResumen }), requerirMiembro((req) => req.datos.query.trabajoId), c.resumen);

// Ciclo de vida: borrador → enviado
router.post('/', validar({ body: esquemaNuevoDocumento }), c.crear);
router.get('/:id', validar({ params: paramId }), c.obtener);
router.get('/:id/pdf', validar({ params: paramId }), c.pdf);
router.patch('/:id', validar({ params: paramId, body: esquemaCambiosDocumento }), c.actualizar);
router.post('/:id/enviar', validar({ params: paramId, body: esquemaEnvio }), c.enviar);
router.delete('/:id', validar({ params: paramId }), c.eliminar);

// Fotos del documento (multipart: archivo, campo, referencia)
router.post('/:id/fotos', recibirImagen, validar({ params: paramId, body: esquemaFotoCampos }), c.subirFoto);

export default router;
