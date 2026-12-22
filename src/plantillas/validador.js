import { recorrerCampos } from './estructura.js';

/**
 * Valida las respuestas de un documento contra su plantilla.
 *
 *  - Siempre: tipos, opciones válidas, rangos y campos desconocidos.
 *  - Con `completo: true` (al enviar): campos requeridos visibles, filas de
 *    matrices, extras requeridos y fotos obligatorias.
 *
 * `fotos` es la lista de fotos ya subidas del documento ({ campo, referencia }).
 * Devuelve una lista de errores { campo, mensaje } (vacía si todo está bien).
 */
export function validarRespuestas(definicion, respuestas, { completo = false, fotos = [] } = {}) {
  const errores = [];
  const err = (campo, mensaje) => errores.push({ campo, mensaje });
  const conocidos = new Set();

  for (const { campo: c } of recorrerCampos(definicion)) {
    conocidos.add(c.id);
    const visible = esVisible(c, respuestas);
    const v = respuestas[c.id];

    if (!visible) continue; // los ocultos se ignoran (el cliente puede dejarlos con valores viejos)

    if (c.tipo === 'foto' || c.tipo === 'dibujo') {
      if (v !== undefined) err(c.id, 'Las fotos y dibujos se suben aparte, no en las respuestas');
      if (completo) {
        const n = fotos.filter((f) => f.campo === c.id && !f.referencia).length;
        const min = c.tipo === 'foto' ? (c.min ?? (c.requerido ? 1 : 0)) : c.requerido ? 1 : 0;
        if (n < min) err(c.id, min === 1 ? `Falta: ${c.etiqueta}` : `Se requieren al menos ${min} fotos: ${c.etiqueta}`);
        if (c.max && n > c.max) err(c.id, `Máximo ${c.max} fotos: ${c.etiqueta}`);
      }
      continue;
    }

    if (vacio(v)) {
      if (completo && c.requerido) err(c.id, `Falta: ${c.etiqueta}`);
      continue;
    }

    switch (c.tipo) {
      case 'texto':
      case 'texto_largo': {
        const max = c.tipo === 'texto' ? 255 : 5000;
        if (typeof v !== 'string') err(c.id, 'Debe ser texto');
        else if (v.length > max) err(c.id, `Máximo ${max} caracteres`);
        else if (c.formato === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) err(c.id, 'Correo inválido');
        else if (c.formato === 'rut' && !rutValido(v)) err(c.id, 'RUT inválido');
        break;
      }
      case 'numero':
      case 'entero':
        if (typeof v !== 'number' || !Number.isFinite(v)) err(c.id, 'Debe ser un número');
        else if (c.tipo === 'entero' && !Number.isInteger(v)) err(c.id, 'Debe ser un número entero');
        else if (c.min !== undefined && v < c.min) err(c.id, `Mínimo ${c.min}`);
        else if (c.max !== undefined && v > c.max) err(c.id, `Máximo ${c.max}`);
        break;
      case 'fecha':
        if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) err(c.id, 'Fecha inválida (AAAA-MM-DD)');
        break;
      case 'fecha_hora':
        if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) || Number.isNaN(Date.parse(v))) err(c.id, 'Fecha y hora inválidas');
        break;
      case 'si_no':
        if (v !== 'si' && v !== 'no') err(c.id, "Debe ser 'si' o 'no'");
        break;
      case 'seleccion':
        if (!c.opciones.some((o) => o.valor === v)) err(c.id, 'Opción no válida');
        break;
      case 'multiple':
        if (!Array.isArray(v)) err(c.id, 'Debe ser una lista');
        else if (v.some((x) => !c.opciones.some((o) => o.valor === x))) err(c.id, 'Opción no válida');
        else if (new Set(v).size !== v.length) err(c.id, 'Opciones repetidas');
        break;
      case 'matriz':
        validarMatriz(c, v, respuestas, { completo, fotos, err });
        break;
      default:
        err(c.id, `Tipo de campo desconocido: ${c.tipo}`);
    }
  }

  for (const k of Object.keys(respuestas)) {
    if (!conocidos.has(k)) err(k, 'Campo inexistente en la plantilla');
  }

  // Matrices requeridas que no vinieron en absoluto
  if (completo) {
    for (const { campo: c } of recorrerCampos(definicion)) {
      if (c.tipo === 'matriz' && c.requerido && esVisible(c, respuestas) && vacio(respuestas[c.id]) && filasDe(c, respuestas).length) {
        if (!errores.some((e) => e.campo === c.id)) err(c.id, `Falta: ${c.etiqueta}`);
      }
    }
  }
  return errores;
}

function validarMatriz(c, v, respuestas, { completo, fotos, err }) {
  if (typeof v !== 'object' || Array.isArray(v)) return err(c.id, 'Formato de matriz inválido');
  const lista = filasDe(c, respuestas);
  const ids = new Set(lista.map((f) => f.id));

  for (const idFila of Object.keys(v)) {
    if (!ids.has(idFila)) err(`${c.id}.${idFila}`, 'Fila inexistente para esta planilla');
  }

  for (const fila of lista) {
    const r = v[fila.id];
    const ruta = `${c.id}.${fila.id}`;

    if (c.modo === 'numeros') {
      if (r === undefined) continue;
      if (typeof r !== 'object') { err(ruta, 'Formato inválido'); continue; }
      for (const [col, n] of Object.entries(r)) {
        if (!c.columnas.some((o) => o.valor === col)) err(`${ruta}.${col}`, 'Columna inexistente');
        else if (n !== null && (typeof n !== 'number' || n < (c.min ?? -Infinity) || n > (c.max ?? Infinity))) {
          err(`${ruta}.${col}`, `Debe ser un número entre ${c.min} y ${c.max}`);
        }
      }
      continue;
    }

    if (r === undefined || r === null || r.valor === undefined) {
      if (completo && c.requerido) err(ruta, `Falta: ${fila.etiqueta}`);
      continue;
    }
    if (!c.columnas.some((o) => o.valor === r.valor)) { err(ruta, 'Opción no válida'); continue; }

    for (const ex of c.extras ?? []) {
      const aplica = !ex.siValorEn || ex.siValorEn.includes(r.valor);
      const val = r[ex.id];
      if (!aplica) continue;
      if (vacio(val)) {
        if (completo && ex.requerido) err(`${ruta}.${ex.id}`, `${fila.etiqueta}: falta ${ex.etiqueta.toLowerCase()}`);
        continue;
      }
      if (ex.tipo === 'seleccion' && !ex.opciones.some((o) => o.valor === val)) err(`${ruta}.${ex.id}`, 'Opción no válida');
      if (ex.tipo === 'texto' && (typeof val !== 'string' || val.length > 255)) err(`${ruta}.${ex.id}`, 'Texto inválido');
      if (ex.tipo === 'entero' && (!Number.isInteger(val) || val < (ex.min ?? -Infinity) || val > (ex.max ?? Infinity))) {
        err(`${ruta}.${ex.id}`, 'Número inválido');
      }
    }

    if (completo && c.fotoSi?.includes(r.valor) && !c.fotoOpcional) {
      if (!fotos.some((f) => f.campo === c.id && f.referencia === fila.id)) {
        err(ruta, `${fila.etiqueta}: requiere foto`);
      }
    }
  }
}

/** Filas efectivas de una matriz (pueden depender de otro campo, p. ej. el sistema estructural). */
export function filasDe(c, respuestas) {
  if (c.filasSegun) return c.filasSegun.filas[respuestas[c.filasSegun.campo]] ?? [];
  return c.filas ?? [];
}

export function esVisible(c, respuestas) {
  const cond = c.visibleSi;
  if (!cond) return true;
  const v = respuestas[cond.campo];
  if ('valor' in cond) return v === cond.valor;
  if ('en' in cond) return cond.en.includes(v);
  if ('contiene' in cond) return Array.isArray(v) && v.includes(cond.contiene);
  return true;
}

function vacio(v) {
  return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0) ||
    (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
}

/** RUT chileno con dígito verificador (acepta 12.345.678-5 o 12345678-5). */
export function rutValido(rut) {
  const limpio = String(rut).replace(/[.\s]/g, '').toUpperCase();
  const m = /^(\d{1,8})-?([\dK])$/.exec(limpio);
  if (!m) return false;
  let suma = 0;
  let mult = 2;
  for (let i = m[1].length - 1; i >= 0; i--) {
    suma += Number(m[1][i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const dv = 11 - (suma % 11);
  const esperado = dv === 11 ? '0' : dv === 10 ? 'K' : String(dv);
  return esperado === m[2];
}
