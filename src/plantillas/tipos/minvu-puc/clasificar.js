/** Ficha MINVU-PUC — regla impresa en la sección 11 de la ficha. */
const RIESGOS = ['riesgo_estabilidad', 'riesgo_geotecnico', 'riesgo_estructural', 'riesgo_no_estructural'];

export default function clasificar(_def, r) {
  const v = RIESGOS.map((k) => r[k]);
  if (v.some((x) => !x)) return { valor: null, motivos: ['Complete los 4 riesgos'] };
  const n = (x) => v.filter((y) => y === x).length;
  const nombres = (x) => RIESGOS.filter((k) => r[k] === x).map((k) => k.replace('riesgo_', '').replace('_', ' '));
  if (n('muy_alto') >= 1 || n('alto') >= 2) {
    return { valor: 'peligro_colapso', motivos: [`Riesgo muy alto: ${nombres('muy_alto').join(', ') || '—'}; alto: ${nombres('alto').join(', ') || '—'}`] };
  }
  if (n('alto') === 1) return { valor: 'no_habitable', motivos: [`Riesgo alto: ${nombres('alto')[0]}`] };
  if (n('bajo_despues_medidas') >= 1) {
    return { valor: 'uso_restringido', motivos: [`Bajo después de medidas: ${nombres('bajo_despues_medidas').join(', ')}`] };
  }
  return { valor: 'habitable', motivos: ['Los 4 riesgos son bajos'] };
}
