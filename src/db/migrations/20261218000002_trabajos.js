/**
 * Trabajos (campañas de evaluación, p. ej. "Sismo Valparaíso 2026") y la
 * relación usuario–trabajo. Un inspector pide acceso y el admin acepta o rechaza.
 * Esta tabla es la que "conecta" a los usuarios entre sí: quiénes trabajan en
 * el mismo trabajo y qué evaluó cada uno.
 */
export async function up(knex) {
  await knex.schema.createTable('trabajos', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('nombre', 160).notNullable();
    t.text('descripcion');
    t.date('fecha_evento');
    t.string('region', 120);
    t.boolean('activo').notNullable().defaultTo(true);
    t.uuid('creado_por').references('id').inTable('usuarios').onDelete('SET NULL');
    t.timestamps(true, true); // created_at / updated_at (timestamptz)
  });
  await knex.raw('CREATE UNIQUE INDEX trabajos_nombre_unico ON trabajos (lower(nombre))');

  await knex.schema.createTable('trabajo_miembros', (t) => {
    t.uuid('trabajo_id').notNullable().references('id').inTable('trabajos').onDelete('CASCADE');
    t.uuid('usuario_id').notNullable().references('id').inTable('usuarios').onDelete('CASCADE');
    t.enu('estado', ['pendiente', 'aceptado', 'rechazado'], {
      useNative: true,
      enumName: 'estado_solicitud',
    })
      .notNullable()
      .defaultTo('pendiente');
    t.timestamp('solicitado_en', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.timestamp('resuelto_en', { useTz: true });
    t.uuid('resuelto_por').references('id').inTable('usuarios').onDelete('SET NULL');
    t.text('motivo');
    t.primary(['trabajo_id', 'usuario_id']);
    t.index(['usuario_id', 'estado']);
    t.index(['trabajo_id', 'estado']);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('trabajo_miembros');
  await knex.schema.dropTableIfExists('trabajos');
  await knex.raw('DROP TYPE IF EXISTS estado_solicitud');
}
