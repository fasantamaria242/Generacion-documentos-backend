import fs from 'node:fs/promises';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { buscarCampo } from '../plantillas/index.js';
import { esVisible } from '../plantillas/validador.js';
import { valorTexto, etiquetaDe, vacio } from './pdf-utiles.js';

/**
 * Rellena el PDF ORIGINAL de una planilla (pdf.original de su carpeta en plantillas/tipos) con las respuestas del documento:
 * texto sobre las líneas, X en casillas y óvalos, fotos y dibujos en sus recuadros.
 * Se usa tinta azul oscura para distinguir lo escrito de lo impreso.
 *
 * Devuelve el PDF y qué quedó fuera (para el anexo).
 */

const TINTA = rgb(0.05, 0.2, 0.55);
const TAMANO_MINIMO = 5;

export async function rellenarFormato({ original, formato }, { definicion, respuestas: r, documento, fotos, imagenes }) {
  const pdf = await PDFDocument.load(await fs.readFile(original));
  const fuente = await pdf.embedFont(StandardFonts.Helvetica);
  const paginas = pdf.getPages();
  const incluidos = new Set();
  const fotosIncluidas = new Set();
  const desbordados = []; // { campo, etiqueta, texto }
  const cacheImg = new Map();

  // ---- Texto ----
  const caracteres = new Map();
  const limpiar = (s) =>
    [...String(s).replace(/\s+/g, ' ')]
      .map((ch) => {
        if (!caracteres.has(ch)) {
          try { fuente.encodeText(ch); caracteres.set(ch, ch); } catch { caracteres.set(ch, REEMPLAZOS[ch] ?? '?'); }
        }
        return caracteres.get(ch);
      })
      .join('');
  const ancho = (t, size) => fuente.widthOfTextAtSize(t, size);
  const Y = (pg, top) => pg.getHeight() - top;

  /** Escribe en una línea; achica la letra si no cabe y, si aun así no cabe, corta y lo manda al anexo. */
  function escribir(el, texto, { p, x, base, w, size, alinear }) {
    const pg = paginas[p];
    let t = limpiar(texto);
    let s = size ?? el.size ?? formato.size;
    while (w && ancho(t, s) > w && s > TAMANO_MINIMO) s -= 0.25;
    if (w && ancho(t, s) > w) {
      while (t.length > 1 && ancho(`${t}…`, s) > w) t = t.slice(0, -1);
      t = `${t}…`;
      marcarDesborde(el, texto);
    }
    const dx = alinear === 'centro' && w ? (w - ancho(t, s)) / 2 : 0;
    if (el.fondo) {
      // Fondo blanco bajo el texto, para que se lea sobre cuadrículas.
      pg.drawRectangle({ x: x + dx - 1, y: Y(pg, base) - s * 0.28, width: ancho(t, s) + 2, height: s * 1.18, color: rgb(1, 1, 1) });
    }
    pg.drawText(t, { x: x + dx, y: Y(pg, base), size: s, font: fuente, color: TINTA });
  }

  /** Reparte un texto en renglones de distinto largo. */
  function repartir(texto, renglones, size) {
    const palabras = limpiar(texto).split(' ');
    const salida = renglones.map(() => '');
    let i = 0;
    for (const pal of palabras) {
      while (i < renglones.length) {
        const prueba = salida[i] ? `${salida[i]} ${pal}` : pal;
        if (ancho(prueba, size) <= renglones[i]) { salida[i] = prueba; break; }
        if (!salida[i]) { salida[i] = pal; break; } // palabra más larga que el renglón: se acepta y se recorta
        i++;
      }
      if (i >= renglones.length) return { salida, sobra: true };
    }
    return { salida, sobra: false };
  }

  function marcarDesborde(el, texto) {
    if (!el.campo || desbordados.some((d) => d.campo === el.campo)) return;
    desbordados.push({ campo: el.campo, etiqueta: buscarCampo(definicion, el.campo)?.etiqueta ?? el.campo, texto });
  }

  // ---- Marcas ----
  function cruz(pg, cx, cy, mx, my) {
    const opc = { thickness: 1.2, color: TINTA };
    pg.drawLine({ start: { x: cx - mx, y: Y(pg, cy - my) }, end: { x: cx + mx, y: Y(pg, cy + my) }, ...opc });
    pg.drawLine({ start: { x: cx - mx, y: Y(pg, cy + my) }, end: { x: cx + mx, y: Y(pg, cy - my) }, ...opc });
  }
  const marcaCaja = (p, x, y, s = 10) => cruz(paginas[p], x + s / 2, y + s / 2, s / 2 - 1.8, s / 2 - 1.8);
  const marcaOvalo = (p, x, y, w = 15.2, h = 8.6) => cruz(paginas[p], x + w / 2, y + h / 2, 3.2, 2.6);

  const coincide = (v, valor) => (Array.isArray(v) ? v.includes(valor) : v === valor);

  // ---- Imágenes ----
  async function imagen(foto) {
    if (cacheImg.has(foto.id)) return cacheImg.get(foto.id);
    const datos = imagenes.get(foto.id);
    let img = null;
    if (datos) img = datos.mime === 'image/png' ? await pdf.embedPng(datos.buffer) : await pdf.embedJpg(datos.buffer);
    cacheImg.set(foto.id, img);
    return img;
  }

  // ---- Recorrido de los elementos ----
  for (const el of formato.elementos) {
    const campo = el.campo ? buscarCampo(definicion, el.campo) : null;
    if (campo && !esVisible(campo, r)) continue;
    if (el.campo && el.t !== 'imagen') incluidos.add(el.campo);

    const textoDe = () => {
      if (el.valor) return el.valor(r, { documento });
      if (!campo) return null;
      const t = valorTexto(campo, r[el.campo]);
      return t && el.mayus ? t.toLocaleUpperCase('es-CL') : t;
    };

    switch (el.t) {
      case 'texto': {
        if (el.si && !el.si(r)) break;
        const t = textoDe();
        if (!vacio(t)) escribir(el, t, { ...el, base: el.baseSegun ? el.baseSegun(r) : el.base });
        break;
      }
      case 'lineas': {
        const t = textoDe();
        if (vacio(t)) break;
        const s = el.size ?? formato.size;
        const { salida, sobra } = repartir(t, el.lineas.map(([x0, , x1]) => x1 - x0), s);
        salida.forEach((linea, i) => {
          if (!linea) return;
          const [x0, base, x1] = el.lineas[i];
          escribir({ ...el, campo: null }, linea, { p: el.p, x: x0, base, w: x1 - x0, size: s });
        });
        if (sobra) marcarDesborde(el, t);
        break;
      }
      case 'parrafo': {
        const t = textoDe();
        if (vacio(t)) break;
        const s = el.size ?? formato.size;
        const inter = el.interlineado ?? s * 1.3;
        const renglones = el.cajas.flatMap((c) => Array.from({ length: Math.floor(c.h / inter) }, (_, i) => ({ ...c, base: c.y + s + i * inter })));
        const { salida, sobra } = repartir(t, renglones.map((c) => c.w), s);
        salida.forEach((linea, i) => {
          if (linea) escribir({ ...el, campo: null, fondo: el.fondo }, linea, { p: renglones[i].p, x: renglones[i].x, base: renglones[i].base, w: renglones[i].w, size: s });
        });
        if (sobra) marcarDesborde(el, t);
        break;
      }
      case 'marca':
        if (el.si ? el.si(r) : coincide(r[el.campo], el.valor)) marcaCaja(el.p, el.x, el.y, el.s);
        break;
      case 'ovalo':
        if (el.si ? el.si(r) : coincide(r[el.campo], el.valor)) marcaOvalo(el.p, el.x, el.y);
        break;
      case 'matriz': {
        const m = r[el.campo] ?? {};
        for (const [fila, y] of Object.entries(el.filas)) {
          const resp = m[fila];
          const x = el.columnas[resp?.valor];
          if (x !== undefined) marcaCaja(el.p, x, y, el.s);
          for (const [extra, conf] of Object.entries(el.extras ?? {})) {
            if (!vacio(resp?.[extra]) && conf.filas[fila]) {
              escribir(el, String(resp[extra]), { p: el.p, x: conf.x0, base: conf.filas[fila], w: conf.x1 - conf.x0, size: conf.size });
            }
          }
        }
        break;
      }
      case 'celdas': {
        const m = r[el.campo] ?? {};
        for (const [fila, [cx, top]] of Object.entries(el.celdas)) {
          const resp = m[fila];
          if (!resp) continue;
          if (el.columnasSiNo) {
            const col = el.columnasSiNo[resp.valor];
            if (col) escribir(el, 'X', { p: el.p, x: col - 6, w: 12, base: top + el.dy, alinear: 'centro' });
            if (!vacio(resp.porcentaje)) escribir(el, `${resp.porcentaje}`, { p: el.p, x: el.columnasSiNo.porcentaje - 10, w: 20, base: top + el.dy, alinear: 'centro' });
            continue;
          }
          const t = el.texto ? el.texto(resp) : etiquetaDe(campo?.columnas, resp.valor);
          if (!vacio(t)) escribir(el, t, { p: el.p, x: cx - 12, w: 24, base: top + (el.dy ?? 8), alinear: 'centro', size: el.size });
        }
        break;
      }
      case 'numeros': {
        const m = r[el.campo] ?? {};
        for (const [fila, base] of Object.entries(el.filas)) {
          for (const [col, cx] of Object.entries(el.columnas)) {
            const n = m[fila]?.[col];
            if (n !== undefined && n !== null) escribir(el, String(n), { p: el.p, x: cx - 10, w: 20, base, alinear: 'centro', size: el.size });
          }
        }
        break;
      }
      case 'imagen': {
        const foto = fotos.find((f) => f.campo === el.campo && !f.referencia);
        const img = foto && (await imagen(foto));
        if (!img) break;
        const pg = paginas[el.p];
        const escala = Math.min(el.w / img.width, el.h / img.height);
        const w = img.width * escala;
        const h = img.height * escala;
        pg.drawImage(img, { x: el.x + (el.w - w) / 2, y: Y(pg, el.y + (el.h + h) / 2), width: w, height: h });
        fotosIncluidas.add(foto.id);
        break;
      }
      default:
        throw new Error(`Tipo de elemento desconocido en el formato: ${el.t}`);
    }
  }

  if (documento.estado === 'borrador') {
    for (const pg of paginas) {
      const s = pg.getWidth() / 7;
      pg.drawText('BORRADOR', {
        x: pg.getWidth() * 0.18, y: pg.getHeight() * 0.3, size: s, font: fuente,
        color: rgb(0.78, 0.16, 0.16), opacity: 0.12, rotate: degrees(45),
      });
    }
  }

  return { pdf, incluidos, fotosIncluidas, desbordados };
}

// Caracteres que la fuente estándar no tiene.
const REEMPLAZOS = { '≥': '>=', '≤': '<=', '→': '->', '✓': 'v', '⁰': '0', '\u2009': ' ' };
