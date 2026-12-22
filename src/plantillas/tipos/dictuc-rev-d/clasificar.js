import { escala } from '../../reglas.js';

/** DICTUC Rev. D — % de daño global → clasificación; colapso, inclinación y geotecnia la agravan. */
const ORDEN = ['habitable', 'uso_restringido', 'no_habitable', 'peligro_colapso'];
const POR_DANO = { 0: 'habitable', '0_10': 'habitable', '10_30': 'uso_restringido', '30_60': 'no_habitable', '60_100': 'peligro_colapso' };

export default function clasificar(_def, r) {
  const e = escala(ORDEN);
  if (r.dano_global) e.subir(POR_DANO[r.dano_global], `Daño global ${r.dano_global.replace('_', '–')}%`);
  if (r.existe_colapso === 'total') e.subir('peligro_colapso', 'Colapso total');
  if (r.existe_colapso === 'parcial') e.subir('no_habitable', 'Colapso parcial');
  if (r.inclinacion === 'si') e.subir('no_habitable', 'Inclinación de la edificación o entrepiso');
  if (r.falla_talud === 'general' || r.asentamiento_licuefaccion === 'general') e.subir('no_habitable', 'Problema geotécnico general');
  return e.resultado();
}
