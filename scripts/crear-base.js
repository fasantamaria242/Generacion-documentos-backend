// Crea la base de datos indicada en DATABASE_URL si aún no existe.
// Uso: npm run db:crear
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ quiet: true });

const url = new URL(process.env.DATABASE_URL ?? '');
const nombre = url.pathname.replace(/^\//, '');
if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(nombre)) {
  console.error(`Nombre de base inválido en DATABASE_URL: "${nombre}"`);
  process.exit(1);
}
url.pathname = '/postgres'; // base de mantenimiento que siempre existe

const cliente = new pg.Client({
  connectionString: url.toString(),
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

try {
  await cliente.connect();
  const { rowCount } = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [nombre]);
  if (rowCount) {
    console.log(`La base "${nombre}" ya existe.`);
  } else {
    await cliente.query(`CREATE DATABASE "${nombre}"`);
    console.log(`Base "${nombre}" creada.`);
  }
} catch (err) {
  if (err.code === 'ECONNREFUSED') console.error('No hay PostgreSQL escuchando en esa dirección. ¿Está instalado y encendido?');
  else if (err.code === '28P01') console.error('Usuario o clave de PostgreSQL incorrectos: revise DATABASE_URL en backend/.env');
  else console.error(err.message);
  process.exitCode = 1;
} finally {
  await cliente.end().catch(() => {});
}
