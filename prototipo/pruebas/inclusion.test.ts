import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../src/dominio/inclusion.ts'
import { cambiarAlumno, irADia } from '../src/dominio/acciones.ts'
import { apoyosDe, completarHasta2028 } from '../src/dominio/apertura.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { CONDICION, MATEO, ROSA } from '../src/dominio/poblacion.ts'
import { alumnoPor, alumnosDelAnio, lista, seccionPor } from '../src/dominio/reglas.ts'
import { plazoDe, tareaPor } from '../src/dominio/tareas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [CARLOS, MILAGROS, PATRICIA, TERESA] = ['99200001', '99200002', '99300002', '99300006']
const hoy = (f: string, d: Datos = D): Datos => ({ ...d, hoy: f })
const al = (d: Datos, id: string) => alumnoPor(d, id)!
const para = (d: Datos, dni: string) => d.avisos.filter((x) => x.para === dni)
const conPlan = lista(D, 'central-P4-A').find((a) => CONDICION[a.id])!
const bien = I.ejemploPedagogico(D, al(D, MATEO))
const informe = (d = D) => I.enviarPedagogico(d, MATEO, bien, CARLOS)
const conPlanFirmado = () => {
  let d = informe()
  d = I.firmarPedagogico(d, d.pedagogicos[0].id, 'familia', ROSA.dni)
  d = I.crearPlan(d, MATEO, I.proponerPlan(d, al(d, MATEO)), CARLOS)
  return I.firmarPlan(I.firmarPlan(d, d.planes[0].id, 'familia', ROSA.dni), d.planes[0].id, 'direccion', PATRICIA)
}

test('el informe pedagógico pide todo lo del Anexo 1 y empieza por las fortalezas', () => {
  assert.equal(I.OBSERVA.length, 11)
  assert.deepEqual(I.faltaPedagogico(D, bien), [])
  const falta = (x: Partial<typeof bien>) => I.faltaPedagogico(D, { ...bien, ...x })[0].t
  assert.match(falta({ fortalezas: '' }), /hace bien/)
  assert.match(falta({ observa: { ...bien.observa, atencion: { v: 'no' } } }), /Describe qué hace/)
  assert.match(falta({ observa: {} }), /once puntos/)
  assert.match(falta({ barreras: {} }), /barrera del entorno/)
  assert.match(falta({ desafios: [] }), /Agrega un área/)
  assert.match(falta({ ajustes: [] }), /ajuste para empezar hoy/)
  assert.match(falta({ pep: true, inicia: '2027-05-01' }), /desde cuándo/)
  assert.equal(I.faltaPedagogico(D, I.vacio())[0].paso, 0)
  assert.throws(() => I.enviarPedagogico(D, MATEO, bien, MILAGROS), /su aula o tutoría/)
})

test('los ajustes empiezan hoy, sin esperar las firmas', () => {
  assert.deepEqual(I.ajustesDe(D, MATEO), [])
  const d = informe()
  assert.deepEqual(I.ajustesDe(d, MATEO), bien.ajustes)
  assert.equal(I.faltanFirmas(I.pedagogicoDe(d, MATEO)!.firmas).length, 3)
  assert.ok([ROSA.dni, PATRICIA, TERESA].every((x) => para(d, x).some((y) => /nforme pedagógico/.test(y.titulo))))
  assert.throws(() => informe(d), /espera la firma/)
})

test('cada quien firma lo suyo y la familia puede dejar una observación', () => {
  const d = informe()
  const id = d.pedagogicos[0].id
  assert.throws(() => I.firmarPedagogico(d, id, 'familia', CARLOS), /Firma su familia/)
  assert.throws(() => I.firmarPedagogico(d, id, 'direccion', TERESA), /Firma dirección/)
  const f = I.firmarPedagogico(d, id, 'familia', ROSA.dni, 'En casa sí lee solo si el tema le gusta')
  assert.throws(() => I.firmarPedagogico(f, id, 'familia', ROSA.dni), /Ya está firmado/)
  assert.match(para(f, CARLOS)[0].detalle, /si el tema le gusta/)
  assert.deepEqual(I.faltanFirmas(I.pedagogicoDe(f, MATEO)!.firmas), ['direccion', 'saei'])
})

test('el plan va después del informe firmado y vale con la firma de la familia y dirección', () => {
  const metas = [{ area: 'Comunicación', meta: 'Encontrar la idea principal', como: 'La cuenta' }]
  assert.throws(() => I.crearPlan(D, MATEO, { metas, ajustes: ['tiempo'] }, CARLOS), /Primero va el informe/)
  let d = informe()
  assert.throws(() => I.crearPlan(d, MATEO, { metas, ajustes: ['tiempo'] }, CARLOS), /Espera la firma/)
  d = I.firmarPedagogico(d, d.pedagogicos[0].id, 'familia', ROSA.dni)
  assert.deepEqual(I.pendientes(d, CARLOS, 'docente').preparar.map((a) => a.id), [MATEO])
  assert.throws(() => I.crearPlan(d, MATEO, { metas: [], ajustes: ['tiempo'] }, CARLOS), /una meta/)
  assert.throws(() => I.crearPlan(d, MATEO, { metas: Array(5).fill(metas[0]), ajustes: ['tiempo'] }, CARLOS), /hasta cuatro/)
  d = I.crearPlan(d, MATEO, { metas, ajustes: ['tiempo', 'oral'] }, CARLOS)
  assert.throws(() => I.crearPlan(d, MATEO, { metas, ajustes: ['tiempo'] }, CARLOS), /espera firmas/)
  assert.equal(I.estadoPlan(d, I.planDe(d, MATEO)!), 'por firmar')
  assert.equal(I.pendientes(d, CARLOS, 'docente').preparar.length, 0)
  const id = d.planes[0].id
  d = I.firmarPlan(I.firmarPlan(d, id, 'familia', ROSA.dni), id, 'direccion', PATRICIA)
  assert.equal(I.estadoPlan(d, I.planDe(d, MATEO)!), 'vigente')
  assert.deepEqual(I.ajustesDe(d, MATEO), ['tiempo', 'oral'])
  assert.ok(para(d, CARLOS).some((x) => /Cómo apoyar/.test(x.titulo)))
  assert.equal(I.pendientes(d, TERESA, 'psicologia').planes.length, 1, 'el equipo de apoyo también firma')
})

test('las familias sin cuenta firman a los dos días hábiles', () => {
  const a = lista(D, 'central-P4-A').find((x) => x.id !== MATEO && !CONDICION[x.id])!
  const d = I.enviarPedagogico(D, a.id, I.ejemploPedagogico(D, a), CARLOS)
  assert.equal(I.pedagogicoDe(hoy('2027-05-18', d), a.id)!.firmas.familia, undefined)
  assert.ok(I.pedagogicoDe(hoy('2027-05-19', d), a.id)!.firmas.familia)
})

test('quién ve qué: los demás docentes reciben cómo apoyar, no el informe', () => {
  const a = al(D, conPlan.id)
  assert.equal(I.veInforme(D, a, 'docente', CARLOS), true)
  assert.equal(I.veInforme(D, a, 'docente', '99200003'), false)
  assert.equal(I.veInforme(D, a, 'secretaria', '99300001'), false)
  assert.equal(I.veInforme(D, a, 'apoderado', ROSA.dni), false)
  // Carlos enseña en 2.° B, donde no es tutor: ve los apoyos
  const s2 = I.conAjustes(D, CARLOS).filter((x) => x.a.seccion === 'central-S2-B')
  assert.equal(s2.length, 1)
  assert.ok(s2[0].l.includes('grande'))
  assert.doesNotMatch(JSON.stringify(I.conAjustes(D, CARLOS).map((x) => x.l)), /TEA|visión/)
})

test('quien necesita más tiempo tiene un día más en sus tareas', () => {
  const t = tareaPor(D, 't1')!
  assert.deepEqual(plazoDe(D, t, al(D, MATEO)), { vence: '2027-05-18', extra: false })
  assert.deepEqual(plazoDe(informe(), t, al(D, MATEO)), { vence: '2027-05-19', extra: true, apoyo: true })
  assert.equal(plazoDe(D, t, al(D, conPlan.id)).apoyo, true)
  assert.equal(plazoDe(informe(), tareaPor(D, 't14')!, al(D, MATEO)).extra, false, 'los materiales no cambian')
})

test('en cada cierre se revisa el plan y la libreta lleva los apoyos', () => {
  const a = al(D, conPlan.id)
  assert.ok(I.apoyosLibreta(D, a, 0)!.texto, 'la del I bimestre ya estaba')
  assert.equal(I.apoyosLibreta(D, al(D, MATEO), 0), null)
  assert.deepEqual(I.pendientes(D, CARLOS, 'docente').revisar, [])
  const n = I.planDe(D, a.id)!.metas.length
  const f = { texto: 'Pide ayuda con su tarjeta y participa más', avance: Array(n).fill('avanza') }
  assert.throws(() => I.revisarPlan(D, a.id, 1, f, CARLOS), /Se revisa desde/)
  const c = hoy('2027-07-19')
  assert.deepEqual(I.pendientes(c, CARLOS, 'docente').revisar.map((x) => [x.p.alumno, x.per]), [[a.id, 1]])
  assert.throws(() => I.revisarPlan(c, a.id, 1, { ...f, avance: [] }, CARLOS), /cada meta/)
  const r = I.revisarPlan(c, a.id, 1, f, CARLOS)
  assert.equal(I.apoyosLibreta(r, a, 1)!.texto, f.texto)
  assert.equal(I.pendientes(r, CARLOS, 'docente').revisar.length, 0)
  assert.throws(() => I.revisarPlan(r, a.id, 1, f, CARLOS), /ya está revisado/)
  assert.ok(I.apoyosLibreta(r, a, 0)!.texto, 'no se pierde la anterior')
  assert.ok(I.apoyosLibreta(irADia(D, '2027-10-04'), a, 1)!.texto, 'lo que se salta se da por hecho')
})

test('un matriculado con discapacidad sin informe aparece como pendiente de su tutor', () => {
  const a = lista(D, 'central-P4-A').find((x) => x.id !== MATEO && !CONDICION[x.id])!
  const d = cambiarAlumno(D, a.id, { nee: true })
  assert.deepEqual(I.pendientes(d, CARLOS, 'docente').evaluar.map((x) => x.id), [a.id])
  assert.equal(I.pendientes(D, CARLOS, 'docente').evaluar.length, 0)
})

test('equipo de apoyo: dos integrantes, resolución, UGEL y mínimos por trimestre', () => {
  assert.throws(() => I.formarSaei(D, [{ dni: TERESA, funcion: 'Psicología' }]), /dos integrantes/)
  assert.throws(() => I.formarSaei(D, [{ dni: TERESA, funcion: 'Psicología' }, { dni: TERESA, funcion: 'Profesional de apoyo' }]), /dos veces/)
  const d = I.formarSaei(D, [{ dni: TERESA, funcion: 'Profesional de apoyo' }, { dni: MILAGROS, funcion: 'Profesional en educación inclusiva' }])
  assert.equal(d.saei!.resolucion, 'RD-2027-0027')
  assert.equal(d.saei!.ugel, undefined)
  assert.equal(I.enviarSaei(d).saei!.ugel, D.hoy)
  assert.throws(() => I.enviarSaei(D), /ya la recibió/)
  const n = (x: Datos) => Object.fromEntries(I.avanceSaei(x).map((y) => [y.id, y.n]))
  assert.equal(n(D).docentes, 1)
  assert.equal(n(I.anotarActividad(D, { tipo: 'direccion', tema: 'Rampa del patio' }, 'Teresa')).direccion, n(D).direccion + 1)
})

test('el conteo del Anexo 2 no lleva nombres y coincide con la matrícula', () => {
  const total = alumnosDelAnio(D).filter((a) => a.nee).length
  assert.equal(I.conteo(D).reduce((n, x) => n + x.n, 0), total)
  assert.ok(total > 5)
})

test('en 2028 los apoyos siguen, el plan se actualiza y el equipo se forma otra vez', () => {
  const r = completarHasta2028(conPlanFirmado())
  const a = al(r, conPlan.id)
  assert.ok(I.ajustesDe(r, a.id).length, 'nadie se queda sin apoyos en marzo')
  assert.ok(I.ajustesDe(r, MATEO).length)
  assert.ok(apoyosDe(r, a)[0].startsWith('Apoyos:'))
  assert.equal(I.estadoPlan(r, I.planDe(r, a.id)!), 'por actualizar')
  assert.equal(r.saei, null)
  // En la sección nueva de Carlos hay un plan por actualizar: el anterior vale hasta que firmen el nuevo
  const [p] = I.pendientes(r, CARLOS, 'docente').actualizar
  const n = I.crearPlan(r, p.alumno, I.proponerPlan(r, al(r, p.alumno)), CARLOS)
  assert.equal(I.pendientes(n, CARLOS, 'docente').actualizar.length, 0)
  assert.deepEqual(I.ajustesDe(n, p.alumno), p.ajustes)
  assert.equal(I.planDe(n, p.alumno)!.id, p.id)
  const v = I.firmarPlan(irADia(n, '2028-03-20'), n.planes[0].id, 'direccion', PATRICIA)
  assert.equal(I.planDe(v, p.alumno)!.id, n.planes[0].id)
  assert.equal(I.estadoPlan(v, I.planDe(v, p.alumno)!), 'vigente')
  const despues = irADia(r, '2028-05-22')
  const suyo = seccionPor(despues, a.seccion)!.tutor
  assert.equal(I.estadoPlan(despues, I.planDe(despues, a.id)!), [CARLOS, MILAGROS].includes(suyo) ? 'por actualizar' : 'vigente')
})
