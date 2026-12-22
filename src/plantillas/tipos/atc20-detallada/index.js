import { definirTipo } from '../../tipo.js';
import { filasConValor, criterioAtc20 } from '../../reglas.js';
import { atc20Detallada as definicion } from '../_comun/atc20.definiciones.js';
import { atc20Detallada as formato } from '../_comun/atc20.formatos.js';

export default definirTipo({
  definicion,
  // Peligros generales (colapso, inclinación) cuentan como globales; el resto, como localizados.
  clasificar(def, r) {
    const generales = filasConValor(def, r, 'peligros_generales').map((f) => ({ ...f, id: `g_${f.id}` }));
    const otras = ['peligros_estructurales', 'peligros_no_estructurales', 'peligros_geotecnicos'].flatMap((m) => filasConValor(def, r, m));
    if (!generales.length && !otras.length) return { valor: null, motivos: [] };
    return criterioAtc20([...generales, ...otras], ['g_colapso', 'g_inclinacion']);
  },
  pdf: { original: new URL('./original.pdf', import.meta.url), formato },
});
