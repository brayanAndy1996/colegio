import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { GRADO, MAX_HORAS, aulasDe, empleado, horasDe } from '../src/dominio/catalogo.ts'
import * as H from '../src/dominio/horario.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import * as P from '../src/dominio/plan.ts'
import { MATEO, ROSA, SOFIA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos, Nivel } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const PATRICIA = '99300002'
const en = (hoy: string, d: Datos = D): Datos => ({ ...d, hoy })
const SEDES = ['central', 'norte', 'sur']
const fila = (d: Datos, sede: string, g: string) => P.proyeccion(d, sede).find((f) => f.grado === g)!
/** Plan con la segunda sección que le falta a la Sede Norte. */
const conSeccion = P.medirGrado(D, 'norte', 'S1', { n: 2 })
const CONTRATO = { dni: '97000001', nombres: 'elena', apellidos: 'quiroz paz', celular: '912345678', correo: 'elena@correo.example', sede: 'norte' }
function cubrirPlazas(d: Datos): Datos {
  for (let i = 0; i < 20; i++) {
    const p = P.plazasPorCubrir(d)[0]
    if (!p) return d
    d = P.contratar(d, { ...CONTRATO, dni: String(97000001 + i), nombres: ['Elena', 'Mario', 'Irma'][i % 3], area: p.areas[0], sede: p.sede.id }, true)
  }
  throw new Error('no se cubrieron las plazas')
}
function conHorarios(d: Datos): Datos {
  for (const s of SEDES) {
    d = P.prepararHorario2028(d, s)
    const k = P.clave2028(s)
    d = P.guardarHorario2028(A.editarBorrador(d, k, { celdas: H.generar(P.problema2028(d, s, d.borradores[k])) }), s, PATRICIA)
  }
  return d
}
const listo = conHorarios(cubrirPlazas(P.confirmarSecciones(en('2027-10-18', conSeccion))))

test('la proyección cuenta a quienes pasan de grado y detecta el cuello de botella', () => {
  const f = fila(D, 'norte', 'S1')
  assert.equal(f.siguen, R.alumnosDelAnio(D).filter((a) => /^norte-P6/.test(a.seccion)).length)
  assert.match(f.error, /Faltan 23 lugares/)
  assert.deepEqual(P.problemasSecciones(D).length, 1)
  assert.throws(() => P.confirmarSecciones(D), /Sede Norte, 1.° de secundaria/)
  assert.equal(P.sugeridas(f), 2)
  // Nadie se pierde: cada alumno que no egresa está en una sola fila
  const siguen = SEDES.flatMap((s) => P.proyeccion(D, s)).reduce((n, x) => n + x.siguen, 0)
  assert.equal(siguen, R.alumnosDelAnio(D).filter((a) => R.gradoDe(D, a).id !== 'S5').length)
})

test('secciones: aulas disponibles, topes y sugerencia', () => {
  assert.equal(P.problemasSecciones(conSeccion).length, 0)
  assert.equal(P.aulasUsadas(conSeccion, 'norte'), aulasDe('norte'))
  assert.match(P.problemasSecciones(P.medirGrado(conSeccion, 'norte', 'S5', { n: 2 }))[0], /tiene 21 aulas y el plan usa 22/)
  assert.throws(() => P.medirGrado(D, 'norte', 'S1', { aforo: 50 }), /10 a 35/)
  assert.throws(() => P.medirGrado(D, 'norte', 'S1', { n: 0 }), /1 a 4/)
  assert.deepEqual(P.medirGrado(conSeccion, 'norte', 'S1', { n: 1 }).plan.secciones, {}, 'volver a lo de este año no deja rastro')
  assert.equal(P.aulasUsadas(P.sugerirSecciones(D, 'norte')[0], 'norte'), 21)
  // Más secciones, más vacantes para quien postula
  assert.ok(R.vacantes(conSeccion, 2028, 'norte', 'S1').libres + R.vacantes(conSeccion, 2028, 'norte', 'S1').inclusion > 0)
  assert.equal(R.vacantes(D, 2028, 'norte', 'S1').libres, 0)
  assert.equal(P.confirmarSecciones(conSeccion).plan.confirmado, D.hoy)
  assert.equal(P.medirGrado(P.confirmarSecciones(conSeccion), 'norte', 'S1', { aforo: 30 }).plan.confirmado, undefined, 'cambiar obliga a confirmar otra vez')
})

test('nómina: todos tienen sección, nadie se repite y los grupos se mantienen o se mezclan', () => {
  for (const modo of ['mantener', 'equilibrar'] as const) {
    const d = P.repartirAlumnos(conSeccion, modo)
    const n = P.nomina2028(d)
    const ids = [...n.values()].flat().map((e) => e.a.id)
    assert.equal(new Set(ids).size, ids.length)
    assert.equal(ids.length, SEDES.flatMap((s) => P.proyeccion(d, s)).reduce((k, f) => k + f.siguen, 0))
    for (const s of R.secciones2028(d)) assert.ok(n.get(s.id)!.length <= s.aforo, `${modo} ${s.id} ${n.get(s.id)!.length}/${s.aforo}`)
  }
  assert.equal(P.seccion2028De(conSeccion, MATEO)!.nombre, '5.° A', 'el grupo de 4.° A sigue junto')
  assert.equal(P.seccion2028De(conSeccion, SOFIA)!.nombre, '3.° B')
  const m = P.nomina2028(P.repartirAlumnos(conSeccion, 'equilibrar'))
  const [a, b] = ['central-P5-A', 'central-P5-B'].map((x) => P.resumenNomina(conSeccion, m.get(x)!))
  assert.ok(Math.abs(a.mujeres - b.mujeres) <= 2 && Math.abs(a.promedio! - b.promedio!) < 0.4, JSON.stringify([a, b]))
  assert.equal(P.seccion2028De(P.moverAlumno(conSeccion, SOFIA, 'central-S3-A'), SOFIA)!.nombre, '3.° A')
  assert.throws(() => P.moverAlumno(conSeccion, MATEO, 'central-P5-B'), /5.° B ya tiene 30/)
})

test('quien no continúa deja su lugar en la nómina y en las vacantes', () => {
  const [d] = A.ratificar(D, ROSA.dni, { [MATEO]: false }, {})
  assert.equal(P.seccion2028De(d, MATEO), undefined)
  assert.equal(fila(d, 'central', 'P5').siguen, fila(D, 'central', 'P5').siguen - 1)
})

test('docentes: cubren la sección nueva si alcanzan las horas; si alguien se va queda una plaza', () => {
  assert.deepEqual(P.plazasPorCubrir(D), [], 'con las secciones de este año nadie falta')
  const norte = P.cuadro2028(conSeccion, 'norte')
  for (const s of R.secciones2028(conSeccion).filter((x) => x.sede === 'norte' && GRADO[x.grado].nivel !== 'inicial')) for (const a of Object.keys(horasDe(s.grado))) assert.ok(norte.docente[`${s.id}|${a}`], `${s.id} ${a}`)
  assert.ok(Object.values(norte.carga).every((h) => h <= MAX_HORAS))
  assert.deepEqual(P.plazasPorCubrir(conSeccion), [], 'los docentes de Norte tienen horas para la segunda sección')
  // Quien sigue conserva sus secciones
  assert.equal(P.cuadro2028(D, 'central').docente['central-P4-A|Matemática'], '99200001')
  const sin = P.continuaDocente(D, '99200001', false)
  const [plaza, ...mas] = P.plazasPorCubrir(sin)
  assert.deepEqual([plaza.areas, plaza.horas, mas.length], [['Matemática'], 20, 0])
  const f = { ...CONTRATO, area: 'Matemática', sede: 'central' }
  assert.throws(() => P.contratar(sin, { ...f, dni: '123' }, true), /8 dígitos/)
  assert.throws(() => P.contratar(sin, { ...f, dni: '99200001' }, true), /Ya hay una persona/)
  assert.throws(() => P.contratar(sin, f, false), /antecedentes/)
  const d = P.contratar(sin, f, true)
  assert.deepEqual(P.plazasPorCubrir(d), [])
  assert.equal(P.cuadro2028(d, 'central').docente['central-P4-A|Matemática'], '97000001')
  assert.equal(empleado('97000001')!.apellidos, 'Quiroz Paz')
  assert.ok(P.plazasPorCubrir(P.quitarContratado(d, '97000001')).length === 1)
  // En inicial y en 1.° a 3.° la plaza es por aula
  assert.deepEqual(P.plazasPorCubrir(P.medirGrado(D, 'central', 'I3', { n: 3 })).map((p) => [p.areas[0], p.horas]), [['Inicial', 30]])
})

test('horario 2028: se arma con las secciones y docentes del plan y avisa si quedó viejo', () => {
  assert.throws(() => P.prepararHorario2028(D, 'norte'), /confirma las secciones/)
  for (const s of SEDES) {
    assert.equal(P.estadoHorario2028(listo, s), 'listo')
    assert.deepEqual(H.validar(P.problema2028(listo, s), R.versionHorario(listo, P.clave2028(s), '2099-01-01')!.celdas).problemas, [])
  }
  const nueva = R.secciones2028(listo).find((s) => s.id === 'norte-S1-B')!
  assert.equal([0, 1, 2, 3, 4].flatMap((n) => P.clases2028(listo, nueva, n)).reduce((n, c) => n + c.largo, 0), 35)
  assert.ok(P.semanaDocente2028(listo, '99200001').flat().length > 0)
  // Cambiar el equipo o las secciones obliga a rehacerlo
  assert.equal(P.estadoHorario2028(P.medirGrado(listo, 'norte', 'S1', { n: 1 }), 'sur'), 'listo')
  assert.equal(P.estadoHorario2028(P.medirGrado(listo, 'sur', 'P1', { n: 2 }), 'sur'), 'desactualizado')
  // El de este año no cambia
  assert.deepEqual(R.horarioDe(listo, R.seccionPor(D, 'central-P4-A')!, '2027-10-18'), R.horarioDe(D, R.seccionPor(D, 'central-P4-A')!, '2027-10-18'))
})

test('costos: matrícula hasta una pensión, plazo del 17 de noviembre y bloqueo al informar', () => {
  const c = structuredClone(D.plan.costos)
  assert.throws(() => P.informarCostos(D, { ...c, matricula: { ...c.matricula, primaria: 500 } }), /no puede superar una pensión/)
  assert.throws(() => P.informarCostos({ ...D, config: { ...D.config, gestion: 'publica' } }, c), /público/)
  const n = (x: number): Record<Nivel, number> => ({ inicial: 440 + x, primaria: 500 + x, secundaria: 540 + x })
  const d = P.informarCostos(en('2027-11-10', listo), { pension: n(0), matricula: n(0), ingreso: 1600 })
  assert.throws(() => P.informarCostos(d, c), /ya se informaron/)
  assert.ok(R.avisosDe(d, ROSA.dni, R.hijosDe(d, ROSA.dni)).some((x) => x.titulo === 'Costos 2028' && !x.leido))
  assert.equal(R.costosAdmision(d, 'P4', 2028)!.total, 2100)
  assert.equal(R.costosAdmision(d, 'P4', 2027)!.total, 1980, 'este año no cambia')
  assert.equal(P.historico(D, 'primaria').length, 5)
  assert.equal(P.historico(D, 'primaria').at(-1)!.pension, 480)
  // Las familias simuladas empiezan a responder después
  const r = (x: Datos) => SEDES.flatMap((s) => P.proyeccion(x, s)).reduce((k, f) => k + f.respuestas.pendiente, 0)
  assert.ok(r(en('2027-11-12', d)) > r(en('2027-11-22', d)))
  const [rec] = P.recordarContinuidad(en('2027-11-22', d))
  assert.ok(r(en('2027-11-23', rec)) < 60)
  assert.equal(R.decision(en('2027-12-01', d), R.alumnoPor(D, MATEO)!), 'pendiente', 'por la familia de prueba responde quien prueba')
})

test('información completa: exige todo y la matrícula abre 30 días después', () => {
  assert.deepEqual(P.requisitos(D).filter((x) => !x.listo).map((x) => x.letra), ['a', 'b, c, d', 'g', 'j', 'k'])
  let d = P.informarCostos(en('2027-11-10', listo), D.plan.costos)
  assert.throws(() => P.informarTodo(d), /reglamento/)
  d = P.editarPlan(d, { reglamento: 'reglamento-2028.pdf', matricula: '2027-11-30' })
  assert.throws(() => P.informarTodo(d), /vie 10 dic/)
  d = P.informarTodo(P.editarPlan(d, { matricula: '2028-01-10' }))
  assert.throws(() => P.medirGrado(d, 'sur', 'P1', { n: 2 }), /ya se entregó/)
  assert.throws(() => P.contratar(d, { ...CONTRATO, dni: '97000099', area: 'Inglés' }, true), /ya se entregó/)
  assert.deepEqual(R.matriculaAbierta(d, 2028).desde, '2028-01-10')
  assert.ok(!R.matriculaAbierta(d, 2028).abierta && R.matriculaAbierta(en('2028-01-10', d), 2028).abierta)
  assert.ok(R.hitos(d).some((h) => h.t === 'Abre la matrícula 2028'))
  assert.equal(P.pasosPlan(d).find((x) => x.id === 'informacion')!.listo, true)
  assert.equal(P.reabrir(d, 'todo').plan.informado, undefined)
})

test('la matrícula 2028 no se cobra ni se registra antes de abrir', () => {
  const c = 'ADM-2028-0003'
  let d = D
  for (const x of D.postulaciones.find((p) => p.codigo === c)!.docs) d = A.documento(d, c, x.id, 'validado', 'Nelly')
  d = A.admitir(d, c, 'Nelly')
  assert.throws(() => A.pagarAdmision(d, c, 'Yape'), /30 días después/)
  const plan = { ...listo.plan, reglamento: 'r.pdf', costosInformados: '2027-11-10', informado: '2027-11-12', matricula: '2028-01-10' }
  const antes = en('2027-12-01', { ...d, plan, horarios: listo.horarios })
  assert.throws(() => A.pagarAdmision(antes, c, 'Yape'), /abre el lun 10 ene de 2028/)
  const [pago] = A.pagarAdmision(en('2028-01-10', antes), c, 'Yape')
  const fin = A.matricular(pago, c, 'central-P1-B', '2028-03-13', 'Nelly')
  assert.ok(P.nomina2028(fin).get('central-P1-B')!.some((e) => e.nuevo && e.a.nombres === 'Amaru'))
  assert.equal(R.cuotas(fin, R.alumnosDelProximo(fin)[0])[0].pago!.monto, 1500)
})

test('colegio público: sin costos, y la matrícula abre en enero', () => {
  const d: Datos = { ...listo, config: { ...listo.config, gestion: 'publica' } }
  assert.deepEqual(P.requisitos(d).filter((x) => !x.listo).map((x) => x.letra), ['a'])
  assert.equal(R.matriculaAbierta(d, 2028).desde, '2028-01-10')
  assert.ok(P.informarTodo(P.editarPlan(d, { reglamento: 'r.pdf' })).plan.informado)
})
