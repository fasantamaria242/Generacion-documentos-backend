import path from 'node:path';
import { createRequire } from 'node:module';
import pdfmake from 'pdfmake';
import { db } from '../db/knex.js';
import { obtener } from './documentos.service.js';
import { leerBuffer } from './almacenamiento.service.js';
import { esVisible, filasDe } from '../plantillas/validador.js';
import { slug } from '../plantillas/campos.js';
import { clasificar, obtenerTipo } from '../plantillas/index.js';
import { rellenarFormato } from './pdf-formato.service.js';
import { PDFDocument } from 'pdf-lib';
import { valorTexto, fecha, fechaHora, fechaServidor, etiquetaDe, vacio } from './pdf-utiles.js';

/**
 * PDF de un documento con el formato de la planilla: datos de la inspección,
 * clasificación, cada sección con sus campos, matrices con una X en la columna
 * marcada (como en papel), fotos, croquis y firmas.
 */

// Fuentes incluidas en pdfmake; no se permite leer otros archivos ni URLs.
const require = createRequire(import.meta.url);
const Roboto = require('pdfmake/fonts/Roboto.js');
const carpetaFuentes = path.dirname(require.resolve('pdfmake/fonts/Roboto.js'));
pdfmake.addFonts(Roboto);
pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy((ruta) => path.resolve(ruta).startsWith(carpetaFuentes));

const COLORES = { verde: '#2e7d32', amarillo: '#b7791f', naranja: '#d4620b', rojo: '#c62828' };
const GRIS = '#5b6475';
const BORDE = '#c9ced6';
const VACIO = { text: '—', color: '#9aa1ad' };

// ---------------------------------------------------------------------------
// Bloques
// ---------------------------------------------------------------------------

const tituloSeccion = (texto) => ({
  table: { widths: ['*'], body: [[{ text: texto, bold: true, color: '#1d2330', margin: [4, 3, 4, 3] }]] },
  layout: { fillColor: '#e8effa', hLineWidth: () => 0, vLineWidth: () => 0 },
  margin: [0, 12, 0, 6],
  headlineLevel: 1,
});

const celda = (etiqueta, valor, extra = {}) => ({
  stack: [
    { text: etiqueta, fontSize: 7.5, color: GRIS, margin: [0, 0, 0, 1] },
    valor ? { text: valor, fontSize: 9.5 } : VACIO,
  ],
  margin: [3, 3, 3, 3],
  ...extra,
});

const lineasFinas = {
  hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => BORDE, vLineColor: () => BORDE,
};

/** Campos simples en una grilla de 2 columnas (los textos largos ocupan el ancho completo). */
function grillaCampos(campos, respuestas) {
  const filas = [];
  let pendiente = null;
  for (const c of campos) {
    const cel = celda(c.etiqueta, valorTexto(c, respuestas[c.id]));
    if (c.tipo === 'texto_largo' || c.tipo === 'multiple') {
      if (pendiente) { filas.push([pendiente, {}]); pendiente = null; }
      filas.push([{ ...cel, colSpan: 2 }, {}]);
    } else if (pendiente) {
      filas.push([pendiente, cel]);
      pendiente = null;
    } else {
      pendiente = cel;
    }
  }
  if (pendiente) filas.push([pendiente, {}]);
  if (!filas.length) return null;
  return { table: { widths: ['*', '*'], body: filas, dontBreakRows: true }, layout: lineasFinas, margin: [0, 0, 0, 6] };
}

function tablaMatriz(c, valor = {}, respuestas) {
  const filas = filasDe(c, respuestas);
  if (!filas.length) return { text: 'Sin filas (depende de otro campo sin responder).', italics: true, color: GRIS, fontSize: 8.5 };
  const encabezado = (t) => ({ text: t, bold: true, fontSize: 7.5, alignment: 'center', color: '#1d2330' });

  if (c.modo === 'numeros') {
    const body = [
      [encabezado(''), ...c.columnas.map((col) => encabezado(col.etiqueta))],
      ...filas.map((f) => [
        { text: f.etiqueta, fontSize: 8.5 },
        ...c.columnas.map((col) => ({ text: valor[f.id]?.[col.valor] ?? '', alignment: 'center', fontSize: 8.5 })),
      ]),
    ];
    return { table: { headerRows: 1, widths: ['*', ...c.columnas.map(() => 42)], body }, layout: lineasFinas, margin: [0, 2, 0, 6] };
  }

  const extras = c.extras ?? [];
  const body = [
    [encabezado(''), ...c.columnas.map((col) => encabezado(col.etiqueta)), ...extras.map((e) => encabezado(e.etiqueta))],
    ...filas.map((f) => {
      const r = valor[f.id] ?? {};
      return [
        { text: f.etiqueta, fontSize: 8.5 },
        ...c.columnas.map((col) => ({ text: r.valor === col.valor ? 'X' : '', bold: true, alignment: 'center', fontSize: 9.5 })),
        ...extras.map((e) => ({ text: r[e.id] !== undefined ? String(etiquetaDe(e.opciones, r[e.id])) : '', fontSize: 8 })),
      ];
    }),
  ];
  const anchoCol = c.columnas.length > 5 ? 34 : c.columnas.length > 4 ? 42 : 46;
  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: [extras.length ? 120 : '*', ...c.columnas.map(() => anchoCol), ...extras.map(() => '*')],
      body,
    },
    layout: { ...lineasFinas, fillColor: (i) => (i === 0 ? '#f3f4f6' : null) },
    margin: [0, 2, 0, 6],
  };
}

/** Fotos en grilla de 2 columnas con su leyenda. */
function grillaFotos(lista, imagenes) {
  const celdas = lista.map((f) => {
    const img = imagenes.get(f.id)?.dataUrl;
    return {
      stack: [
        img ? { image: img, fit: [255, 190], alignment: 'center' } : { text: '(formato de imagen no incluido en el PDF)', italics: true, color: GRIS, fontSize: 8 },
        f.leyenda ? { text: f.leyenda, fontSize: 7.5, color: GRIS, alignment: 'center', margin: [0, 2, 0, 0] } : null,
      ].filter(Boolean),
      margin: [0, 0, 0, 6],
    };
  });
  const filas = [];
  for (let i = 0; i < celdas.length; i += 2) filas.push([celdas[i], celdas[i + 1] ?? {}]);
  return { table: { widths: ['*', '*'], body: filas, dontBreakRows: true }, layout: 'noBorders', margin: [0, 2, 0, 4] };
}

// ---------------------------------------------------------------------------
// Documento completo
// ---------------------------------------------------------------------------

async function cargarImagenes(documentoId) {
  const fotos = await db('fotos').where({ documento_id: documentoId }).orderBy('created_at');
  const imagenes = new Map();
  for (const f of fotos) {
    if (f.mime !== 'image/jpeg' && f.mime !== 'image/png') continue; // pdfmake no admite WebP
    try {
      const buffer = await leerBuffer(f.almacenamiento_clave);
      imagenes.set(f.id, { buffer, mime: f.mime, dataUrl: `data:${f.mime};base64,${buffer.toString('base64')}` });
    } catch {
      // archivo faltante en el almacenamiento: se muestra el aviso en su lugar
    }
  }
  return { fotos, imagenes };
}

export async function generarPdf(documentoId, usuario) {
  const { documento: doc, plantilla } = await obtener(documentoId, usuario); // aplica permisos
  const def = plantilla.definicion;
  const r = doc.respuestas ?? {};
  const { fotos, imagenes } = await cargarImagenes(doc.id);
  const fechaInsp = def.columnas?.fecha_inspeccion ? r[def.columnas.fecha_inspeccion] : null;
  const nombreArchivo = `${[def.codigo, slug(doc.direccion ?? 'sin_direccion').slice(0, 40), (fechaInsp ?? doc.created_at.toISOString()).slice(0, 10)]
    .filter(Boolean)
    .join('_')}.pdf`;

  // Planillas con formulario original (su carpeta trae pdf): se rellena el original y se agrega un anexo.
  const pdfOriginal = obtenerTipo(def.codigo)?.pdf;
  if (pdfOriginal) {
    const buffer = await generarSobreOriginal(pdfOriginal, { def, doc, r, fotos, imagenes });
    return { buffer, nombreArchivo };
  }
  const buffer = await generarGenerico({ def, doc, r, fotos, imagenes, fechaInsp });
  return { buffer, nombreArchivo };
}

/** Formato propio (planillas sin original): todas las secciones con sus campos. */
async function generarGenerico({ def, doc, r, fotos, imagenes, fechaInsp }) {
  const fotosDe = (campo, referencia = null) => fotos.filter((f) => f.campo === campo && (f.referencia ?? null) === referencia);

  // Clasificación
  const final = def.clasificacion ? def.secciones.flatMap((s) => s.campos).find((c) => c.id === def.clasificacion.campoFinal) : null;
  const opcionFinal = final?.opciones.find((o) => o.valor === r[final.id]);
  const sugerida = def.clasificacion ? clasificar(def, r) : null;

  const contenido = [
    { text: def.nombre, fontSize: 15, bold: true, margin: [0, 0, 0, 2] },
    def.fuente ? { text: def.fuente, fontSize: 7.5, color: GRIS, margin: [0, 0, 0, 8] } : null,
    {
      table: {
        widths: ['*', '*', '*', '*'],
        body: [
          [
            celda('Código', doc.codigo),
            celda('Estado', doc.estado === 'enviado' ? `Enviado ${fechaServidor(new Date(doc.enviado_en))}` : 'BORRADOR'),
            celda('Inspector', doc.usuario_nombre),
            celda('Trabajo', doc.trabajo_nombre),
          ],
          [
            celda('Dirección', doc.direccion, { colSpan: 2 }), {},
            celda('Comuna', doc.comuna),
            celda('Fecha de inspección', fechaInsp ? (fechaInsp.includes('T') ? fechaHora(fechaInsp) : fecha(fechaInsp)) : null),
          ],
          [
            celda('Ubicación GPS', doc.latitud ? `${doc.latitud}, ${doc.longitud}` : null, { colSpan: 2 }), {},
            celda('Tipo de planilla', `${def.nombreCorto ?? def.codigo} (v${def.version})`, { colSpan: 2 }), {},
          ],
        ],
      },
      layout: lineasFinas,
    },
  ];

  if (final) {
    const color = COLORES[opcionFinal?.color] ?? '#9aa1ad';
    contenido.push({
      table: {
        widths: ['*'],
        body: [[{
          stack: [
            { text: 'CLASIFICACIÓN', fontSize: 8, color: '#fff', bold: true },
            { text: opcionFinal?.etiqueta ?? 'Sin clasificar', fontSize: 14, bold: true, color: '#fff' },
          ],
          margin: [8, 6, 8, 6],
        }]],
      },
      layout: { fillColor: color, hLineWidth: () => 0, vLineWidth: () => 0 },
      margin: [0, 10, 0, 4],
    });
    if (sugerida?.valor) {
      const linea = [{ text: 'Sugerida por la app: ', bold: true }, sugerida.etiqueta];
      if (sugerida.motivos?.length) linea.push({ text: ` — ${sugerida.motivos.join('; ')}`, color: GRIS });
      contenido.push({ text: linea, fontSize: 8.5, margin: [0, 0, 0, 2] });
    }
    if (doc.justificacion_clasificacion) {
      contenido.push({ text: [{ text: 'Justificación del cambio: ', bold: true }, doc.justificacion_clasificacion], fontSize: 8.5 });
    }
  }

  for (const s of def.secciones) {
    const visibles = s.campos.filter((c) => esVisible(c, r));
    if (!visibles.length) continue;
    contenido.push(tituloSeccion(s.titulo));

    // Agrupa campos simples consecutivos en una grilla; matrices, fotos y dibujos van aparte.
    let grupo = [];
    const vaciarGrupo = () => {
      const g = grillaCampos(grupo, r);
      if (g) contenido.push(g);
      grupo = [];
    };

    for (const c of visibles) {
      if (c.tipo === 'matriz') {
        vaciarGrupo();
        contenido.push({ text: c.etiqueta, fontSize: 8.5, bold: true, margin: [0, 2, 0, 2], headlineLevel: 2 });
        contenido.push(tablaMatriz(c, r[c.id], r));
        const fotosFilas = filasDe(c, r).flatMap((f) => fotosDe(c.id, f.id).map((ft) => ({ ...ft, leyenda: f.etiqueta })));
        if (fotosFilas.length) contenido.push(grillaFotos(fotosFilas, imagenes));
      } else if (c.tipo === 'foto') {
        vaciarGrupo();
        const lista = fotosDe(c.id);
        contenido.push({ text: c.etiqueta, fontSize: 8.5, bold: true, margin: [0, 2, 0, 2], headlineLevel: 2 });
        contenido.push(lista.length ? grillaFotos(lista, imagenes) : { ...VACIO, fontSize: 9, margin: [0, 0, 0, 6] });
      } else if (c.tipo === 'dibujo') {
        vaciarGrupo();
        const d = fotosDe(c.id)[0];
        const img = d && imagenes.get(d.id)?.dataUrl;
        const firma = c.estilo === 'firma';
        contenido.push({
          unbreakable: true,
          stack: [
            { text: c.etiqueta, fontSize: 8.5, bold: true, margin: [0, 2, 0, 2] },
            img
              ? { image: img, fit: firma ? [200, 70] : [520, 320], margin: [0, 0, 0, 6] }
              : { ...VACIO, fontSize: 9, margin: [0, 0, 0, 6] },
          ],
        });
      } else {
        grupo.push(c);
      }
    }
    vaciarGrupo();
  }

  contenido.push({
    text: `Generado el ${fechaServidor(new Date())} desde EER post terremoto.`,
    fontSize: 7.5, color: GRIS, margin: [0, 14, 0, 0],
  });

  const definicionPdf = {
    pageSize: 'LETTER',
    pageMargins: [36, 46, 36, 46],
    info: { title: `${def.nombreCorto ?? def.nombre} — ${doc.direccion ?? doc.codigo}`, author: doc.usuario_nombre, creator: 'EER post terremoto' },
    defaultStyle: { font: 'Roboto', fontSize: 9.5, lineHeight: 1.1 },
    watermark: doc.estado === 'borrador' ? { text: 'BORRADOR', color: '#c62828', opacity: 0.08, bold: true } : undefined,
    header: () => ({
      columns: [
        { text: def.nombreCorto ?? def.nombre, fontSize: 8, color: GRIS },
        { text: doc.direccion ?? '', fontSize: 8, color: GRIS, alignment: 'right' },
      ],
      margin: [36, 18, 36, 0],
    }),
    footer: (pagina, total) => ({
      columns: [
        { text: def.aviso ?? '', fontSize: 6.5, color: GRIS, width: '*' },
        { text: `Página ${pagina} de ${total}`, fontSize: 7.5, color: GRIS, alignment: 'right', width: 70 },
      ],
      margin: [36, 8, 36, 0],
    }),
    content: contenido.filter(Boolean),
    // Un título nunca queda solo al pie de la página: si empieza muy abajo, pasa a la siguiente.
    pageBreakBefore: (nodo) => {
      const v = nodo.startPosition?.verticalRatio ?? 0;
      if (nodo.headlineLevel === 1) return v > 0.8;
      if (nodo.headlineLevel === 2) return v > 0.86;
      return false;
    },
  };

  return pdfmake.createPdf(definicionPdf).getBuffer();
}

// ---------------------------------------------------------------------------
// Sobre el formulario original + anexo
// ---------------------------------------------------------------------------

async function generarSobreOriginal(pdfOriginal, { def, doc, r, fotos, imagenes }) {
  const { pdf, incluidos, fotosIncluidas, desbordados } = await rellenarFormato(pdfOriginal, {
    definicion: def, respuestas: r, documento: doc, fotos, imagenes,
  });

  const anexo = construirAnexo({ def, doc, r, fotos, imagenes, incluidos, fotosIncluidas, desbordados });
  const bytesAnexo = await pdfmake.createPdf(anexo).getBuffer();
  const pdfAnexo = await PDFDocument.load(bytesAnexo);
  for (const pg of await pdf.copyPages(pdfAnexo, pdfAnexo.getPageIndices())) pdf.addPage(pg);

  pdf.setTitle(`${def.nombreCorto ?? def.nombre} — ${doc.direccion ?? doc.codigo}`);
  pdf.setAuthor(doc.usuario_nombre ?? '');
  pdf.setCreator('EER post terremoto');
  return Buffer.from(await pdf.save());
}

/**
 * Páginas finales: identificación del documento, clasificación sugerida, datos
 * que el formulario original no tiene (o que no cupieron) y todas las fotos.
 */
function construirAnexo({ def, doc, r, fotos, imagenes, incluidos, fotosIncluidas, desbordados }) {
  const sugerida = def.clasificacion ? clasificar(def, r) : null;
  const contenido = [
    { text: `Anexo — ${def.nombreCorto ?? def.nombre}`, fontSize: 14, bold: true },
    { text: 'Datos del registro digital, información sin espacio en el formulario original y fotografías.', fontSize: 8.5, color: GRIS, margin: [0, 2, 0, 8] },
    {
      table: {
        widths: ['*', '*', '*', '*'],
        body: [
          [
            celda('Código', doc.codigo),
            celda('Estado', doc.estado === 'enviado' ? `Enviado ${fechaServidor(new Date(doc.enviado_en))}` : 'BORRADOR'),
            celda('Inspector (usuario)', doc.usuario_nombre),
            celda('Trabajo', doc.trabajo_nombre),
          ],
          [
            celda('Dirección', doc.direccion, { colSpan: 2 }), {},
            celda('Comuna', doc.comuna),
            celda('Ubicación GPS', doc.latitud ? `${doc.latitud}, ${doc.longitud}` : null),
          ],
        ],
      },
      layout: lineasFinas,
    },
  ];

  if (sugerida?.valor) {
    const linea = [{ text: 'Clasificación sugerida por la app: ', bold: true }, sugerida.etiqueta];
    if (sugerida.motivos?.length) linea.push({ text: ` — ${sugerida.motivos.join('; ')}`, color: GRIS });
    contenido.push({ text: linea, fontSize: 8.5, margin: [0, 8, 0, 2] });
  }
  if (doc.justificacion_clasificacion) {
    contenido.push({ text: [{ text: 'Justificación del cambio de clasificación: ', bold: true }, doc.justificacion_clasificacion], fontSize: 8.5 });
  }

  // Campos con respuesta que no tienen lugar en el formulario original
  const extra = [];
  for (const s of def.secciones) {
    for (const c of s.campos) {
      if (!esVisible(c, r) || incluidos.has(c.id) || ['foto', 'dibujo'].includes(c.tipo)) continue;
      if (c.tipo === 'matriz') { if (!vacio(r[c.id])) extra.push(c); continue; }
      if (!vacio(r[c.id])) extra.push(c);
    }
  }
  if (extra.length || desbordados.length) {
    contenido.push(tituloSeccion('Datos adicionales'));
    const simples = extra.filter((c) => c.tipo !== 'matriz');
    const g = grillaCampos(simples, r);
    if (g) contenido.push(g);
    for (const c of extra.filter((x) => x.tipo === 'matriz')) {
      contenido.push({ text: c.etiqueta, fontSize: 8.5, bold: true, margin: [0, 2, 0, 2] });
      contenido.push(tablaMatriz(c, r[c.id], r));
    }
    if (desbordados.length) {
      contenido.push({ text: 'Textos completos (no cupieron en el formulario):', fontSize: 8.5, bold: true, margin: [0, 6, 0, 2] });
      const g2 = grillaCampos(desbordados.map((d) => ({ id: d.campo, etiqueta: d.etiqueta, tipo: 'texto_largo' })), Object.fromEntries(desbordados.map((d) => [d.campo, d.texto])));
      if (g2) contenido.push(g2);
    }
  }

  // Fotografías y dibujos que no se ubicaron en el formulario
  const restantes = fotos.filter((f) => !fotosIncluidas.has(f.id));
  if (restantes.length) {
    contenido.push(tituloSeccion('Fotografías'));
    const todosLosCampos = def.secciones.flatMap((s) => s.campos);
    const leyenda = (f) => {
      const c = todosLosCampos.find((x) => x.id === f.campo);
      if (!c) return f.campo;
      if (f.referencia && c.tipo === 'matriz') {
        const fila = [...(c.filas ?? []), ...Object.values(c.filasSegun?.filas ?? {}).flat()].find((x) => x.id === f.referencia);
        return `${c.etiqueta}: ${fila?.etiqueta ?? f.referencia}`;
      }
      return c.etiqueta;
    };
    contenido.push(grillaFotos(restantes.map((f) => ({ ...f, leyenda: leyenda(f) })), imagenes));
  }

  return {
    pageSize: 'LETTER',
    pageMargins: [36, 46, 36, 46],
    defaultStyle: { font: 'Roboto', fontSize: 9.5, lineHeight: 1.1 },
    watermark: doc.estado === 'borrador' ? { text: 'BORRADOR', color: '#c62828', opacity: 0.08, bold: true } : undefined,
    header: () => ({
      columns: [
        { text: `${def.nombreCorto ?? def.nombre} — Anexo`, fontSize: 8, color: GRIS },
        { text: doc.direccion ?? '', fontSize: 8, color: GRIS, alignment: 'right' },
      ],
      margin: [36, 18, 36, 0],
    }),
    footer: (pagina, total) => ({
      columns: [
        { text: `Generado el ${fechaServidor(new Date())} desde EER post terremoto.`, fontSize: 7, color: GRIS },
        { text: `Anexo ${pagina} de ${total}`, fontSize: 7.5, color: GRIS, alignment: 'right', width: 70 },
      ],
      margin: [36, 8, 36, 0],
    }),
    content: contenido,
    pageBreakBefore: (nodo) => {
      const v = nodo.startPosition?.verticalRatio ?? 0;
      return nodo.headlineLevel === 1 ? v > 0.8 : false;
    },
  };
}
