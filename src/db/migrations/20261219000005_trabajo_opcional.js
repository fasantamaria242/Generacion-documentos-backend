/**
 * El trabajo pasa a ser opcional también para documentos enviados.
 * (Antes la restricción exigía trabajo_id en todo documento enviado.)
 */
export async function up(knex) {
  await knex.raw('ALTER TABLE documentos DROP CONSTRAINT IF EXISTS documentos_enviado_completo');
  await knex.raw(`
    ALTER TABLE documentos ADD CONSTRAINT documentos_enviado_completo CHECK (
      estado = 'borrador' OR (fecha_inspeccion IS NOT NULL AND enviado_en IS NOT NULL)
    )
  `);
}

export async function down(knex) {
  await knex.raw('ALTER TABLE documentos DROP CONSTRAINT IF EXISTS documentos_enviado_completo');
  await knex.raw(`
    ALTER TABLE documentos ADD CONSTRAINT documentos_enviado_completo CHECK (
      estado = 'borrador' OR (trabajo_id IS NOT NULL AND fecha_inspeccion IS NOT NULL AND enviado_en IS NOT NULL)
    ) NOT VALID
  `); // NOT VALID: no revisa los documentos ya enviados sin trabajo, solo los nuevos
}
