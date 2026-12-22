import {
  seccion, texto, textoLargo, entero, numero, fechaHora, seleccion, multiple, siNo, matriz, foto, dibujo, op,
} from '../../campos.js';

/**
 * Formulario de Evaluación de Intensidad de Daños Estructurales tras Sismo — Rev. D
 * (DICTUC, División Ingeniería Estructural y Geotécnica).
 */

const NO_PARCIAL_TOTAL = ['No', 'Parcial', 'Total'];
const SI_NO_ND = op([{ valor: 'si', etiqueta: 'Sí' }, { valor: 'no', etiqueta: 'No' }, { valor: 'no_determinado', etiqueta: 'No se pudo determinar' }]);
const NO_PUNTUAL_GENERAL = ['No', 'Puntual', 'General'];
const GRADO = op([
  { valor: '1', etiqueta: '1. Ninguno' },
  { valor: '2', etiqueta: '2. Leve' },
  { valor: '3', etiqueta: '3. Moderado' },
  { valor: '4', etiqueta: '4. Fuerte' },
  { valor: '5', etiqueta: '5. Severo' },
]);
const USOS = [
  'Residencial', 'Comercial', 'Educacional', 'Salud', 'Hotelero', 'Institucional', 'Industrial', 'Oficinas',
  'Bodegas', 'Estacionamientos', 'Otros',
];
const visibleMaterial = (valor) => ({ visibleSi: { campo: 'material', valor } });

export default {
  codigo: 'DICTUC_REV_D',
  version: 'D',
  nombre: 'Formulario de Evaluación de Intensidad de Daños tras Sismo (DICTUC Rev. D)',
  nombreCorto: 'DICTUC Rev. D',
  descripcion: 'Evaluación de intensidad de daños estructurales con clasificación de habitabilidad en 4 colores.',
  fuente: 'DICTUC S.A., filial de la Pontificia Universidad Católica de Chile. Formulario Rev. D.',

  columnas: { fecha_inspeccion: 'fecha_inspeccion', direccion: 'direccion', comuna: 'comuna' },
  clasificacion: { campoFinal: 'clasificacion_habitabilidad' },

  secciones: [
    seccion('ubicacion', 'Ubicación', [
      texto('numero_formulario', 'Formulario número'),
      texto('direccion', 'Dirección', { requerido: true }),
      texto('comuna', 'Comuna', { requerido: true }),
      texto('ciudad', 'Ciudad'),
      seleccion('inspeccion', 'Inspección de la edificación', ['Exteriores e interiores', 'Solo exterior', 'Solo interior'], { requerido: true }),
    ]),
    seccion('identificacion', 'Identificación de la edificación', [
      texto('nombre_edificacion', 'Nombre de la edificación'),
      seleccion('uso_edificacion', 'Uso predominante de la edificación', USOS, { requerido: true }),
      seleccion('uso_planta_baja', 'Uso predominante de la planta baja', USOS),
      entero('niveles_sobre_terreno', 'Número de pisos: niveles sobre el terreno', { min: 0, requerido: true }),
      entero('subterraneos', 'Número de pisos: subterráneos', { min: 0 }),
      numero('subterraneo_frente', 'Dimensiones subterráneo: frente (m)', { min: 0 }),
      numero('subterraneo_fondo', 'Dimensiones subterráneo: fondo (m)', { min: 0 }),
      numero('superestructura_frente', 'Dimensiones superestructura: frente (m)', { min: 0 }),
      numero('superestructura_fondo', 'Dimensiones superestructura: fondo (m)', { min: 0 }),
    ]),
    seccion('antiguedad', 'Antigüedad de la estructura', [
      entero('anio_recepcion', 'Año de recepción de la estructura (aprox.)', { min: 1500, max: 2100 }),
      siNo('reparaciones', 'Reparaciones'),
      textoLargo('reparaciones_detalle', 'Detalle de reparaciones', { visibleSi: { campo: 'reparaciones', valor: 'si' } }),
      seleccion('comparacion_1985', 'El nivel de daño en comparación al terremoto de 1985 fue', ['Menor', 'Igual', 'Mayor', 'N/A']),
    ]),
    seccion('estructura', 'Descripción de la estructura', [
      seleccion('material', 'Sistema estructural (material)', ['Hormigón armado', 'Albañilería', 'Acero', 'Madera'], { requerido: true }),
      seleccion('sistema_ha', 'Hormigón armado', ['Sistema de marcos', 'Sistema de muros', 'Sistemas mixtos', 'Prefabricados'], { ...visibleMaterial('hormigon_armado'), requerido: true }),
      seleccion('albanileria_tipo', 'Albañilería', ['Armada', 'Confinada', 'No armada'], { ...visibleMaterial('albanileria'), requerido: true }),
      seleccion('albanileria_unidad', 'Unidad de albañilería', ['Cerámico', 'Fiscal'], visibleMaterial('albanileria')),
      seleccion('acero_tipo', 'Acero', ['Pórticos arriostrados', 'Pórticos no arriostrados'], { ...visibleMaterial('acero'), requerido: true }),
      seleccion('acero_conexion', 'Conexiones de acero', ['Soldado', 'Apernado', 'Mixto'], visibleMaterial('acero')),
      seleccion('madera_tipo', 'Madera', ['Pórticos y paneles en madera', 'Pórticos en madera y paneles en otro material'], { ...visibleMaterial('madera'), requerido: true }),
      textoLargo('estructura_observaciones', 'Observaciones'),
      multiple('sistema_piso', 'Sistema de piso', [
        'HA losa maciza', 'HA losa aligerada', 'HA celular modular', 'HA vigas',
        'Acero placas colaborantes (Steel Deck)', 'Acero vigas de sección llena', 'Acero vigas reticuladas',
        'Madera vigas', 'Otro',
      ]),
      texto('sistema_piso_otro', 'Otro sistema de piso', { visibleSi: { campo: 'sistema_piso', contiene: 'otro' } }),
      multiple('sistema_techo', 'Sistema de techo', [
        'Losas de hormigón armado', 'Cerchas de acero', 'Cerchas de madera', 'Placa fibrocemento',
        'Tejado (cemento o cerámico)', 'Placa zinc alum', 'Placas de OSB', 'Entablado artesanal', 'Placa asfáltica', 'Otro',
      ]),
      texto('sistema_techo_otro', 'Otro sistema de techo', { visibleSi: { campo: 'sistema_techo', contiene: 'otro' } }),
      multiple('tabiqueria', 'Sistema de tabiquería', [
        'Placas de fibrocemento', 'Placas de yeso cartón', 'Hormigón celular', 'Placas de OSB', 'Placas MDF', 'Isomur',
        'Hormigón con poliestireno', 'Otro',
      ]),
      texto('tabiqueria_otro', 'Otra tabiquería', { visibleSi: { campo: 'tabiqueria', contiene: 'otro' } }),
      multiple('marcos_soportantes', 'Marcos soportantes de tabiques', ['Madera', 'Aluminio', 'Otro']),
      multiple('revestimiento_exterior', 'Revestimiento exterior adicional', [
        'Chapa ladrillo cerámico', 'Muro cortina', 'Estuco (normal o arquitectónico)', 'Mampostería', 'Otro',
      ]),
      texto('revestimiento_otro', 'Otro revestimiento', { visibleSi: { campo: 'revestimiento_exterior', contiene: 'otro' } }),
    ]),
    seccion('estado', 'Estado general de la edificación', [
      seleccion('existe_colapso', '1. Existe colapso', NO_PARCIAL_TOTAL, { requerido: true }),
      seleccion('inclinacion', '2. Desviación o inclinación de la edificación o de algún entrepiso', SI_NO_ND, { requerido: true }),
      seleccion('falla_cimentacion', '3. Falla o asentamiento de la cimentación', SI_NO_ND, { requerido: true }),
      seleccion('falla_estanques', '4. Falla en soporte o conservación de estanques', NO_PARCIAL_TOTAL),
      seleccion('falla_cabezales', '5. Fallas en cabezales de muros', NO_PARCIAL_TOTAL),
      seleccion('falla_talud', 'Problemas geotécnicos: falla en talud o movimiento en masa', NO_PUNTUAL_GENERAL, { requerido: true }),
      seleccion('asentamiento_licuefaccion', 'Problemas geotécnicos: asentamiento circundante o licuefacción', NO_PUNTUAL_GENERAL, { requerido: true }),
    ], { ayuda: 'Revise la edificación en forma global y detalle las aclaraciones en comentarios.' }),
    seccion('no_estructurales', 'Daños en elementos no estructurales', [
      matriz('danos_no_estructurales', 'Grado de daño', [
        ['muros_fachada', '1. Muros de fachada'],
        ['muros_divisorios', '2. Muros divisorios'],
        ['cielos_falsos', '3. Cielos falsos'],
        ['cubiertas_piso', '4. Cubiertas de piso'],
        ['escaleras', '5. Escaleras'],
        ['inst_agua', '6. Instalaciones: agua'],
        ['inst_gas', '6. Instalaciones: gas'],
        ['inst_electricidad', '6. Instalaciones: electricidad'],
        ['inst_alcantarillado', '6. Instalaciones: alcantarillado'],
        ['ventanales', '7. Ventanales y muros cortina'],
        ['balcones', '8. Balcones'],
      ], GRADO, { requerido: true, fotoSi: ['4', '5'], fotoOpcional: true }),
    ]),
    seccion('estructurales', 'Daños en elementos estructurales', [
      matriz('danos_estructurales', 'Porcentaje de elementos afectados según el grado de daño (%)', [
        ['columnas', '1. Columnas'], ['muros_ha', '2. Muros de H.A.'], ['vigas', '3. Vigas'], ['nudos', '4. Nudos'],
        ['conexiones_soldadas', '5. Conexiones soldadas'], ['conexiones_apernadas', '6. Conexiones apernadas'],
        ['losas', '7. Losas'], ['techumbres', '8. Techumbres'], ['estanques', '9. Estanques'], ['albanileria', '10. Albañilería'],
      ], ['Ninguno', 'Leve', 'Moderado', 'Fuerte', 'Severo', 'Total'], { modo: 'numeros', min: 0, max: 100 }),
      textoLargo('estructurales_observaciones', 'Observaciones'),
    ]),
    seccion('global', 'Porcentaje de daño global y habitabilidad', [
      seleccion('dano_global', 'Área afectada en relación al área total construida', [
        { valor: '0', etiqueta: '0% — Ninguno' },
        { valor: '0_10', etiqueta: '0–10% — Leve' },
        { valor: '10_30', etiqueta: '10–30% — Moderado' },
        { valor: '30_60', etiqueta: '30–60% — Fuerte' },
        { valor: '60_100', etiqueta: '60–100% — Severo' },
      ], { requerido: true }),
      seleccion('clasificacion_habitabilidad', 'Clasificación de habitabilidad', [
        { valor: 'habitable', etiqueta: 'Habitable (verde)', color: 'verde' },
        { valor: 'uso_restringido', etiqueta: 'Uso restringido (amarillo)', color: 'amarillo' },
        { valor: 'no_habitable', etiqueta: 'No habitable (naranjo)', color: 'naranja' },
        { valor: 'peligro_colapso', etiqueta: 'Peligro de colapso (rojo)', color: 'rojo' },
      ], { requerido: true, esClasificacion: true }),
      siNo('clasificacion_previa', '¿Existe alguna clasificación previa del edificio?'),
      texto('clasificacion_anterior', 'Clasificación anterior', { visibleSi: { campo: 'clasificacion_previa', valor: 'si' } }),
    ], { ayuda: 'Ninguno y Leve → Habitable; Moderado → Uso restringido; Fuerte → No habitable; Severo → Peligro de colapso.' }),
    seccion('seguridad', 'Medidas de seguridad', [
      texto('visita_de', 'Se necesita visita de'),
      multiple('medidas', 'Medidas', [
        'Restringir paso de peatones', 'Restringir tráfico vehicular', 'Apuntalar', 'Evacuar parcialmente la edificación',
        'Evacuar totalmente la edificación', 'Evacuar edificaciones vecinas', 'Demoler elementos en peligro de caer',
        'Desconectar energía eléctrica', 'Desconectar gas', 'Desconectar agua', 'Manejo de sustancias peligrosas',
      ]),
    ]),
    seccion('condiciones', 'Condiciones observables', [
      seleccion('calidad_construccion', '1. Calidad en la construcción', ['Buena', 'Regular', 'Mala']),
      seleccion('posicion', '2. Posición comunitaria de la edificación', ['Esquina', 'Intermedia']),
      entero('costados_libres', 'N° de costados libres', { min: 0, max: 4 }),
      multiple('deficiencias', '3. Calidad del diseño y consideraciones de revisión', [
        'Discontinuidades verticales', 'Alas o torres conectadas pobremente', 'Diferencias radicales de rigidez entre pisos',
        'Falta de arriostramientos en alguna dirección', 'Columnas de poca área en relación a las estructuras superiores',
        'Falta de simetría estructural', 'Irregularidad entre plantas', 'Cambios por uso de la configuración inicial de la edificación',
      ]),
      multiple('falta_confinamiento', 'Falta de confinamiento', ['Columnas', 'Vigas', 'Muros (trabas)']),
      multiple('congestion_barras', 'Congestión de barras', ['Columnas', 'Vigas']),
    ]),
    seccion('ocupantes', 'Efecto en los ocupantes y ocupación', [
      seleccion('muertos_heridos', 'Hubo muertos o heridos', ['Sí', 'No', 'No se sabe']),
      entero('n_fallecidos', 'Número de personas fallecidas', { min: 0, visibleSi: { campo: 'muertos_heridos', valor: 'si' } }),
      entero('n_heridos', 'Número de personas heridas', { min: 0, visibleSi: { campo: 'muertos_heridos', valor: 'si' } }),
      siNo('en_uso', 'Al momento de la evaluación la edificación se encuentra en uso'),
      entero('porcentaje_utilizacion', '% de utilización actual', { min: 0, max: 100, visibleSi: { campo: 'en_uso', valor: 'si' } }),
      entero('n_unidades', 'Número de unidades residenciales o comerciales', { min: 0 }),
    ]),
    seccion('comentarios', 'Comentarios finales y esquema', [
      textoLargo('comentarios_finales', 'Comentarios finales y recomendaciones'),
      dibujo('esquema_zonas', 'Esquema de lugares de la edificación que requieren medidas especiales de seguridad'),
      foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
      foto('fotos_danos', 'Fotos de los daños', { max: 20 }),
    ]),
    seccion('comision', 'Comisión de visita', [
      texto('ingeniero_1', 'Ingeniero 1 (nombre — especialidad)', { requerido: true }),
      texto('ingeniero_2', 'Ingeniero 2 (nombre — especialidad)'),
      texto('ingeniero_3', 'Ingeniero 3 (nombre — especialidad)'),
      texto('ingeniero_4', 'Ingeniero 4 (nombre — especialidad)'),
      texto('lider_comision', 'Líder de la comisión', { requerido: true }),
      dibujo('firma_lider', 'Firma del líder de la comisión', { estilo: 'firma' }),
      fechaHora('fecha_inspeccion', 'Fecha y hora de la inspección', { requerido: true }),
    ]),
  ],
};
