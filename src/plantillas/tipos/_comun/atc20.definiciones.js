import {
  seccion, texto, textoLargo, entero, numero, fecha, fechaHora, seleccion, multiple, siNo, matriz, foto, dibujo, op,
} from '../../campos.js';

/**
 * ATC-20 Rapid y Detailed Evaluation Safety Assessment Form (traducidas al español).
 * Copyright 1995-07, Applied Technology Council. Uso no comercial permitido
 * manteniendo el aviso (ver `aviso`).
 */

const AVISO =
  '© Copyright 1995-07, Applied Technology Council. Formularios ATC-20 traducidos y adaptados para uso no comercial; ' +
  'el nombre de ATC no puede usarse en publicidad del producto. Los carteles pueden usarse sin restricción para su fin.';

const POSTING = [
  { valor: 'inspeccionada', etiqueta: 'INSPECCIONADA (cartel verde)', color: 'verde' },
  { valor: 'uso_restringido', etiqueta: 'USO RESTRINGIDO (cartel amarillo)', color: 'amarillo' },
  { valor: 'insegura', etiqueta: 'INSEGURA (cartel rojo)', color: 'rojo' },
];

const DANO_ATC = op([
  { valor: 'menor', etiqueta: 'Menor / Ninguno' },
  { valor: 'moderado', etiqueta: 'Moderado' },
  { valor: 'severo', etiqueta: 'Severo' },
]);

const DANO_ESTIMADO = op(['Ninguno', '0–1%', '1–10%', '10–30%', '30–60%', '60–100%', '100%']);

const seccionInspeccion = (extra = []) =>
  seccion('inspeccion', 'Inspección', [
    texto('inspector_id', 'ID del inspector', { requerido: true }),
    texto('afiliacion', 'Afiliación'),
    fechaHora('fecha_inspeccion', 'Fecha y hora de la inspección', { requerido: true }),
    ...extra,
  ]);

const seccionDescripcion = () =>
  seccion('descripcion', 'Descripción de la edificación', [
    texto('nombre_edificio', 'Nombre de la edificación'),
    texto('direccion', 'Dirección', { requerido: true }),
    texto('comuna', 'Comuna / ciudad'),
    texto('contacto', 'Contacto / teléfono de la edificación'),
    entero('pisos_sobre', 'N° de pisos sobre el terreno', { min: 0, requerido: true }),
    entero('pisos_bajo', 'N° de pisos bajo el terreno', { min: 0 }),
    numero('area_planta_m2', 'Área aproximada en planta ("footprint") (m²)', { min: 0 }),
    entero('unidades_residenciales', 'N° de unidades residenciales', { min: 0 }),
    entero('unidades_no_habitables', 'N° de unidades residenciales no habitables', { min: 0 }),
    seleccion('tipo_construccion', 'Tipo de construcción', [
      'Marco de madera', 'Marco de acero', 'Hormigón tilt-up', 'Marco de hormigón', 'Muros de corte de hormigón',
      'Albañilería no reforzada', 'Albañilería reforzada', 'Otro',
    ], { requerido: true }),
    texto('tipo_construccion_otro', 'Otro tipo de construcción', { visibleSi: { campo: 'tipo_construccion', valor: 'otro' }, requerido: true }),
    seleccion('ocupacion', 'Ocupación principal', [
      'Vivienda', 'Otro residencial', 'Reunión pública', 'Servicios de emergencia', 'Comercial', 'Oficinas',
      'Industrial', 'Gobierno', 'Histórico', 'Escuela', 'Otro',
    ], { requerido: true }),
    texto('ocupacion_otro', 'Otra ocupación', { visibleSi: { campo: 'ocupacion', valor: 'otro' }, requerido: true }),
  ]);

const seccionPosting = (campos = []) =>
  seccion('posting', 'Clasificación (posting)', [
    ...campos,
    seleccion('posting', 'Clasificación actual', POSTING, { requerido: true, esClasificacion: true }),
    textoLargo('restricciones', 'Restricciones de uso y entrada, tal como se escriben en el cartel', {
      visibleSi: { campo: 'posting', en: ['uso_restringido', 'insegura'] },
    }),
  ], {
    ayuda:
      'Condiciones severas que ponen en peligro toda la edificación justifican INSEGURA. Severo localizado y Moderado general ' +
      'pueden permitir USO RESTRINGIDO. Instale INSPECCIONADA en la entrada principal; USO RESTRINGIDO e INSEGURA en todas las entradas.',
  });

const seccionAcciones = (etiquetaEvaluacion) =>
  seccion('acciones', 'Acciones posteriores', [
    siNo('barricadas', '¿Se necesitan barricadas?'),
    textoLargo('barricadas_areas', 'Áreas donde se necesitan barricadas', { visibleSi: { campo: 'barricadas', valor: 'si' }, requerido: true }),
    multiple('evaluacion_recomendada', etiquetaEvaluacion, ['Estructural', 'Geotécnica', 'Otra']),
    texto('evaluacion_recomendada_otra', 'Otra evaluación', { visibleSi: { campo: 'evaluacion_recomendada', contiene: 'otra' } }),
    textoLargo('otras_recomendaciones', 'Otras recomendaciones'),
    textoLargo('comentarios_finales', 'Comentarios'),
  ]);

const seccionFotos = () =>
  seccion('fotos', 'Fotos', [
    foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
    foto('fotos_danos', 'Fotos de los daños', { max: 15 }),
  ]);

const base = {
  version: '1.0',
  fuente: 'Applied Technology Council, ATC-20 (1995-07).',
  aviso: AVISO,
  columnas: { fecha_inspeccion: 'fecha_inspeccion', direccion: 'direccion', comuna: 'comuna' },
};

export const atc20Rapida = {
  ...base,
  codigo: 'ATC20_RAPIDA',
  nombre: 'ATC-20 — Evaluación rápida de seguridad',
  nombreCorto: 'ATC-20 Rápida',
  descripcion: 'Formulario de evaluación rápida (Rapid Evaluation Safety Assessment Form).',
  clasificacion: { campoFinal: 'posting' },
  secciones: [
    seccionInspeccion([
      seleccion('areas_inspeccionadas', 'Áreas inspeccionadas', ['Solo exterior', 'Exterior e interior'], { requerido: true }),
    ]),
    seccionDescripcion(),
    seccion('evaluacion', 'Evaluación', [
      matriz('condiciones', 'Condiciones observadas', [
        ['colapso', 'Colapso, colapso parcial o edificio desplazado de su fundación'],
        ['inclinacion', 'Edificio o piso inclinado'],
        ['muros', 'Daño por distorsión en muros (racking), otro daño estructural'],
        ['caida', 'Chimenea, parapeto u otro peligro de caída'],
        ['terreno', 'Movimiento o agrietamiento de taludes o terreno'],
        ['otro', 'Otro (especifique)'],
      ], DANO_ATC, { requerido: true, fotoSi: ['severo'] }),
      texto('condiciones_otro', 'Otra condición (especifique)'),
      seleccion('dano_estimado', 'Daño estimado de la edificación (sin contenidos)', DANO_ESTIMADO),
      textoLargo('comentarios_evaluacion', 'Comentarios'),
    ], { ayuda: 'Investigue la edificación para las condiciones indicadas y marque la columna correspondiente.' }),
    seccionPosting(),
    seccionAcciones('Evaluación detallada recomendada'),
    seccionFotos(),
  ],
};

const danoConComentario = (id, etiqueta, listaFilas) =>
  matriz(id, etiqueta, listaFilas, DANO_ATC, {
    requerido: true,
    fotoSi: ['severo'],
    extras: [{ id: 'comentario', etiqueta: 'Comentario', tipo: 'texto' }],
  });

export const atc20Detallada = {
  ...base,
  codigo: 'ATC20_DETALLADA',
  nombre: 'ATC-20 — Evaluación detallada de seguridad',
  nombreCorto: 'ATC-20 Detallada',
  descripcion: 'Formulario de evaluación detallada (Detailed Evaluation Safety Assessment Form), 2 páginas.',
  clasificacion: { campoFinal: 'posting' },
  secciones: [
    seccionInspeccion(),
    seccionDescripcion(),
    seccion('evaluacion', 'Evaluación', [
      danoConComentario('peligros_generales', 'Peligros generales', [
        ['colapso', 'Colapso o colapso parcial'], ['inclinacion', 'Edificio o piso inclinado'], ['otro', 'Otro'],
      ]),
      danoConComentario('peligros_estructurales', 'Peligros estructurales', [
        ['fundaciones', 'Fundaciones'],
        ['techos_pisos', 'Techos, pisos (cargas verticales)'],
        ['columnas', 'Columnas, pilastras, ménsulas'],
        ['diafragmas', 'Diafragmas, arriostramiento horizontal'],
        ['muros', 'Muros, arriostramiento vertical'],
        ['conexiones_prefabricadas', 'Conexiones de prefabricados'],
        ['otro', 'Otro'],
      ]),
      danoConComentario('peligros_no_estructurales', 'Peligros no estructurales', [
        ['parapetos', 'Parapetos, ornamentación'],
        ['revestimientos', 'Revestimientos, vidrios'],
        ['cielos', 'Cielos, luminarias'],
        ['tabiques', 'Muros interiores, tabiques'],
        ['ascensores', 'Ascensores'],
        ['escaleras', 'Escaleras, salidas'],
        ['electricidad_gas', 'Electricidad, gas'],
        ['otro', 'Otro'],
      ]),
      danoConComentario('peligros_geotecnicos', 'Peligros geotécnicos', [
        ['talud', 'Falla de talud, escombros'], ['terreno', 'Movimiento del terreno, fisuras'], ['otro', 'Otro'],
      ]),
      textoLargo('comentarios_generales', 'Comentarios generales'),
    ]),
    seccion('croquis', 'Croquis y daño estimado', [
      dibujo('croquis', 'Croquis de la edificación o de las partes dañadas (indique los puntos de daño)'),
      seleccion('dano_estimado', 'Daño estimado (costo de reparación ÷ costo de reposición, sin contenidos)', DANO_ESTIMADO),
    ]),
    seccionPosting([
      seleccion('posting_previo', 'Clasificación previa (si existe)', [
        { valor: 'ninguna', etiqueta: 'No hay clasificación previa' }, ...POSTING,
      ]),
      texto('posting_previo_inspector', 'ID del inspector previo', { visibleSi: { campo: 'posting_previo', en: ['inspeccionada', 'uso_restringido', 'insegura'] } }),
      fecha('posting_previo_fecha', 'Fecha de la clasificación previa', { visibleSi: { campo: 'posting_previo', en: ['inspeccionada', 'uso_restringido', 'insegura'] } }),
    ]),
    seccionAcciones('Evaluación de ingeniería recomendada'),
    seccionFotos(),
  ],
};
