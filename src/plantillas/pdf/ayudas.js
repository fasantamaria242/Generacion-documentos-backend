import { partesFechaHora } from '../../services/pdf-utiles.js';

/**
 * Ayudas para describir dónde va cada respuesta sobre el PDF original.
 *
 * Coordenadas en puntos (1/72"), con origen ARRIBA a la izquierda (como se ven
 * en pantalla). `base` es la línea sobre la que se apoya el texto; en las
 * casillas y óvalos, (x, y) es su esquina superior izquierda.
 *
 * Tipos de elemento:
 *   texto   { campo | valor(r), p, x, base, w, size?, mayus?, alinear? }
 *   lineas  { campo | valor(r), p, lineas: [[x0, base, x1], ...], size? }      texto que sigue en varios renglones
 *   parrafo { campo, cajas: [{ p, x, y, w, h }], size?, interlineado? }        cuadro grande de texto
 *   marca   { campo, valor | si(r), p, x, y, s? }                               X en una casilla cuadrada
 *   ovalo   { campo, valor | si(r), p, x, y }                                   X en un óvalo
 *   matriz  { campo, p, columnas: {valor: x}, filas: {fila: y}, s?, forma?, extras? }
 *   celdas  { campo, p, celdas: {fila: [cx, top]}, texto?(respuestaFila), dy?, size? }
 *   numeros { campo, p, columnas: {col: cx}, filas: {fila: base}, size? }
 *   imagen  { campo, p, x, y, w, h }                                            foto o dibujo
 */

export const marcas = (campo, p, pares, extra = {}) =>
  Object.entries(pares).map(([valor, [x, y]]) => ({ t: 'marca', campo, valor, p, x, y, ...extra }));

export const ovalos = (campo, p, pares) =>
  Object.entries(pares).map(([valor, [x, y]]) => ({ t: 'ovalo', campo, valor, p, x, y }));

/** Número de la opción elegida (1, 2, 3...), como piden los formularios con códigos. */
export const codigo = (opciones) => (v) => {
  const i = opciones.indexOf(v);
  return i >= 0 ? String(i + 1) : '';
};

/** Hora en formato de 12 horas y AM/PM (formularios ATC-20). */
export function hora12(v) {
  const p = partesFechaHora(v);
  if (!p?.hora) return null;
  const h = Number(p.hora);
  return { texto: `${p.dia}-${p.mes}-${p.anio}  ${String(h % 12 || 12).padStart(2, '0')}:${p.minuto}`, pm: h >= 12 };
}

/** Pies² con los m² entre paréntesis (el formulario ATC-20 pide square feet). */
export const piesCuadrados = (m2) =>
  typeof m2 === 'number' ? `${Math.round(m2 * 10.7639).toLocaleString('es-CL')} ft2 (${m2} m2)` : null;
