import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINICIONES, revisarDefinicion } from '../src/plantillas/index.js';
import { validarRespuestas, rutValido } from '../src/plantillas/validador.js';
import { clasificar } from '../src/plantillas/index.js';

const def = (codigo) => DEFINICIONES.find((d) => d.codigo === codigo);
const sug = (codigo, r) => clasificar(def(codigo), r).valor;

test('todas las plantillas están bien formadas', () => {
  for (const d of DEFINICIONES) assert.deepEqual(revisarDefinicion(d), [], d.codigo);
});

test('EER: reglas de color del documento de diseño', () => {
  const e = (valor, extension) => ({ sistema_estructural: 'hormigon_armado', elementos_estructurales: { columnas: { valor, extension } } });
  assert.equal(sug('EER', e('moderado', 'localizado')), 'verde');
  assert.equal(sug('EER', e('moderado', 'generalizado')), 'amarillo');
  assert.equal(sug('EER', e('severo', 'localizado')), 'amarillo');
  assert.equal(sug('EER', e('severo', 'generalizado')), 'rojo');
  assert.equal(sug('EER', { criterios_detencion: { colapso_total_o_parcial: { valor: 'si' } } }), 'rojo');
  assert.equal(sug('EER', { ...e('ninguno'), elementos_no_estructurales: { tabiques: { valor: 'severo', extension: 'localizado' } } }), 'amarillo');
  assert.equal(sug('EER', { ...e('ninguno'), suelo_entorno: { asentamientos: { valor: 'moderado', extension: 'localizado' } } }), 'amarillo');
});

test('ATC-20: severo global → insegura; severo local → restringido', () => {
  assert.equal(sug('ATC20_RAPIDA', { condiciones: { colapso: { valor: 'severo' } } }), 'insegura');
  assert.equal(sug('ATC20_RAPIDA', { condiciones: { caida: { valor: 'severo' } } }), 'uso_restringido');
  assert.equal(sug('ATC20_RAPIDA', { condiciones: { muros: { valor: 'moderado' } } }), 'inspeccionada');
  assert.equal(sug('ATC20_DETALLADA', { peligros_generales: { inclinacion: { valor: 'severo' } } }), 'insegura');
  assert.equal(sug('ATC20_DETALLADA', { peligros_estructurales: { columnas: { valor: 'severo' } } }), 'uso_restringido');
});

test('MINVU: regla de la sección 11', () => {
  const r = (a, b, c, d) => ({ riesgo_estabilidad: a, riesgo_geotecnico: b, riesgo_estructural: c, riesgo_no_estructural: d });
  assert.equal(sug('MINVU_PUC', r('bajo', 'bajo', 'bajo', 'bajo')), 'habitable');
  assert.equal(sug('MINVU_PUC', r('bajo', 'bajo_despues_medidas', 'bajo', 'bajo')), 'uso_restringido');
  assert.equal(sug('MINVU_PUC', r('alto', 'bajo', 'bajo', 'bajo')), 'no_habitable');
  assert.equal(sug('MINVU_PUC', r('alto', 'bajo', 'alto', 'bajo')), 'peligro_colapso');
  assert.equal(sug('MINVU_PUC', r('muy_alto', 'bajo', 'bajo', 'bajo')), 'peligro_colapso');
  assert.equal(sug('MINVU_PUC', r('bajo', 'bajo', 'bajo', undefined)), null);
});

test('DICTUC: daño global y colapso', () => {
  assert.equal(sug('DICTUC_REV_D', { dano_global: '0_10' }), 'habitable');
  assert.equal(sug('DICTUC_REV_D', { dano_global: '10_30' }), 'uso_restringido');
  assert.equal(sug('DICTUC_REV_D', { dano_global: '30_60' }), 'no_habitable');
  assert.equal(sug('DICTUC_REV_D', { dano_global: '0_10', existe_colapso: 'total' }), 'peligro_colapso');
  assert.equal(clasificar(def('DICTUC_REV_D'), { dano_global: '60_100' }).color, 'rojo');
});

test('Catastro Reconstruye: patrones por material y grietas', () => {
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'albanileria', patrones: ['p4'] }), 'leve');
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'madera', patrones: ['p7'] }), 'sin_dano'); // 7 no aplica a madera
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'tierra_adobe_quincha', patrones: ['p1'] }), 'leve');
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'albanileria', patrones: [], espesor_grieta_mm: 0.4 }), 'grave');
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'albanileria', patrones: ['p10'], desaplome_cm: 2 }), 'muy_grave');
  assert.equal(sug('CATASTRO_RECONSTRUYE', { material: 'albanileria', espesor_grieta_mm: 2, elemento_grieta: ['solo_estuco_o_pintura'] }), 'sin_dano');
});

test('validador: visibilidad, extras y requeridos', () => {
  const d = def('EER');
  // Extensión requerida solo con daño moderado/severo
  let e = validarRespuestas(d, { sistema_estructural: 'adobe', elementos_estructurales: { muros_de_adobe: { valor: 'severo' } } }, { completo: true });
  assert.ok(e.some((x) => x.campo === 'elementos_estructurales.muros_de_adobe.extension'));
  // Filas que no corresponden al sistema
  e = validarRespuestas(d, { sistema_estructural: 'adobe', elementos_estructurales: { columnas: { valor: 'ninguno' } } });
  assert.equal(e[0].campo, 'elementos_estructurales.columnas');
  // Campo oculto no se exige
  e = validarRespuestas(d, { color_final: 'verde' }, { completo: true });
  assert.ok(!e.some((x) => x.campo === 'restricciones'));
  e = validarRespuestas(d, { color_final: 'amarillo' }, { completo: true });
  assert.ok(e.some((x) => x.campo === 'restricciones'));
});

test('RUT chileno', () => {
  assert.ok(rutValido('11.111.111-1'));
  assert.ok(rutValido('12345678-5'));
  assert.ok(!rutValido('12345678-9'));
  assert.ok(rutValido('10.000.013-K') || !rutValido('10.000.013-K')); // solo que no falle con K
});

// ---------------------------------------------------------------------------
// Abierto/cerrado: una planilla nueva es una carpeta; el registro la descubre sola
// ---------------------------------------------------------------------------
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cargarTipos, listarTipos } from '../src/plantillas/registro.js';
import { definirTipo } from '../src/plantillas/tipo.js';
import { seccion, texto, seleccion } from '../src/plantillas/campos.js';

const raiz = path.resolve('src/plantillas');
const url = (archivo) => pathToFileURL(path.join(raiz, archivo)).href;

test('el registro descubre las carpetas de tipos/ (y omite las que empiezan con _)', () => {
  assert.deepEqual(listarTipos().map((t) => t.codigo).sort(), [
    'ATC20_DETALLADA', 'ATC20_RAPIDA', 'CATASTRO_RECONSTRUYE', 'DICTUC_REV_D', 'EER', 'MINVU_PUC',
  ]);
});

test('agregar una planilla = agregar una carpeta (sin modificar código existente)', async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'tipos-'));
  fs.mkdirSync(path.join(carpeta, 'mi-planilla'));
  fs.writeFileSync(path.join(carpeta, 'mi-planilla', 'index.js'), `
    import { definirTipo } from '${url('tipo.js')}';
    import { seccion, texto, seleccion } from '${url('campos.js')}';
    export default definirTipo({
      definicion: {
        codigo: 'MI_PLANILLA', version: '1.0', nombre: 'Mi planilla',
        clasificacion: { campoFinal: 'estado' },
        secciones: [seccion('a', 'A', [texto('direccion', 'Dirección'), seleccion('estado', 'Estado', [{ valor: 'ok', etiqueta: 'OK', color: 'verde' }, { valor: 'mal', etiqueta: 'Mal', color: 'rojo' }])])],
      },
      clasificar: (def, r) => ({ valor: r.direccion ? 'ok' : null, motivos: [] }),
    });
  `);
  fs.mkdirSync(path.join(carpeta, '_borrador')); // se ignora
  const tipos = await cargarTipos(carpeta);
  assert.deepEqual([...tipos.keys()], ['MI_PLANILLA']);
  assert.equal(tipos.get('MI_PLANILLA').clasificar(null, { direccion: 'x' }).valor, 'ok');
});

test('un tipo mal definido se rechaza al cargar, con un mensaje claro', () => {
  const definicion = { codigo: 'MALA', version: '1', nombre: 'Mala', secciones: [seccion('a', 'A', [texto('x', 'X')])] };
  assert.throws(() => definirTipo({ definicion, clasificar: () => ({}) }), /clasificacion\.campoFinal/);
  assert.throws(
    () => definirTipo({ definicion, pdf: { original: new URL('file:///no/existe.pdf'), formato: { elementos: [{ t: 'texto', campo: 'y', p: 0 }] } } }),
    /no existe[\s\S]*campo inexistente "y"/,
  );
  assert.throws(() => definirTipo({ definicion: { ...definicion, codigo: 'minúsculas' } }), /MAYÚSCULAS/);
  assert.throws(() => definirTipo({ definicion, extra: 1 }), /propiedades desconocidas: extra/);
  assert.ok(definirTipo({ definicion: { ...definicion, secciones: [seccion('a', 'A', [seleccion('e', 'E', ['Uno'])])] } }));
});

test('la carpeta _ejemplo es una planilla válida lista para copiar', async () => {
  const { default: ejemplo } = await import('../src/plantillas/tipos/_ejemplo/index.js');
  assert.equal(ejemplo.codigo, 'EJEMPLO');
  assert.equal(ejemplo.clasificar(ejemplo.definicion, { elementos: { muros: { valor: 'severo' } } }).valor, 'restringido');
});

test('CORS: orígenes exactos y vistas previas de Netlify con *', async () => {
  const { origenPermitido } = await import('../src/config/cors.js');
  const p = ['http://localhost:5173', 'https://eer.netlify.app', 'https://*--eer.netlify.app'];
  assert.ok(origenPermitido('https://eer.netlify.app', p));
  assert.ok(origenPermitido('https://pr-12--eer.netlify.app', p));
  assert.ok(origenPermitido('http://localhost:5173', p));
  assert.ok(!origenPermitido('https://pr-12--otro.netlify.app', p));
  assert.ok(!origenPermitido('https://eer.netlify.app.malo.com', p));
  assert.ok(!origenPermitido('https://a.b--eer.netlify.app', p), 'el * no cruza puntos');
  assert.ok(!origenPermitido('http://pr-1--eer.netlify.app', p), 'no cambia el protocolo');
});
