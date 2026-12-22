import { ovalos, codigo } from '../../pdf/ayudas.js';
import { partesFechaHora } from '../../../services/pdf-utiles.js';

/**
 * Posiciones sobre el Formulario de Evaluación de Intensidad de Daños DICTUC Rev. D
 * original (A4, 595 × 842 pt, 4 páginas). Donde el formulario pide un código
 * (1. No 2. Parcial 3. Total, grado 1–5, uso 1–11) se escribe el número.
 */

const caja = (campo, p, x0, top, x1, extra = {}) => ({ t: 'texto', campo, p, x: x0, w: x1 - x0, base: top + 8, alinear: 'centro', ...extra });

const USOS = ['residencial', 'comercial', 'educacional', 'salud', 'hotelero', 'institucional', 'industrial', 'oficinas', 'bodegas', 'estacionamientos', 'otros'];
const NO_PARCIAL_TOTAL = codigo(['no', 'parcial', 'total']);
const SI_NO_ND = codigo(['si', 'no', 'no_determinado']);
const NO_PUNTUAL_GENERAL = codigo(['no', 'puntual', 'general']);
const fecha = (r) => partesFechaHora(r.fecha_inspeccion);
const COLOR = { habitable: 'Verde', uso_restringido: 'Amarillo', no_habitable: 'Naranjo', peligro_colapso: 'Rojo' };
const NIVEL_GLOBAL = { 0: 421.6, '0_10': 430.5, '10_30': 439.4, '30_60': 448.4, '60_100': 457.3 };

// Tabla de porcentajes de elementos estructurales (página 2)
const BORDES_FILAS = [171, 186, 203, 221, 237, 255, 274, 291, 309, 325, 341];
const FILAS_ESTRUCT = ['columnas', 'muros_ha', 'vigas', 'nudos', 'conexiones_soldadas', 'conexiones_apernadas', 'losas', 'techumbres', 'estanques', 'albanileria'];

export default {
  size: 7.5,
  elementos: [
    // N° de formulario en el encabezado de las 4 páginas y en la página 1
    ...[0, 1, 2, 3].map((p) => caja('numero_formulario', p, 240, 103, 338)),
    caja('numero_formulario', 0, 431, 172, 538),

    // Página 1 — Ubicación e inspección
    { t: 'texto', campo: 'direccion', p: 0, x: 152, base: 189, w: 166 },
    { t: 'texto', campo: 'comuna', p: 0, x: 152, base: 205, w: 166 },
    { t: 'texto', campo: 'ciudad', p: 0, x: 152, base: 222, w: 165 },
    ...ovalos('inspeccion', 0, { exteriores_e_interiores: [412.1, 199.7], solo_exterior: [476.3, 199.9], solo_interior: [540.5, 199.9] }),
    ...ovalos('clasificacion_habitabilidad', 0, { habitable: [346.6, 238.6], uso_restringido: [398.8, 238.2], no_habitable: [453.6, 238.2], peligro_colapso: [508.7, 238.2] }),
    // Identificación
    { t: 'texto', campo: 'nombre_edificacion', p: 0, x: 149, base: 281, w: 167 },
    caja('uso_edificacion', 0, 156.5, 340.5, 192.5, { valor: (r) => codigo(USOS)(r.uso_edificacion) }),
    caja('uso_planta_baja', 0, 259.8, 340.5, 300.5, { valor: (r) => codigo(USOS)(r.uso_planta_baja) }),
    caja('niveles_sobre_terreno', 0, 216.8, 358.8, 254.5),
    caja('subterraneos', 0, 216.7, 371, 254.4),
    caja('niveles_sobre_terreno', 0, 274.2, 370.4, 311.9, {
      valor: (r) => (typeof r.niveles_sobre_terreno === 'number' ? String(r.niveles_sobre_terreno + (r.subterraneos ?? 0)) : ''),
    }),
    caja('subterraneo_frente', 0, 170.4, 402.4, 208.2),
    caja('subterraneo_fondo', 0, 170.4, 413.6, 208.2),
    caja('superestructura_frente', 0, 258.2, 402.4, 296),
    caja('superestructura_fondo', 0, 258.2, 413.6, 296),
    // Antigüedad
    caja('anio_recepcion', 0, 238, 446.8, 278.6),
    ...ovalos('reparaciones', 0, { si: [148, 458.5], no: [186.2, 458.5] }),
    { t: 'lineas', campo: 'reparaciones_detalle', p: 0, lineas: [[95, 482.2, 316], [69, 500.1, 314], [69, 518, 314]] },
    ...ovalos('comparacion_1985', 0, { menor: [104.5, 547.6], igual: [158.5, 547.6], mayor: [210.7, 547.6], n_a: [259, 547] }),
    // Descripción de la estructura
    ...ovalos('sistema_ha', 0, { sistema_de_marcos: [477.5, 278.3], prefabricados: [542.2, 278.3], sistema_de_muros: [477.5, 289.6], sistemas_mixtos: [477.6, 299.3] }),
    ...ovalos('albanileria_tipo', 0, { armada: [457, 307.1], confinada: [457, 316.6], no_armada: [457.1, 325.9] }),
    ...ovalos('albanileria_unidad', 0, { ceramico: [540.2, 306.8], fiscal: [540.2, 324.1] }),
    ...ovalos('acero_tipo', 0, { porticos_arriostrados: [493.6, 340.9], porticos_no_arriostrados: [493.6, 352.3] }),
    ...ovalos('acero_conexion', 0, { soldado: [410.2, 360.6], apernado: [481.9, 360.6], mixto: [538.2, 360.6] }),
    ...ovalos('madera_tipo', 0, { porticos_y_paneles_en_madera: [533.6, 376.2], porticos_en_madera_y_paneles_en_otro_material: [533.6, 387.6] }),
    { t: 'lineas', campo: 'estructura_observaciones', p: 0, lineas: [[391, 401.8, 549], [345, 410.7, 547]], size: 7 },
    ...ovalos('sistema_piso', 0, {
      ha_losa_maciza: [471.7, 431.3], ha_losa_aligerada: [529.6, 431.6], ha_celular_modular: [472.2, 442.4], ha_vigas: [529.6, 441.2],
      acero_placas_colaborantes_steel_deck: [529.6, 458.4], acero_vigas_de_seccion_llena: [529.6, 468.8], acero_vigas_reticuladas: [529.6, 479.0],
      madera_vigas: [529.6, 493.8],
    }),
    { t: 'texto', campo: 'sistema_piso_otro', p: 0, x: 361, base: 509, w: 186, size: 7 },
    ...ovalos('sistema_techo', 0, {
      losas_de_hormigon_armado: [438.4, 545.5], cerchas_de_acero: [538.2, 545.5], cerchas_de_madera: [438.4, 555.6], placa_fibrocemento: [538.3, 555.1],
      tejado_cemento_o_ceramico: [439.2, 565.9], placa_zinc_alum: [538.3, 565.4], placas_de_osb: [438.6, 576.2], entablado_artesanal: [538.4, 575.8],
      placa_asfaltica: [439.2, 586.9],
    }),
    { t: 'texto', campo: 'sistema_techo_otro', p: 0, x: 477, base: 589.4, w: 72, size: 7 },
    ...ovalos('tabiqueria', 0, {
      placas_de_fibrocemento: [438.4, 616.6], placas_de_yeso_carton: [539.5, 617], hormigon_celular: [438.4, 625.9], placas_de_osb: [539.5, 626.2],
      placas_mdf: [438.4, 635.8], isomur: [539.5, 636.1], hormigon_con_poliestireno: [438.5, 645.6],
    }),
    { t: 'texto', campo: 'tabiqueria_otro', p: 0, x: 477, base: 649.9, w: 72, size: 7 },
    ...ovalos('marcos_soportantes', 0, { madera: [462, 661.9], aluminio: [462, 672.4] }),
    { t: 'texto', campo: 'marcos_soportantes', valor: (r) => (r.marcos_soportantes?.includes('otro') ? 'Otro' : ''), p: 0, x: 361, base: 685.5, w: 186, size: 7 },
    ...ovalos('revestimiento_exterior', 0, { chapa_ladrillo_ceramico: [442.3, 723.6], muro_cortina: [523, 723.6], estuco_normal_o_arquitectonico: [442.4, 733.9], mamposteria: [442.6, 744.4] }),
    { t: 'texto', campo: 'revestimiento_otro', p: 0, x: 482, base: 739.2, w: 73, size: 7 },
    // Estado general (códigos)
    caja('existe_colapso', 0, 287.6, 627, 316.4, { valor: (r) => NO_PARCIAL_TOTAL(r.existe_colapso) }),
    caja('inclinacion', 0, 287.6, 644.8, 316.4, { valor: (r) => SI_NO_ND(r.inclinacion) }),
    caja('falla_cimentacion', 0, 287.6, 662.5, 316.4, { valor: (r) => SI_NO_ND(r.falla_cimentacion) }),
    caja('falla_estanques', 0, 287.6, 679.1, 316.4, { valor: (r) => NO_PARCIAL_TOTAL(r.falla_estanques) }),
    caja('falla_cabezales', 0, 287.6, 696.3, 316.4, { valor: (r) => NO_PARCIAL_TOTAL(r.falla_cabezales) }),
    caja('falla_talud', 0, 287.6, 721.6, 316.4, { valor: (r) => NO_PUNTUAL_GENERAL(r.falla_talud) }),
    caja('asentamiento_licuefaccion', 0, 287.6, 738.9, 316.4, { valor: (r) => NO_PUNTUAL_GENERAL(r.asentamiento_licuefaccion) }),

    // Página 2 — Daños no estructurales (grado 1–5)
    {
      t: 'celdas', campo: 'danos_no_estructurales', p: 1, dy: 8, texto: (f) => f?.valor ?? '',
      celdas: {
        muros_fachada: [163.4, 170.4], muros_divisorios: [266.2, 170.4], cielos_falsos: [163.4, 187.3], cubiertas_piso: [266.2, 187.0],
        escaleras: [163.4, 205.0], inst_agua: [198.2, 222.1], inst_gas: [294.7, 222.1], inst_electricidad: [198.2, 232.3],
        inst_alcantarillado: [294.7, 232.3], ventanales: [162.5, 250.7], balcones: [266.2, 250.7],
      },
    },
    // Daños estructurales (% por grado)
    {
      t: 'numeros', campo: 'danos_estructurales', p: 1, size: 6.5,
      columnas: { ninguno: 440, leve: 463, moderado: 486.5, fuerte: 510, severo: 530.5, total: 551.5 },
      filas: Object.fromEntries(FILAS_ESTRUCT.map((f, i) => [f, BORDES_FILAS[i + 1] - 4])),
    },
    { t: 'texto', campo: 'estructurales_observaciones', p: 1, x: 393, base: 354.9, w: 165, size: 7 },
    // Porcentaje de daño global
    ...Object.entries({ 0: 338.0, '0_10': 347.3, '10_30': 356.8, '30_60': 366.4, '60_100': 375.6 }).map(([valor, top]) =>
      caja('dano_global', 1, 160.5, top + 0.3, 189.4, { si: (r) => r.dano_global === valor, valor: () => 'X' })),
    {
      t: 'texto', campo: 'dano_global', p: 1, x: 150, w: 30, base: 0, alinear: 'centro',
      valor: (r) => (NIVEL_GLOBAL[r.dano_global] ? 'X' : ''), baseSegun: (r) => NIVEL_GLOBAL[r.dano_global] + 7,
    },
    { t: 'texto', campo: 'clasificacion_habitabilidad', valor: (r) => COLOR[r.clasificacion_habitabilidad], p: 1, x: 196, base: 480, w: 118 },
    ...ovalos('clasificacion_previa', 1, { si: [247, 483.7], no: [288.4, 483.7] }),
    { t: 'texto', campo: 'clasificacion_anterior', p: 1, x: 196, base: 497.8, w: 119 },
    // Medidas de seguridad
    { t: 'lineas', campo: 'visita_de', p: 1, lineas: [[348, 399.7, 560]] },
    ...ovalos('medidas', 1, {
      restringir_paso_de_peatones: [480.1, 411.7], restringir_trafico_vehicular: [479.9, 420.4], apuntalar: [479.9, 429.1],
      evacuar_parcialmente_la_edificacion: [479.9, 437.9], evacuar_totalmente_la_edificacion: [480.4, 446.2], evacuar_edificaciones_vecinas: [480.4, 454.9],
      demoler_elementos_en_peligro_de_caer: [480.4, 463.7], desconectar_energia_electrica: [479.9, 473.2], desconectar_gas: [479.9, 482.3],
      desconectar_agua: [480.1, 491.3], manejo_de_sustancias_peligrosas: [480.1, 500.4],
    }),
    // Condiciones observables
    caja('calidad_construccion', 1, 232.4, 556.5, 261.1, { valor: (r) => codigo(['buena', 'regular', 'mala'])(r.calidad_construccion) }),
    caja('posicion', 1, 188.9, 577.9, 217.6, { valor: (r) => codigo(['esquina', 'intermedia'])(r.posicion) }),
    caja('costados_libres', 1, 283.1, 577.9, 311.9),
    ...ovalos('deficiencias', 1, {
      discontinuidades_verticales: [273, 610.2], alas_o_torres_conectadas_pobremente: [273, 619.6], diferencias_radicales_de_rigidez_entre_pisos: [273, 629.0],
      falta_de_arriostramientos_en_alguna_direccion: [273, 638.5], columnas_de_poca_area_en_relacion_a_las_estructuras_superiores: [273, 648.1],
      falta_de_simetria_estructural: [273, 657.6], irregularidad_entre_plantas: [272.5, 701.6],
      cambios_por_uso_de_la_configuracion_inicial_de_la_edificacion: [272.5, 712.0],
    }),
    ...ovalos('falta_confinamiento', 1, { columnas: [138, 675.7], vigas: [193.3, 675.7], muros_trabas: [272.5, 675.7] }),
    ...ovalos('congestion_barras', 1, { columnas: [138.4, 693], vigas: [193.6, 693] }),
    // Ocupantes y ocupación
    ...ovalos('muertos_heridos', 1, { si: [390.8, 568.4], no: [426.8, 568.4], no_se_sabe: [484.4, 568.2] }),
    caja('n_fallecidos', 1, 490.9, 584.4, 519.8),
    caja('n_heridos', 1, 490.9, 594.7, 519.8),
    caja('en_uso', 1, 487.2, 650.1, 516, { valor: (r) => codigo(['si', 'no'])(r.en_uso) }),
    caja('porcentaje_utilizacion', 1, 487, 667.2, 515.6),
    caja('n_unidades', 1, 487.3, 695.1, 516.1),

    // Páginas 3 y 4 — Comentarios finales y esquema
    // El texto va en la parte superior de la cuadrícula (con fondo blanco para leerse) y el esquema debajo.
    { t: 'parrafo', campo: 'comentarios_finales', size: 8, interlineado: 10.5, fondo: true, cajas: [{ p: 2, x: 72, y: 168, w: 484, h: 160 }, { p: 3, x: 68, y: 168, w: 484, h: 160 }] },
    { t: 'imagen', campo: 'esquema_zonas', p: 2, x: 72, y: 336, w: 484, h: 384 },
    // Comisión
    { t: 'texto', campo: 'ingeniero_1', p: 3, x: 78, base: 380.8, w: 324 },
    { t: 'texto', campo: 'ingeniero_2', p: 3, x: 78, base: 398.7, w: 324 },
    { t: 'texto', campo: 'ingeniero_3', p: 3, x: 78, base: 416.6, w: 324 },
    { t: 'texto', campo: 'ingeniero_4', p: 3, x: 78, base: 434.5, w: 324 },
    { t: 'texto', campo: 'lider_comision', p: 3, x: 148, base: 450.1, w: 157 },
    { t: 'imagen', campo: 'firma_lider', p: 3, x: 449, y: 412, w: 100, h: 34 },
    { t: 'texto', campo: 'clasificacion_habitabilidad', valor: (r) => ({ habitable: 'Habitable (verde)', uso_restringido: 'Uso restringido (amarillo)', no_habitable: 'No habitable (naranjo)', peligro_colapso: 'Peligro de colapso (rojo)' })[r.clasificacion_habitabilidad], p: 3, x: 278, base: 465.8, w: 122, size: 7 },
    caja('fecha_inspeccion', 3, 359, 587.5, 385, { valor: (r) => fecha(r)?.dia }),
    caja('fecha_inspeccion', 3, 390, 587.5, 416, { valor: (r) => fecha(r)?.mes }),
    caja('fecha_inspeccion', 3, 422, 587.5, 469, { valor: (r) => fecha(r)?.anio }),
    caja('fecha_inspeccion', 3, 480, 587.5, 526, { valor: (r) => (fecha(r)?.hora ? `${fecha(r).hora}:${fecha(r).minuto}` : '') }),
  ],
};
