import { seccion, texto, textoLargo, entero, fechaHora, seleccion, matriz, foto, dibujo } from '../../campos.js';

/**
 * Definición de la planilla: secciones y campos. Se guarda en la base y la app
 * arma el formulario a partir de ella (no hay que tocar el frontend).
 * Tipos de campo disponibles: ver ../../campos.js
 */
export default {
  codigo: 'EJEMPLO', // MAYÚSCULAS y _ ; único entre todas las planillas
  version: '1.0', // súbala si cambia una planilla que ya tiene documentos
  nombre: 'Planilla de ejemplo',
  nombreCorto: 'Ejemplo',
  descripcion: 'Breve descripción que se muestra al elegir el tipo.',
  fuente: 'Institución o documento de origen.',

  // Qué campos alimentan las columnas de búsqueda (dirección, comuna, fecha)
  columnas: { fecha_inspeccion: 'fecha_inspeccion', direccion: 'direccion', comuna: 'comuna' },
  // Campo con la clasificación final (sus opciones llevan color). Omítalo si no clasifica.
  clasificacion: { campoFinal: 'resultado' },

  secciones: [
    seccion('ubicacion', 'Ubicación', [
      fechaHora('fecha_inspeccion', 'Fecha y hora', { requerido: true }),
      texto('direccion', 'Dirección', { requerido: true }),
      texto('comuna', 'Comuna', { requerido: true }),
    ]),
    seccion('danos', 'Daños', [
      entero('pisos', 'N° de pisos', { min: 0 }),
      matriz('elementos', 'Daño por elemento', ['Muros', 'Losas', 'Techumbre'], ['Ninguno', 'Moderado', 'Severo'], {
        requerido: true,
        fotoSi: ['severo'], // pide foto de la fila cuando se marca Severo
      }),
    ]),
    seccion('resultado', 'Resultado', [
      seleccion('resultado', 'Clasificación final', [
        { valor: 'habitable', etiqueta: 'Habitable', color: 'verde' },
        { valor: 'restringido', etiqueta: 'Uso restringido', color: 'amarillo' },
        { valor: 'inhabitable', etiqueta: 'No habitable', color: 'rojo' },
      ], { requerido: true, esClasificacion: true }),
      textoLargo('observaciones', 'Observaciones'),
      dibujo('croquis', 'Croquis'),
      foto('foto_fachada', 'Foto de la fachada', { min: 1, max: 3, requerido: true }),
    ]),
  ],
};
