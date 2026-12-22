import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buscarCampo, revisarDefinicion } from './estructura.js';

/**
 * Contrato de un tipo de planilla. Cada carpeta de `tipos/` exporta por defecto:
 *
 *   export default definirTipo({
 *     definicion,                       // obligatorio: secciones y campos (se guarda en la base)
 *     clasificar(definicion, r) {...},  // opcional: clasificación sugerida → { valor, motivos }
 *     pdf: {                            // opcional: PDF sobre el formulario original
 *       original: new URL('./original.pdf', import.meta.url),
 *       formato,                        // posiciones de cada respuesta (ver pdf/ayudas.js)
 *     },
 *   });
 *
 * Revisa el contrato al cargar, para que un error en una planilla nueva se vea
 * al arrancar el servidor y no cuando alguien la usa.
 */
export function definirTipo({ definicion, clasificar, pdf, ...resto }) {
  const sobrantes = Object.keys(resto);
  const problemas = [];
  if (sobrantes.length) problemas.push(`propiedades desconocidas: ${sobrantes.join(', ')}`);
  problemas.push(...revisarDefinicion(definicion));
  if (clasificar !== undefined && typeof clasificar !== 'function') problemas.push('"clasificar" debe ser una función');
  if (clasificar && !definicion?.clasificacion?.campoFinal) {
    problemas.push('tiene "clasificar" pero la definición no indica clasificacion.campoFinal');
  }
  if (pdf) problemas.push(...revisarPdf(definicion, pdf));

  if (problemas.length) {
    throw new Error(`Tipo de planilla ${definicion?.codigo ?? '(sin código)'} mal definido:\n  - ${problemas.join('\n  - ')}`);
  }
  return Object.freeze({ codigo: definicion.codigo, definicion, clasificar: clasificar ?? null, pdf: pdf ?? null });
}

function revisarPdf(definicion, { original, formato, ...resto }) {
  const problemas = [];
  if (Object.keys(resto).length) problemas.push(`pdf: propiedades desconocidas: ${Object.keys(resto).join(', ')}`);
  if (!(original instanceof URL)) {
    problemas.push('pdf.original debe ser new URL("./archivo.pdf", import.meta.url)');
  } else if (!fs.existsSync(fileURLToPath(original))) {
    problemas.push(`pdf.original no existe: ${fileURLToPath(original)}`);
  }
  if (!Array.isArray(formato?.elementos)) {
    problemas.push('pdf.formato.elementos debe ser una lista');
    return problemas;
  }
  for (const el of formato.elementos) {
    if (el.campo && !buscarCampo(definicion, el.campo)) problemas.push(`pdf.formato: campo inexistente "${el.campo}"`);
    if (typeof el.p !== 'number' && el.t !== 'parrafo') problemas.push(`pdf.formato: elemento sin página (p) para "${el.campo}"`);
  }
  return problemas;
}
