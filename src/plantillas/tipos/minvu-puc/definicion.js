import {
  seccion, texto, textoLargo, entero, numero, fecha, seleccion, matriz, foto, dibujo, op, SI_NO,
} from '../../campos.js';

/**
 * Ficha Técnica de Daños — Habitacional (MINVU – PUC).
 * Campos y listas tomados de FICHA_MINVU-PUC.xls (incluidas sus listas desplegables).
 */

const RIESGO = op([
  { valor: 'bajo', etiqueta: 'Bajo' },
  { valor: 'bajo_despues_medidas', etiqueta: 'Bajo después de medidas' },
  { valor: 'alto', etiqueta: 'Alto' },
  { valor: 'muy_alto', etiqueta: 'Muy alto' },
]);

export default {
  codigo: 'MINVU_PUC',
  version: '1.0',
  nombre: 'Ficha Técnica de Daños — Habitacional (MINVU-PUC)',
  nombreCorto: 'Ficha MINVU-PUC',
  descripcion: 'Ficha habitacional con daños por elemento (Sí/No), instalaciones y clasificación de habitabilidad por riesgos.',
  fuente: 'Ministerio de Vivienda y Urbanismo – Pontificia Universidad Católica de Chile.',

  columnas: { fecha_inspeccion: 'fecha', direccion: ['tipo_via', 'nombre_via', 'numero', 'numero_depto'], comuna: 'comuna' },
  clasificacion: { campoFinal: 'habitabilidad_final' },

  secciones: [
    seccion('codigos', 'Códigos', [
      texto('codigo_manzana', 'Código manzana'),
      texto('codigo_casa', 'Código casa'),
    ]),
    seccion('s1', '1. Identificación de la propiedad', [
      seleccion('tipo_via', 'Tipo de vía', ['Avda', 'Calle', 'Psje'], { requerido: true }),
      texto('nombre_via', 'Nombre', { requerido: true }),
      entero('numero', 'Número', { min: 0 }),
      texto('numero_depto', 'Depto. / letra'),
      texto('comuna', 'Comuna', { requerido: true }),
      fecha('fecha', 'Fecha', { requerido: true }),
    ]),
    seccion('s2', '2. Tipologías', [
      seleccion('tipologia', 'Tipología', ['Vivienda', 'Edificio', 'Otro'], { requerido: true }),
      entero('n_pisos', 'N° de pisos', { min: 0, requerido: true }),
      seleccion('tipo_agrupacion', 'Tipo de agrupación', ['Aislado', 'Pareado', 'Continuo']),
      seleccion('tipo_vivienda', 'Tipo de vivienda', ['SERVIU', 'Privado', 'Otro']),
      entero('anio_edificacion', 'Año de edificación aproximado', { min: 1500, max: 2100 }),
    ]),
    seccion('s3', '3. Sistema constructivo', [
      seleccion('sistema_constructivo', 'Sistema constructivo', [
        'Albañilería armada', 'Albañilería reforzada', 'Hormigón armado', 'Adobe', 'Madera', 'Otros',
      ], { requerido: true }),
    ]),
    seccion('s4', '4. Daños apreciados en estructura principal y terminaciones', [
      matriz('danos_estructuras', 'Estructuras', [
        'Cimiento / sobrecimiento', 'Radieres', 'Muro albañilería armada', 'Muro albañilería reforzada',
        'Muro hormigón armado', 'Muro medianero', 'Muro exterior / deslindes', 'Antepechos', 'Cadenas / vigas',
        'Pilares', 'Losas hormigón armado', 'Entramados horizontales', 'Estructura techumbre',
        'Frontones - antetechos', 'Subterráneo estacionamiento',
      ], SI_NO, { requerido: true, fotoSi: ['si'], fotoOpcional: true }),
      matriz('danos_terminaciones', 'Terminaciones', [
        'Pavimentos interiores', 'Tabiquerías interiores', 'Marcos y puertas exteriores', 'Marcos y puertas interiores',
        'Marcos y ventanas', 'Terraza / balcón / baranda', 'Escaleras interiores', 'Escaleras exteriores', 'Cubierta',
        'Aleros', 'Cielos', 'Canales', 'Ascensores', 'Copa de agua o estanque',
      ], SI_NO, { requerido: true }),
    ], { ayuda: 'SÍ = presenta daño visible; NO = no presenta daño visible.' }),
    seccion('s5', '5. Daños apreciados en instalaciones', [
      matriz('danos_redes', 'Instalaciones de redes', ['Agua potable', 'Alcantarillado', 'Electricidad', 'Gas'], SI_NO, { requerido: true }),
      matriz('danos_artefactos', 'Artefactos', ['Sanitarios', 'Eléctricos', 'Cálefon', 'Nichos gas'], SI_NO, { requerido: true }),
    ]),
    seccion('s6', '6. Habitabilidad', [
      seleccion('habitabilidad_estado', 'Estado de habitabilidad', ['Habitable', 'No habitable', 'Colapso parcial', 'Colapso total'], { requerido: true }),
    ]),
    seccion('s7', '7. Otras consideraciones u observaciones', [
      textoLargo('observaciones', 'Observaciones (especifique aquí las acciones marcadas con *)'),
      texto('nombre_revisor', 'Nombre del revisor', { requerido: true }),
      texto('email_revisor', 'Email del revisor', { formato: 'email' }),
      dibujo('firma_revisor', 'Firma del revisor', { estilo: 'firma' }),
      texto('nombre_propietario', 'Nombre del propietario'),
      texto('rut_propietario', 'RUT del propietario', { formato: 'rut' }),
      dibujo('firma_propietario', 'Firma del propietario', { estilo: 'firma' }),
    ]),
    seccion('s8', '8. Tipo de inspección', [
      seleccion('se_inspecciono', 'Se inspeccionó', ['Exterior solamente', 'Parcial', 'Completa interior exterior']),
      seleccion('por_que_no', 'Por qué no se inspeccionó', ['No se permitió', 'Desocupada', 'Colapso', 'Demolida', 'Otro motivo']),
      texto('por_que_no_cual', '¿Cuál? (en caso de otro motivo)', { visibleSi: { campo: 'por_que_no', valor: 'otro_motivo' }, requerido: true }),
    ]),
    seccion('s9', '9. Identificación de la edificación', [
      seleccion('uso_predominante', 'Uso predominante', [
        'Residencial', 'Residencial mixto', 'Vivienda colectiva', 'Comercio', 'Equipamiento', 'Oficinas', 'Bodega', 'Otros',
      ]),
      numero('m2_construidos', 'M² construidos (aprox.)', { min: 0 }),
      numero('m2_terreno', 'M² de terreno (aprox.)', { min: 0 }),
    ]),
    seccion('s10', '10. Porcentaje global de daños de la edificación', [
      seleccion('porcentaje_global', 'Porcentaje global de daños', [
        'No hay daños', '0% - 10%', '10% - 30%', '30% - 60%', '60% - 100%', '100% (completamente dañado)',
      ], { requerido: true }),
    ]),
    seccion('s11', '11. Clasificación de habitabilidad', [
      seleccion('riesgo_estabilidad', 'Riesgo de estabilidad', RIESGO, { requerido: true }),
      seleccion('riesgo_geotecnico', 'Riesgo geotécnico', RIESGO, { requerido: true }),
      seleccion('riesgo_estructural', 'Riesgo estructural', RIESGO, { requerido: true }),
      seleccion('riesgo_no_estructural', 'Riesgo no estructural', RIESGO.slice(0, 3), { requerido: true }),
      seleccion('habitabilidad_final', 'Habitabilidad', [
        { valor: 'habitable', etiqueta: 'Habitable (con los 4 riesgos BAJO)', color: 'verde' },
        { valor: 'uso_restringido', etiqueta: 'Uso restringido (con 1 BAJO después de medidas)', color: 'amarillo' },
        { valor: 'no_habitable', etiqueta: 'No habitable (con 1 riesgo ALTO)', color: 'naranja' },
        { valor: 'peligro_colapso', etiqueta: 'Peligro de colapso (con 1 MUY ALTO o 2 ALTO)', color: 'rojo' },
      ], { requerido: true, esClasificacion: true }),
      matriz('acciones_recomendadas', 'Acciones recomendadas', [
        'Reparación', 'Consolidar estructura', ['demolicion', 'Demolición (*)'],
      ], SI_NO, { extras: [{ id: 'porcentaje', etiqueta: '%', tipo: 'entero', min: 0, max: 100, siValorEn: ['si'] }] }),
    ], { ayuda: '(*) Especificar en Observaciones.' }),
    seccion('s12', '12. Plano de ubicación y fotografía', [
      dibujo('plano_ubicacion', 'Plano de ubicación'),
      foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
      foto('fotos_danos', 'Fotos de los daños', { max: 15 }),
    ]),
  ],
};
