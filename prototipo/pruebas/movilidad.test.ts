import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import * as M from '../src/dominio/movilidad.ts'
import { MATEO, ROSA, SOFIA } from '../src/dominio/poblacion.ts'
import * as P from '../src/dominio/recojo.ts'
import { alumnoPor, lista } from '../src/dominio/reglas.ts'
import type { Datos, Marca } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [CARLOS, PATRICIA, OSCAR, GLADYS] = ['99200001', '99300002', '99300004', '98900073']
const al = (d: Datos, id: string) => alumnoPor(d, id)!
const para = (d: Datos, q: string) => d.avisos.filter((x) => x.para === q)
const [M1, M2] = D.moviles
const ok = { dni: M1.dni, revisado: 4 }
/** Recorre la ida completa; `no` son quienes no suben. */
const ida = (d: Datos, no: string[] = []): Datos => {
  let r = M.empezarViaje(d, 'mv1', 'ida', ok, 'Gladys')
  for (const _ of M1.paraderos) { for (const a of M.porMarcar(r, r.moviles[0], 'ida')) r = M.marcarSube(r, 'mv1', a.id, !no.includes(a.id)); r = M.seguirRuta(r, 'mv1', 'ida') }
  return r
}
/** Pide y acepta la vuelta para Mateo, y portería lo registra al salir. */
const conVuelta = () => {
  const p = M.pedirMovil(D, ROSA.dni, { alumno: MATEO, movil: 'mv1', paradero: 'p3', tramo: 'ambos' })
  const d = M.responderPedido(p, p.pedidosMovil[0].id, true)
  const e = P.empezarSalida(d, 'central')
  return P.subirMovil(e, 'mv1', P.alumnosMovil(e, e.moviles[0]).filter((a) => P.estaDentro(e, a)).map((a) => a.id), M1.dni, 'Óscar')[0]
}

test('cupos: un asiento con cinturón por alumno', () => {
  assert.equal(M.libres(M1, 'ida'), M1.asientos - 6)
  assert.equal(M.libres(M1, 'vuelta'), M1.asientos - 5)
  assert.equal(M.libres(M1, 'ambos'), M1.asientos - 6)
  const lleno: Datos = { ...D, moviles: [{ ...M1, asientos: 6 }, M2] }
  assert.throws(() => M.pedirMovil(lleno, ROSA.dni, { alumno: SOFIA, movil: 'mv1', paradero: 'p1', tramo: 'ida' }), /No quedan asientos/)
  // Quien ya viaja puede cambiar de paradero aunque esté llena
  assert.doesNotThrow(() => M.pedirMovil(lleno, ROSA.dni, { alumno: MATEO, movil: 'mv1', paradero: 'p1', tramo: 'ida' }))
})

test('inscripción: la familia pide, el acompañante responde y portería lo sabe', () => {
  const f = { alumno: MATEO, movil: 'mv1', paradero: 'p3', tramo: 'ambos' as const }
  assert.throws(() => M.pedirMovil(D, ROSA.dni, { ...f, tramo: 'ida' }), /Ya viaja así/)
  assert.throws(() => M.pedirMovil(D, ROSA.dni, { ...f, movil: 'mv2', paradero: 'p1' }), /SOAT: venció/)
  assert.throws(() => P.elegirRecojo(D, ROSA.dni, MATEO, { modo: 'movilidad', quien: 'mv1' }, true), /pide su lugar/)
  const p = M.pedirMovil(D, ROSA.dni, f)
  assert.ok(para(p, GLADYS).some((x) => /Cambio de movilidad: Mateo/.test(x.titulo)))
  assert.throws(() => M.pedirMovil(p, ROSA.dni, f), /por responder/)
  assert.throws(() => M.responderPedido(p, p.pedidosMovil[0].id, false), /por qué/)
  const d = M.responderPedido(p, p.pedidosMovil[0].id, true)
  assert.equal(P.planDe(d, al(d, MATEO)).modo, 'movilidad')
  assert.ok(para(d, OSCAR).length && para(d, ROSA.dni).some((x) => /tiene su lugar/.test(x.titulo)))
  const e = M.dejarMovil(d, ROSA.dni, MATEO)
  assert.ok(!M.movilDe(e, MATEO) && P.planDe(e, al(e, MATEO)).modo === 'persona')
})

test('no sale sin documentos, sin su conductor o sin revisar el vehículo', () => {
  assert.throws(() => M.empezarViaje(D, 'mv2', 'ida', { dni: M2.dni, revisado: 4 }, 'x'), /SOAT/)
  assert.throws(() => M.empezarViaje(D, 'mv1', 'ida', { dni: '11111111', revisado: 4 }, 'x'), /conductor/)
  assert.throws(() => M.empezarViaje(D, 'mv1', 'ida', { ...ok, revisado: 3 }, 'x'), /Revisa el vehículo/)
  assert.throws(() => M.empezarViaje(D, 'mv1', 'vuelta', ok, 'x'), /Portería todavía/)
  assert.throws(() => M.empezarViaje({ ...D, moviles: [{ ...M1, anio: 2006 }] }, 'mv1', 'ida', ok, 'x'), /20 años/)
  assert.throws(() => M.empezarViaje({ ...D, hoy: '2027-05-22' }, 'mv1', 'ida', ok, 'x'), /no hay clases/)
})

test('ida: aviso en cada paso y portería cuenta antes de que se vaya', () => {
  const s = M.empezarViaje(D, 'mv1', 'ida', ok, 'Gladys')
  assert.throws(() => M.marcarSube(s, 'mv1', MATEO, true), /no es de este paradero/i)
  assert.throws(() => M.seguirRuta(s, 'mv1', 'ida'), /Falta marcar/)
  const d = ida(D)
  const t = para(d, ROSA.dni).map((x) => x.titulo)
  assert.deepEqual(t.slice(0, 3), ['Mateo subió a la movilidad', 'La movilidad está por llegar', 'La movilidad ya salió'])
  assert.match(para(d, ROSA.dni)[0].detalle, /7:09 a\. m\./)
  assert.throws(() => M.terminarViaje(d, 'mv1', 'ida', false), /asiento por asiento/)
  assert.throws(() => M.recibirRuta(d, 'mv1', '6', 'Óscar'), /todavía no llega/)
  const e = M.terminarViaje(d, 'mv1', 'ida', true)
  assert.equal(M.porRecibir(e, 'central').length, 1)
  const n = Object.keys(M.viajeDe(e, M1, 'ida')!.subio).length
  assert.throws(() => M.recibirRuta(e, 'mv1', String(n - 1), 'Óscar'), /Vuelve a contar/)
  assert.throws(() => M.recibirRuta(e, 'mv1', '', 'Óscar'), /Vuelve a contar/)
  const f = M.recibirRuta(e, 'mv1', String(n), 'Óscar')
  assert.match(para(f, ROSA.dni)[0].titulo, /Mateo llegó al colegio/)
  assert.ok(M.pasosDe(f, al(f, MATEO), 'ida').every((x) => x.hecho))
  assert.equal(M.llegoEn(f, MATEO)!.t, 'Llegó en movilidad, 7:32 a. m.')
})

test('subió y no está en clase: dirección y portería lo buscan', () => {
  const marcas = (d: Datos): Record<string, Marca> => Object.fromEntries(lista(d, 'central-P4-A').map((a) => [a.id, { e: a.id === MATEO ? 'falta' : 'presente' } as Marca]))
  const d = A.tomarAsistencia(ida(D), 'central-P4-A', marcas(D), CARLOS)[0]
  assert.ok(para(d, PATRICIA).some((x) => /Busca ahora a Mateo/.test(x.titulo)) && para(d, OSCAR).some((x) => /Busca ahora/.test(x.titulo)))
  const n = A.tomarAsistencia(ida(D, [MATEO]), 'central-P4-A', marcas(D), CARLOS)[0]
  assert.ok(!para(n, PATRICIA).some((x) => /Busca ahora/.test(x.titulo)))
  assert.ok(para(n, ROSA.dni).some((x) => /no subió a la movilidad/.test(x.titulo)))
})

test('hoy no va: el acompañante no lo espera y, de vuelta, lo recoge su familia', () => {
  assert.throws(() => M.avisarNoVa(D, ROSA.dni, MATEO, 'ida', ''), /motivo/)
  const d = M.avisarNoVa(D, ROSA.dni, MATEO, 'ida', 'Tiene cita médica')
  assert.equal(M.motivoNoVa(d, al(d, MATEO), 'ida'), 'Tiene cita médica')
  const v = ida(d)
  assert.ok(!M.viajeDe(v, M1, 'ida')!.subio[MATEO])
  assert.equal(M.motivoNoVa(M.siVa(d, ROSA.dni, MATEO, 'ida'), al(d, MATEO), 'ida'), '')
  // Con la ruta en marcha, el aviso vale para el día siguiente
  const t = M.avisarNoVa(v, ROSA.dni, MATEO, 'ida', 'Viaje familiar')
  assert.equal(M.motivoNoVa(t, al(t, MATEO), 'ida', '2027-05-18'), 'Viaje familiar')
  const j = A.justificar(D, MATEO, [D.hoy], 'Tiene fiebre')
  assert.match(M.motivoNoVa(j, al(j, MATEO), 'ida'), /avisó que falta/)
  const p = M.pedirMovil(D, ROSA.dni, { alumno: MATEO, movil: 'mv1', paradero: 'p3', tramo: 'ambos' })
  const q = M.avisarNoVa(M.responderPedido(p, p.pedidosMovil[0].id, true), ROSA.dni, MATEO, 'vuelta', 'Lo recoge su papá')
  assert.equal(P.planDe(q, al(q, MATEO)).modo, 'persona')
  assert.ok(!P.alumnosMovil(q, q.moviles[0]).some((a) => a.id === MATEO))
  assert.equal(P.planDe(M.siVa(q, ROSA.dni, MATEO, 'vuelta'), al(q, MATEO)).modo, 'movilidad')
})

test('vuelta: solo con quien portería dejó salir, y se entrega a alguien autorizado', () => {
  let d = conVuelta()
  const m = d.moviles[0]
  d = M.empezarViaje(d, 'mv1', 'vuelta', ok, 'Gladys')
  assert.ok(M.aBordo(d, m, MATEO))
  while (M.orden(m, 'vuelta')[M.viajeDe(d, m, 'vuelta')!.va].id !== 'p3') { for (const a of M.porMarcar(d, m, 'vuelta')) d = M.marcarBaja(d, 'mv1', a.id, a.apoderado); d = M.seguirRuta(d, 'mv1', 'vuelta') }
  assert.throws(() => M.marcarBaja(d, 'mv1', MATEO, 'solo'), /1\.° de secundaria/)
  assert.throws(() => M.marcarBaja(d, 'mv1', MATEO, '12345678'), /no está autorizada/)
  const e = M.marcarBaja(d, 'mv1', MATEO, '98100003')
  assert.match(para(e, ROSA.dni)[0].detalle, /con Carmen Mamani Ccori/)
  // Nadie espera: vuelve al colegio y portería lo tiene de nuevo
  let n = M.nadieEspera(d, 'mv1', MATEO)
  assert.ok(para(n, PATRICIA).some((x) => /Nadie esperaba a Mateo/.test(x.titulo)))
  while (M.viajeDe(n, m, 'vuelta')!.va < m.paraderos.length) { for (const a of M.porMarcar(n, m, 'vuelta')) n = M.marcarBaja(n, 'mv1', a.id, a.apoderado); n = M.seguirRuta(n, 'mv1', 'vuelta') }
  assert.throws(() => M.terminarViaje(n, 'mv1', 'vuelta', false), /asiento por asiento/)
  n = M.terminarViaje(n, 'mv1', 'vuelta', true)
  assert.ok(P.estaDentro(n, al(n, MATEO)) && para(n, OSCAR).some((x) => /Regresó un alumno/.test(x.titulo)))
  assert.doesNotThrow(() => P.entregar(n, MATEO, ROSA.dni, 'Óscar'))
  assert.ok(M.pasosDe(n, al(n, MATEO), 'vuelta').some((x) => x.mal && x.t === 'Regresó al colegio'))
})

test('retrasos: corren todas las horas; un accidente avisa a dirección y tópico', () => {
  const d = M.empezarViaje(D, 'mv1', 'ida', ok, 'Gladys')
  assert.throws(() => M.reportarIncidente(d, 'mv1', 'ida', { que: 'Tráfico o desvío', minutos: '0' }), /cuántos minutos/)
  const e = M.reportarIncidente(d, 'mv1', 'ida', { que: 'Tráfico o desvío', minutos: '20' })
  assert.equal(M.llegaAlas(M1, M.viajeDe(e, M1, 'ida')), '7:52 a. m.')
  assert.ok(para(e, ROSA.dni).some((x) => /20 minutos de retraso/.test(x.titulo)) && para(e, PATRICIA).length)
  const f = M.reportarIncidente(d, 'mv1', 'ida', { que: 'Accidente', minutos: '0' })
  assert.ok(para(f, '99300003').length && para(f, PATRICIA).some((x) => /accidente/.test(x.titulo)))
})

test('registro de una movilidad nueva', () => {
  const f = { placa: 'abc-987', anio: '2020', asientos: '12', ruta: '', conductor: 'Iván Prueba', dni: '98900081', auxiliar: 'Marta Prueba', celular: '900000781', sede: 'central', paraderos: [{ nombre: 'Av. Arequipa, cuadra 30', ida: '06:50', vuelta: '15:10' }, { nombre: 'Av. Petit Thouars, cuadra 20', ida: '07:00', vuelta: '15:00' }], vence: { autorizacion: '2027-12-31', credencial: '2027-12-31', soat: '2027-12-31', revision: '2027-12-31' } }
  const d = M.registrarMovil(D, f)
  assert.equal(d.moviles.at(-1)!.placa, 'ABC-987')
  assert.equal(M.quienResponde(d.moviles.at(-1)!), '99300001')
  for (const [x, e] of [[{ placa: 'A1' }, /placa/], [{ placa: 'BXR-482' }, /ya está/], [{ anio: '2005' }, /20 años/], [{ asientos: '2' }, /asientos/], [{ conductor: 'Iván' }, /apellido/], [{ vence: { ...f.vence, soat: '2027-05-01' } }, /vigentes/], [{ paraderos: [...f.paraderos].reverse() }, /después del anterior/]] as const) assert.throws(() => M.registrarMovil(D, { ...f, ...x }), e)
})
