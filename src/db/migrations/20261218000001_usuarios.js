/**
 * Usuarios y tokens de sesión.
 * - rol: 'admin' crea trabajos y acepta solicitudes; 'inspector' evalúa.
 * - version_token: al subirlo se invalidan todos los tokens de acceso vigentes
 *   (cambio de clave, desactivación, cambio de rol).
 */
export async function up(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS pgcrypto');

  await knex.schema.createTable('usuarios', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('nombre', 120).notNullable();
    t.string('correo', 254).notNullable();
    t.text('clave_hash').notNullable();
    t.string('telefono', 30);
    t.string('profesion', 120);
    t.string('institucion', 160);
    t.enu('rol', ['admin', 'inspector'], { useNative: true, enumName: 'rol_usuario' })
      .notNullable()
      .defaultTo('inspector');
    t.boolean('activo').notNullable().defaultTo(true);
    t.integer('version_token').notNullable().defaultTo(0);
    t.timestamp('ultimo_acceso_en', { useTz: true });
    t.timestamps(true, true); // created_at / updated_at (timestamptz)
  });

  // Correo único sin distinguir mayúsculas.
  await knex.raw('CREATE UNIQUE INDEX usuarios_correo_unico ON usuarios (lower(correo))');
  // Búsqueda por nombre (ILIKE) eficiente.
  await knex.raw('CREATE EXTENSION IF NOT EXISTS pg_trgm');
  await knex.raw('CREATE INDEX usuarios_nombre_trgm ON usuarios USING gin (nombre gin_trgm_ops)');

  await knex.schema.createTable('refresh_tokens', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('usuario_id').notNullable().references('id').inTable('usuarios').onDelete('CASCADE');
    t.text('token_hash').notNullable().unique(); // SHA-256 del token, nunca el token en claro
    t.timestamp('expira_en', { useTz: true }).notNullable();
    t.timestamp('revocado_en', { useTz: true });
    t.uuid('reemplazado_por');
    t.string('agente', 255); // user-agent, útil para "cerrar sesión en otros dispositivos"
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.index(['usuario_id']);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('refresh_tokens');
  await knex.schema.dropTableIfExists('usuarios');
  await knex.raw('DROP TYPE IF EXISTS rol_usuario');
}
