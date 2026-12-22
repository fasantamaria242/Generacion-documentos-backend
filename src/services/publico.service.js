import { db } from '../db/knex.js';
import { trabajosAceptados } from './trabajos.service.js';

/**
 * Consulta pública del estado de las edificaciones.
 * Solo documentos ENVIADOS y solo lo que muestra el cartel en la puerta:
 * dirección, comuna, clasificación, tipo de planilla, fecha y trabajo.
 * Nunca se exponen inspectores, respuestas, fotos ni datos de propietarios.
 *
 * Con sesión, `acceso` indica si el usuario puede abrir el documento completo
 * (y descargar su PDF): admin, autor o miembro aceptado del trabajo.
 */
export async function buscar(f, usuario) {
  const base = db('documentos as d').where('d.estado', 'enviado');
  if (f.q) base.whereILike('d.direccion', `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (f.comuna) base.whereILike('d.comuna', `%${f.comuna.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (f.tipo) base.where('d.tipo', f.tipo);
  if (f.color) base.where('d.color', f.color);
  if (f.desde) base.where('d.fecha_inspeccion', '>=', f.desde);
  if (f.hasta) base.where('d.fecha_inspeccion', '<', db.raw("?::date + interval '1 day'", [f.hasta]));

  const [{ total }] = await base.clone().count({ total: '*' });
  const filas = await base
    .join('plantillas as p', 'p.id', 'd.plantilla_id')
    .leftJoin('trabajos as t', 't.id', 'd.trabajo_id')
    .select(
      'd.id', 'd.direccion', 'd.comuna', 'd.fecha_inspeccion', 'd.color', 'd.clasificacion_final', 'd.tipo',
      'd.latitud', 'd.longitud', 't.nombre as trabajo_nombre',
      db.raw("p.definicion->>'nombreCorto' as tipo_nombre"),
      db.raw('p.definicion as _def'),
      accesoDe(usuario),
    )
    .orderBy('d.fecha_inspeccion', 'desc')
    .limit(f.porPagina)
    .offset((f.pagina - 1) * f.porPagina);

  // Etiqueta legible de la clasificación (según la plantilla de cada documento).
  const datos = filas.map(({ _def, ...d }) => {
    const campo = _def.clasificacion?.campoFinal;
    let etiqueta = null;
    for (const s of _def.secciones) for (const c of s.campos) if (c.id === campo) etiqueta = c.opciones.find((o) => o.valor === d.clasificacion_final)?.etiqueta;
    return { ...d, clasificacion_etiqueta: etiqueta ?? d.clasificacion_final };
  });
  return { datos, total: Number(total), pagina: f.pagina, porPagina: f.porPagina };
}

export async function tipos() {
  const filas = await db('plantillas').where({ activa: true }).select('codigo', 'nombre', db.raw("definicion->>'nombreCorto' as nombre_corto"), db.raw("definicion->>'descripcion' as descripcion")).orderBy('nombre');
  return filas;
}

export async function estadisticas() {
  const porColor = await db('documentos').where({ estado: 'enviado' }).whereNotNull('color').select('color').count({ total: '*' }).groupBy('color');
  return Object.fromEntries(porColor.map((r) => [r.color, Number(r.total)]));
}

/** Columna `acceso` (booleano) según los permisos del usuario. */
function accesoDe(usuario) {
  if (!usuario) return db.raw('false as acceso');
  if (usuario.rol === 'admin') return db.raw('true as acceso');
  return db.raw('coalesce(d.usuario_id = ? or d.trabajo_id in ?, false) as acceso', [usuario.id, trabajosAceptados(usuario.id)]);
}
