import { db } from '../db/knex.js';
import { buscarCampo, clasificar, describir } from '../plantillas/index.js';
import { validarRespuestas, filasDe, esVisible } from '../plantillas/validador.js';
import * as plantillas from './plantillas.service.js';
import { estadoMembresia, trabajosAceptados } from './trabajos.service.js';
import { almacenamiento } from './almacenamiento.service.js';
import { conflicto, noEncontrado, prohibido, solicitudInvalida } from '../utils/errores.js';

// ---------------------------------------------------------------------------
// Columnas derivadas de las respuestas (para buscar y filtrar)
// ---------------------------------------------------------------------------

function columnasDerivadas(definicion, respuestas) {
  const col = definicion.columnas ?? {};
  // Para listas se usa la etiqueta (p. ej. "Psje", no "psje").
  const legible = (id) => {
    const c = buscarCampo(definicion, id);
    const v = respuestas[id];
    return c?.tipo === 'seleccion' ? (c.opciones.find((o) => o.valor === v)?.etiqueta ?? v) : v;
  };
  const leer = (spec) =>
    [spec].flat().map(legible).filter((v) => v !== undefined && v !== null && v !== '').join(' ').trim() || null;

  let fecha = col.fecha_inspeccion ? respuestas[col.fecha_inspeccion] : null;
  if (fecha && !Number.isNaN(Date.parse(fecha))) fecha = new Date(fecha).toISOString();
  else fecha = null;

  const sugerida = clasificar(definicion, respuestas);
  const final = definicion.clasificacion ? describir(definicion, respuestas[definicion.clasificacion.campoFinal]) : null;

  return {
    fecha_inspeccion: fecha,
    direccion: leer(col.direccion)?.slice(0, 255) ?? null,
    comuna: leer(col.comuna)?.slice(0, 120) ?? null,
    clasificacion_sugerida: sugerida?.valor ?? null,
    clasificacion_final: final?.valor ?? null,
    color: final?.color ?? null,
    _motivos: sugerida?.motivos ?? [],
  };
}

const sinPrivados = ({ _motivos, ...resto }) => resto;

// ---------------------------------------------------------------------------
// Permisos
// ---------------------------------------------------------------------------

/** Lo que un usuario puede ver: admin todo; el resto lo propio y lo enviado en sus trabajos. */
function restringir(q, usuario) {
  if (usuario.rol === 'admin') return q;
  return q.where((w) =>
    w.where('d.usuario_id', usuario.id).orWhere((w2) =>
      w2.where('d.estado', 'enviado').whereIn('d.trabajo_id', trabajosAceptados(usuario.id)),
    ),
  );
}

async function obtenerParaEditar(id, usuario, trx = db) {
  const doc = await trx('documentos').where({ id }).forUpdate().first();
  if (!doc) throw noEncontrado('Documento no encontrado');
  if (doc.usuario_id !== usuario.id) throw prohibido('Solo el autor puede modificar el documento');
  if (doc.estado !== 'borrador') throw conflicto('El documento ya fue enviado y no se puede modificar', 'YA_ENVIADO');
  return doc;
}

async function verificarTrabajo(trabajoId, usuario) {
  if (!trabajoId) return;
  const t = await db('trabajos').where({ id: trabajoId }).first();
  if (!t) throw noEncontrado('Trabajo no encontrado');
  if (usuario.rol === 'admin') return;
  const estado = await estadoMembresia(trabajoId, usuario.id);
  if (!estado || estado === 'rechazado') {
    throw prohibido('Para asociar el documento a un trabajo primero debe solicitar acceso');
  }
}

// ---------------------------------------------------------------------------
// Crear, editar, enviar, eliminar
// ---------------------------------------------------------------------------

/** Crea un borrador. Idempotente por `codigo` (reintentos desde el dispositivo). */
export async function crear(usuario, datos) {
  const existente = await db('documentos').where({ codigo: datos.codigo }).first();
  if (existente) {
    if (existente.usuario_id !== usuario.id) throw conflicto('Código de documento ya usado', 'CODIGO_EN_USO');
    return { documento: existente, duplicado: true };
  }

  const plantilla = datos.plantilla_id ? await plantillas.obtener(datos.plantilla_id) : await plantillas.activaPorCodigo(datos.tipo);
  const respuestas = datos.respuestas ?? {};
  const errores = validarRespuestas(plantilla.definicion, respuestas);
  if (errores.length) throw solicitudInvalida('Respuestas no válidas para la planilla', errores);
  await verificarTrabajo(datos.trabajo_id, usuario);

  const [documento] = await db('documentos')
    .insert({
      codigo: datos.codigo,
      usuario_id: usuario.id,
      trabajo_id: datos.trabajo_id ?? null,
      plantilla_id: plantilla.id,
      tipo: plantilla.codigo,
      latitud: datos.latitud ?? null,
      longitud: datos.longitud ?? null,
      respuestas,
      ...sinPrivados(columnasDerivadas(plantilla.definicion, respuestas)),
    })
    .onConflict('codigo')
    .ignore()
    .returning('*');

  if (!documento) return { documento: await db('documentos').where({ codigo: datos.codigo }).first(), duplicado: true };
  return { documento, duplicado: false };
}

/** Guarda cambios de un borrador (las respuestas se reemplazan completas). */
export async function actualizar(id, usuario, cambios) {
  if (cambios.trabajo_id) await verificarTrabajo(cambios.trabajo_id, usuario);
  return db.transaction(async (trx) => {
    const doc = await obtenerParaEditar(id, usuario, trx);
    const plantilla = await plantillas.obtener(doc.plantilla_id, trx);
    const respuestas = cambios.respuestas ?? doc.respuestas;
    const errores = validarRespuestas(plantilla.definicion, respuestas);
    if (errores.length) throw solicitudInvalida('Respuestas no válidas para la planilla', errores);

    const { respuestas: _r, ...simples } = cambios;
    const [actualizado] = await trx('documentos')
      .where({ id })
      .update({
        ...simples,
        respuestas,
        ...sinPrivados(columnasDerivadas(plantilla.definicion, respuestas)),
        updated_at: trx.fn.now(),
      })
      .returning('*');
    return actualizado;
  });
}

/**
 * Envía el documento: exige planilla completa (incluidas las fotos obligatorias),
 * y, si la plantilla lo pide, justificación cuando la clasificación cambia.
 * El trabajo es opcional; si el documento tiene uno, la solicitud debe estar aceptada.
 */
export async function enviar(id, usuario, { justificacion_clasificacion } = {}) {
  return db.transaction(async (trx) => {
    const doc = await obtenerParaEditar(id, usuario, trx);
    if (doc.trabajo_id && usuario.rol !== 'admin' && (await estadoMembresia(doc.trabajo_id, usuario.id, trx)) !== 'aceptado') {
      throw prohibido('Su solicitud al trabajo elegido aún no ha sido aceptada. Espere la aprobación o quite el trabajo para enviarlo sin él');
    }

    const plantilla = await plantillas.obtener(doc.plantilla_id, trx);
    const fotos = await trx('fotos').where({ documento_id: id }).select('campo', 'referencia');
    const errores = validarRespuestas(plantilla.definicion, doc.respuestas, { completo: true, fotos });

    const derivadas = columnasDerivadas(plantilla.definicion, doc.respuestas);
    const justificacion = justificacion_clasificacion ?? doc.justificacion_clasificacion;
    if (!derivadas.fecha_inspeccion) errores.push({ campo: plantilla.definicion.columnas?.fecha_inspeccion ?? 'fecha', mensaje: 'Falta la fecha de inspección' });
    if (
      plantilla.definicion.clasificacion?.justificarSiCambia &&
      derivadas.clasificacion_sugerida &&
      derivadas.clasificacion_final !== derivadas.clasificacion_sugerida &&
      !justificacion?.trim()
    ) {
      errores.push({
        campo: 'justificacion_clasificacion',
        mensaje: `La clasificación sugerida es "${describir(plantilla.definicion, derivadas.clasificacion_sugerida).etiqueta}"; para cambiarla debe justificar`,
      });
    }
    if (errores.length) throw solicitudInvalida('La planilla está incompleta', errores);

    const [enviado] = await trx('documentos')
      .where({ id })
      .update({
        ...sinPrivados(derivadas),
        justificacion_clasificacion: justificacion ?? null,
        respuestas: { ...doc.respuestas },
        estado: 'enviado',
        enviado_en: trx.fn.now(),
        updated_at: trx.fn.now(),
      })
      .returning('*');
    return { documento: enviado, motivos: derivadas._motivos };
  });
}

export async function eliminarBorrador(id, usuario) {
  const claves = await db.transaction(async (trx) => {
    await obtenerParaEditar(id, usuario, trx);
    const fotos = await trx('fotos').where({ documento_id: id }).pluck('almacenamiento_clave');
    await trx('documentos').where({ id }).del();
    return fotos;
  });
  await Promise.all(claves.map((c) => almacenamiento.eliminar(c)));
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

export async function obtener(id, usuario) {
  const doc = await restringir(db('documentos as d'), usuario)
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .leftJoin('trabajos as t', 't.id', 'd.trabajo_id')
    .where('d.id', id)
    .select('d.*', 'u.nombre as usuario_nombre', 't.nombre as trabajo_nombre')
    .first();
  if (!doc) throw noEncontrado('Documento no encontrado');
  const plantilla = await plantillas.obtener(doc.plantilla_id);
  const fotos = await db('fotos')
    .where({ documento_id: id })
    .select('id', 'campo', 'referencia', 'mime', 'bytes', 'nombre_original', 'created_at')
    .orderBy('created_at');
  const sugerida = clasificar(plantilla.definicion, doc.respuestas);
  return { documento: doc, plantilla, fotos, clasificacionSugerida: sugerida };
}

/** Búsqueda con filtros: usuario, tipo, rango de fechas, trabajo, estado, color, comuna y texto. */
export async function buscar(usuario, f) {
  const base = restringir(db('documentos as d'), usuario);
  if (f.usuarioId) base.where('d.usuario_id', f.usuarioId);
  if (f.tipo) base.where('d.tipo', f.tipo);
  if (f.trabajoId) base.where('d.trabajo_id', f.trabajoId);
  if (f.estado) base.where('d.estado', f.estado);
  if (f.color) base.where('d.color', f.color);
  if (f.comuna) base.whereILike('d.comuna', f.comuna);
  if (f.q) {
    const patron = `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    base.where((w) => w.whereILike('d.direccion', patron).orWhereILike('d.codigo', patron));
  }
  // La fecha que se filtra es la de inspección; si falta (borradores), la de creación.
  const fechaRef = db.raw('coalesce(d.fecha_inspeccion, d.created_at)');
  if (f.desde) base.where(fechaRef, '>=', f.desde);
  if (f.hasta) base.where(fechaRef, '<', db.raw("?::date + interval '1 day'", [f.hasta]));

  const [{ total }] = await base.clone().count({ total: '*' });
  const datos = await base
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .join('plantillas as p', 'p.id', 'd.plantilla_id')
    .leftJoin('trabajos as t', 't.id', 'd.trabajo_id')
    .select(
      'd.id', 'd.codigo', 'd.tipo', 'd.estado', 'd.fecha_inspeccion', 'd.direccion', 'd.comuna',
      'd.clasificacion_sugerida', 'd.clasificacion_final', 'd.color', 'd.created_at', 'd.enviado_en',
      'u.id as usuario_id', 'u.nombre as usuario_nombre',
      't.id as trabajo_id', 't.nombre as trabajo_nombre',
      db.raw("p.definicion->>'nombreCorto' as tipo_nombre"),
    )
    .orderByRaw('coalesce(d.fecha_inspeccion, d.created_at) desc')
    .limit(f.porPagina)
    .offset((f.pagina - 1) * f.porPagina);

  return { datos, total: Number(total), pagina: f.pagina, porPagina: f.porPagina };
}

/** Autores que el usuario puede usar como filtro (los de documentos que puede ver). */
export function autoresVisibles(usuario) {
  return restringir(db('documentos as d'), usuario)
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .distinct('u.id', 'u.nombre')
    .orderBy('u.nombre');
}

export async function resumen(trabajoId) {
  const porTipoYColor = await db('documentos')
    .where({ trabajo_id: trabajoId, estado: 'enviado' })
    .select('tipo', 'color')
    .count({ total: '*' })
    .groupBy('tipo', 'color');
  const porUsuario = await db('documentos as d')
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .where({ 'd.trabajo_id': trabajoId, 'd.estado': 'enviado' })
    .groupBy('u.id', 'u.nombre')
    .select(
      'u.id', 'u.nombre',
      db.raw('count(*)::int as total'),
      db.raw("count(*) filter (where d.color = 'verde')::int as verde"),
      db.raw("count(*) filter (where d.color = 'amarillo')::int as amarillo"),
      db.raw("count(*) filter (where d.color = 'naranja')::int as naranja"),
      db.raw("count(*) filter (where d.color = 'rojo')::int as rojo"),
      db.raw('count(*) filter (where d.clasificacion_final is distinct from d.clasificacion_sugerida)::int as cambios_clasificacion'),
    )
    .orderBy('total', 'desc');
  return { porTipoYColor: porTipoYColor.map((r) => ({ ...r, total: Number(r.total) })), porUsuario };
}

// ---------------------------------------------------------------------------
// Fotos
// ---------------------------------------------------------------------------

/** Revisa que `campo`/`referencia` correspondan a un campo de foto, dibujo o fila de matriz con foto. */
function campoDeFoto(definicion, respuestas, campo, referencia) {
  const c = buscarCampo(definicion, campo);
  if (!c) throw solicitudInvalida(`Campo inexistente: ${campo}`);
  if (c.tipo === 'foto' || c.tipo === 'dibujo') {
    if (referencia) throw solicitudInvalida('Este campo no usa referencia');
    if (!esVisible(c, respuestas)) throw solicitudInvalida(`El campo ${c.etiqueta} no aplica con las respuestas actuales`);
    return { maximo: c.tipo === 'dibujo' ? 1 : (c.max ?? 10), reemplaza: c.tipo === 'dibujo' };
  }
  if (c.tipo === 'matriz' && c.fotoSi) {
    if (!referencia || !filasDe(c, respuestas).some((f) => f.id === referencia)) {
      throw solicitudInvalida('Indique la fila (referencia) de la matriz');
    }
    return { maximo: 5, reemplaza: false };
  }
  throw solicitudInvalida('Este campo no admite fotos');
}

export async function agregarFoto(documentoId, usuario, { campo, referencia, buffer, mime, nombreOriginal }) {
  const doc = await obtenerParaEditar(documentoId, usuario);
  const plantilla = await plantillas.obtener(doc.plantilla_id);
  const { maximo, reemplaza } = campoDeFoto(plantilla.definicion, doc.respuestas, campo, referencia);

  const filtro = { documento_id: documentoId, campo, referencia: referencia ?? null };
  const previas = await db('fotos').where(filtro).select('id', 'almacenamiento_clave');
  if (!reemplaza && previas.length >= maximo) throw conflicto(`Máximo ${maximo} fotos en este campo`, 'MAXIMO_FOTOS');

  const clave = await almacenamiento.guardar(documentoId, buffer, mime);
  try {
    const foto = await db.transaction(async (trx) => {
      if (reemplaza && previas.length) await trx('fotos').whereIn('id', previas.map((p) => p.id)).del();
      const [f] = await trx('fotos')
        .insert({ ...filtro, almacenamiento_clave: clave, mime, bytes: buffer.length, nombre_original: nombreOriginal?.slice(0, 255) })
        .returning(['id', 'campo', 'referencia', 'mime', 'bytes', 'nombre_original', 'created_at']);
      return f;
    });
    if (reemplaza) await Promise.all(previas.map((p) => almacenamiento.eliminar(p.almacenamiento_clave)));
    return foto;
  } catch (e) {
    await almacenamiento.eliminar(clave);
    throw e;
  }
}

export async function obtenerArchivoFoto(fotoId, usuario) {
  const foto = await db('fotos').where({ id: fotoId }).first();
  if (!foto) throw noEncontrado('Foto no encontrada');
  const visible = await restringir(db('documentos as d'), usuario).where('d.id', foto.documento_id).first('d.id');
  if (!visible) throw noEncontrado('Foto no encontrada');
  return { foto, stream: almacenamiento.leer(foto.almacenamiento_clave) };
}

export async function eliminarFoto(fotoId, usuario) {
  const foto = await db('fotos').where({ id: fotoId }).first();
  if (!foto) throw noEncontrado('Foto no encontrada');
  await obtenerParaEditar(foto.documento_id, usuario);
  await db('fotos').where({ id: fotoId }).del();
  await almacenamiento.eliminar(foto.almacenamiento_clave);
}
