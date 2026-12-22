import { filasConValor } from '../../reglas.js';

/**
 * Clasificación sugerida (opcional). Recibe la definición y las respuestas y
 * devuelve { valor, motivos }, donde valor es una opción del campo final.
 * Ayudas disponibles en ../../reglas.js (filasConValor, escala, criterioAtc20...).
 */
export default function clasificar(def, r) {
  const severos = filasConValor(def, r, 'elementos').filter((f) => f.valor === 'severo');
  if (severos.length >= 2) return { valor: 'inhabitable', motivos: severos.map((f) => `Severo: ${f.etiqueta}`) };
  if (severos.length === 1) return { valor: 'restringido', motivos: [`Severo: ${severos[0].etiqueta}`] };
  return { valor: 'habitable', motivos: [] };
}
