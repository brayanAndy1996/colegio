import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import * as C from '../src/dominio/cierre.ts'
import { AREAS, CONDUCTA } from '../src/dominio/catalogo.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos, Seccion } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const CARLOS = '99200001'
const MILAGROS = '99200002'
const PATRICIA = '99300002'
const en = (hoy: string, d: Datos = D): Datos => ({ ...d, hoy })
const sec = (id: string) => R.seccionPor(D, id)!
const P4A = sec('central-P4-A')
/** Completa lo que falta y entrega todos los registros de una cuenta. */
function completar(d: Datos, dni: string, per: number): Datos {
  for (const { s, ar } of C.registrosDe(d, dni)) {
    if (R.registroDe(d, per, s, ar.nombre).estado === 'entregado') continue
    for (const f of C.revisarRegistro(d, per, s, ar).faltan) {
      const lit = R.escalaDe(d, s) === 'literal' && ar !== CONDUCTA
      const n = R.notaDe(d, f.a, per, ar.nombre, f.comp)
      d = A.guardarNotas(d, s.id, per, ar.nombre, f.comp, { [f.a.id]: { v: n?.v ?? (lit ? 'B' : 12), pub: false, rec: 'Practicar en casa con material concreto' } }, true)
    }
    d = C.entregarRegistro(d, per, s.id, ar.nombre, dni)
  }
  return d
}
const cerrarTodo = (d: Datos, per: number) => {
  d = completar(completar(d, CARLOS, per), MILAGROS, per)
  const f = R.fechasCierre(d, per)
  d = en(f.entrega, d)
  const { faltan } = C.tablero(d, per)
  if (faltan.length) [d] = C.recordarRegistros(d, per, faltan)
  d = A.pasarDia(d)
  return C.cerrarSecciones(d, per, C.tablero(d, per).listas.map((x) => x.s.id), PATRICIA)[0]
}

test('fechas del cierre: última semana, feriados y semanas de gestión', () => {
  assert.deepEqual([0, 1, 2, 3].map((p) => { const { olvido: _, ...f } = R.fechasCierre(D, p); return Object.values(f) }), [
    ['2027-05-03', '2027-05-07', '2027-05-11', '2027-05-12'],
    ['2027-07-19', '2027-07-23', '2027-07-27', '2027-07-30'],
    ['2027-10-04', '2027-10-07', '2027-10-12', '2027-10-13'],
    ['2027-12-13', '2027-12-17', '2027-12-21', '2027-12-22'],
  ])
  assert.ok(R.cierreDe(D, 0, P4A.id) && !R.cierreDe(D, 1, P4A.id))
  assert.equal(R.periodoEnCierre(D), null)
  assert.equal(R.periodoEnCierre(en('2027-07-19')), 1)
  assert.deepEqual(R.hitos(D).map((x) => x.f), ['2027-06-01', '2027-07-19', '2027-10-18', '2027-12-13', '2028-03-01', '2028-03-13'])
  assert.equal(A.pasarDia(en('2027-07-22')).hoy, '2027-07-26', 'el 23 de julio es feriado')
  assert.equal(A.pasarDia(en('2027-07-27')).hoy, '2027-07-30')
})

test('un registro incompleto no se entrega y uno entregado no se edita', () => {
  const d = en('2027-07-19')
  const mate = AREAS.primaria[0]
  assert.throws(() => C.entregarRegistro(D, 1, P4A.id, 'Matemática', CARLOS), /se abre el lun 19 jul/)
  const f = C.revisarRegistro(d, 1, P4A, mate).faltan
  assert.equal(C.resumenFaltas(f), '3 notas y 1 recomendación')
  assert.throws(() => C.entregarRegistro(d, 1, P4A.id, 'Matemática', CARLOS), /3 notas y 1 recomendación/)
  const r = completar(d, CARLOS, 1)
  assert.equal(R.registroDe(r, 1, P4A, 'Matemática').por, 'Carlos Mendoza')
  assert.throws(() => A.guardarNotas(r, P4A.id, 1, 'Matemática', 0, { [MATEO]: { v: 20, pub: false } }, true), /Ya entregaste/)
  const o = C.devolverRegistro(r, 1, P4A.id, 'Matemática', 'Revisa la nota de Mateo en la competencia 1')
  assert.ok(o.avisos.some((x) => x.para === CARLOS && /devolvió/.test(x.titulo)))
  const c = A.guardarNotas(o, P4A.id, 1, 'Matemática', 0, { [MATEO]: { v: 20, pub: false } }, true)
  assert.equal(R.registroDe(C.entregarRegistro(c, 1, P4A.id, 'Matemática', CARLOS), 1, P4A, 'Matemática').estado, 'entregado')
})

test('dirección cierra solo lo completo y después del fin del periodo', () => {
  let d = en('2027-07-19')
  assert.throws(() => C.cerrarSecciones(d, 1, [P4A.id], PATRICIA), /termina el vie 23 jul/)
  d = en('2027-07-27', d)
  const t = C.tablero(d, 1)
  assert.ok(t.listas.length > 35 && t.listas.length < 60, `listas ${t.listas.length}`)
  assert.throws(() => C.cerrarSecciones(d, 1, [P4A.id], PATRICIA), /falta el registro de/)
  // Los docentes simulados entregan al día siguiente del recordatorio
  const simulados = t.faltan.filter((x) => !R.cargoDe(D, x.s, x.area))
  assert.ok(simulados.length > 3 && simulados.length < 30, `atrasados ${simulados.length}`)
  const [r, n] = C.recordarRegistros(d, 1, t.faltan)
  assert.ok(n > 3)
  assert.throws(() => C.recordarRegistros(r, 1, t.faltan), /Ya se les recordó/)
  assert.ok(C.tablero(A.pasarDia(r), 1).faltan.every((x) => R.cargoDe(D, x.s, x.area)))
})

test('cerrar entrega la libreta, bloquea las notas y avisa a SIAGIE', () => {
  const d = cerrarTodo(en('2027-07-19'), 1)
  assert.equal(C.tablero(d, 1).cerradas.length, R.todasSecciones(D).length)
  const m = R.alumnoPor(d, MATEO)!
  assert.ok(R.avisosDe(d, ROSA.dni, R.hijosDe(d, ROSA.dni)).some((x) => /Libreta del II bimestre/.test(x.titulo) && !x.leido))
  assert.throws(() => A.guardarNotas(d, P4A.id, 1, 'Matemática', 0, { [MATEO]: { v: 20, pub: false } }, true), /rectificación/)
  assert.equal(R.ultimoCerrado(d, P4A.id), 1)
  assert.ok(R.comentarioDe(d, m, 1).length > 10)
  assert.equal(C.porRegistrar(d).length, R.todasSecciones(D).length)
  const s = C.registrarSiagie(d, 1, P4A.id)
  assert.equal(C.porRegistrar(s).length, R.todasSecciones(D).length - 1)
  const csv = C.archivoNotas(s, 1, P4A.id).split('\r\n')
  assert.equal(csv.length, R.lista(d, P4A.id).length + 1)
  assert.ok(csv.every((x) => x.split(';').length >= csv[0].split(';').length))
  assert.ok(!R.libretaRevisada(s, m, 1) && R.libretaRevisada(C.confirmarLibreta(s, MATEO, 1), m, 1))
})

test('la rectificación conserva el historial y reabre SIAGIE', () => {
  const m = R.alumnoPor(D, MATEO)!
  const antes = R.notaDe(D, m, 0, 'Matemática', 0)!.v as number
  const pedir = (x: object) => C.pedirRectificacion(D, CARLOS, { alumno: MATEO, per: 0, area: 'Matemática', comp: 0, a: antes + 1, motivo: 'Error al pasar la nota de la práctica 3', ...x })
  assert.throws(() => pedir({ per: 1 }), /sigue abierto/)
  assert.throws(() => pedir({ a: antes }), /igual a la actual/)
  assert.throws(() => pedir({ a: 9 }), /recomendación/)
  assert.throws(() => pedir({ motivo: 'Error' }), /más detalle/)
  const r = pedir({})
  assert.equal(R.notaDe(r, m, 0, 'Matemática', 0)!.v, antes, 'no cambia hasta que dirección aprueba')
  assert.throws(() => C.pedirRectificacion(r, CARLOS, { alumno: MATEO, per: 0, area: 'Matemática', comp: 0, a: 20, motivo: 'Error al pasar la nota de la práctica 3' }), /pendiente/)
  const id = r.rectificaciones[0].id
  assert.throws(() => C.resolverRectificacion(r, id, false, ''), /por qué/)
  const ok = C.resolverRectificacion(C.registrarSiagie(r, 0, P4A.id), id, true, '')
  assert.equal(R.notaDe(ok, m, 0, 'Matemática', 0)!.v, antes + 1)
  assert.equal(ok.rectificaciones[0].de, antes)
  assert.equal(R.versionLibreta(ok, m, 0), 2)
  assert.ok(C.porRegistrar(ok).some((x) => x.s.id === P4A.id && x.cambios === 1))
  assert.ok(ok.avisos.some((x) => x.para === ROSA.dni && /corrigió/.test(x.titulo)))
  assert.throws(() => C.resolverRectificacion(ok, id, true, ''), /ya se resolvió/)
})

test('no evaluado: pide motivo y no baja el promedio', () => {
  const m = R.alumnoPor(D, MATEO)!
  const poner = (comp: number, v: number | string, rec = '', d = D) => A.guardarNotas(d, P4A.id, 1, 'Matemática', comp, { [MATEO]: { v, rec, pub: false } }, true)
  assert.throws(() => poner(0, 'NE'), /por qué/)
  const d = poner(1, 16, '', poner(0, 'NE', 'Ausencia por salud'))
  assert.equal(R.notaArea(d, m, 1, AREAS.primaria[0]), 16)
  assert.equal(R.combinar(['NE', 'NE']), 'NE')
})

test('condiciones de promoción por grado', () => {
  const areas = (...l: string[]) => l.map((x, i) => ({ nombre: `a${i}`, niveles: x.split('') }))
  const f = (g: Parameters<typeof R.evaluarSituacion>[0], l: { nombre: string; niveles: string[] }[], tras = false) => R.evaluarSituacion(g, l, tras).estado
  assert.equal(f('P1', areas('CC', 'CC', 'CC', 'CC')), 'promovido')
  // 3.° y 5.°: B o más en la mitad o más de cada área
  assert.equal(f('P3', areas('BC', 'BB', 'BB', 'BB')), 'promovido')
  assert.equal(f('P3', areas('BCC', 'BB', 'BB', 'BB')), 'recuperacion')
  assert.equal(f('P3', areas('BCC', 'CC', 'CC', 'CC')), 'permanece')
  // Fin de ciclo: A en la mitad de cuatro áreas y ninguna C
  assert.equal(f('P4', areas('AB', 'AB', 'AB', 'AB', 'BB')), 'promovido')
  assert.equal(f('P4', areas('AB', 'AB', 'AB', 'BB', 'BB')), 'recuperacion')
  assert.equal(f('P4', areas('AB', 'AB', 'AB', 'AB', 'BC')), 'recuperacion')
  assert.equal(f('S2', areas('AB', 'AB', 'AB', 'BB', 'BB')), 'promovido')
  assert.equal(f('S2', areas('BC', 'BC', 'BC', 'BC', 'AA')), 'permanece')
  assert.equal(f('S1', areas('BC', 'BC', 'BC', 'BC')), 'promovido')
  assert.deepEqual(R.evaluarSituacion('P4', areas('AB', 'AB', 'AB', 'BB', 'BC')).recuperar, [{ area: 'a4', comp: 1 }], 'subir la C ya completa cuatro áreas en A')
  assert.deepEqual(R.evaluarSituacion('P4', areas('AB', 'AB', 'BB', 'BB', 'BC')).areas, ['a4', 'a2'])
  // Tras la recuperación
  assert.equal(f('S1', areas('CC', 'BB', 'BB', 'BB'), true), 'promovido')
  assert.equal(R.evaluarSituacion('S1', areas('CC', 'BB', 'BB'), true).cargo, 'a0')
  assert.equal(f('S1', areas('CC', 'CC', 'BB', 'BB'), true), 'permanece')
  assert.equal(f('P3', areas('CC', 'BB', 'BB', 'BB'), true), 'permanece')
  assert.deepEqual([10, 11, 13, 14, 17, 18].map(R.nivelDe), ['C', 'B', 'B', 'A', 'A', 'AD'])
})

test('cierre del año: nota anual, situación final y recuperación', () => {
  assert.equal(R.situacionDe(D, R.alumnoPor(D, MATEO)!).estado, 'pendiente')
  const d = cerrarTodo(en('2027-12-13'), 3)
  const m = R.alumnoPor(d, MATEO)!
  assert.equal(R.notaAnual(d, m, 'Matemática', 0), R.notaDe(d, m, 3, 'Matemática', 0)!.v)
  for (const id of [MATEO, SOFIA]) assert.equal(R.situacionDe(d, R.alumnoPor(d, id)!).estado, 'promovido', id)
  const x = C.resumenAnual(d)
  console.log({ total: x.total, promovidos: x.promovidos, recuperacion: x.recuperacion.length, permanecen: x.permanecen.length, condicionales: x.condicionales.length })
  assert.equal(x.total, x.promovidos + x.recuperacion.length + x.permanecen.length)
  assert.ok(x.recuperacion.length / x.total > 0.05 && x.recuperacion.length / x.total < 0.16)
  const y = x.recuperacion[0]
  const cs = C.porRecuperar(d, y.a)
  assert.ok(cs.length > 0)
  const notas = Object.fromEntries(cs.map((c) => [`${c.area}|${c.comp}`, 15]))
  assert.throws(() => C.registrarRecuperacion(d, y.a.id, notas, PATRICIA), /11 feb/)
  const feb = en(R.recuperacionDe(D).evalua, d)
  assert.throws(() => C.registrarRecuperacion(feb, y.a.id, {}, PATRICIA), /Falta la nota/)
  assert.equal(R.situacionDe(C.registrarRecuperacion(feb, y.a.id, notas, PATRICIA)[0], y.a).estado, 'promovido')
  const mal = Object.fromEntries(cs.map((c) => [`${c.area}|${c.comp}`, 8]))
  const [p] = C.registrarRecuperacion(feb, y.a.id, mal, PATRICIA)
  assert.notEqual(R.situacionDe(p, y.a).estado, 'recuperacion')
  for (const { a } of x.recuperacion) {
    const todo = Object.fromEntries(C.porRecuperar(d, a).map((c) => [`${c.area}|${c.comp}`, 15]))
    assert.equal(R.situacionDe(C.registrarRecuperacion(feb, a.id, todo, PATRICIA)[0], a).estado, 'promovido', a.id)
  }
  // Quien permanece ocupa su mismo grado en 2028
  const q = x.permanecen[0]
  if (q) assert.equal(R.siguienteDe(d, q.a)!.id, R.gradoDe(d, q.a).id)
})

test('si nadie cierra, el año sigue y no quedan vacíos', () => {
  const d = en('2027-09-01')
  assert.equal(C.tablero(d, 1).cerradas.length, R.todasSecciones(D).length)
  for (const s of R.todasSecciones(d) as Seccion[]) for (const ar of [...AREAS[R.gradoDe(d, R.lista(d, s.id)[0]).nivel], CONDUCTA]) assert.equal(C.revisarRegistro(d, 1, s, ar).faltan.length, 0, `${s.id} ${ar.nombre}`)
})

test('un alumno recién matriculado entra al cierre y no lo bloquea', () => {
  const nuevo = (id: string, ingreso: string) => ({ ...R.alumnoPor(D, MATEO)!, id, nombres: 'Lucía', apellidos: 'Torres Vega', apoderado: '98111222', ingreso, ejemplo: undefined })
  const d = { ...en('2027-07-19'), alumnos: [nuevo('99111222', '2027-05-20'), nuevo('99111223', '2027-07-12')] }
  const [a, b] = d.alumnos.map((x) => R.alumnoPor(d, x.id)!)
  const faltan = C.revisarRegistro(d, 1, P4A, AREAS.primaria[0]).faltan.filter((f) => [a.id, b.id].includes(f.a.id))
  assert.equal(faltan.length, 8, 'su docente tiene que calificarlos en las 4 competencias')
  const fin = cerrarTodo(d, 1)
  assert.equal(typeof R.notaDe(fin, a, 1, 'Comunicación', 0)!.v, 'number')
  assert.equal(R.notaDe(fin, b, 1, 'Comunicación', 0)!.v, 'NE', 'ingresó muy tarde para ser evaluado')
  assert.match(R.notaDe(fin, b, 1, 'Comunicación', 0)!.rec!, /Ingresó el lun 12 jul/)
  assert.equal(R.notaDe(fin, a, 0, 'Matemática', 0), null, 'no tiene notas de antes de su ingreso')
})

test('el cierre también funciona con trimestres, una sede y gestión pública', () => {
  const base: Datos = { ...D, config: { ...D.config, periodo: 'trimestre', gestion: 'publica', sedes: D.config.sedes.slice(0, 1) } }
  assert.equal(R.cierreDe(base, 0, P4A.id), null)
  let d = cerrarTodo(en('2027-05-31', base), 0)
  assert.equal(C.tablero(d, 0).cerradas.length, R.todasSecciones(base).length)
  d = cerrarTodo(en('2027-12-13', d), 2)
  assert.equal(R.situacionDe(d, R.alumnoPor(d, MATEO)!).estado, 'promovido')
})
