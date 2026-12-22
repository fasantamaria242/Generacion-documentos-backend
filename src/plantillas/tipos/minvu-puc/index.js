import { definirTipo } from '../../tipo.js';
import definicion from './definicion.js';
import clasificar from './clasificar.js';
import formato from './formato.js';

export default definirTipo({
  definicion,
  clasificar,
  pdf: { original: new URL('./original.pdf', import.meta.url), formato },
});
