// Primeros puestos: promedio, empates, permisos y qué se puede compartir.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import * as P from '../src/dominio/puestos.ts'
import { alumnoPor, areasDe, lista, notaArea, seccionPor } from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const S4A = 'central-P4-A'
const al = (d: Datos, id: string) => alumnoPor(d, id)!
const con = (d: Datos, x: Partial<Datos['config']['puestos']>): Datos => ({ ...d, config: { ...d.config, puestos: { ...d.config.puestos, ...x } } })

test('promedio: el de las áreas de la libreta, con dos decimales', () => {
  const a = al(D, MATEO)
  const n = areasDe(D, a).map((x) => notaArea(D, a, 0, x) as number)
  assert.equal(P.promedioDe(D, a, 0), Math.round((n.reduce((x, y) => x + y, 0) / n.length) * 100) / 100)
  assert.equal(P.promedioDe(D, a, 0), 16.38)
})

test('empates comparten puesto y el siguiente se salta', () => {
  const l = P.primeros(D, S4A, 0)
  assert.deepEqual(l.map((x) => x.lugar), [1, 2, 3, 3, 3])
  assert.deepEqual([P.lugarDe(D, al(D, MATEO), 0)!.lugar, P.lugarDe(D, al(D, MATEO), 0)!.con], [3, 2])
  const b = P.primeros(D, 'central-S2-B', 0)
  assert.ok(b.length >= 5 && b.every((x) => x.lugar <= 5))
  assert.equal(P.lugarDe(D, al(D, SOFIA), 0)!.lugar, 5)
  assert.ok(P.orden(D, S4A, 0).every((x, i, t) => !i || x.prom <= t[i - 1].prom))
})

test('solo con periodos cerrados, y quien no está entre los cinco no ve su número', () => {
  assert.deepEqual(P.cerrados(D, S4A), [0])
  assert.equal(P.primeros(D, S4A, 1).length, 0)
  const d = A.irADia(D, '2027-08-16')
  assert.ok(P.cerrados(d, S4A).length <= 2)
  const c: Datos = { ...d, cierres: { ...d.cierres, [`1|${S4A}`]: { fecha: '2027-07-30', por: 'Patricia Salazar' } } }
  assert.equal(P.lugarDe(c, al(c, MATEO), 1), null)
  assert.equal(typeof P.avance(c, al(c, MATEO), 1), 'number')
  const an = P.promedioDe(c, al(c, MATEO), 'anio')!
  assert.ok(Math.abs(an - (P.promedioDe(c, al(c, MATEO), 0)! + P.promedioDe(c, al(c, MATEO), 1)!) / 2) < 0.011)
})

test('con letras no hay puestos, y dirección puede apagarlos', () => {
  assert.equal(P.tienePuestos(D, seccionPor(D, al(D, VALENTINA).seccion)!), false)
  assert.equal(P.tienePuestos(D, seccionPor(D, 'central-P1-A')!), false)
  assert.ok(P.tienePuestos(D, seccionPor(D, S4A)!))
  assert.equal(P.tienePuestos(con(D, { primaria: false }), seccionPor(D, S4A)!), false)
  assert.equal(P.tienePuestos(con(D, { activo: false }), seccionPor(D, 'central-S2-B')!), false)
  assert.equal(P.reciente(con(D, { activo: false }), al(D, MATEO)), null)
  assert.equal(P.reciente(D, al(D, MATEO)), 0)
  assert.equal(P.reciente({ ...D, hoy: '2027-07-01' }, al(D, MATEO)), null)
})

test('otras familias ven el nombre y el promedio solo con permiso', () => {
  const m = P.primeros(D, S4A, 0).find((x) => x.a.id === MATEO)!
  assert.deepEqual([P.paraVer(D, m, []).nombre, P.paraVer(D, m, []).prom], ['', null], 'sin respuesta cuenta como no')
  assert.deepEqual([P.paraVer(D, m, [MATEO]).nombre, P.paraVer(D, m, [MATEO]).prom], ['Mateo Huamán', 16.38])
  const si = P.permitirPuesto(D, MATEO, true, ROSA.dni)
  assert.equal(P.paraVer(si, m, []).prom, 16.38)
  assert.equal(P.paraVer(con(si, { promedios: false }), m, []).prom, null)
  assert.equal(P.paraVer(con(si, { promedios: false }), m, []).nombre, 'Mateo Huamán')
  // El colegio ve a todos, con la marca de quién no quiere aparecer
  assert.deepEqual([P.paraVer(D, m, [], true).nombre, P.paraVer(D, m, [], true).reservado], ['Mateo Huamán', true])
  assert.throws(() => P.permitirPuesto(D, MATEO, true, '99200001'), /su familia/)
  const n = lista(D, S4A).filter((a) => P.visible(D, a)).length
  assert.ok(n > 15 && n < 27)
})

test('si el estudiante no quiere, no se muestra ni se comparte', () => {
  const x = P.primeros(D, 'central-S2-B', 0).find((y) => y.a.id === SOFIA)!
  const d = P.permitirPuesto(P.permitirPuesto(D, SOFIA, true, ROSA.dni), SOFIA, false, SOFIA)
  assert.equal(P.paraVer(d, x, []).nombre, '')
  assert.equal(P.paraVer(P.permitirPuesto(d, SOFIA, true, SOFIA), x, []).nombre, 'Sofía Huamán')
  assert.equal(P.impideCompartir(D, al(D, MATEO), 0), '')
  assert.match(P.impideCompartir(D, al(D, SOFIA), 0), /tres primeros/)
  assert.match(P.impideCompartir({ ...D, verPuesto: { [MATEO]: { alumno: false } } }, al(D, MATEO), 0), /prefiere no aparecer/)
})

test('exonerado cuenta con sus demás áreas; quien no tiene todas las notas no entra', () => {
  const e: Datos = { ...D, exoneraciones: [{ id: 'x', alumno: MATEO, area: 'Educación Física', anio: 2027, tipo: 'total', desde: '2027-03-08', actividad: '', resolucion: '' }] }
  const a = al(e, MATEO)
  const n = areasDe(e, a).filter((x) => x.nombre !== 'Educación Física').map((x) => notaArea(e, a, 0, x) as number)
  assert.equal(P.promedioDe(e, a, 0), Math.round((n.reduce((x, y) => x + y, 0) / n.length) * 100) / 100)
  const sin: Datos = { ...D, notas: { ...D.notas, ...Object.fromEntries([0, 1, 2, 3].map((c) => [`${MATEO}|0|Matemática|${c}`, { v: 'NE', pub: true, rec: 'Estuvo de viaje' }])) } }
  assert.equal(P.promedioDe(sin, al(sin, MATEO), 0), null)
  assert.ok(!P.orden(sin, S4A, 0).some((x) => x.a.id === MATEO))
})

test('una nota rectificada cambia el puesto', () => {
  const d: Datos = { ...D, notas: { ...D.notas, ...Object.fromEntries([0, 1, 2, 3].map((c) => [`${MATEO}|0|Matemática|${c}`, { v: 20, pub: true }])) } }
  assert.ok(P.lugarDe(d, al(d, MATEO), 0)!.prom > 16.38)
  assert.deepEqual([P.lugarDe(D, al(D, MATEO), 0)!.lugar, P.lugarDe(d, al(d, MATEO), 0)!.lugar], [3, 2])
})

test('ordinales y edad', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(P.ordinal), ['1.er', '2.°', '3.er', '4.°', '5.°'])
  assert.equal(P.edadHoy(D, al(D, SOFIA)), 13)
  assert.equal(P.edadHoy({ ...D, hoy: '2027-06-21' }, al(D, SOFIA)), 14)
})
