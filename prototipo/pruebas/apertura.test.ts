// Apertura del año 2028: pasos previos, nómina final, archivo de 2027 y primeras semanas.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from '../src/dominio/tramites.ts'
import * as A from '../src/dominio/acciones.ts'
import * as P from '../src/dominio/apertura.ts'
import * as S from '../src/dominio/asistencia.ts'
import { esLectivo } from '../src/dominio/base.ts'
import { guardarHorario2028, medirGrado } from '../src/dominio/plan.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const N = P.completarHasta2028(D)
const en = (hoy: string, d: Datos = N): Datos => ({ ...d, hoy })
const al = (d: Datos, id: string) => R.alumnoPor(d, id)!

test('el salto deja la prueba en el primer día de clases, con todos en su nuevo grado', () => {
  assert.equal(N.hoy, '2028-03-13')
  assert.ok(esLectivo(N.hoy))
  assert.deepEqual([MATEO, VALENTINA, SOFIA].map((x) => R.gradoDe(N, al(N, x)).id), ['P5', 'P1', 'S3'])
  assert.equal(D.anio, 2027, 'los datos de partida no cambian')
  for (const s of R.todasSecciones(N)) { const n = R.lista(N, s.id).length; assert.ok(n > 0 && n <= s.aforo, `${s.id}: ${n} de ${s.aforo}`) }
  const ids = R.alumnosDelAnio(N).map((a) => a.id)
  assert.equal(new Set(ids).size, ids.length, 'nadie está dos veces')
})

test('nadie se pierde: cada alumno de 2027 continúa, egresa o se fue', () => {
  const p = N.previo!
  const m = P.resumenMatricula(p)
  assert.equal(m.matriculado + m['no sigue'] + m.egresa, R.alumnosDelAnio(p).length)
  const egresado = R.alumnosDelAnio(p).find((a) => P.estadoMatricula(p, a) === 'egresa')!
  assert.equal(R.alumnoActual(N, egresado.id), undefined)
  assert.equal(R.alumnoPor(N, egresado.id)!.nombres, egresado.nombres, 'se puede consultar en el archivo')
  assert.deepEqual(R.perfilesDe(N, egresado.id), [], 'ya no entra como alumno')
  assert.equal(R.dniOcupado(N, egresado.id), '')
})

test('quien debía 2027 se puso al día o no continúa: nadie arrastra una deuda sin acuerdo', () => {
  assert.deepEqual(N.curso!.saldos, {})
  const p = N.previo!
  for (const a of R.alumnosDelAnio(p)) if (P.estadoMatricula(p, a) === 'matriculado') assert.equal(R.vencidas(p, a).length, 0, a.id)
  assert.ok(R.cobranza(p, R.alumnosDelAnio(p)).morosos.length > 5, 'la deuda de quienes se fueron queda en el archivo')
})

test('el salto paga cada cuota a su tiempo y no deja casos de ejemplo abiertos', () => {
  const p = N.previo!
  assert.ok(R.cuotas(p, al(p, MATEO)).every((c) => c.pago && !c.pago.interes))
  assert.equal(R.cuotas(p, al(p, MATEO)).find((c) => c.id === 'p08')!.pago!.fecha, '2027-08-31')
  assert.equal(N.incidencias.length + N.tramites.length, 0)
  const mio = T.pedir(D, ROSA.dni, { tipo: 'constancia-estudios', alumno: MATEO, motivo: 'Para una beca' })
  assert.deepEqual(P.completarHasta2028(mio[0]).tramites.map((t) => t.codigo), [mio[1]], 'lo que registró quien prueba sigue abierto')
})

test('2027 queda completo: libreta, pagos y convivencia', () => {
  const p = N.previo!
  assert.equal(p.anio, 2027)
  assert.equal(R.situacionDe(p, al(p, MATEO)).estado, 'promovido')
  assert.ok(R.cuotas(p, al(p, MATEO)).every((c) => c.pago))
  const t = P.trayectoria(N, MATEO)
  assert.equal(t.antes!.donde, '4.° de primaria A')
  assert.equal(t.antes!.tutor, 'Carlos Mendoza')
  assert.ok(t.antes!.promedio! > 14)
  assert.deepEqual(P.trayectoria(N, VALENTINA).apoyos, ['Asma leve (inhalador en la mochila)'])
  const nuevo = R.alumnosDelAnio(N).find((a) => a.matricula.tipo === 'ingresante')!
  assert.equal(P.trayectoria(N, nuevo.id).antes, null)
})

test('2028 empieza en cero: notas, asistencia y pensiones con los costos nuevos', () => {
  const a = al(N, MATEO)
  assert.equal(R.promedio(N, a, 0), null)
  const cs = R.cuotas(N, a)
  assert.deepEqual(cs.filter((c) => c.pago).map((c) => c.concepto), ['Matrícula 2028'])
  assert.equal(cs.length, 11)
  assert.equal(cs[1].vence, '2028-03-31')
  assert.equal(R.cobranza(N, R.alumnosDelAnio(N)).vencido, 0)
  assert.deepEqual(S.mesesPorRegistrar(en('2028-04-03')).map((x) => x.mes), [3])
  assert.equal(R.resumenAsistencia(en('2028-03-31'), a, '2028-03-13', '2028-03-31').total, 15)
  assert.equal(R.periodoActual(en('2028-06-01')), 1)
  assert.equal(T.pedir(N, ROSA.dni, { tipo: 'constancia-estudios', alumno: MATEO, motivo: 'Trámite' })[1], 'TR-2028-0001')
})

test('docentes y horario: Carlos conserva sus cursos y nadie dicta a la vez en dos aulas', () => {
  const suyas = R.seccionesDocente(N, '99200001').map((s) => s.id)
  assert.ok(suyas.includes('central-P4-A'))
  assert.ok(!R.lista(N, 'central-P4-A').some((a) => a.id === MATEO), 'recibe a un grupo nuevo')
  for (const f of ['2028-03-13', '2028-03-15']) {
    const usado = new Set<string>()
    for (const s of R.todasSecciones(N).filter((x) => !/-I\d-/.test(x.id))) for (const c of R.horarioDe(N, s, f)) if (c.dni && c.color !== 'gris' && c.largo) for (let h = c.hora; h < c.hora + c.largo; h++) { const k = `${c.dni}|${h}`; assert.ok(!usado.has(k), `${k} ${s.id}`); usado.add(k) }
  }
  assert.ok(R.asistenciaPendiente(N, 'central-P4-A'))
})

test('abrir paso a paso: cada paso avisa lo que falta y la fecha manda', () => {
  const feb = A.irADia(D, '2028-02-14')
  assert.deepEqual(P.pasosApertura(feb).filter((x) => x.listo), [])
  assert.throws(() => P.abrirAnio(feb, 'Patricia'), /desde el mié 1 mar/)
  assert.throws(() => P.completarRecuperacion(A.irADia(D, '2028-02-01'), 'Patricia'), /termina el vie 11 feb/)
  const [r, n] = P.completarRecuperacion(feb, 'Patricia')
  assert.ok(n > 50)
  assert.match(P.pasosApertura(r)[0].detalle, /Falta la información de/)
  const listo = P.seccionesSinInforme(r).reduce((x, s) => P.entregarInforme(x, s.id, {}, 'Docente'), r)
  assert.equal(P.pasosApertura(listo)[0].listo, true)
  assert.throws(() => P.cerrarMatricula(r), /30 días después/)
  assert.throws(() => P.enviarCarpeta(r), /guía para padres de familia/)
  assert.throws(() => P.abrirAnio({ ...listo, hoy: '2028-03-01' }, 'Patricia'), /Falta completar: plan 2028/)
  assert.throws(() => A.irADia(feb, '2028-03-13'), /abrir el año 2028/)
  assert.throws(() => P.abrirAnio(N, 'Patricia'), /ya está abierto/)
})

test('quien no se matricula pierde su lugar, y quien debe solo pasa con un acuerdo', () => {
  // 2027 listo para abrir, pero Rosa no confirmó ni pagó
  const p = N.previo!
  const pagos = Object.fromEntries(Object.entries(p.pagos).filter(([k]) => !k.endsWith('|m28')))
  const sin: Datos = { ...p, ratificaciones: {}, pagos, apertura: { ...p.apertura, matricula: undefined } }
  assert.deepEqual(P.enRiesgo(sin).map((a) => a.nombres).sort(), ['Mateo', 'Sofía', 'Valentina'])
  const c = P.cerrarMatricula(sin)
  assert.ok(c.avisos.some((x) => x.para === ROSA.dni && /Se cerró la matrícula/.test(x.titulo)))
  const n = P.abrirAnio(c, 'Patricia')
  assert.equal(R.alumnoActual(n, MATEO), undefined)
  assert.deepEqual(R.perfilesDe(n, ROSA.dni), ['apoderado'], 'puede entrar a ver su historial')
})

test('cada docente deja la información de sus alumnos y el siguiente la revisa', () => {
  assert.throws(() => P.entregarInforme(D, 'central-P4-A', {}, 'Carlos'), /desde el lun 13 dic/)
  const dic = A.irADia(D, '2027-12-14')
  assert.deepEqual(P.seccionesSinInforme(dic).map((s) => s.id).sort(), ['central-I5-A', 'central-P4-A'])
  assert.throws(() => P.entregarInforme(dic, 'central-P4-A', { [MATEO]: 'bien' }, 'Carlos'), /recomendación para Mateo/)
  const e = P.entregarInforme(dic, 'central-P4-A', { [MATEO]: 'Le motiva explicar a sus compañeros.' }, 'Carlos Mendoza')
  assert.equal(P.informeDe(e, al(e, MATEO)), 'Le motiva explicar a sus compañeros.')
  assert.deepEqual(P.recordarInformes(e)[1], ['Milagros'])
  const n = P.completarHasta2028(e)
  assert.equal(P.trayectoria(n, MATEO).antes!.recomienda, 'Le motiva explicar a sus compañeros.')
  assert.ok(P.trayectoria(n, SOFIA).antes!.recomienda!.length > 20)
  const s = R.seccionPor(n, 'central-P4-A')!
  assert.equal(P.revisada(n, s), false)
  assert.equal(P.revisada(P.marcarRevision(n, s.id), s), true)
  assert.equal(P.revisada({ ...n, hoy: '2028-03-20' }, R.seccionPor(n, 'central-P5-A')!), true)
})

test('nómina en SIAGIE y carpeta de la familia', () => {
  const secs = P.nominasPorAprobar(N)
  assert.equal(secs.length, R.todasSecciones(N).length)
  const [x] = secs
  const pend = { ...N, cambios: { ...N.cambios, [R.lista(N, x.id)[0].id]: { siagie: { estado: 'pendiente' as const } } } }
  assert.throws(() => P.aprobarNominas(pend, [x]), /Primero registra en SIAGIE/)
  assert.equal(P.nominasPorAprobar(P.aprobarNominas(N, secs)).length, 0)
  assert.equal(P.recibirCarpeta(N, ROSA.dni).carpetas[ROSA.dni], N.hoy)
})

test('diagnóstico: lo registra quien dicta el área y se resume por nivel', () => {
  const mios = P.dxDocente(N, '99200001')
  assert.ok(mios.length >= 3 && mios.every((x) => x.area === 'Matemática' && !x.hechos))
  const s = mios[0].s.id
  const l = R.lista(N, s)
  assert.throws(() => P.guardarDx(en('2028-03-10'), s, 'Matemática', { [l[0].id]: 'logrado' }), /clases empezadas/)
  const d = P.guardarDx(N, s, 'Matemática', Object.fromEntries(l.map((a) => [a.id, 'proceso' as const])))
  assert.equal(P.dxDocente(d, '99200001')[0].hechos, l.length)
  const [m] = P.resumenDx(en('2028-04-03', d))
  assert.equal(m.total + m.sin, R.alumnosDelAnio(d).filter((a) => P.tieneDx(R.seccionPor(d, a.seccion)!)).length)
  assert.deepEqual(P.dxDocente(N, '99200002').map((x) => x.area), ['Matemática', 'Comunicación'], 'en inicial, solo 5 años')
})

test('el año 2028 funciona hasta el final: cierre, tardanzas y recuperación en 2029', () => {
  const dic = A.irADia(N, '2028-12-11')
  assert.equal(R.periodoEnCierre(dic), 3)
  assert.equal(R.fechasCierre(dic, 3).libretas, '2028-12-20')
  const fin = A.irADia(N, '2029-01-12')
  const st = R.alumnosDelAnio(fin).map((a) => R.situacionDe(fin, a).estado)
  assert.ok(st.every((x) => x !== 'pendiente'))
  assert.equal(R.recuperacionDe(fin).evalua, '2029-02-12')
})

test('un horario armado con otros límites no queda como desactualizado', () => {
  assert.equal(typeof guardarHorario2028, 'function')
  assert.ok(N.curso!.limites.central.losa >= 2)
  assert.doesNotThrow(() => medirGrado(D, 'norte', 'S1', { n: 2 }))
  assert.equal(R.problemaDe(N, 'central').reglas.losa, N.curso!.limites.central.losa)
})

test('colegio público: abre sin cobros', () => {
  const n = P.completarHasta2028({ ...D, config: { ...D.config, gestion: 'publica' } })
  assert.equal(n.anio, 2028)
  assert.deepEqual(R.cuotas(n, al(n, MATEO)), [])
})
