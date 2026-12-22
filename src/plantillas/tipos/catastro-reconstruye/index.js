import { definirTipo } from '../../tipo.js';
import definicion from './definicion.js';
import clasificar from './clasificar.js';

// Sin PDF original (el manual es una guía gráfica): usa el formato genérico.
export default definirTipo({ definicion, clasificar });
