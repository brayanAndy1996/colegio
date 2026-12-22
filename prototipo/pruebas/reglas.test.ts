import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { esLectivo, habilesHasta, lectivosEntre, sumarHabiles } from '../src/dominio/base.ts'
import { revisarHorario } from '../src/dominio/catalogo.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'

const D = datosIniciales()
const form = (x: Partial<A.FormPostulacion> = {}): A.FormPostulacion => ({
  anio: 2027, grado: 'P4', sede: 'central', procedencia: 'I.E. San Gabriel', nee: false, archivos: { 'dni-alumno': 'dni.jpg' },
  alumno: { dni: '99111222', nombres: 'lucía  belén', apellidos: 'torres vega', sexo: 'F', nacimiento: '2017-09-10' },
  apoderado: { dni: '98111222', nombres: 'Ana', apellidos: 'Vega Ruiz', parentesco: 'Madre', celular: '912345678', correo: 'ana@correo.example', direccion: 'Av. Lima 100' },
  ...x,
})
/** Recorre todo el proceso hasta dejar al alumno matriculado. */
function matricularTodo(d = D, f = form(), seccion = 'central-P4-A', dia = '2027-05-19') {
  let [r, c] = A.postular(d, f, 'web')
  for (const doc of r.postulaciones[0].docs.filter((x) => x.estado === 'entregado')) r = A.documento(r, c, doc.id, 'validado', 'Nelly')
  r = A.citar(r, c, '2027-05-18', '9:00 a. m.', 'Nelly')
  assert.throws(() => A.admitir(r, c, 'Nelly'), /La cita es/)
  r = A.admitir(A.irADia(r, '2027-05-18'), c, 'Nelly')
  if (r.config.gestion === 'privada') [r] = A.pagarAdmision(r, c, 'Yape')
  return { r: A.matricular(r, c, seccion, dia, 'Nelly'), c }
}

test('calendario 2027: 39 semanas, feriados y días hábiles', () => {
  assert.ok(esLectivo('2027-03-08') && esLectivo('2027-12-17') && !esLectivo('2027-07-23') && !esLectivo('2027-08-02') && !esLectivo('2027-03-26'))
  assert.ok(lectivosEntre('2027-03-08', '2027-12-17').length >= 185)
  assert.equal(sumarHabiles('2027-05-14', 1), '2027-05-17')
  assert.equal(habilesHasta('2027-05-17', '2027-05-26'), 7)
})

test('la edad se cuenta al 31 de marzo', () => {
  assert.equal(R.edadAl31Marzo('2021-03-31', 2027), 6)
  assert.equal(R.edadAl31Marzo('2021-04-01', 2027), 5)
  assert.equal(R.gradoSugerido('2021-04-01', 2027), 'I5')
  assert.match(R.revisarGrado('2021-04-01', 'P1', 2027).error!, /5 años/)
  assert.ok(!R.revisarGrado('2021-03-31', 'P1', 2027).error)
  assert.match(R.revisarGrado('2025-05-01', 'I3', 2028).error!, /desde los 3 años/)
})

test('no se evalúa a postulantes de inicial ni de 1.° de primaria', () => {
  assert.equal(R.puedeEvaluarse('I3', '2024-09-02', 2028), false)
  assert.equal(R.puedeEvaluarse('P1', '2021-07-24', 2028), false)
  assert.equal(R.puedeEvaluarse('P5', '2017-11-30', 2028), true)
  const c = 'ADM-2028-0003'
  let r = D
  for (const x of D.postulaciones.find((p) => p.codigo === c)!.docs) r = A.documento(r, c, x.id, 'validado', 'Nelly')
  r = A.citar(r, c, '2027-05-20', '4:00 p. m.', 'Nelly')
  assert.equal(r.postulaciones.find((p) => p.codigo === c)!.cita!.tipo, 'reunion')
  assert.throws(() => A.cerrarPost(r, c, 'no-admitida', 'No alcanzó el nivel en la prueba', 'Nelly'), /no se puede rechazar/)
})

test('los datos de ejemplo cumplen las reglas de edad', () => {
  for (const p of D.postulaciones) assert.equal(R.revisarGrado(p.alumno.nacimiento, p.grado, p.anio).error, undefined, p.codigo)
  for (const a of R.alumnosDe2027(D)) assert.equal(R.edadAl31Marzo(a.nacimiento, 2027), R.gradoDe(D, a).edad, a.id)
  assert.equal(new Set(R.alumnosDe2027(D).map((a) => a.id)).size, R.alumnosDe2027(D).length)
  for (const i of D.incidencias) for (const id of i.alumnos) assert.equal(R.alumnoPor(D, id)!.seccion, i.seccion)
})

test('un alumno nuevo recorre el proceso y aparece en todo el sistema', () => {
  const antes = R.lista(D, 'central-P4-A').length
  const { r, c } = matricularTodo()
  const a = R.alumnoPor(r, '99111222')!
  assert.equal(`${a.nombres} ${a.apellidos}`, 'Lucía Belén Torres Vega')
  assert.equal(R.lista(r, 'central-P4-A').length, antes + 1)
  assert.equal(R.lista(D, 'central-P4-A').length, antes, 'no se modifican los datos anteriores')
  assert.equal(a.matricula.tipo, 'traslado')
  assert.equal(a.siagie.limite, '2027-05-21')
  assert.deepEqual(a.docsPendientes, ['DNI del apoderado', 'Certificado de estudios o constancia de logros'])
  const cs = R.cuotas(r, a)
  assert.deepEqual(cs.map((x) => x.id), ['ing', 'mat', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12'])
  assert.ok(cs[0].pago && cs[1].pago && !cs[2].pago)
  assert.ok(cs[1].monto <= cs[2].monto, 'la matrícula no supera una pensión')
  // La familia entra con la contraseña temporal
  const clave = r.claves['98111222']
  assert.deepEqual(R.ingresar(r, '98111222', clave).roles, ['apoderado'])
  assert.match(R.ingresar(r, '98111222', 'otra').error!, /contraseña/)
  assert.equal(R.hijosDe(r, '98111222')[0].id, a.id)
  // No tiene historia anterior a su ingreso
  assert.equal(R.marcaDe(r, a, '2027-05-14'), null)
  assert.equal(R.notaDe(r, a, 0, 'Matemática', 0), null)
  assert.equal(A.pasarDia(r).hoy, '2027-05-19')
  assert.throws(() => A.postular(r, form(), 'web'), /matriculada con ese DNI/)
  assert.equal(r.postulaciones.find((p) => p.codigo === c)!.etapa, 'matriculada')
  assert.ok(r.avisos.some((x) => x.para === '99200001' && /Nuevo alumno/.test(x.titulo)))
})

test('no se salta pasos: documentos, pago, vacante y sección', () => {
  const [d1, c] = A.postular(D, form(), 'web')
  assert.throws(() => A.citar(d1, c, '2027-05-19', '9:00', 'N'), /documentos/)
  assert.throws(() => A.admitir(d1, c, 'N'), /por revisar/)
  const d2 = A.admitir(A.documento(d1, c, 'dni-alumno', 'validado', 'N'), c, 'N')
  assert.throws(() => A.matricular(d2, c, 'central-P4-A', '2027-05-18', 'N'), /pago/)
  const [d3] = A.pagarAdmision(d2, c, 'Yape')
  assert.throws(() => A.matricular(d3, c, 'central-P5-A', '2027-05-18', 'N'), /no corresponde/)
  const llena = R.todasSecciones(D).find((s) => R.vacantesSeccion(D, s) === 0)!
  assert.ok(llena, 'hay al menos una sección completa para probar la lista de espera')
})

test('en gestión pública no hay cobros', () => {
  const pub = { ...D, config: { ...D.config, gestion: 'publica' as const } }
  const { r } = matricularTodo(pub)
  assert.deepEqual(R.cuotas(r, R.alumnoPor(r, '99111222')!), [])
  assert.equal(R.costosAdmision(pub, 'P4', 2027), null)
})

test('la asistencia que toma el docente llega a la familia', () => {
  const m = R.alumnoPor(D, MATEO)!
  assert.equal(R.marcaDe(D, m, D.hoy), null, 'hoy está por tomarse')
  const marcas = Object.fromEntries(R.lista(D, m.seccion).map((a) => [a.id, { e: 'presente' as const }]))
  const [r, n] = A.tomarAsistencia(D, m.seccion, { ...marcas, [MATEO]: { e: 'falta' } }, '99200001')
  assert.equal(n, 1)
  assert.equal(R.marcaDe(r, m, D.hoy)!.e, 'falta')
  assert.equal(R.racha(r, m), 0)
  assert.ok(r.avisos.some((x) => x.para === ROSA.dni && /no asistió/.test(x.titulo)))
  const j = A.justificar(r, MATEO, D.hoy, 'Cita médica en la posta')
  assert.equal(R.marcaDe(A.resolverJustificacion(j, j.justificaciones[0].id, true), m, D.hoy)!.e, 'justificada')
  assert.throws(() => A.tomarAsistencia(D, m.seccion, {}, '99200001'), /marcar/)
})

test('las notas exigen rango válido y recomendación bajo 11', () => {
  const m = R.alumnoPor(D, MATEO)!
  const poner = (v: number | string, rec?: string) => A.guardarNotas(D, m.seccion, 1, 'Matemática', 0, { [MATEO]: { v, rec, pub: false } }, true)
  assert.throws(() => poner(21), /no es válida/)
  assert.throws(() => poner('A'), /no es válida/)
  assert.throws(() => poner(9), /recomendación/)
  assert.equal(R.notaDe(poner(9, 'Repasar fracciones con material concreto'), m, 1, 'Matemática', 0)!.v, 9)
  const borrador = A.guardarNotas(D, m.seccion, 1, 'Matemática', 0, { [MATEO]: { v: 15, pub: false } }, false)
  assert.equal(R.notaArea(borrador, m, 1, R.areasDe(D, m)[0]), null, 'el borrador no lo ve la familia')
})

test('pagos: orden, boletas correlativas y deuda al pasar el tiempo', () => {
  const m = R.alumnoPor(D, MATEO)!
  assert.equal(R.deuda(D, m), 0)
  assert.throws(() => A.pagarCuotas(D, MATEO, ['p06'], 'Yape'), /Primero/)
  const [r, b] = A.pagarCuotas(D, MATEO, ['p05', 'p06'], 'Yape')
  assert.deepEqual(b, ['B001-009001', 'B001-009002'])
  assert.throws(() => A.pagarCuotas(r, MATEO, ['p05'], 'Yape'))
  const junio = { ...D, hoy: '2027-06-01' }
  assert.equal(R.deuda(junio, m), 480)
  assert.throws(() => A.ratificar(junio, ROSA.dni, { [MATEO]: true }, {}), /vencidas/)
  const co = R.cobranza(D, R.alumnosDe2027(D))
  assert.ok(co.recaudado < co.esperado && co.morosos.length > 40)
})

test('tareas, comunicados y ratificación', () => {
  const s = R.alumnoPor(D, SOFIA)!
  const t = D.tareas.find((x) => x.id === 't9')!
  assert.equal(R.estadoTarea(D, t, s), 'pendiente')
  const e = A.entregarTarea(D, 't9', SOFIA, 'practica.pdf', '')
  assert.equal(R.estadoTarea(e, t, s), 'entregada')
  assert.equal(R.estadoTarea(A.calificarTarea(e, 't9', SOFIA, 16, 'Bien'), t, s), 'revisada')
  const [c, n] = A.publicarComunicado(D, '99200001', { para: { tipo: 'seccion', id: 'central-P4-A' }, tipo: 'general', titulo: 'Prueba', cuerpo: 'Mensaje de prueba' })
  assert.equal(n, R.lista(D, 'central-P4-A').length)
  assert.ok(R.meLlega(c, c.comunicados[0], ROSA.dni, 'apoderado'))
  const quedan = (d: typeof D) => { const v = R.vacantes(d, 2028, 'central', 'P5'); return v.libres + v.inclusion }
  const [r] = A.ratificar(D, ROSA.dni, { [MATEO]: false }, {})
  assert.equal(quedan(r), quedan(D) + 1, 'si no continúa se libera su vacante')
})

test('indicadores coherentes', () => {
  const al = R.alumnosDe2027(D)
  const g = R.asistenciaGrupo(D, al, '2027-05-14')
  assert.ok(g.pct > 90 && g.pct < 98, `asistencia ${g.pct}`)
  console.log({ alumnos: al.length, asistencia: g.pct, promedio: R.promedio(D, R.alumnoPor(D, MATEO)!, 0), alertas: R.alertas(D, al).length, v27: R.vacantes(D, 2027, 'central', 'P4'), v28: R.vacantes(D, 2028, 'central', 'I3'), p1: R.vacantes(D, 2028, 'central', 'P1'), llenas: R.todasSecciones(D).filter((s) => R.vacantesSeccion(D, s) === 0).map((s) => s.id), cob: (({ morosos, ...x }) => ({ ...x, n: morosos.length }))(R.cobranza(D, al)) })
})

test('los horarios no tienen cruces de docentes', () => {
  const { cruces, horas } = revisarHorario(R.todasSecciones(D))
  assert.deepEqual(cruces, [])
  assert.ok(Object.values(horas).every((h) => h.horas <= 32), JSON.stringify(Object.entries(horas).filter(([, h]) => h.horas > 32)))
})
