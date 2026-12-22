/**
 * Utilidades para recorrer y revisar la estructura de una definición de planilla.
 * No conocen ningún tipo de planilla en particular.
 */

/** Recorre todos los campos de una definición (en orden). */
export function* recorrerCampos(definicion) {
  for (const s of definicion.secciones) {
    for (const c of s.campos) yield { seccion: s, campo: c };
  }
}

export function buscarCampo(definicion, id) {
  for (const { campo } of recorrerCampos(definicion)) if (campo.id === id) return campo;
  return null;
}

/** Revisa que una definición esté bien formada. Devuelve una lista de problemas. */
export function revisarDefinicion(def) {
  const errores = [];
  for (const k of ['codigo', 'version', 'nombre']) {
    if (!def?.[k]) errores.push(`Falta "${k}" en la definición`);
  }
  if (!Array.isArray(def?.secciones) || !def.secciones.length) {
    errores.push(`${def?.codigo}: la definición no tiene secciones`);
    return errores;
  }
  if (def.codigo && !/^[A-Z0-9_]{2,40}$/.test(def.codigo)) {
    errores.push(`${def.codigo}: el código debe ir en MAYÚSCULAS, con números o _ (máx. 40)`);
  }

  const ids = new Set();
  for (const { campo } of recorrerCampos(def)) {
    if (ids.has(campo.id)) errores.push(`${def.codigo}: id de campo repetido "${campo.id}"`);
    ids.add(campo.id);
  }
  for (const { campo } of recorrerCampos(def)) {
    const ref = campo.visibleSi?.campo ?? campo.filasSegun?.campo;
    if (ref && !ids.has(ref)) errores.push(`${def.codigo}: "${campo.id}" depende de un campo inexistente "${ref}"`);
    if ((campo.tipo === 'seleccion' || campo.tipo === 'multiple') && !campo.opciones?.length) {
      errores.push(`${def.codigo}: "${campo.id}" no tiene opciones`);
    }
  }
  const cf = def.clasificacion?.campoFinal;
  if (cf && !ids.has(cf)) errores.push(`${def.codigo}: campoFinal "${cf}" no existe`);
  for (const col of Object.values(def.columnas ?? {})) {
    for (const id of [col].flat()) if (!ids.has(id)) errores.push(`${def.codigo}: columna mapea a campo inexistente "${id}"`);
  }
  return errores;
}
