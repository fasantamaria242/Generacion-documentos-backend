import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import rutas from './routes/index.js';
import { origenPermitido } from './config/cors.js';
import { rutaNoEncontrada, manejarErrores } from './middleware/errores.js';

export function crearApp() {
  const app = express();

  app.set('trust proxy', 1); // Render pone un proxy delante: IP real para el rate limit
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin(origen, cb) {
        // Sin origen = app nativa (Capacitor/Electron) o herramientas como curl.
        if (!origen || origenPermitido(origen, env.CORS_ORIGENES)) return cb(null, true);
        cb(null, false);
      },
    }),
  );
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', rutas);

  app.use(rutaNoEncontrada);
  app.use(manejarErrores);
  return app;
}
