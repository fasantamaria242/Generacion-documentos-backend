// Formato de valores compartido por los dos generadores de PDF.

const dd = (n) => String(n).padStart(2, '0');

/** "2026-12-02T14:30:00-03:00" → partes tal como se registró en terreno (sin cambiar de zona horaria). */
export function partesFechaHora(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v ?? '');
  if (!m) return null;
  return { anio: m[1], mes: m[2], dia: m[3], hora: m[4] ?? null, minuto: m[5] ?? null };
}

export function fechaHora(v) {
  const p = partesFechaHora(v);
  if (!p) return v;
  return p.hora ? `${p.dia}-${p.mes}-${p.anio} ${p.hora}:${p.minuto}` : `${p.dia}-${p.mes}-${p.anio}`;
}

export const fecha = (v) => {
  const p = partesFechaHora(v);
  return p ? `${p.dia}-${p.mes}-${p.anio}` : v;
};

export function fechaServidor(d) {
  return `${dd(d.getDate())}-${dd(d.getMonth() + 1)}-${d.getFullYear()} ${dd(d.getHours())}:${dd(d.getMinutes())}`;
}

export const etiquetaDe = (opciones, valor) => opciones?.find((o) => o.valor === valor)?.etiqueta ?? valor;

export const vacio = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);

/** Texto legible de la respuesta de un campo (null si está vacío). */
export function valorTexto(c, v) {
  if (vacio(v)) return null;
  switch (c.tipo) {
    case 'seleccion': return etiquetaDe(c.opciones, v);
    case 'multiple': return v.map((x) => etiquetaDe(c.opciones, x)).join(' · ');
    case 'si_no': return v === 'si' ? 'Sí' : 'No';
    case 'fecha': return fecha(v);
    case 'fecha_hora': return fechaHora(v);
    case 'numero': return String(v).replace('.', ',');
    default: return typeof v === 'object' ? null : String(v);
  }
}
