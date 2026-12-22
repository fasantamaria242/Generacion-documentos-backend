/**
 * Plantillas (planilla de evaluación) versionadas.
 * La definición completa (secciones A–K, ítems, opciones) va en JSONB para poder
 * publicar una versión nueva sin migrar la base. Cada evaluación guarda con qué
 * versión se llenó, así los informes antiguos siguen siendo legibles.
 */
export async function up(knex) {
  await knex.schema.createTable('plantillas', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('codigo', 40).notNullable(); // p. ej. 'EER'
    t.string('version', 20).notNullable(); // p. ej. '0.1'
    t.string('nombre', 160).notNullable();
    t.jsonb('definicion').notNullable();
    t.boolean('activa').notNullable().defaultTo(false);
    t.timestamps(true, true); // created_at / updated_at (timestamptz)
    t.unique(['codigo', 'version']);
  });
  // Solo una versión activa por código de plantilla.
  await knex.raw(
    'CREATE UNIQUE INDEX plantillas_una_activa ON plantillas (codigo) WHERE activa',
  );
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('plantillas');
}
