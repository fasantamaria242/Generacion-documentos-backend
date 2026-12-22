import { crearApp } from './app.js';
import { env } from './config/env.js';
import { db } from './db/knex.js';

const app = crearApp();
const servidor = app.listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

async function apagar() {
  servidor.close();
  await db.destroy();
  process.exit(0);
}
process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);

// Aviso temprano si la base no responde (el servidor sigue arriba igual).
db.raw('select 1').catch((err) => {
  console.warn(`\n⚠  No se pudo conectar a PostgreSQL (${err.code ?? err.message}).`);
  if (err.code === '28P01') console.warn('   Revise el usuario y la clave en DATABASE_URL (backend/.env).');
  else if (err.code === '3D000') console.warn('   La base no existe: ejecute "npm run setup".');
  else if (err.code === 'ECONNREFUSED') console.warn('   ¿Está encendido el servicio de PostgreSQL?');
  console.warn('');
});
