import dotenv from 'dotenv';
dotenv.config({ quiet: true });

// Configuración de Knex usada por la app y por la CLI de migraciones.
// En Render, DATABASE_URL apunta a la base Postgres y DATABASE_SSL=true.
const ssl = process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false;

const base = {
  client: 'pg',
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl,
  },
  pool: { min: 0, max: 10 },
  migrations: {
    directory: './src/db/migrations',
    tableName: 'knex_migraciones',
    loadExtensions: ['.js'],
  },
  seeds: {
    directory: './src/db/seeds',
    loadExtensions: ['.js'],
  },
};

export default {
  development: base,
  test: base,
  production: { ...base, pool: { min: 0, max: 5 } },
};
