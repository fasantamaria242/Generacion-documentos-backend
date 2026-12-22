import { buscarCampo } from './estructura.js';
import { filasDe } from './validador.js';

/**
 * Ayudas reutilizables para escribir la función `clasificar` de una planilla.
 */

/** Filas respondidas de una matriz, con su etiqueta: [{ id, etiqueta, valor, ...extras }]. */
export function filasConValor(definicion, respuestas, idMatriz) {
  const c = buscarCampo(definicion, idMatriz);
  if (!c) return [];
  const m = respuestas[idMatriz] ?? {};
  return filasDe(c, respuestas)
    .filter((f) => m[f.id]?.valor !== undefined)
    .map((f) => ({ ...f, ...m[f.id] }));
}

/** "Columnas (severo localizado)" */
export const describirFila = (f) => `${f.etiqueta} (${f.valor}${f.extension ? ' ' + f.extension : ''})`;

/**
 * Criterio ATC-20: Severo en una condición global → insegura; Severo localizado
 * o Moderado en una condición global → uso restringido; si no, inspeccionada.
 */
export function criterioAtc20(filas, idsGlobales) {
  const insegura = filas.filter((f) => f.valor === 'severo' && idsGlobales.includes(f.id));
  if (insegura.length) return { valor: 'insegura', motivos: insegura.map((f) => `Severo: ${f.etiqueta}`) };
  const restringido = filas.filter((f) => f.valor === 'severo' || (f.valor === 'moderado' && idsGlobales.includes(f.id)));
  if (restringido.length) {
    return { valor: 'uso_restringido', motivos: restringido.map((f) => `${f.valor === 'severo' ? 'Severo' : 'Moderado'}: ${f.etiqueta}`) };
  }
  return { valor: 'inspeccionada', motivos: [] };
}

/** Devuelve el nivel más alto alcanzado en una escala ordenada, con sus motivos. */
export function escala(orden) {
  let nivel = -1;
  const motivos = [];
  return {
    subir(valor, motivo) {
      nivel = Math.max(nivel, orden.indexOf(valor));
      if (motivo) motivos.push(motivo);
    },
    resultado: () => ({ valor: nivel < 0 ? null : orden[nivel], motivos }),
  };
}
