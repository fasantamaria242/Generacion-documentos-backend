import { filasConValor, describirFila } from '../../reglas.js';

/**
 * EER propia — reglas del documento de diseño v0.1 (criterio ATC-20):
 *   ROJO:     algún criterio de detención en Sí; E Severo generalizado; G Severo generalizado.
 *   AMARILLO: E Severo localizado; E Moderado generalizado; F Severo; G Moderado o Severo localizado.
 *   VERDE:    el resto (incluye E Moderado localizado).
 */
export default function clasificar(def, r) {
  const rojo = [];
  const amarillo = [];
  for (const f of filasConValor(def, r, 'criterios_detencion')) if (f.valor === 'si') rojo.push(`D: ${f.etiqueta}`);
  for (const f of filasConValor(def, r, 'elementos_estructurales')) {
    const gen = f.extension === 'generalizado';
    if (f.valor === 'severo' && gen) rojo.push(`E: ${describirFila(f)}`);
    else if (f.valor === 'severo' || (f.valor === 'moderado' && gen)) amarillo.push(`E: ${describirFila(f)}`);
  }
  for (const f of filasConValor(def, r, 'elementos_no_estructurales')) {
    if (f.valor === 'severo') amarillo.push(`F: ${describirFila(f)}`);
  }
  for (const f of filasConValor(def, r, 'suelo_entorno')) {
    if (f.valor === 'severo' && f.extension === 'generalizado') rojo.push(`G: ${describirFila(f)}`);
    else if (f.valor === 'severo' || f.valor === 'moderado') amarillo.push(`G: ${describirFila(f)}`);
  }
  if (!r.criterios_detencion && !r.elementos_estructurales) return { valor: null, motivos: [] };
  if (rojo.length) return { valor: 'rojo', motivos: rojo };
  if (amarillo.length) return { valor: 'amarillo', motivos: amarillo };
  return { valor: 'verde', motivos: [] };
}
