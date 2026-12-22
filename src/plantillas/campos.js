/**
 * Constructores de campos para definir plantillas de forma compacta.
 *
 * Tipos de campo:
 *   texto, texto_largo, numero, entero, fecha, fecha_hora,
 *   seleccion (una opción), multiple (varias), si_no,
 *   matriz (filas × columnas: una opción por fila, o números por celda),
 *   foto (galería o cámara), dibujo (croquis o firma en pantalla).
 *
 * Las respuestas se guardan planas: { [idCampo]: valor }.
 * Una matriz guarda { [idFila]: { valor, ...extras } } o, en modo números,
 * { [idFila]: { [idColumna]: número } }.
 * Fotos y dibujos se guardan en la tabla `fotos` (campo + referencia).
 */

/** Convierte un texto en un identificador: "Hormigón Armado" → "hormigon_armado". */
export function slug(s) {
  return String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/** Acepta ['Uno', 'Dos'] o [{ valor, etiqueta, color }]. */
export const op = (lista) =>
  lista.map((x) => (typeof x === 'string' ? { valor: slug(x), etiqueta: x } : x));

/** Filas de una matriz: ['Columnas', ['vigas', 'Vigas de acero']]. */
export const filas = (lista) =>
  lista.map((x) =>
    typeof x === 'string' ? { id: slug(x), etiqueta: x } : Array.isArray(x) ? { id: x[0], etiqueta: x[1] } : x,
  );

const campo = (tipo) => (id, etiqueta, extra = {}) => ({ id, etiqueta, tipo, ...extra });

export const texto = campo('texto');
export const textoLargo = campo('texto_largo');
export const numero = campo('numero');
export const entero = campo('entero');
export const fecha = campo('fecha');
export const fechaHora = campo('fecha_hora');
export const siNo = campo('si_no');
export const dibujo = campo('dibujo');

export const seleccion = (id, etiqueta, opciones, extra = {}) => ({
  id, etiqueta, tipo: 'seleccion', opciones: op(opciones), ...extra,
});

export const multiple = (id, etiqueta, opciones, extra = {}) => ({
  id, etiqueta, tipo: 'multiple', opciones: op(opciones), ...extra,
});

/** Foto: min/max cantidad. `requerido` equivale a min 1. */
export const foto = (id, etiqueta, extra = {}) => ({ id, etiqueta, tipo: 'foto', min: 0, max: 10, ...extra });

/**
 * Matriz (p. ej. ítems × nivel de daño).
 *   columnas: opciones de cada fila
 *   extras:   campos adicionales por fila; con `siValorEn` solo se piden para esos valores
 *   fotoSi:   valores que obligan a adjuntar foto de esa fila
 *   modo:     'opcion' (por defecto) o 'numeros' (un número por celda, p. ej. % de elementos)
 */
export const matriz = (id, etiqueta, listaFilas, columnas, extra = {}) => ({
  id, etiqueta, tipo: 'matriz', filas: filas(listaFilas), columnas: op(columnas), ...extra,
});

export const seccion = (id, titulo, campos, extra = {}) => ({ id, titulo, campos, ...extra });

/** Opciones Sí / No reutilizables. */
export const SI_NO = op([
  { valor: 'si', etiqueta: 'Sí' },
  { valor: 'no', etiqueta: 'No' },
]);
