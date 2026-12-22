import { escala } from '../../reglas.js';

/** Manual Reconstruye — patrones por material + espesor de grieta → leve / grave / muy grave. */
const TABLA = {
  albanileria: { leve: ['p2a', 'p2b', 'p3', 'p4'], grave: ['p5', 'p6', 'p7'], muy_grave: ['p8', 'p9', 'p10'] },
  madera: { leve: ['p2a', 'p2b', 'p3', 'p4'], grave: ['p5', 'p6'], muy_grave: ['p8', 'p9', 'p10'] },
  tierra_adobe_quincha: { leve: ['p1', 'p2a', 'p2b', 'p3', 'p4'], grave: ['p5', 'p6', 'p7'], muy_grave: ['p8', 'p9', 'p10'] },
};

export default function clasificar(_def, r) {
  const tabla = TABLA[r.material];
  if (!tabla) return { valor: null, motivos: [] };
  const e = escala(['sin_dano', 'leve', 'grave', 'muy_grave']);
  e.subir('sin_dano');

  for (const p of r.patrones ?? []) {
    const nivel = ['muy_grave', 'grave', 'leve'].find((n) => tabla[n].includes(p));
    if (nivel) e.subir(nivel, `Patrón ${p.slice(1)} → ${nivel.replace('_', ' ')}`);
  }
  const mm = r.espesor_grieta_mm;
  const soloEstuco = (r.elemento_grieta ?? []).length === 1 && r.elemento_grieta[0] === 'solo_estuco_o_pintura';
  if (typeof mm === 'number' && !soloEstuco) {
    if (mm > 0.6) e.subir('muy_grave', `Grieta de ${mm} mm (> 0,6)`);
    else if (mm >= 0.3) e.subir('grave', `Grieta de ${mm} mm (0,3–0,6)`);
    else if (mm > 0) e.subir('leve', `Fisura de ${mm} mm (< 0,3)`);
  }
  const de = r.dano_elementos ?? [];
  if (de.includes('pilar_fierros')) e.subir('muy_grave', 'Pilar con fierros a la vista');
  if (de.includes('pilar_pandeo') || de.includes('losa_diagonales') || de.includes('muro_diagonales')) e.subir('grave', 'Daño grave en elemento estructural');
  if (de.includes('muro_bigotes')) e.subir('leve', 'Bigotes en muro');
  if (typeof r.desaplome_cm === 'number' && r.desaplome_cm >= 5) e.subir('muy_grave', `Desaplome de ${r.desaplome_cm} cm (≥ 5)`);
  return e.resultado();
}
