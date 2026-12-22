/**
 * Documentos: cada planilla llenada (de cualquier tipo de plantilla) y sus fotos.
 *
 * Modelo híbrido: lo que se usa para buscar y hacer informes va en columnas
 * (usuario, tipo, fecha, dirección, clasificación...) y las respuestas completas
 * de la planilla en JSONB.
 *
 * Un documento nace como 'borrador' (se puede crear aunque el usuario aún no
 * tenga un trabajo aceptado) y pasa a 'enviado' cuando se valida completo y el
 * usuario es miembro aceptado del trabajo.
 */
export async function up(knex) {
  await knex.schema.createTable('documentos', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    // Código generado en el dispositivo: permite reintentar envíos sin duplicar.
    t.string('codigo', 64).notNullable().unique();
    t.uuid('usuario_id').notNullable().references('id').inTable('usuarios').onDelete('RESTRICT');
    t.uuid('trabajo_id').references('id').inTable('trabajos').onDelete('RESTRICT');
    t.uuid('plantilla_id').notNullable().references('id').inTable('plantillas').onDelete('RESTRICT');
    t.string('tipo', 40).notNullable(); // código de la plantilla (EER, ATC20_RAPIDA, MINVU_PUC...)

    t.enu('estado', ['borrador', 'enviado'], { useNative: true, enumName: 'estado_documento' })
      .notNullable()
      .defaultTo('borrador');

    t.timestamp('fecha_inspeccion', { useTz: true });
    t.string('direccion', 255);
    t.string('comuna', 120);
    t.decimal('latitud', 9, 6);
    t.decimal('longitud', 9, 6);

    // Clasificación calculada por la app y la que eligió el inspector.
    t.string('clasificacion_sugerida', 60);
    t.string('clasificacion_final', 60);
    t.enu('color', ['verde', 'amarillo', 'naranja', 'rojo'], { useNative: true, enumName: 'color_documento' });
    t.text('justificacion_clasificacion');

    t.jsonb('respuestas').notNullable().defaultTo('{}');
    t.timestamp('enviado_en', { useTz: true });
    t.timestamps(true, true);

    t.index(['usuario_id', 'fecha_inspeccion']);
    t.index(['trabajo_id', 'fecha_inspeccion']);
    t.index(['tipo', 'fecha_inspeccion']);
    t.index(['estado']);
    t.index(['color']);
    t.index(['comuna']);
  });
  await knex.raw('CREATE INDEX documentos_respuestas_gin ON documentos USING gin (respuestas jsonb_path_ops)');
  await knex.raw('CREATE INDEX documentos_direccion_trgm ON documentos USING gin (direccion gin_trgm_ops)');
  await knex.raw(`
    ALTER TABLE documentos ADD CONSTRAINT documentos_enviado_completo CHECK (
      estado = 'borrador' OR (trabajo_id IS NOT NULL AND fecha_inspeccion IS NOT NULL AND enviado_en IS NOT NULL)
    )
  `);

  await knex.schema.createTable('fotos', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('documento_id').notNullable().references('id').inTable('documentos').onDelete('CASCADE');
    t.string('campo', 60).notNullable(); // id del campo de la plantilla (foto_fachada, croquis...)
    t.string('referencia', 60); // fila de una matriz (p. ej. el ítem con daño severo)
    // Ruta en el almacenamiento (disco local por ahora; S3/R2 más adelante).
    t.text('almacenamiento_clave').notNullable();
    t.string('nombre_original', 255);
    t.string('mime', 60).notNullable();
    t.integer('bytes').notNullable();
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.index(['documento_id', 'campo']);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('fotos');
  await knex.schema.dropTableIfExists('documentos');
  await knex.raw('DROP TYPE IF EXISTS estado_documento');
  await knex.raw('DROP TYPE IF EXISTS color_documento');
}
