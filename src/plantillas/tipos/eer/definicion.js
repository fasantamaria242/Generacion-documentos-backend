import {
  seccion, texto, textoLargo, entero, fechaHora, seleccion, multiple, siNo, matriz, foto, dibujo, filas, op,
} from '../../campos.js';

/**
 * Planilla propia de Evaluación Estructural Rápida (EER) v0.1.
 * Según el documento "Diseño de la planilla de evaluación v0.1" del proyecto.
 */

const DANO = op([
  { valor: 'ninguno', etiqueta: 'Ninguno / Leve' },
  { valor: 'moderado', etiqueta: 'Moderado' },
  { valor: 'severo', etiqueta: 'Severo' },
  { valor: 'no_observable', etiqueta: 'No observable' },
]);

// Extensión y ubicación solo se piden en Moderado o Severo.
const EXTRAS_DANO = [
  { id: 'extension', etiqueta: 'Extensión', tipo: 'seleccion', opciones: op(['Localizado', 'Generalizado']), siValorEn: ['moderado', 'severo'], requerido: true },
  { id: 'ubicacion', etiqueta: 'Ubicación', tipo: 'texto', siValorEn: ['moderado', 'severo'], requerido: true },
];

const ELEMENTOS_POR_SISTEMA = {
  hormigon_armado: filas(['Columnas', 'Vigas', 'Muros de hormigón', 'Nudos viga-columna', 'Losas', 'Escaleras', 'Fundaciones (visibles)']),
  albanileria_confinada: filas(['Muros de albañilería', 'Pilares de confinamiento', 'Cadenas / vigas de confinamiento', 'Losas / diafragmas', 'Fundaciones (visibles)']),
  albanileria_armada: filas(['Muros de albañilería armada', 'Dinteles', 'Losas / diafragmas', 'Fundaciones (visibles)']),
  adobe: filas(['Muros de adobe', 'Encuentros de muros / esquinas', 'Techumbre y su apoyo', 'Sobrecimiento']),
  acero: filas([['pendiente_acero', 'Descriptores de acero pendientes (describa en observaciones)']]),
  madera: filas([['pendiente_madera', 'Descriptores de madera pendientes (describa en observaciones)']]),
  prefabricado: filas([['pendiente_prefabricado', 'Descriptores de prefabricado pendientes (describa en observaciones)']]),
};

export default {
  codigo: 'EER',
  version: '0.1',
  nombre: 'Evaluación Estructural Rápida post terremoto (planilla propia)',
  nombreCorto: 'EER propia',
  descripcion: 'Planilla del proyecto: 3 colores, criterios de detención y daño por elemento según sistema estructural.',
  fuente: 'Documento de diseño de la planilla v0.1 (proyecto), basado en ATC-20.',

  columnas: { fecha_inspeccion: 'fecha_inspeccion', direccion: 'direccion', comuna: 'comuna' },
  clasificacion: { campoFinal: 'color_final', justificarSiCambia: true },

  secciones: [
    seccion('A', 'Inspección', [
      fechaHora('fecha_inspeccion', 'Fecha y hora de la inspección', { requerido: true }),
      seleccion('areas_inspeccionadas', 'Áreas inspeccionadas', ['Solo exterior', 'Exterior e interior'], { requerido: true }),
    ]),
    seccion('B', 'Ubicación y contacto', [
      texto('direccion', 'Dirección', { requerido: true }),
      texto('comuna', 'Comuna', { requerido: true }),
      texto('contacto_nombre', 'Nombre de contacto (opcional)'),
      texto('contacto_telefono', 'Teléfono de contacto (opcional)', { formato: 'telefono' }),
    ]),
    seccion('C', 'Descripción de la edificación', [
      seleccion('sistema_estructural', 'Sistema estructural', [
        'Hormigón armado', 'Albañilería confinada', 'Albañilería armada', 'Adobe', 'Acero', 'Madera', 'Prefabricado',
      ], { requerido: true }),
      entero('pisos_sobre_terreno', 'Pisos sobre el terreno', { min: 0, max: 200, requerido: true }),
      entero('subterraneos', 'Subterráneos', { min: 0, max: 20 }),
      seleccion('uso', 'Uso principal', ['Vivienda', 'Comercio', 'Oficinas', 'Educación', 'Salud', 'Industrial', 'Público', 'Otro']),
      multiple('irregularidades', 'Irregularidades (opcional)', [
        'Piso blando', 'Columna corta', 'Planta irregular', 'Torsión', 'Golpeteo con vecino', 'Cambio brusco de rigidez',
      ]),
    ]),
    seccion('D', 'Criterios de detención', [
      matriz('criterios_detencion', 'Marque Sí si observa la condición', [
        'Colapso total o parcial',
        'Edificio o piso inclinado / desplomado',
        'Edificio desplazado de su fundación',
        'Peligro de caída de elementos sobre zonas de tránsito',
        'Falla de terreno o talud que amenaza la edificación',
      ], [{ valor: 'si', etiqueta: 'Sí' }, { valor: 'no', etiqueta: 'No' }], { requerido: true, fotoSi: ['si'] }),
    ], { ayuda: 'Cualquier criterio en Sí lleva a ROJO.' }),
    seccion('E', 'Elementos estructurales', [
      {
        ...matriz('elementos_estructurales', 'Daño por elemento', [], DANO, { requerido: true, extras: EXTRAS_DANO, fotoSi: ['severo'] }),
        filasSegun: { campo: 'sistema_estructural', filas: ELEMENTOS_POR_SISTEMA },
      },
    ], { ayuda: 'Grietas: HA <0,3 / 0,3–2 / >2 mm; albañilería y adobe <0,3 / 0,3–0,6 / >0,6 mm (leve / moderado / severo).' }),
    seccion('F', 'Elementos no estructurales', [
      matriz('elementos_no_estructurales', 'Daño por elemento', [
        'Tabiques', 'Antepechos / parapetos', 'Chimeneas', 'Cielos falsos', 'Revestimientos de fachada', 'Ventanales / vidrios', 'Estanques y equipos en altura',
      ], DANO, { requerido: true, extras: EXTRAS_DANO, fotoSi: ['severo'] }),
    ]),
    seccion('G', 'Suelo y entorno', [
      matriz('suelo_entorno', 'Daño observado', [
        'Grietas en el terreno', 'Asentamientos', 'Licuación', 'Inestabilidad de taludes',
      ], DANO, { requerido: true, extras: EXTRAS_DANO, fotoSi: ['severo'] }),
    ]),
    seccion('H', 'Clasificación', [
      seleccion('color_final', 'Clasificación final', [
        { valor: 'verde', etiqueta: 'Verde — Inspeccionada, uso permitido', color: 'verde' },
        { valor: 'amarillo', etiqueta: 'Amarillo — Uso restringido', color: 'amarillo' },
        { valor: 'rojo', etiqueta: 'Rojo — Insegura, no ingresar', color: 'rojo' },
      ], { requerido: true, esClasificacion: true }),
      textoLargo('restricciones', 'Restricciones de uso (tal como en el cartel)', { visibleSi: { campo: 'color_final', valor: 'amarillo' }, requerido: true }),
      textoLargo('zonas_inseguras', 'Zonas inseguras puntuales (área insegura, no ingresar)'),
      entero('dano_global_pct', '% de daño global estimado (opcional)', { min: 0, max: 100 }),
    ]),
    seccion('J', 'Fotos y croquis', [
      foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
      dibujo('croquis', 'Croquis (dibujo libre)'),
      foto('fotos_adicionales', 'Fotos adicionales', { max: 15 }),
    ]),
    seccion('K', 'Cartel y observaciones', [
      siNo('cartel_instalado', '¿Se instaló el cartel?', { requerido: true }),
      foto('foto_cartel', 'Foto del cartel instalado', { min: 1, max: 2, visibleSi: { campo: 'cartel_instalado', valor: 'si' }, requerido: true }),
      textoLargo('observaciones', 'Observaciones'),
    ]),
  ],
};
