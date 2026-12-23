import { Router } from 'express';
import { autenticar, autenticarLectura } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { recibirImagen } from '../middleware/subida.js';
import * as c from '../controllers/documentos.controller.js';
import { paramId } from '../schemas/comunes.schemas.js';
import {
  esquemaNuevoDocumento, esquemaCambiosDocumento, esquemaEnvio, esquemaBusquedaDocumentos, esquemaResumen, esquemaFotoCampos,
} from '../schemas/documentos.schemas.js';

const router = Router();

// Búsqueda (por usuario, tipo, fecha y más) e informes
router.get('/', autenticar, validar({ query: esquemaBusquedaDocumentos }), c.buscar);
router.get('/autores', autenticar, c.autores);
router.get('/resumen', autenticar, validar({ query: esquemaResumen }), c.resumen);

// Ver y descargar: sin sesión también, si el documento está enviado en un trabajo (DOCUMENTOS_PUBLICOS)
router.get('/:id', autenticarLectura, validar({ params: paramId }), c.obtener);
router.get('/:id/pdf', autenticarLectura, validar({ params: paramId }), c.pdf);

// Ciclo de vida: borrador → enviado
router.post('/', autenticar, validar({ body: esquemaNuevoDocumento }), c.crear);
router.patch('/:id', autenticar, validar({ params: paramId, body: esquemaCambiosDocumento }), c.actualizar);
router.post('/:id/enviar', autenticar, validar({ params: paramId, body: esquemaEnvio }), c.enviar);
router.delete('/:id', autenticar, validar({ params: paramId }), c.eliminar);

// Fotos del documento (multipart: archivo, campo, referencia)
router.post('/:id/fotos', autenticar, recibirImagen, validar({ params: paramId, body: esquemaFotoCampos }), c.subirFoto);

export default router;
