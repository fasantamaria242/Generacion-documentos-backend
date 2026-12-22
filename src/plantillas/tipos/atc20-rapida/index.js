import { definirTipo } from '../../tipo.js';
import { filasConValor, criterioAtc20 } from '../../reglas.js';
import { atc20Rapida as definicion } from '../_comun/atc20.definiciones.js';
import { atc20Rapida as formato } from '../_comun/atc20.formatos.js';

export default definirTipo({
  definicion,
  // Severo en colapso o inclinación → insegura; severo en otra condición → uso restringido.
  clasificar(def, r) {
    const filas = filasConValor(def, r, 'condiciones');
    if (!filas.length) return { valor: null, motivos: [] };
    return criterioAtc20(filas, ['colapso', 'inclinacion']);
  },
  pdf: { original: new URL('./original.pdf', import.meta.url), formato },
});
