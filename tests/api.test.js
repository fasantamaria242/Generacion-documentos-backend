// Pruebas de integración contra una base Postgres real (DATABASE_URL del .env de pruebas).
// ¡Borra y recrea las tablas! Use una base dedicada, nunca la de producción.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { db } from '../src/db/knex.js';
import eer from '../src/plantillas/tipos/eer/definicion.js';

const app = crearApp();
const api = () => request(app);
const auth = (t) => ({ Authorization: `Bearer ${t}` });

let admin, ana, beto, trabajo;

before(async () => {
  await db.migrate.rollback(undefined, true);
  await db.migrate.latest();
  await db.seed.run();
});
after(() => db.destroy());

test('registro, validación y login', async () => {
  let r = await api().post('/api/auth/registro').send({ nombre: 'A', correo: 'mal', clave: '123' });
  assert.equal(r.status, 400);
  assert.ok(r.body.error.detalles.length >= 3);

  r = await api().post('/api/auth/registro').send({
    nombre: 'Ana Pérez', correo: 'Ana@Test.cl', clave: 'claveSegura1', profesion: 'Ingeniera civil',
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.usuario.correo, 'ana@test.cl');
  assert.equal(r.body.usuario.rol, 'inspector');
  assert.equal(r.body.usuario.clave_hash, undefined);
  ana = r.body;

  r = await api().post('/api/auth/registro').send({ nombre: 'Ana 2', correo: 'ANA@test.cl', clave: 'claveSegura1' });
  assert.equal(r.status, 409);

  r = await api().post('/api/auth/registro').send({ nombre: 'Beto Soto', correo: 'beto@test.cl', clave: 'claveSegura2' });
  beto = r.body;

  r = await api().post('/api/auth/login').send({ correo: 'ana@test.cl', clave: 'incorrecta1' });
  assert.equal(r.status, 401);
  assert.equal(r.body.error.codigo, 'CREDENCIALES_INVALIDAS');

  r = await api().post('/api/auth/login').send({ correo: 'admin@test.cl', clave: 'ClaveAdmin12345' });
  assert.equal(r.status, 200);
  assert.equal(r.body.usuario.rol, 'admin');
  admin = r.body;
});

test('middleware de autenticación', async () => {
  assert.equal((await api().get('/api/auth/me')).status, 401);
  assert.equal((await api().get('/api/auth/me').set(auth('basura'))).body.error.codigo, 'TOKEN_INVALIDO');
  const r = await api().get('/api/auth/me').set(auth(ana.accessToken));
  assert.equal(r.status, 200);
  assert.equal(r.body.usuario.nombre, 'Ana Pérez');
});

test('roles: un inspector no puede listar usuarios', async () => {
  assert.equal((await api().get('/api/usuarios').set(auth(ana.accessToken))).status, 403);
  assert.equal((await api().get(`/api/usuarios/${beto.usuario.id}`).set(auth(ana.accessToken))).status, 403);
  assert.equal((await api().get(`/api/usuarios/${ana.usuario.id}`).set(auth(ana.accessToken))).status, 200);
});

test('refresh con rotación y detección de reutilización', async () => {
  const r1 = await api().post('/api/auth/refresh').send({ refreshToken: ana.refreshToken });
  assert.equal(r1.status, 200);
  assert.notEqual(r1.body.refreshToken, ana.refreshToken);

  // Reusar el token viejo cierra todas las sesiones
  const r2 = await api().post('/api/auth/refresh').send({ refreshToken: ana.refreshToken });
  assert.equal(r2.body.error.codigo, 'REFRESH_REUTILIZADO');
  const r3 = await api().post('/api/auth/refresh').send({ refreshToken: r1.body.refreshToken });
  assert.equal(r3.status, 401);

  ana = (await api().post('/api/auth/login').send({ correo: 'ana@test.cl', clave: 'claveSegura1' })).body;
});

test('trabajos abiertos: cualquier usuario los crea y todos los ven', async () => {
  let r = await api().post('/api/trabajos').set(auth(ana.accessToken)).send({ nombre: 'Sismo Prueba 2026', fecha_evento: '2026-12-01', region: '', descripcion: '' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  trabajo = r.body.trabajo;
  assert.equal(trabajo.creado_por, ana.usuario.id);

  r = await api().post('/api/trabajos').set(auth(beto.accessToken)).send({ nombre: 'sismo prueba 2026' });
  assert.equal(r.status, 409, 'nombre repetido (sin distinguir mayúsculas)');

  r = await api().get('/api/trabajos').set(auth(beto.accessToken));
  const visto = r.body.datos.find((t) => t.id === trabajo.id);
  assert.equal(visto.creado_por_nombre, 'Ana Pérez');
  assert.equal(visto.mi_estado, null);
  assert.equal(visto.documentos, 0);
  r = await api().get('/api/trabajos').set(auth(ana.accessToken));
  assert.equal(r.body.datos.find((t) => t.id === trabajo.id).mi_estado, 'aceptado', 'el creador queda como miembro');

  // Editar: solo el creador o un admin
  assert.equal((await api().patch(`/api/trabajos/${trabajo.id}`).set(auth(beto.accessToken)).send({ region: 'X' })).status, 403);
  r = await api().patch(`/api/trabajos/${trabajo.id}`).set(auth(ana.accessToken)).send({ region: 'Valparaíso' });
  assert.equal(r.status, 200);
  assert.equal(r.body.trabajo.region, 'Valparaíso');

  // Beto se une al usar el trabajo en un documento
  r = await api().post('/api/documentos').set(auth(beto.accessToken)).send({ codigo: codigo(), tipo: 'EER', trabajo_id: trabajo.id });
  assert.equal(r.status, 201);
  await api().delete(`/api/documentos/${r.body.documento.id}`).set(auth(beto.accessToken));

  r = await api().get('/api/usuarios/me/companeros').set(auth(ana.accessToken));
  assert.equal(r.body.datos.length, 1);
  assert.equal(r.body.datos[0].nombre, 'Beto Soto');
});

// ---------------------------------------------------------------------------
// Documentos (planillas llenadas), fotos y búsqueda
// ---------------------------------------------------------------------------
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const codigo = () => `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const subirFoto = (token, docId, campo, referencia) => {
  const r = api().post(`/api/documentos/${docId}/fotos`).set(auth(token)).field('campo', campo);
  if (referencia) r.field('referencia', referencia);
  return r.attach('archivo', PNG, { filename: 'foto.png', contentType: 'image/png' });
};

const todasEn = (filas, valor = 'ninguno') => Object.fromEntries(filas.map((f) => [f.id, { valor }]));
const respuestasEER = {
  fecha_inspeccion: '2026-12-02T14:30:00-03:00',
  areas_inspeccionadas: 'exterior_e_interior',
  direccion: 'Av. Brasil 1234',
  comuna: 'Valparaíso',
  sistema_estructural: 'hormigon_armado',
  pisos_sobre_terreno: 3,
  criterios_detencion: Object.fromEntries(
    ['colapso_total_o_parcial', 'edificio_o_piso_inclinado_desplomado', 'edificio_desplazado_de_su_fundacion',
      'peligro_de_caida_de_elementos_sobre_zonas_de_transito', 'falla_de_terreno_o_talud_que_amenaza_la_edificacion']
      .map((k) => [k, { valor: 'no' }]),
  ),
  elementos_estructurales: {
    ...todasEn(eer.secciones.find((x) => x.id === 'E').campos[0].filasSegun.filas.hormigon_armado),
    columnas: { valor: 'severo', extension: 'localizado', ubicacion: 'Piso 1, eje B' },
  },
  elementos_no_estructurales: todasEn(eer.secciones.find((x) => x.id === 'F').campos[0].filas),
  suelo_entorno: todasEn(eer.secciones.find((x) => x.id === 'G').campos[0].filas),
  color_final: 'rojo',
  cartel_instalado: 'no',
};

let docAna, docBeto;

test('tipos de planilla disponibles', async () => {
  const r = await api().get('/api/plantillas/tipos').set(auth(ana.accessToken));
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.datos.map((p) => p.codigo).sort(), [
    'ATC20_DETALLADA', 'ATC20_RAPIDA', 'CATASTRO_RECONSTRUYE', 'DICTUC_REV_D', 'EER', 'MINVU_PUC',
  ]);
  const def = await api().get('/api/plantillas/activa/MINVU_PUC').set(auth(ana.accessToken));
  assert.ok(def.body.plantilla.definicion.secciones.length >= 12);
});

test('sin trabajo: se puede crear y enviar; con trabajo, cualquiera puede usarlo', async () => {
  const sin = (await api().post('/api/auth/registro').send({ nombre: 'Sin Trabajo', correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  let r = await api().post('/api/documentos').set(auth(sin.accessToken)).send({ codigo: codigo(), tipo: 'EER', respuestas: { direccion: 'Calle 1' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.documento.estado, 'borrador');
  const borrador = r.body.documento;

  // Incompleto: falla por la planilla, no por el trabajo
  r = await api().post(`/api/documentos/${borrador.id}/enviar`).set(auth(sin.accessToken)).send({});
  assert.equal(r.status, 400);
  assert.ok(!r.body.error.detalles.some((d) => d.campo === 'trabajo_id'));

  // Completo y sin trabajo: se envía
  const cat = (await api().post('/api/documentos').set(auth(sin.accessToken)).send({
    codigo: codigo(), tipo: 'CATASTRO_RECONSTRUYE',
    respuestas: { fecha_inspeccion: '2026-12-07T10:00:00-03:00', direccion: 'Calle Sin Trabajo 9', comuna: 'Viña del Mar', material: 'madera', nivel_final: 'sin_dano' },
  })).body.documento;
  assert.equal((await subirFoto(sin.accessToken, cat.id, 'foto_fachada')).status, 201);
  r = await api().post(`/api/documentos/${cat.id}/enviar`).set(auth(sin.accessToken)).send({});
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.documento.estado, 'enviado');
  assert.equal(r.body.documento.trabajo_id, null);

  // Cualquier usuario puede asociar un documento a un trabajo abierto
  r = await api().post('/api/documentos').set(auth(sin.accessToken)).send({ codigo: codigo(), tipo: 'EER', trabajo_id: trabajo.id });
  assert.equal(r.status, 201);
  await api().delete(`/api/documentos/${r.body.documento.id}`).set(auth(sin.accessToken));
});

test('validación de respuestas contra la plantilla', async () => {
  let r = await api().post('/api/documentos').set(auth(ana.accessToken))
    .send({ codigo: codigo(), tipo: 'EER', respuestas: { campo_falso: 1, pisos_sobre_terreno: 'tres', sistema_estructural: 'plastico' } });
  assert.equal(r.status, 400);
  const campos = r.body.error.detalles.map((d) => d.campo).sort();
  assert.deepEqual(campos, ['campo_falso', 'pisos_sobre_terreno', 'sistema_estructural']);

  r = await api().post('/api/documentos').set(auth(ana.accessToken))
    .send({ codigo: codigo(), tipo: 'MINVU_PUC', respuestas: { rut_propietario: '12.345.678-9' } });
  assert.equal(r.status, 400, 'RUT con dígito verificador incorrecto');
});

test('flujo completo EER: fotos, validación al enviar y justificación', async () => {
  const cod = codigo();
  let r = await api().post('/api/documentos').set(auth(ana.accessToken))
    .send({ codigo: cod, tipo: 'EER', trabajo_id: trabajo.id, latitud: -33.04, longitud: -71.61, respuestas: { direccion: 'Av. Brasil 1234' } });
  assert.equal(r.status, 201);
  docAna = r.body.documento;

  // Reintento con el mismo código: no duplica
  r = await api().post('/api/documentos').set(auth(ana.accessToken)).send({ codigo: cod, tipo: 'EER' });
  assert.equal(r.status, 200);
  assert.equal(r.body.duplicado, true);

  r = await api().post(`/api/documentos/${docAna.id}/enviar`).set(auth(ana.accessToken)).send({});
  assert.equal(r.status, 400);
  assert.ok(r.body.error.detalles.length > 5);

  r = await api().patch(`/api/documentos/${docAna.id}`).set(auth(ana.accessToken)).send({ respuestas: respuestasEER });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.documento.clasificacion_sugerida, 'amarillo');
  assert.equal(r.body.documento.clasificacion_final, 'rojo');
  assert.equal(r.body.documento.comuna, 'Valparaíso');

  // Faltan fotos: fachada y la del ítem severo
  r = await api().post(`/api/documentos/${docAna.id}/enviar`).set(auth(ana.accessToken)).send({});
  const faltan = r.body.error.detalles.map((d) => d.campo);
  assert.ok(faltan.includes('foto_fachada'));
  assert.ok(faltan.includes('elementos_estructurales.columnas'));
  assert.ok(faltan.includes('justificacion_clasificacion'));

  r = await api().post(`/api/documentos/${docAna.id}/fotos`).set(auth(ana.accessToken)).field('campo', 'foto_fachada')
    .attach('archivo', Buffer.from('esto no es una imagen'), 'x.jpg');
  assert.equal(r.status, 400);
  r = await subirFoto(ana.accessToken, docAna.id, 'fotos_inexistentes');
  assert.equal(r.status, 400);
  r = await subirFoto(ana.accessToken, docAna.id, 'foto_fachada');
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const fotoId = r.body.foto.id;
  r = await subirFoto(ana.accessToken, docAna.id, 'elementos_estructurales', 'columnas');
  assert.equal(r.status, 201);
  r = await subirFoto(ana.accessToken, docAna.id, 'croquis');
  r = await subirFoto(ana.accessToken, docAna.id, 'croquis');
  assert.equal(r.status, 201);
  let det = await api().get(`/api/documentos/${docAna.id}`).set(auth(ana.accessToken));
  assert.equal(det.body.fotos.filter((f) => f.campo === 'croquis').length, 1, 'el croquis se reemplaza');

  r = await api().post(`/api/documentos/${docAna.id}/enviar`).set(auth(ana.accessToken)).send({ justificacion_clasificacion: 'Columna con pandeo de barras' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.documento.estado, 'enviado');
  assert.equal(r.body.documento.color, 'rojo');

  r = await api().patch(`/api/documentos/${docAna.id}`).set(auth(ana.accessToken)).send({ respuestas: {} });
  assert.equal(r.status, 409);

  // Enviado en un trabajo: cualquier usuario con sesión ve sus fotos; sin sesión, no
  r = await api().get(`/api/fotos/${fotoId}/archivo`).set(auth(beto.accessToken));
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/png');
  const sin = (await api().post('/api/auth/login').send({ correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  r = await api().get(`/api/fotos/${fotoId}/archivo`).set(auth(sin.accessToken));
  assert.equal(r.status, 200);
  // Sin sesión también (DOCUMENTOS_PUBLICOS=true por defecto): el documento está enviado en un trabajo
  assert.equal((await api().get(`/api/fotos/${fotoId}/archivo`)).status, 200);
  assert.equal((await api().get(`/api/documentos/${docAna.id}`)).status, 200);
});

test('MINVU: habitabilidad sugerida por riesgos', async () => {
  let r = await api().post('/api/documentos').set(auth(beto.accessToken)).send({
    codigo: codigo(), tipo: 'MINVU_PUC', trabajo_id: trabajo.id,
    respuestas: {
      tipo_via: 'calle', nombre_via: 'Esmeralda', numero: 45, comuna: 'Valparaíso', fecha: '2026-12-05',
      riesgo_estabilidad: 'alto', riesgo_geotecnico: 'bajo', riesgo_estructural: 'alto', riesgo_no_estructural: 'bajo',
      habitabilidad_final: 'peligro_colapso',
    },
  });
  assert.equal(r.status, 201);
  docBeto = r.body.documento;
  assert.equal(docBeto.clasificacion_sugerida, 'peligro_colapso');
  assert.equal(docBeto.direccion, 'Calle Esmeralda 45');
  assert.equal(docBeto.color, 'rojo');
});

test('búsqueda por usuario, tipo y fecha con permisos', async () => {
  let r = await api().get(`/api/documentos?usuarioId=${ana.usuario.id}`).set(auth(admin.accessToken));
  assert.equal(r.body.total, 1);
  assert.equal(r.body.datos[0].usuario_nombre, 'Ana Pérez');
  assert.equal(r.body.datos[0].tipo_nombre, 'EER propia');

  r = await api().get('/api/documentos?tipo=MINVU_PUC').set(auth(admin.accessToken));
  assert.equal(r.body.total, 1);

  r = await api().get('/api/documentos?desde=2026-12-01&hasta=2026-12-03').set(auth(admin.accessToken));
  assert.deepEqual(r.body.datos.map((d) => d.tipo), ['EER']);
  r = await api().get('/api/documentos?desde=2026-12-10&hasta=2026-12-01').set(auth(admin.accessToken));
  assert.equal(r.status, 400);

  // Ana ve su enviado; el borrador MINVU de Beto no
  r = await api().get('/api/documentos').set(auth(ana.accessToken));
  assert.deepEqual(r.body.datos.map((d) => d.tipo), ['EER']);
  // Beto ve el enviado de Ana (mismo trabajo) y su propio borrador
  r = await api().get('/api/documentos').set(auth(beto.accessToken));
  assert.equal(r.body.total, 2);
  r = await api().get('/api/documentos/autores').set(auth(beto.accessToken));
  assert.deepEqual(r.body.datos.map((u) => u.nombre), ['Ana Pérez', 'Beto Soto']);

  r = await api().get(`/api/documentos/resumen?trabajoId=${trabajo.id}`).set(auth(admin.accessToken));
  assert.equal(r.body.porUsuario[0].cambios_clasificacion, 1);
});

test('eliminar borrador borra también sus fotos', async () => {
  const r0 = await subirFoto(beto.accessToken, docBeto.id, 'foto_fachada');
  assert.equal(r0.status, 201);
  let r = await api().delete(`/api/documentos/${docBeto.id}`).set(auth(ana.accessToken));
  assert.equal(r.status, 403);
  r = await api().delete(`/api/documentos/${docBeto.id}`).set(auth(beto.accessToken));
  assert.equal(r.status, 204);
  assert.equal((await db('fotos').where({ documento_id: docBeto.id })).length, 0);
});

test('desactivar usuario invalida su token al instante', async () => {
  let r = await api().patch(`/api/usuarios/${beto.usuario.id}`).set(auth(admin.accessToken)).send({ activo: false });
  assert.equal(r.status, 200);
  r = await api().get('/api/auth/me').set(auth(beto.accessToken));
  assert.equal(r.status, 401);
  r = await api().post('/api/auth/login').send({ correo: 'beto@test.cl', clave: 'claveSegura2' });
  assert.equal(r.body.error.codigo, 'USUARIO_INACTIVO');
});

test('cambiar clave cierra las otras sesiones', async () => {
  const viejo = ana.accessToken;
  const r = await api().post('/api/auth/cambiar-clave').set(auth(viejo)).send({ claveActual: 'claveSegura1', claveNueva: 'otraClave99' });
  assert.equal(r.status, 200);
  assert.equal((await api().get('/api/auth/me').set(auth(viejo))).body.error.codigo, 'TOKEN_REVOCADO');
  assert.equal((await api().get('/api/auth/me').set(auth(r.body.accessToken))).status, 200);
});

test('consulta pública: solo enviados y sin datos personales', async () => {
  let r = await api().get('/api/publico/documentos?q=brasil');
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 1);
  const d = r.body.datos[0];
  assert.equal(d.color, 'rojo');
  assert.equal(d.clasificacion_etiqueta, 'Rojo — Insegura, no ingresar');
  for (const privado of ['usuario_id', 'usuario_nombre', 'respuestas', 'codigo', 'justificacion_clasificacion']) {
    assert.equal(d[privado], undefined, privado);
  }
  r = await api().get('/api/publico/documentos?tipo=MINVU_PUC');
  assert.equal(r.body.total, 0, 'los borradores no son públicos');
  r = await api().get('/api/publico/tipos');
  assert.equal(r.body.datos.length, 6);
  // Documento de un trabajo: lo abre cualquiera, incluso sin sesión
  assert.equal(d.acceso, true);
  r = await api().get('/api/publico/documentos?q=brasil').set(auth(admin.accessToken));
  assert.equal(r.body.datos[0].acceso, true);
  const sin = (await api().post('/api/auth/login').send({ correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  r = await api().get('/api/publico/documentos?q=brasil').set(auth(sin.accessToken));
  assert.equal(r.body.datos[0].acceso, true, 'documento de un trabajo: lo abre cualquier usuario con sesión');
  r = await api().get('/api/publico/documentos?q=sin trabajo').set(auth(sin.accessToken));
  assert.equal(r.body.datos[0].acceso, true, 'el autor accede a su documento sin trabajo');
  const tercero = (await api().post('/api/auth/registro').send({ nombre: 'Tercera Cuenta', correo: 'tercera@test.cl', clave: 'claveSegura4' })).body;
  r = await api().get('/api/publico/documentos?q=sin trabajo').set(auth(tercero.accessToken));
  assert.equal(r.body.datos[0].acceso, false, 'un documento sin trabajo es privado del autor');
  r = await api().get('/api/publico/documentos').set(auth('token-malo'));
  assert.equal(r.status, 401);
  r = await api().get('/api/publico/estadisticas');
  assert.equal(r.body.porColor.rojo, 1);
});

test('consulta pública de trabajos y sus documentos', async () => {
  let r = await api().get('/api/publico/trabajos?q=sismo prueba');
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 1);
  const t = r.body.datos[0];
  assert.equal(t.id, trabajo.id);
  assert.equal(t.total, 1);
  assert.deepEqual(t.porColor, { verde: 0, amarillo: 0, naranja: 0, rojo: 1 });
  assert.equal(t.fecha_evento, '2026-12-01');
  for (const privado of ['creado_por', 'creado_por_nombre', 'miembros']) assert.equal(t[privado], undefined, privado);

  r = await api().get(`/api/publico/trabajos/${trabajo.id}`);
  assert.equal(r.body.trabajo.nombre, 'Sismo Prueba 2026');
  assert.equal((await api().get('/api/publico/trabajos/00000000-0000-4000-8000-000000000000')).status, 404);

  r = await api().get(`/api/publico/documentos?trabajoId=${trabajo.id}`);
  assert.equal(r.body.total, 1);
  assert.equal(r.body.datos[0].trabajo_id, trabajo.id);
  assert.equal(r.body.datos[0].acceso, true, 'sin sesión también se abre');
  r = await api().get('/api/publico/trabajos?estado=cerrados');
  assert.equal(r.body.total, 0);
});

test('personas de un trabajo, filtro por persona y CSV', async () => {
  const otro = (await api().post('/api/auth/login').send({ correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  let r = await api().get(`/api/trabajos/${trabajo.id}/personas`).set(auth(otro.accessToken));
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.datos, [{ id: ana.usuario.id, nombre: 'Ana Pérez', documentos: 1 }]);
  assert.equal((await api().get(`/api/trabajos/${trabajo.id}/personas`)).status, 200, 'sin sesión también');

  r = await api().get(`/api/publico/documentos?trabajoId=${trabajo.id}&usuarioId=${otro.usuario.id}`).set(auth(otro.accessToken));
  assert.equal(r.body.total, 0);
  r = await api().get(`/api/publico/documentos?trabajoId=${trabajo.id}&usuarioId=${ana.usuario.id}`).set(auth(otro.accessToken));
  assert.equal(r.body.total, 1);
  r = await api().get(`/api/publico/documentos?trabajoId=${trabajo.id}&usuarioId=${otro.usuario.id}`);
  assert.equal(r.body.total, 0, 'el filtro por persona funciona sin sesión');

  r = await api().get(`/api/trabajos/${trabajo.id}/csv`).set(auth(otro.accessToken));
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/csv/);
  assert.match(r.headers['content-disposition'], /Sismo_Prueba_2026_documentos\.csv/);
  const texto = r.text;
  assert.ok(texto.startsWith('\uFEFF'), 'BOM para Excel');
  const lineas = texto.slice(1).trim().split('\r\n');
  assert.equal(lineas.length, 2, 'encabezado + 1 documento');
  const enc = lineas[0].split(';');
  const fila = lineas[1].split(';');
  const valor = (titulo) => fila[enc.findIndex((h) => h.includes(titulo))];
  assert.equal(valor('Inspector'), 'Ana Pérez');
  assert.equal(valor('Dirección'), 'Av. Brasil 1234');
  assert.equal(valor('Latitud'), '-33,04');
  assert.equal(valor('Columnas'), 'Severo');
  assert.equal(valor('Columnas — Ubicación'), 'Piso 1, eje B');
  assert.ok(!enc.some((h) => /croquis|firma|foto de fachada/i.test(h)), 'sin fotos ni dibujos');
  assert.equal(valor('N° de fotos'), '3');
  assert.equal((await api().get(`/api/trabajos/${trabajo.id}/csv`)).status, 200, 'CSV sin sesión');
});

/** Nombres de los archivos de un ZIP (lee el directorio central). */
function entradasZip(buf) {
  let fin = buf.length - 22;
  while (fin >= 0 && buf.readUInt32LE(fin) !== 0x06054b50) fin--;
  const total = buf.readUInt16LE(fin + 10);
  let pos = buf.readUInt32LE(fin + 16);
  const nombres = [];
  for (let i = 0; i < total; i++) {
    const largo = buf.readUInt16LE(pos + 28);
    nombres.push(buf.toString('utf8', pos + 46, pos + 46 + largo));
    pos += 46 + largo + buf.readUInt16LE(pos + 30) + buf.readUInt16LE(pos + 32);
  }
  return nombres;
}

test('ZIP con las fotos del trabajo, por dirección y tipo de foto', async () => {
  const otro = (await api().post('/api/auth/login').send({ correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  const r = await api().get(`/api/trabajos/${trabajo.id}/fotos`).set(auth(otro.accessToken)).buffer(true).parse((res, cb) => {
    const partes = []; res.on('data', (d) => partes.push(d)); res.on('end', () => cb(null, Buffer.concat(partes)));
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'application/zip');
  assert.match(r.headers['content-disposition'], /Sismo_Prueba_2026_fotos\.zip/);
  assert.deepEqual(entradasZip(r.body).sort(), [
    'Av. Brasil 1234, Valparaíso/Croquis (dibujo libre)/01.png',
    'Av. Brasil 1234, Valparaíso/Elementos estructurales - Daño por elemento/Columnas 01.png',
    'Av. Brasil 1234, Valparaíso/Foto de la fachada/01.png',
    'LEAME.txt',
  ]);
  assert.equal((await api().get(`/api/trabajos/${trabajo.id}/fotos`)).status, 200, 'ZIP sin sesión');
  assert.equal((await api().get('/api/trabajos/00000000-0000-4000-8000-000000000000/fotos').set(auth(otro.accessToken))).status, 404);
});

test('PDF del documento con el formato de la planilla', async () => {
  const lista = await api().get('/api/documentos?tipo=EER&estado=enviado').set(auth(admin.accessToken));
  const id = lista.body.datos[0].id;
  const r = await api().get(`/api/documentos/${id}/pdf`).set(auth(admin.accessToken)).buffer(true).parse((res, cb) => {
    const partes = []; res.on('data', (d) => partes.push(d)); res.on('end', () => cb(null, Buffer.concat(partes)));
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'application/pdf');
  assert.match(r.headers['content-disposition'], /EER_av_brasil_1234_2026-12-02\.pdf/);
  assert.equal(r.body.subarray(0, 5).toString(), '%PDF-');
  assert.ok(r.body.length > 3000);
  const otro = (await api().post('/api/auth/login').send({ correo: 'sin@test.cl', clave: 'claveSegura3' })).body;
  assert.equal((await api().get(`/api/documentos/${id}/pdf`).set(auth(otro.accessToken))).status, 200, 'otra cuenta descarga el PDF');
  const sinTrabajo = (await api().get('/api/documentos?q=Sin Trabajo').set(auth(admin.accessToken))).body.datos[0].id;
  assert.equal((await api().get(`/api/documentos/${sinTrabajo}/pdf`).set(auth((await api().post('/api/auth/login').send({ correo: 'tercera@test.cl', clave: 'claveSegura4' })).body.accessToken))).status, 404, 'sin trabajo: privado');
  // Sin sesión: se descarga el de un trabajo, pero no el que no tiene trabajo; y no se puede buscar ni editar
  assert.equal((await api().get(`/api/documentos/${id}/pdf`)).status, 200);
  assert.equal((await api().get(`/api/documentos/${sinTrabajo}/pdf`)).status, 404);
  assert.equal((await api().get(`/api/documentos/${sinTrabajo}`)).status, 404);
  assert.equal((await api().get('/api/documentos')).status, 401);
  assert.equal((await api().patch(`/api/documentos/${id}`).send({ respuestas: {} })).status, 401);
  assert.equal((await api().get('/api/trabajos')).status, 401);
});

test('PDF sobre el formulario original (ATC-20 Rápida) con anexo', async () => {
  const { documento } = (await api().post('/api/documentos').set(auth(admin.accessToken)).send({
    codigo: `DOC-${Date.now()}-atc`, tipo: 'ATC20_RAPIDA', trabajo_id: trabajo.id,
    respuestas: { inspector_id: 'INS-1', direccion: 'Calle Larga 1', posting: 'inspeccionada', condiciones: { colapso: { valor: 'menor' } } },
  })).body;
  const r = await api().get(`/api/documentos/${documento.id}/pdf`).set(auth(admin.accessToken)).buffer(true).parse((res, cb) => {
    const partes = []; res.on('data', (d) => partes.push(d)); res.on('end', () => cb(null, Buffer.concat(partes)));
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.subarray(0, 5).toString(), '%PDF-');
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.load(r.body);
  assert.equal(pdf.getPage(0).getWidth(), 612, 'primera página = formulario ATC-20 (carta)');
  assert.ok(pdf.getPageCount() >= 2, 'formulario + anexo');
});
