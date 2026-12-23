import dotenv from 'dotenv';
dotenv.config({ quiet: true });
import { z } from 'zod';

// Valida las variables de entorno al arrancar: si falta algo, el servidor no parte.
const esquema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  // Render entrega la URL completa de Postgres en DATABASE_URL.
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL'),
  DATABASE_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET debe tener al menos 32 caracteres'),
  JWT_ACCESS_EXPIRA: z.string().default('15m'),
  REFRESH_DIAS: z.coerce.number().int().positive().default(30),

  // Orígenes permitidos para CORS, separados por coma.
  CORS_ORIGENES: z
    .string()
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),

  BCRYPT_COSTO: z.coerce.number().int().min(4).max(15).default(12),

  // Consulta pública (sin sesión) del estado de las edificaciones: solo datos del cartel.
  CONSULTA_PUBLICA: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),

  // Documentos ENVIADOS que pertenecen a un trabajo: con true cualquiera (incluso sin
  // sesión) puede abrirlos, ver sus fotos y descargar PDF, CSV y ZIP desde
  // "Consultar trabajos". Con false se exige iniciar sesión. Borradores y
  // documentos sin trabajo siguen siendo privados en ambos casos.
  DOCUMENTOS_PUBLICOS: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),

  // Fotos: por ahora en disco local. En Render el disco del servicio web se borra
  // en cada despliegue: antes de producción conecte un disco persistente o S3/R2.
  ALMACENAMIENTO: z.enum(['local']).default('local'),
  UPLOADS_DIR: z.string().default('./uploads'),
  MAX_FOTO_MB: z.coerce.number().positive().max(50).default(10),
});

const resultado = esquema.safeParse(process.env);

if (!resultado.success) {
  console.error('Variables de entorno inválidas:');
  for (const issue of resultado.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = resultado.data;
