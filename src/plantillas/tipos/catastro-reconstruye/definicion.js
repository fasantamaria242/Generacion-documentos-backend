import { seccion, texto, textoLargo, numero, fechaHora, seleccion, multiple, foto, dibujo } from '../../campos.js';

/**
 * Catastro de reconocimiento de daños (Manual de Catastro, Reconstruye, 2010).
 * El manual es una guía gráfica, no una planilla: aquí se convierte en una ficha
 * que registra los patrones de daño 1–10, el espesor de grieta y el nivel
 * (Leve / Grave / Muy grave) según el material.
 */

export const PATRONES = [
  { valor: 'p1', etiqueta: '1. Desprendimiento de adobillo en quincha' },
  { valor: 'p2a', etiqueta: '2a. Puertas descuadradas en paneles no estructurales' },
  { valor: 'p2b', etiqueta: '2b. Puertas descuadradas en paneles estructurales' },
  { valor: 'p3', etiqueta: '3. Hundimiento de techo / volcamiento de estructura, falta de arriostramiento' },
  { valor: 'p4', etiqueta: '4. Ruptura de tabique' },
  { valor: 'p5', etiqueta: '5. Bigote profundo (grieta desde esquinas de vanos)' },
  { valor: 'p6', etiqueta: '6. Grieta horizontal (peligro de volcamiento parcial de muro)' },
  { valor: 'p7', etiqueta: '7. Grieta horizontal, desprendimiento de antetecho' },
  { valor: 'p8', etiqueta: '8. Desprendimiento de unión de muros (peligro de volcamiento de ambos muros)' },
  { valor: 'p9', etiqueta: '9. Ruptura por diferentes materiales' },
  { valor: 'p10', etiqueta: '10. Desaplome (peligro si es ≥ 5 cm)' },
];

export default {
  codigo: 'CATASTRO_RECONSTRUYE',
  version: '1.0',
  nombre: 'Catastro de reconocimiento de daños (Manual Reconstruye)',
  nombreCorto: 'Catastro Reconstruye',
  descripcion: 'Ficha basada en el Manual de Catastro: patrones de daño por material y gravedad de grietas.',
  fuente: 'Manual de Catastro – Reconocimiento de daños, Reconstruye (www.reconstruye.cl), UC 2010. Licencia Creative Commons.',
  aviso: 'Los diagnósticos solo pueden ser hechos por personas técnicamente capacitadas. No debe usarse para auto-diagnóstico.',

  columnas: { fecha_inspeccion: 'fecha_inspeccion', direccion: 'direccion', comuna: 'comuna' },
  clasificacion: { campoFinal: 'nivel_final' },

  secciones: [
    seccion('ubicacion', 'Ubicación', [
      fechaHora('fecha_inspeccion', 'Fecha y hora', { requerido: true }),
      texto('direccion', 'Dirección', { requerido: true }),
      texto('comuna', 'Comuna', { requerido: true }),
    ]),
    seccion('material', 'Material', [
      seleccion('material', 'Material predominante', ['Albañilería', 'Madera', 'Tierra (adobe, quincha)'], { requerido: true }),
    ]),
    seccion('grietas', 'Gravedad de las grietas', [
      numero('espesor_grieta_mm', 'Espesor máximo de grieta (mm)', { min: 0, max: 100 }),
      multiple('elemento_grieta', 'Elemento donde está la grieta', [
        'Pilar (estructural)', 'Viga (estructural)', 'Losa', 'Muro estructural', 'Tabique / albañilería no estructural', 'Solo estuco o pintura',
      ]),
      seleccion('tipo_grieta', 'Tipo de grieta según su ángulo', ['Por flexión (ángulo agudo)', 'Por corte (cerca de 90°)', 'No aplica']),
      multiple('dano_elementos', 'Daño según elemento', [
        { valor: 'pilar_pandeo', etiqueta: 'Pilar: pandeo (grave)' },
        { valor: 'pilar_fierros', etiqueta: 'Pilar: desprendimiento de material y fierros a la vista (muy grave)' },
        { valor: 'losa_diagonales', etiqueta: 'Losa: grietas diagonales desde los extremos (grave)' },
        { valor: 'muro_bigotes', etiqueta: 'Muro: bigotes en esquinas de ventanas (leve)' },
        { valor: 'muro_diagonales', etiqueta: 'Muro: grietas diagonales (grave)' },
      ]),
    ], { ayuda: 'Fisura leve < 0,3 mm; grieta grave 0,3–0,6 mm; grieta muy grave > 0,6 mm. Pique el estuco para ver si la grieta llega a la estructura.' }),
    seccion('patrones', 'Grado de daño según material', [
      multiple('patrones', 'Patrones observados (deje vacío si no observa ninguno)', PATRONES),
      numero('desaplome_cm', 'Desaplome medido (cm)', { min: 0, visibleSi: { campo: 'patrones', contiene: 'p10' } }),
    ], { ayuda: 'Albañilería: leve 2-3-4, grave 5-6-7, muy grave 8-9-10. Madera: leve 2-3-4, grave 5-6, muy grave 8-9-10. Tierra: leve 1-2-3-4, grave 5-6-7, muy grave 8-9-10.' }),
    seccion('resultado', 'Resultado', [
      seleccion('nivel_final', 'Nivel de daño', [
        { valor: 'sin_dano', etiqueta: 'Sin daño', color: 'verde' },
        { valor: 'leve', etiqueta: 'Leve', color: 'verde' },
        { valor: 'grave', etiqueta: 'Grave', color: 'amarillo' },
        { valor: 'muy_grave', etiqueta: 'Muy grave', color: 'rojo' },
      ], { requerido: true, esClasificacion: true }),
      textoLargo('observaciones', 'Observaciones'),
      dibujo('croquis', 'Croquis'),
      foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
      foto('fotos_danos', 'Fotos de los daños', { max: 15 }),
    ]),
  ],
};
