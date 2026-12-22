import { buscarCampo } from './estructura.js';
import { obtenerTipo } from './registro.js';

/**
 * Clasificación sugerida de un documento. La regla la aporta cada tipo de
 * planilla (su función `clasificar`); aquí solo se busca y se completa con la
 * etiqueta y el color de la opción elegida. El inspector decide la final.
 */
export function clasificar(definicion, respuestas) {
  if (!definicion.clasificacion) return null;
  const regla = obtenerTipo(definicion.codigo)?.clasificar;
  if (!regla) return null; // planilla sin clasificación automática
  const { valor, motivos = [] } = regla(definicion, respuestas) ?? {};
  return { ...describir(definicion, valor ?? null), motivos };
}

/** Etiqueta y color de un valor del campo final de clasificación. */
export function describir(definicion, valor) {
  const campo = buscarCampo(definicion, definicion.clasificacion.campoFinal);
  const opcion = campo.opciones.find((o) => o.valor === valor);
  return { valor: opcion?.valor ?? null, etiqueta: opcion?.etiqueta ?? null, color: opcion?.color ?? null };
}
