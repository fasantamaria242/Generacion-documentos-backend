import { marcas, hora12, piesCuadrados } from '../../pdf/ayudas.js';

/** Posiciones sobre los formularios originales ATC-20 (carta, 612 × 792 pt). */

const TIPO_CONSTRUCCION = (y) => ({
  marco_de_madera: [312.5, y[0]], marco_de_acero: [312.5, y[1]], hormigon_tilt_up: [312.5, y[2]], marco_de_hormigon: [312.5, y[3]],
  muros_de_corte_de_hormigon: [426.5, y[0]], albanileria_no_reforzada: [426.5, y[1]], albanileria_reforzada: [426.5, y[2]], otro: [426.5, y[3]],
});
const OCUPACION = (y) => ({
  vivienda: [312.5, y[0]], otro_residencial: [312.5, y[1]], reunion_publica: [312.5, y[2]], servicios_de_emergencia: [312.5, y[3]],
  comercial: [426.5, y[0]], oficinas: [426.5, y[1]], industrial: [426.5, y[2]], otro: [426.5, y[3]],
  gobierno: [504.5, y[0]], historico: [504.5, y[1]], escuela: [504.5, y[2]],
});
const DANO_ESTIMADO = (x, y) => ({
  ninguno: [x, y[0]], '0_1': [x, y[1]], '1_10': [x, y[2]], '10_30': [x, y[3]], '30_60': [x, y[4]], '60_100': [x, y[5]], 100: [x, y[6]],
});
const conEvaluacion = (r) => Array.isArray(r.evaluacion_recomendada) && r.evaluacion_recomendada.length > 0;

export const atc20Rapida = {
  size: 9,
  elementos: [
    // Inspección
    { t: 'texto', campo: 'inspector_id', p: 0, x: 108, base: 81, w: 190 },
    { t: 'texto', campo: 'fecha_inspeccion', valor: (r) => hora12(r.fecha_inspeccion)?.texto, p: 0, x: 422, base: 81, w: 94 },
    { t: 'marca', campo: 'fecha_inspeccion', si: (r) => hora12(r.fecha_inspeccion)?.pm === false, p: 0, x: 521.5, y: 74 },
    { t: 'marca', campo: 'fecha_inspeccion', si: (r) => hora12(r.fecha_inspeccion)?.pm === true, p: 0, x: 551.5, y: 74 },
    { t: 'texto', campo: 'afiliacion', p: 0, x: 99, base: 99, w: 200 },
    ...marcas('areas_inspeccionadas', 0, { solo_exterior: [390.5, 91.1], exterior_e_interior: [474.5, 91.1] }),
    // Descripción
    { t: 'texto', campo: 'nombre_edificio', p: 0, x: 114, base: 144, w: 186 },
    { t: 'texto', campo: 'direccion', p: 0, x: 90, base: 161, w: 210 },
    { t: 'texto', campo: 'comuna', p: 0, x: 50, base: 178, w: 250 },
    { t: 'texto', campo: 'contacto', p: 0, x: 150, base: 195, w: 150 },
    { t: 'texto', campo: 'pisos_sobre', p: 0, x: 186, base: 213, w: 28 },
    { t: 'texto', campo: 'pisos_bajo', p: 0, x: 280, base: 213, w: 20 },
    { t: 'texto', campo: 'area_planta_m2', valor: (r) => piesCuadrados(r.area_planta_m2), p: 0, x: 212, base: 230, w: 88, size: 8 },
    { t: 'texto', campo: 'unidades_residenciales', p: 0, x: 166, base: 247, w: 134 },
    { t: 'texto', campo: 'unidades_no_habitables', p: 0, x: 224, base: 264, w: 76 },
    ...marcas('tipo_construccion', 0, TIPO_CONSTRUCCION([136.7, 150.0, 163.3, 176.6])),
    { t: 'texto', campo: 'tipo_construccion_otro', p: 0, x: 471, base: 184, w: 90, size: 7.5 },
    ...marcas('ocupacion', 0, OCUPACION([216.5, 229.8, 243.1, 256.4])),
    { t: 'texto', campo: 'ocupacion_otro', p: 0, x: 471, base: 264, w: 90, size: 7.5 },
    // Evaluación
    {
      t: 'matriz', campo: 'condiciones', p: 0,
      columnas: { menor: 289.5, moderado: 355.5, severo: 421.5 },
      filas: { colapso: 328.5, inclinacion: 341.8, muros: 355.1, caida: 368.4, terreno: 381.7, otro: 395.0 },
    },
    { t: 'texto', campo: 'condiciones_otro', p: 0, x: 114, base: 403, w: 150, size: 7.5 },
    ...marcas('dano_estimado', 0, DANO_ESTIMADO(479.5, [315.2, 328.5, 341.8, 355.1, 368.4, 381.7, 395.0])),
    { t: 'lineas', campo: 'comentarios_evaluacion', p: 0, lineas: [[94, 421, 568], [42, 438, 568]] },
    // Posting
    ...marcas('posting', 0, { inspeccionada: [42.5, 516.6], uso_restringido: [222.5, 516.6], insegura: [402.5, 516.6] }),
    { t: 'lineas', campo: 'restricciones', p: 0, lineas: [[326, 541, 570], [42, 561, 570], [42, 581, 570]] },
    // Acciones posteriores
    { t: 'marca', campo: 'barricadas', valor: 'si', p: 0, x: 42.5, y: 615.4 },
    { t: 'lineas', campo: 'barricadas_areas', p: 0, lineas: [[232, 623, 570], [58, 643, 570]] },
    { t: 'marca', campo: 'evaluacion_recomendada', si: conEvaluacion, p: 0, x: 42.5, y: 655.3 },
    ...marcas('evaluacion_recomendada', 0, { estructural: [234.5, 655.3], geotecnica: [318.5, 655.3], otra: [420.5, 655.3] }),
    { t: 'texto', campo: 'evaluacion_recomendada_otra', p: 0, x: 468, base: 663, w: 100 },
    { t: 'marca', campo: 'otras_recomendaciones', si: (r) => Boolean(r.otras_recomendaciones), p: 0, x: 42.5, y: 675.2 },
    { t: 'lineas', campo: 'otras_recomendaciones', p: 0, lineas: [[164, 683, 570]] },
    { t: 'lineas', campo: 'comentarios_finales', p: 0, lineas: [[94, 703, 570], [58, 723, 570]] },
  ],
};

// Filas de la evaluación detallada con su altura (casilla) y renglón de comentario.
const FILAS_DETALLADA = {
  peligros_generales: { colapso: [389.5, 398], inclinacion: [402.5, 412], otro: [415.5, 424] },
  peligros_estructurales: {
    fundaciones: [448.5, 458], techos_pisos: [461.5, 470], columnas: [474.5, 484], diafragmas: [487.5, 496],
    muros: [500.5, 510], conexiones_prefabricadas: [513.5, 522], otro: [526.5, 536],
  },
  peligros_no_estructurales: {
    parapetos: [559.5, 568], revestimientos: [572.5, 582], cielos: [585.5, 594], tabiques: [598.5, 608],
    ascensores: [611.5, 620], escaleras: [624.5, 634], electricidad_gas: [637.5, 646], otro: [650.5, 660],
  },
  peligros_geotecnicos: { talud: [683.5, 692], terreno: [696.5, 706], otro: [709.5, 718] },
};
const matrizDetallada = (campo) => ({
  t: 'matriz', campo, p: 0, s: 9,
  columnas: { menor: 206, moderado: 269, severo: 332 },
  filas: Object.fromEntries(Object.entries(FILAS_DETALLADA[campo]).map(([f, [y]]) => [f, y])),
  extras: {
    comentario: { x0: 379, x1: 575, size: 7, filas: Object.fromEntries(Object.entries(FILAS_DETALLADA[campo]).map(([f, [, b]]) => [f, b - 2])) },
  },
});
const POSTING_PREVIO = ['inspeccionada', 'uso_restringido', 'insegura'];

export const atc20Detallada = {
  size: 9,
  elementos: [
    // Página 1 — Inspección y clasificación final
    { t: 'texto', campo: 'inspector_id', p: 0, x: 108, base: 84, w: 256 },
    { t: 'texto', campo: 'afiliacion', p: 0, x: 98, base: 106, w: 266 },
    { t: 'texto', campo: 'fecha_inspeccion', valor: (r) => hora12(r.fecha_inspeccion)?.texto, p: 0, x: 160, base: 126, w: 144 },
    { t: 'marca', campo: 'fecha_inspeccion', si: (r) => hora12(r.fecha_inspeccion)?.pm === false, p: 0, x: 311.5, y: 118.5 },
    { t: 'marca', campo: 'fecha_inspeccion', si: (r) => hora12(r.fecha_inspeccion)?.pm === true, p: 0, x: 341.5, y: 118.5 },
    ...marcas('posting', 0, { inspeccionada: [480.5, 88.5], uso_restringido: [480.5, 102.5], insegura: [480.5, 116.5] }),
    // Descripción
    { t: 'texto', campo: 'nombre_edificio', p: 0, x: 114, base: 168, w: 186 },
    { t: 'texto', campo: 'direccion', p: 0, x: 90, base: 186, w: 210 },
    { t: 'texto', campo: 'comuna', p: 0, x: 50, base: 204, w: 250 },
    { t: 'texto', campo: 'contacto', p: 0, x: 150, base: 222, w: 150 },
    { t: 'texto', campo: 'pisos_sobre', p: 0, x: 188, base: 240, w: 26 },
    { t: 'texto', campo: 'pisos_bajo', p: 0, x: 280, base: 240, w: 20 },
    { t: 'texto', campo: 'area_planta_m2', valor: (r) => piesCuadrados(r.area_planta_m2), p: 0, x: 212, base: 258, w: 88, size: 8 },
    { t: 'texto', campo: 'unidades_residenciales', p: 0, x: 168, base: 276, w: 132 },
    { t: 'texto', campo: 'unidades_no_habitables', p: 0, x: 224, base: 294, w: 76 },
    ...marcas('tipo_construccion', 0, TIPO_CONSTRUCCION([160.5, 174.5, 188.5, 202.5])),
    { t: 'texto', campo: 'tipo_construccion_otro', p: 0, x: 471, base: 210, w: 90, size: 7.5 },
    ...marcas('ocupacion', 0, OCUPACION([244.5, 258.5, 272.5, 286.5])),
    { t: 'texto', campo: 'ocupacion_otro', p: 0, x: 471, base: 294, w: 90, size: 7.5 },
    // Evaluación
    matrizDetallada('peligros_generales'),
    matrizDetallada('peligros_estructurales'),
    matrizDetallada('peligros_no_estructurales'),
    matrizDetallada('peligros_geotecnicos'),
    { t: 'lineas', campo: 'comentarios_generales', p: 0, lineas: [[134, 736, 575], [58, 752, 575]] },

    // Página 2 — Croquis, daño estimado, posting y acciones
    { t: 'texto', campo: 'nombre_edificio', p: 1, x: 112, base: 70, w: 188 },
    { t: 'texto', campo: 'inspector_id', p: 1, x: 376, base: 70, w: 194 },
    { t: 'imagen', campo: 'croquis', p: 1, x: 211, y: 97, w: 358, h: 286 },
    ...marcas('dano_estimado', 1, DANO_ESTIMADO(71.5, [247.1, 260.3, 273.5, 286.8, 300.0, 313.2, 326.4])),
    ...marcas('posting_previo', 1, { inspeccionada: [132.5, 430.8], uso_restringido: [216.5, 430.8], insegura: [324.5, 430.8] }),
    { t: 'texto', campo: 'posting_previo_inspector', si: (r) => POSTING_PREVIO.includes(r.posting_previo), p: 1, x: 441, base: 437.5, w: 59, size: 7 },
    { t: 'texto', campo: 'posting_previo_fecha', p: 1, x: 528, base: 437.5, w: 38, size: 6 },
    ...marcas('posting', 1, { inspeccionada: [42.5, 496.9], uso_restringido: [222.5, 496.9], insegura: [420.5, 496.9] }),
    { t: 'lineas', campo: 'restricciones', p: 1, lineas: [[326, 521, 576], [42, 538, 576], [42, 555, 576]] },
    { t: 'marca', campo: 'barricadas', valor: 'si', p: 1, x: 42.5, y: 592.4 },
    { t: 'lineas', campo: 'barricadas_areas', p: 1, lineas: [[232, 600, 574], [58, 617, 574]] },
    { t: 'marca', campo: 'evaluacion_recomendada', si: conEvaluacion, p: 1, x: 42.5, y: 626.4 },
    ...marcas('evaluacion_recomendada', 1, { estructural: [234.5, 626.4], geotecnica: [318.5, 626.4], otra: [420.5, 626.4] }),
    { t: 'texto', campo: 'evaluacion_recomendada_otra', p: 1, x: 468, base: 634, w: 106 },
    { t: 'marca', campo: 'otras_recomendaciones', si: (r) => Boolean(r.otras_recomendaciones), p: 1, x: 42.5, y: 643.4 },
    { t: 'lineas', campo: 'otras_recomendaciones', p: 1, lineas: [[164, 651, 574], [58, 668, 574], [58, 685, 574]] },
    { t: 'lineas', campo: 'comentarios_finales', p: 1, lineas: [[94, 702, 575], [58, 719, 575]] },
  ],
};
