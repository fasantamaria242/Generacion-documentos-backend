/**
 * Posiciones sobre la Ficha Técnica de Daños MINVU-PUC original (A5, 420 × 595 pt).
 * Las respuestas se escriben en las celdas blancas, en MAYÚSCULAS como en la planilla Excel.
 */

const B = 8.3; // de la parte superior de la celda a la línea base del texto
const SI_NO = (r) => (r?.valor === 'si' ? 'SI' : r?.valor === 'no' ? 'NO' : '');

const columnas = (cx, tops, filas) => Object.fromEntries(filas.map((f, i) => [f, [cx, tops[i]]]).filter(([f]) => f));

const FILAS_EST = [242.1, 253.9, 265.7, 277.4, 289.2];
const FILAS_TERM = [312.7, 324.5, 336.3, 348.0, 359.8];

export default {
  size: 6.5,
  elementos: [
    // Encabezado
    { t: 'texto', campo: 'codigo_manzana', p: 0, x: 334, base: 82, w: 28, size: 5 },
    { t: 'texto', campo: 'codigo_casa', p: 0, x: 364, base: 82, w: 22, size: 5 },
    // 1. Identificación de la propiedad
    { t: 'texto', campo: 'tipo_via', p: 0, x: 80, base: 112.9 + B, w: 105, mayus: true },
    { t: 'texto', campo: 'nombre_via', p: 0, x: 80, base: 124.7 + B, w: 105, mayus: true },
    { t: 'texto', campo: 'numero', p: 0, x: 80, base: 136.4 + B, w: 62 },
    { t: 'texto', campo: 'numero_depto', p: 0, x: 152, base: 136.4 + B, w: 34, mayus: true },
    { t: 'texto', campo: 'comuna', p: 0, x: 67.5, base: 171.7 + B, w: 51, mayus: true },
    { t: 'texto', campo: 'fecha', p: 0, x: 144, base: 171.7 + B, w: 43 },
    // 2. Tipologías
    { t: 'texto', campo: 'tipologia', p: 0, x: 235, base: 101.1 + B, w: 150, mayus: true },
    { t: 'texto', campo: 'n_pisos', p: 0, x: 235, base: 112.9 + B, w: 150 },
    { t: 'texto', campo: 'tipo_agrupacion', p: 0, x: 202, base: 136.4 + B, w: 183, mayus: true },
    { t: 'texto', campo: 'tipo_vivienda', p: 0, x: 202, base: 160.0 + B, w: 183, mayus: true },
    { t: 'texto', campo: 'anio_edificacion', p: 0, x: 301, base: 171.7 + B, w: 84 },
    // 3. Sistema constructivo
    { t: 'texto', campo: 'sistema_constructivo', p: 0, x: 134, base: 201.0 + B, w: 250, mayus: true },
    // 4. Daños apreciados (SI / NO en la celda de cada elemento)
    {
      t: 'celdas', campo: 'danos_estructuras', p: 0, dy: B, texto: SI_NO,
      celdas: {
        ...columnas(142, FILAS_EST, ['cimiento_sobrecimiento', 'radieres', 'muro_albanileria_armada', 'muro_albanileria_reforzada', 'muro_hormigon_armado']),
        ...columnas(254.4, FILAS_EST, ['muro_medianero', 'muro_exterior_deslindes', 'antepechos', 'cadenas_vigas', 'pilares']),
        ...columnas(375.8, FILAS_EST, ['losas_hormigon_armado', 'entramados_horizontales', 'estructura_techumbre', 'frontones_antetechos', 'subterraneo_estacionamiento']),
      },
    },
    {
      t: 'celdas', campo: 'danos_terminaciones', p: 0, dy: B, texto: SI_NO,
      celdas: {
        ...columnas(142, FILAS_TERM, ['pavimentos_interiores', 'tabiquerias_interiores', 'marcos_y_puertas_exteriores', 'marcos_y_puertas_interiores', 'marcos_y_ventanas']),
        ...columnas(254.4, FILAS_TERM, ['terraza_balcon_baranda', 'escaleras_interiores', 'escaleras_exteriores', 'cubierta', 'aleros']),
        ...columnas(375.8, FILAS_TERM, ['cielos', 'canales', 'ascensores', 'copa_de_agua_o_estanque']),
      },
    },
    // 5. Instalaciones
    {
      t: 'celdas', campo: 'danos_redes', p: 0, dy: B, texto: SI_NO,
      celdas: { agua_potable: [98.3, 409.6], alcantarillado: [98.3, 421.4], electricidad: [187.2, 409.6], gas: [187.2, 421.4] },
    },
    {
      t: 'celdas', campo: 'danos_artefactos', p: 0, dy: B, texto: SI_NO,
      celdas: { sanitarios: [276.5, 409.6], electricos: [276.5, 421.4], calefon: [364.8, 409.6], nichos_gas: [364.8, 421.4] },
    },
    // 6. Habitabilidad
    { t: 'texto', campo: 'habitabilidad_estado', p: 0, x: 134, base: 450.7 + B, w: 250, mayus: true },
    // 7. Observaciones (recuadro que sigue en la página 2)
    { t: 'parrafo', campo: 'observaciones', size: 6.5, interlineado: 8.5, cajas: [{ p: 0, x: 36, y: 482, w: 348, h: 56 }, { p: 1, x: 36, y: 54, w: 348, h: 11 }] },
    // Página 2
    { t: 'texto', campo: 'nombre_revisor', p: 1, x: 90, base: 65.9 + B, w: 118, mayus: true },
    { t: 'texto', campo: 'email_revisor', p: 1, x: 90, base: 77.7 + B, w: 118 },
    { t: 'imagen', campo: 'firma_revisor', p: 1, x: 89, y: 90, w: 120, h: 16.5 },
    { t: 'texto', campo: 'nombre_propietario', p: 1, x: 279, base: 65.9 + B, w: 106, mayus: true },
    { t: 'texto', campo: 'rut_propietario', p: 1, x: 279, base: 77.7 + B, w: 106 },
    { t: 'imagen', campo: 'firma_propietario', p: 1, x: 278, y: 90, w: 107, h: 16.5 },
    // 8. Tipo de inspección
    { t: 'texto', campo: 'se_inspecciono', p: 1, x: 36, base: 138.5, w: 138, mayus: true },
    { t: 'texto', campo: 'por_que_no', p: 1, x: 181, base: 138.5, w: 204, mayus: true },
    { t: 'texto', campo: 'por_que_no_cual', p: 1, x: 257, base: 150.5, w: 128, size: 5.5 },
    // 9. Identificación de la edificación
    { t: 'texto', campo: 'uso_predominante', p: 1, x: 101, base: 179.5, w: 74, mayus: true },
    { t: 'texto', campo: 'm2_construidos', p: 1, x: 256, base: 177.3 + B, w: 30 },
    { t: 'texto', campo: 'm2_terreno', p: 1, x: 345, base: 177.3 + B, w: 30 },
    // 10. Porcentaje global
    { t: 'texto', campo: 'porcentaje_global', p: 1, x: 279, base: 212.6 + B, w: 106, mayus: true },
    // 11. Clasificación de habitabilidad
    { t: 'texto', campo: 'riesgo_estabilidad', p: 1, x: 35, base: 268.3, w: 72, mayus: true },
    { t: 'texto', campo: 'riesgo_geotecnico', p: 1, x: 122, base: 268.3, w: 75, mayus: true },
    { t: 'texto', campo: 'riesgo_estructural', p: 1, x: 212, base: 268.3, w: 73, mayus: true },
    { t: 'texto', campo: 'riesgo_no_estructural', p: 1, x: 301, base: 268.3, w: 84, mayus: true },
    { t: 'texto', campo: 'habitabilidad_final', valor: (r) => ({ habitable: 'HABITABLE', uso_restringido: 'USO RESTRINGIDO', no_habitable: 'NO HABITABLE', peligro_colapso: 'PELIGRO DE COLAPSO' })[r.habitabilidad_final], p: 1, x: 101, base: 291.5, w: 106 },
    {
      t: 'celdas', campo: 'acciones_recomendadas', p: 1, dy: B,
      // Se marca X en la columna SI o NO, y el % en su columna.
      celdas: { reparacion: [0, 294.9], consolidar_estructura: [0, 306.7], demolicion: [0, 318.4] },
      columnasSiNo: { si: 348, no: 359, porcentaje: 375 },
    },
    // 12. Plano de ubicación y foto de la fachada
    { t: 'imagen', campo: 'plano_ubicacion', p: 1, x: 34, y: 378, w: 141, h: 147 },
    { t: 'imagen', campo: 'foto_fachada', p: 1, x: 180, y: 378, w: 205, h: 147 },
  ],
};
