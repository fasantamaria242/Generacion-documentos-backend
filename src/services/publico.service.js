import { db } from '../db/knex.js';
import { noEncontrado } from '../utils/errores.js';
import { env } from '../config/env.js';

const comoPatron = (t) => `%${t.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Consulta pública del estado de las edificaciones.
 * Solo documentos ENVIADOS y solo lo que muestra el cartel en la puerta:
 * dirección, comuna, clasificación, tipo de planilla, fecha y trabajo.
 * Nunca se exponen inspectores, respuestas, fotos ni datos de propietarios.
 *
 * `acceso` indica si quien consulta puede abrir el documento completo
 * (y descargar su PDF): admin, autor, o cualquiera (incluso sin sesión, si
 * DOCUMENTOS_PUBLICOS=true) cuando el documento
 * pertenece a un trabajo (los trabajos son compartidos).
 */
export async function buscar(f, usuario) {
  const base = db('documentos as d').where('d.estado', 'enviado');
  if (f.q) base.whereILike('d.direccion', `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (f.comuna) base.whereILike('d.comuna', `%${f.comuna.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (f.tipo) base.where('d.tipo', f.tipo);
  if (f.trabajoId) base.where('d.trabajo_id', f.trabajoId);
  // Filtrar por inspector revela quién evaluó: con sesión, o si los documentos de trabajos son públicos.
  if (f.usuarioId && (usuario || env.DOCUMENTOS_PUBLICOS)) base.where('d.usuario_id', f.usuarioId);
  if (f.color) base.where('d.color', f.color);
  if (f.desde) base.where('d.fecha_inspeccion', '>=', f.desde);
  if (f.hasta) base.where('d.fecha_inspeccion', '<', db.raw("?::date + interval '1 day'", [f.hasta]));

  const [{ total }] = await base.clone().count({ total: '*' });
  const filas = await base
    .join('plantillas as p', 'p.id', 'd.plantilla_id')
    .leftJoin('trabajos as t', 't.id', 'd.trabajo_id')
    .select(
      'd.id', 'd.direccion', 'd.comuna', 'd.fecha_inspeccion', 'd.color', 'd.clasificacion_final', 'd.tipo',
      'd.latitud', 'd.longitud', 'd.trabajo_id', 't.nombre as trabajo_nombre',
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
  if (!usuario) return db.raw(env.DOCUMENTOS_PUBLICOS ? '(d.trabajo_id is not null) as acceso' : 'false as acceso');
  if (usuario.rol === 'admin') return db.raw('true as acceso');
  return db.raw('(d.usuario_id = ? or d.trabajo_id is not null) as acceso', [usuario.id]);
}

// ---------------------------------------------------------------------------
// Trabajos (consulta pública): datos del trabajo y conteo de edificaciones
// evaluadas por color. Nunca se exponen los usuarios que participan.
// ---------------------------------------------------------------------------

const CONTEOS = [
  db.raw("(select count(*)::int from documentos d where d.trabajo_id = t.id and d.estado = 'enviado') as total"),
  ...['verde', 'amarillo', 'naranja', 'rojo'].map((c) =>
    db.raw(`(select count(*)::int from documentos d where d.trabajo_id = t.id and d.estado = 'enviado' and d.color = '${c}') as ${c}`),
  ),
  db.raw("(select max(d.fecha_inspeccion) from documentos d where d.trabajo_id = t.id and d.estado = 'enviado') as ultima_inspeccion"),
];

const CAMPOS_TRABAJO = [
  't.id', 't.nombre', 't.descripcion', 't.region', 't.activo', 't.created_at',
  db.raw("to_char(t.fecha_evento, 'YYYY-MM-DD') as fecha_evento"),
];

const conColores = ({ verde, amarillo, naranja, rojo, ...t }) => ({ ...t, porColor: { verde, amarillo, naranja, rojo } });

export async function trabajos(f) {
  const base = db('trabajos as t');
  if (f.q) {
    const patron = comoPatron(f.q);
    base.where((w) => w.whereILike('t.nombre', patron).orWhereILike('t.region', patron).orWhereILike('t.descripcion', patron));
  }
  if (f.estado === 'abiertos') base.where('t.activo', true);
  if (f.estado === 'cerrados') base.where('t.activo', false);

  const [{ total }] = await base.clone().count({ total: '*' });
  const filas = await base
    .select(...CAMPOS_TRABAJO, ...CONTEOS)
    .orderBy([{ column: 't.activo', order: 'desc' }, { column: 't.created_at', order: 'desc' }])
    .limit(f.porPagina)
    .offset((f.pagina - 1) * f.porPagina);
  return { datos: filas.map(conColores), total: Number(total), pagina: f.pagina, porPagina: f.porPagina };
}

export async function trabajo(id) {
  const fila = await db('trabajos as t').where('t.id', id).first(...CAMPOS_TRABAJO, ...CONTEOS);
  if (!fila) throw noEncontrado('Trabajo no encontrado');
  return conColores(fila);
}
