import bcrypt from 'bcryptjs';

/**
 * Crea (o actualiza) el administrador inicial a partir de variables de entorno:
 *   ADMIN_CORREO, ADMIN_CLAVE, ADMIN_NOMBRE
 * Es idempotente: se puede correr varias veces.
 */
export async function seed(knex) {
  const correo = process.env.ADMIN_CORREO?.trim().toLowerCase();
  const clave = process.env.ADMIN_CLAVE;
  if (!correo || !clave) {
    console.warn('Seed admin omitido: defina ADMIN_CORREO y ADMIN_CLAVE en .env');
    return;
  }
  if (clave.length < 12) throw new Error('ADMIN_CLAVE debe tener al menos 12 caracteres');

  const costo = Number(process.env.BCRYPT_COSTO ?? 12);
  const clave_hash = await bcrypt.hash(clave, costo);
  const existente = await knex('usuarios').whereRaw('lower(correo) = ?', [correo]).first();

  if (existente) {
    await knex('usuarios')
      .where({ id: existente.id })
      .update({ rol: 'admin', activo: true, clave_hash, version_token: existente.version_token + 1 });
    console.log(`Admin actualizado: ${correo}`);
  } else {
    await knex('usuarios').insert({
      nombre: process.env.ADMIN_NOMBRE ?? 'Administrador',
      correo,
      clave_hash,
      rol: 'admin',
    });
    console.log(`Admin creado: ${correo}`);
  }
}
