import { DEFINICIONES, revisarDefinicion } from '../../plantillas/index.js';

/**
 * Carga todas las plantillas de src/plantillas/definiciones y deja activa la
 * versión que está en el código. Si una versión ya existe y aún no tiene
 * documentos, se actualiza su definición; si ya tiene documentos, no se toca
 * (para cambiarla, suba su `version`).
 */
export async function seed(knex) {
  for (const def of DEFINICIONES) {
    const problemas = revisarDefinicion(def);
    if (problemas.length) throw new Error(`Plantilla mal definida:\n${problemas.join('\n')}`);

    const existente = await knex('plantillas').where({ codigo: def.codigo, version: def.version }).first();
    if (!existente) {
      await knex('plantillas').insert({
        codigo: def.codigo, version: def.version, nombre: def.nombre, definicion: JSON.stringify(def),
      });
      console.log(`Plantilla ${def.codigo} v${def.version} creada`);
    } else {
      const [{ n }] = await knex('documentos').where({ plantilla_id: existente.id }).count({ n: '*' });
      if (Number(n) === 0) {
        await knex('plantillas')
          .where({ id: existente.id })
          .update({ nombre: def.nombre, definicion: JSON.stringify(def), updated_at: knex.fn.now() });
      } else if (!(await igual(knex, existente.id, def))) {
        console.warn(`Plantilla ${def.codigo} v${def.version} tiene documentos y cambió: suba su versión para publicar los cambios`);
      }
    }

    await knex.transaction(async (trx) => {
      await trx('plantillas').where({ codigo: def.codigo, activa: true }).whereNot({ version: def.version }).update({ activa: false });
      await trx('plantillas').where({ codigo: def.codigo, version: def.version }).update({ activa: true });
    });
  }
}

async function igual(knex, id, def) {
  const { rows } = await knex.raw('select definicion = ?::jsonb as igual from plantillas where id = ?', [JSON.stringify(def), id]);
  return rows[0].igual;
}
