import { solicitudInvalida } from '../utils/errores.js';

/**
 * Valida y normaliza body, query y params con esquemas Zod.
 * Los datos ya validados quedan en `req.datos` ({ body, query, params }).
 *
 *   router.post('/', validar({ body: esquemaRegistro }), controlador)
 */
export function validar(esquemas) {
  return (req, _res, next) => {
    const datos = {};
    const errores = [];

    for (const parte of ['body', 'query', 'params']) {
      const esquema = esquemas[parte];
      if (!esquema) continue;
      const r = esquema.safeParse(req[parte] ?? {});
      if (r.success) {
        datos[parte] = r.data;
      } else {
        for (const issue of r.error.issues) {
          errores.push({ ubicacion: parte, campo: issue.path.join('.'), mensaje: issue.message });
        }
      }
    }

    if (errores.length) throw solicitudInvalida('Datos inválidos', errores);
    req.datos = datos;
    next();
  };
}
