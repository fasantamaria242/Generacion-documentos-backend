import { ZipArchive } from 'archiver';
import { db } from '../db/knex.js';
import { leerBuffer } from './almacenamiento.service.js';
import { recorrerCampos } from '../plantillas/estructura.js';
import { filasDe } from '../plantillas/validador.js';
import { describir } from '../plantillas/index.js';
import { noEncontrado } from '../utils/errores.js';
import { etiquetaDe, vacio, valorTexto } from './pdf-utiles.js';

/**
 * Exportación a CSV de todos los documentos ENVIADOS de un trabajo, una fila por
 * documento. Incluye las respuestas de todos los campos, salvo fotos y dibujos
 * (croquis y firmas), que son imágenes.
 *
 * Formato pensado para Excel en español: separador ";", decimales con coma,
 * UTF-8 con BOM (para que reconozca tildes y ñ) y saltos de línea CRLF.
 * Si el trabajo mezcla planillas, las columnas son la unión de todos los campos:
 * cada documento deja en blanco las que no corresponden a su planilla.
 */

const SEP = ';';

/** "Sismo Valparaíso 2026" → "Sismo_Valparaiso_2026" (para nombres de archivo descargado). */
const nombreBase = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') || 'trabajo';
const IMAGENES = new Set(['foto', 'dibujo']);

/** Fecha y hora del servidor en hora de Chile: "23-12-2026 02:01". */
const horaChile = (d) =>
  new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(d).replace(',', '');

const decimal = (n) => (n === null || n === undefined || n === '' ? '' : String(Number(n)).replace('.', ','));

/** Celda CSV segura: comillas cuando hace falta y sin fórmulas (=, +, @…) que Excel ejecute. */
function celda(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+@\t\r]/.test(s) || /^-[^\d]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Columnas (clave → encabezado) y valores de las respuestas de un documento. */
function valoresDeRespuestas(definicion, r, agregarColumna) {
  const fila = {};
  for (const { campo: c, seccion } of recorrerCampos(definicion)) {
    if (IMAGENES.has(c.tipo)) continue;
    const titulo = seccion?.id && seccion.id.length <= 3 ? `${seccion.id}. ${c.etiqueta}` : c.etiqueta;
    const v = r[c.id];

    if (c.tipo !== 'matriz') {
      agregarColumna(c.id, titulo);
      if (!vacio(v)) fila[c.id] = valorTexto(c, v);
      continue;
    }

    for (const f of filasDe(c, r)) {
      const base = `${c.id}.${f.id}`;
      const rf = v?.[f.id];
      if (c.modo === 'numeros') {
        for (const col of c.columnas) {
          agregarColumna(`${base}.${col.valor}`, `${titulo} — ${f.etiqueta} — ${col.etiqueta}`);
          if (rf?.[col.valor] !== undefined && rf[col.valor] !== null) fila[`${base}.${col.valor}`] = decimal(rf[col.valor]);
        }
        continue;
      }
      agregarColumna(base, `${titulo} — ${f.etiqueta}`);
      if (rf?.valor !== undefined) fila[base] = etiquetaDe(c.columnas, rf.valor);
      for (const ex of c.extras ?? []) {
        if (IMAGENES.has(ex.tipo)) continue;
        agregarColumna(`${base}.${ex.id}`, `${titulo} — ${f.etiqueta} — ${ex.etiqueta}`);
        if (!vacio(rf?.[ex.id])) fila[`${base}.${ex.id}`] = valorTexto(ex, rf[ex.id]);
      }
    }
  }
  return fila;
}

export async function csvTrabajo(trabajoId) {
  const trabajo = await db('trabajos').where({ id: trabajoId }).first('id', 'nombre');
  if (!trabajo) throw noEncontrado('Trabajo no encontrado');

  const docs = await db('documentos as d')
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .join('plantillas as p', 'p.id', 'd.plantilla_id')
    .where({ 'd.trabajo_id': trabajoId, 'd.estado': 'enviado' })
    .select(
      'd.*', 'u.nombre as autor', 'p.definicion',
      db.raw('(select count(*)::int from fotos f where f.documento_id = d.id) as n_fotos'),
    )
    .orderBy([{ column: 'd.tipo' }, { column: 'd.fecha_inspeccion' }]);

  // Columnas fijas (datos del documento), luego las de las respuestas en el orden de cada planilla.
  const columnas = new Map([
    ['_planilla', 'Planilla'],
    ['_codigo', 'Código del documento'],
    ['_autor', 'Inspector'],
    ['_enviado', 'Enviado el (hora de Chile)'],
    ['_clasificacion', 'Clasificación final'],
    ['_sugerida', 'Clasificación sugerida'],
    ['_color', 'Color'],
    ['_justificacion', 'Justificación del cambio de clasificación'],
    ['_latitud', 'Latitud'],
    ['_longitud', 'Longitud'],
    ['_fotos', 'N° de fotos (no incluidas)'],
  ]);
  const agregarColumna = (clave, titulo) => { if (!columnas.has(clave)) columnas.set(clave, titulo); };

  const filas = docs.map((d) => {
    const def = d.definicion;
    return {
      _planilla: def.nombreCorto ?? def.nombre ?? d.tipo,
      _codigo: d.codigo,
      _autor: d.autor,
      _enviado: d.enviado_en ? horaChile(d.enviado_en) : '',
      _clasificacion: d.clasificacion_final ? (describir(def, d.clasificacion_final).etiqueta ?? d.clasificacion_final) : '',
      _sugerida: d.clasificacion_sugerida ? (describir(def, d.clasificacion_sugerida).etiqueta ?? d.clasificacion_sugerida) : '',
      _color: d.color ?? '',
      _justificacion: d.justificacion_clasificacion ?? '',
      _latitud: decimal(d.latitud),
      _longitud: decimal(d.longitud),
      _fotos: d.n_fotos,
      ...valoresDeRespuestas(def, d.respuestas ?? {}, agregarColumna),
    };
  });

  const claves = [...columnas.keys()];
  const lineas = [
    claves.map((k) => celda(columnas.get(k))).join(SEP),
    ...filas.map((f) => claves.map((k) => celda(f[k])).join(SEP)),
  ];
  const contenido = `\uFEFF${lineas.join('\r\n')}\r\n`;

  return { contenido, nombreArchivo: `${nombreBase(trabajo.nombre)}_documentos.csv`, total: filas.length };
}

// ---------------------------------------------------------------------------
// ZIP con las imágenes (fotos, croquis y firmas) de los documentos de un trabajo
//
//   <Dirección, Comuna>/
//     <Tipo de foto>/            ← un campo de foto o dibujo de la planilla
//       01.jpg, 02.jpg…          ← o "<Elemento> 01.jpg" en las fotos de una tabla de daño
//   LEAME.txt                    ← resumen y archivos que no se pudieron leer
// ---------------------------------------------------------------------------

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Nombre válido como carpeta o archivo en Windows, macOS y Linux. */
function nombreSeguro(s, max = 80) {
  const limpio = String(s ?? '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .replace(/[. ]+$/, '');
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(limpio) ? `${limpio}_` : limpio || 'sin nombre';
}

/** Carpeta del tipo de foto y nombre de la fila (fotos de una tabla de daño). */
function tipoDeFoto(definicion, foto) {
  for (const { campo: c, seccion } of recorrerCampos(definicion)) {
    if (c.id !== foto.campo) continue;
    if (c.tipo !== 'matriz') return { carpeta: c.etiqueta, fila: null };
    const filas = [...(c.filas ?? []), ...Object.values(c.filasSegun?.filas ?? {}).flat()];
    const fila = filas.find((f) => f.id === foto.referencia);
    return { carpeta: `${seccion.titulo} - ${c.etiqueta}`, fila: fila?.etiqueta ?? foto.referencia };
  }
  return { carpeta: foto.campo, fila: foto.referencia };
}

export async function datosZipFotos(trabajoId) {
  const trabajo = await db('trabajos').where({ id: trabajoId }).first('id', 'nombre');
  if (!trabajo) throw noEncontrado('Trabajo no encontrado');
  const fotos = await db('fotos as f')
    .join('documentos as d', 'd.id', 'f.documento_id')
    .join('plantillas as p', 'p.id', 'd.plantilla_id')
    .where({ 'd.trabajo_id': trabajoId, 'd.estado': 'enviado' })
    .select('f.id', 'f.campo', 'f.referencia', 'f.mime', 'f.almacenamiento_clave', 'f.created_at',
      'd.id as documento_id', 'd.direccion', 'd.comuna', 'd.codigo', 'p.definicion')
    .orderBy([{ column: 'd.direccion' }, { column: 'd.id' }, { column: 'f.campo' }, { column: 'f.created_at' }]);
  return { trabajo, fotos, nombreArchivo: `${nombreBase(trabajo.nombre)}_fotos.zip` };
}

/**
 * Escribe el ZIP en `salida` (la respuesta HTTP) a medida que se arma: cada
 * imagen se lee y se agrega de a una, así no se cargan todas en memoria.
 * Las imágenes ya vienen comprimidas, por eso se guardan sin volver a comprimir.
 */
export async function escribirZipFotos({ trabajo, fotos }, salida, { cancelado = () => false } = {}) {
  const zip = new ZipArchive({ store: true });
  const terminado = new Promise((resolve, reject) => {
    zip.on('error', reject);
    salida.on('finish', resolve);
    salida.on('close', resolve);
  });
  zip.pipe(salida);

  // Una carpeta por documento; si dos documentos tienen la misma dirección se numeran.
  const carpetaDoc = new Map();
  const usadas = new Map();
  const contador = new Map();
  const faltantes = [];
  let incluidas = 0;

  for (const f of fotos) {
    if (cancelado()) break;
    if (!carpetaDoc.has(f.documento_id)) {
      const base = nombreSeguro([f.direccion || 'Sin dirección', f.comuna].filter(Boolean).join(', '));
      const n = (usadas.get(base.toLowerCase()) ?? 0) + 1;
      usadas.set(base.toLowerCase(), n);
      carpetaDoc.set(f.documento_id, n === 1 ? base : `${base} (${n})`);
    }
    const { carpeta, fila } = tipoDeFoto(f.definicion, f);
    const dir = `${carpetaDoc.get(f.documento_id)}/${nombreSeguro(carpeta)}`;
    const clave = `${dir}/${fila ?? ''}`;
    const num = (contador.get(clave) ?? 0) + 1;
    contador.set(clave, num);
    const archivo = `${fila ? `${nombreSeguro(fila, 60)} ` : ''}${String(num).padStart(2, '0')}.${EXT[f.mime] ?? 'bin'}`;

    let buffer;
    try {
      buffer = await leerBuffer(f.almacenamiento_clave);
    } catch {
      faltantes.push(`${dir}/${archivo}`);
      continue;
    }
    const agregada = new Promise((resolve) => zip.once('entry', resolve));
    zip.append(buffer, { name: `${dir}/${archivo}`, date: f.created_at });
    await agregada; // espera a que se escriba antes de leer la siguiente
    incluidas++;
  }

  const leame = [
    `Fotos del trabajo: ${trabajo.nombre}`,
    `Generado: ${horaChile(new Date())} (hora de Chile)`,
    '',
    'Una carpeta por edificación (dirección, comuna) y, dentro, una carpeta por tipo de foto de la planilla.',
    'Solo se incluyen documentos enviados. Los datos de cada documento están en el CSV del trabajo.',
    '',
    `Imágenes incluidas: ${incluidas}`,
    `Edificaciones con imágenes: ${carpetaDoc.size}`,
    ...(faltantes.length
      ? ['', `No se pudieron leer ${faltantes.length} imágenes (el archivo ya no está en el servidor):`, ...faltantes.map((x) => `  - ${x}`)]
      : []),
  ].join('\r\n');
  zip.append(`\uFEFF${leame}\r\n`, { name: 'LEAME.txt' });

  await zip.finalize();
  await terminado;
  return { incluidas, faltantes: faltantes.length };
}
