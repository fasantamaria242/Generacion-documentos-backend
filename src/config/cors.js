/**
 * ¿Puede este origen llamar a la API?
 * Cada patrón es un origen exacto ("https://eer.netlify.app") o lleva un * en el
 * subdominio ("https://*--eer.netlify.app") para aceptar las vistas previas de
 * Netlify (https://pr-12--eer.netlify.app). El * no cruza puntos ni cambia el dominio.
 */
export function origenPermitido(origen, patrones) {
  return patrones.some((p) => {
    if (!p.includes('*')) return p === origen;
    const regex = new RegExp(`^${p.split('*').map(escapar).join('[a-z0-9-]+')}$`, 'i');
    return regex.test(origen);
  });
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
