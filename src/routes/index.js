import { Router } from 'express';
import { db } from '../db/knex.js';
import authRoutes from './auth.routes.js';
import usuariosRoutes from './usuarios.routes.js';
import trabajosRoutes from './trabajos.routes.js';
import plantillasRoutes from './plantillas.routes.js';
import documentosRoutes from './documentos.routes.js';
import fotosRoutes from './fotos.routes.js';
import publicoRoutes from './publico.routes.js';

/** Todas las rutas de la API, montadas bajo /api. */
const router = Router();

router.get('/salud', async (_req, res) => {
  let baseDatos = 'ok';
  try {
    await db.raw('select 1');
  } catch {
    baseDatos = 'sin conexión';
  }
  res.json({ estado: 'ok', baseDatos });
});

router.use('/auth', authRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/trabajos', trabajosRoutes);
router.use('/plantillas', plantillasRoutes);
router.use('/documentos', documentosRoutes);
router.use('/fotos', fotosRoutes);
router.use('/publico', publicoRoutes);

export default router;
