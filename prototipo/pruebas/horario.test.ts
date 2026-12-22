import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { AREAS, GRADO, GRADOS, LIBRE_BASE, MAX_HORAS, SEDES_BASE, docenteBase, horasDe, plantelDe, seccionesDe } from '../src/dominio/catalogo.ts'
import * as H from '../src/dominio/horario.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'

const D = datosIniciales()
const CARLOS = '99200001'
const PATRICIA = '99300002'
const P4A = R.seccionPor(D, 'central-P4-A')!
const suma = (x: Record<string, number>) => Object.values(x).reduce((a, b) => a + b, 0)
const listo = (p: H.Problema, vueltas?: number) => { const c = H.generar(p, vueltas); return { c, v: H.validar(p, c) } }

test('plan de estudios oficial: 30 horas en primaria y 35 en secundaria', () => {
  for (const g of GRADOS.filter((x) => x.nivel !== 'inicial')) assert.equal(suma(horasDe(g.id)), g.nivel === 'primaria' ? 30 : 35, g.nombre)
  assert.deepEqual([horasDe('P1')['Matemática'], horasDe('P4')['Matemática'], horasDe('S1')['Matemática']], [6, 5, 5], 'incluye una hora de libre disponibilidad')
  assert.equal(horasDe('S1', { ...LIBRE_BASE, secundaria: ['Inglés', 'Inglés'] })['Inglés'], 5)
})

test('cuadro de horas: todo tiene docente, nadie pasa el máximo y hay un tutor por sección', () => {
  for (const { id } of SEDES_BASE) {
    assert.deepEqual(H.revisarCuadro(H.problemaBase(id)), [])
    for (const [dni, x] of Object.entries(H.cargas(H.problemaBase(id)))) assert.ok(x.total <= MAX_HORAS, `${dni} ${x.total}`)
    const l = plantelDe(id)
    assert.equal(new Set(l.map((x) => x.dni)).size, l.length)
    assert.equal(new Set(seccionesDe(id).map((s) => s.tutor)).size, seccionesDe(id).length, 'nadie es tutor de dos secciones')
  }
  assert.deepEqual(R.seccionesDocente(D, CARLOS).map((s) => s.id), ['central-P4-A', 'central-P4-B', 'central-P5-A', 'central-S2-B'])
  assert.equal(docenteBase(P4A, 'Matemática'), CARLOS)
})

test('el horario del inicio del año es válido en las tres sedes', () => {
  for (const { id } of SEDES_BASE) {
    const v = H.validar(H.problemaBase(id), H.horarioBase(id))
    assert.deepEqual(v.problemas, [], 'si cambió el plan o el reparto, ejecuta npm run horario')
    assert.equal(v.dobles, 100)
    // Educación Física: 2 horas seguidas y 1 en otro día
    for (const s of H.conHorario(seccionesDe(id))) assert.deepEqual(H.bloquesDe(H.horarioBase(id)[s.id], GRADO[s.grado].nivel).filter((b) => b.area === 'Educación Física').map((b) => b.largo).sort(), [1, 2], s.id)
  }
})

test('el validador detecta los errores que se le ponen a propósito', () => {
  const p = H.problemaBase('central')
  const base = H.horarioBase('central')
  // La misma semana en dos secciones que comparten docentes
  assert.ok(H.validar(p, { ...base, 'central-P4-B': base['central-P4-A'] }).problemas.some((x) => /a la vez/.test(x)))
  assert.ok(H.validar(p, { ...base, 'central-P4-A': base['central-P4-A'].replaceAll('In', 'Ma') }).problemas.some((x) => /Inglés tiene 0 de 3/.test(x)))
  assert.ok(H.validar({ ...p, noDisponible: { [CARLOS]: Array.from({ length: 35 }, (_, i) => i) } }, base).problemas.some((x) => /Carlos Mendoza no está disponible/.test(x)))
  assert.ok(H.validar({ ...p, reglas: { ...p.reglas, losa: 0 } }, base).problemas.some((x) => /losa/.test(x)))
})

test('genera desde cero sin cruces', () => {
  for (const sede of ['central', 'norte', 'sur', 'sede-este']) {
    const { v } = listo(H.problemaBase(sede))
    assert.deepEqual(v.problemas, [], sede)
    assert.ok(v.temprano >= 85 && v.huecos < 3, `${sede} ${v.temprano} ${v.huecos}`)
  }
})

test('respeta la disponibilidad y cambia poco cuando se le pide', () => {
  const base = H.problemaBase('central')
  // Carlos no puede dictar los lunes ni el martes a primera hora
  const p: H.Problema = { ...base, actual: H.horarioBase('central'), noDisponible: { [CARLOS]: [0, 1, 2, 3, 4, 5, 6, 7, 8] }, reglas: { ...base.reglas, conservar: true } }
  assert.ok(H.validar(p, p.actual!).problemas.length > 0, 'el horario actual ya no sirve')
  const { c, v } = listo(p)
  assert.deepEqual(v.problemas, [])
  assert.ok(v.cambios > 0 && v.cambios < v.bloques * 0.25, `cambia ${v.cambios} de ${v.bloques}`)
  for (const s of p.secciones) if (c[s.id]) for (const b of H.bloquesDe(c[s.id], GRADO[s.grado].nivel)) if (p.docente(s, b.area) === CARLOS) assert.ok(b.dia > 0)
  console.log('disponibilidad', { cambios: v.cambios, bloques: v.bloques, temprano: v.temprano, huecos: v.huecos })
})

test('no mueve los bloques fijados', () => {
  const base = H.problemaBase('sur')
  const actual = H.horarioBase('sur')
  const s = H.conHorario(base.secciones)[7]
  const fijos = H.bloquesDe(actual[s.id], GRADO[s.grado].nivel).slice(0, 4)
  const p = { ...base, actual, fijas: fijos.map((b) => `${s.id}|${H.lugar(b.dia, b.hora)}`) }
  const { c, v } = listo(p)
  assert.deepEqual(v.problemas, [])
  const nuevos = H.bloquesDe(c[s.id], GRADO[s.grado].nivel)
  for (const f of fijos) assert.ok(nuevos.some((b) => b.area === f.area && b.dia === f.dia && b.hora === f.hora && b.largo === f.largo))
})

test('avisa cuando el horario es imposible', () => {
  const p = H.problemaBase('central')
  assert.match(H.revisarCuadro({ ...p, noDisponible: { [CARLOS]: Array.from({ length: 28 }, (_, i) => i) } })[0], /Carlos Mendoza dicta 22 horas y solo está disponible 7/)
  const extra = (s: { id: string }, area: string) => (area === 'Matemática' && s.id === 'central-S1-A' ? CARLOS : docenteBase(s as never, area))
  assert.match(H.revisarCuadro({ ...p, docente: extra })[0], /27 horas: el máximo es 26/)
  assert.match(H.revisarCuadro({ ...p, reglas: { ...p.reglas, losa: 1 } })[0], /66 horas de losa y hay 35/)
})

test('los cambios a mano solo ofrecen lo que no genera cruces', () => {
  const p = H.problemaBase('central')
  const c = H.horarioBase('central')
  let directos = 0
  for (const b of H.bloquesDe(c[P4A.id], 'primaria')) for (const x of H.cambiosPosibles(p, c, P4A, b)) {
    if (x.motivo) continue
    directos++
    assert.deepEqual(H.validar(p, { ...c, [P4A.id]: x.celdas }).problemas, [])
  }
  assert.ok(directos > 0)
  const mio = H.bloquesDe(c[P4A.id], 'primaria').find((x) => x.area === 'Matemática')!
  assert.ok(H.cambiosPosibles({ ...p, noDisponible: { [CARLOS]: Array.from({ length: 35 }, (_, i) => i) } }, c, P4A, mio).every((x) => x.imposible))
  // Si choca, se fija donde se pide y se reacomoda lo mínimo
  const mate = H.bloquesDe(c[P4A.id], 'primaria').find((x) => x.area === 'Matemática' && x.largo === 2)!
  const otro = H.cambiosPosibles(p, c, P4A, mate).find((x) => x.motivo)!
  const { trabajo, fijas } = H.trabajoMover(p, c, P4A, mate, otro.b)
  while (!trabajo.avanzar(200000).listo);
  const r = trabajo.resultado()
  const v = H.validar({ ...p, actual: c }, r)
  assert.deepEqual(v.problemas, [])
  assert.deepEqual(fijas, [`${P4A.id}|${H.lugar(otro.b.dia, otro.b.hora)}`])
  assert.ok(H.bloquesDe(r[P4A.id], 'primaria').some((x) => x.area === 'Matemática' && x.dia === otro.b.dia && x.hora === otro.b.hora))
  assert.ok(v.cambios >= 2 && v.cambios < 60, `mueve ${v.cambios}`)
  console.log('mover uno', { directos, cambios: v.cambios })
})

test('publicar: rige desde su lunes, avisa y se ve en todos los perfiles', () => {
  const m = R.alumnoPor(D, MATEO)!
  assert.deepEqual(A.lunesDisponibles(D.hoy), ['2027-05-24', '2027-05-31', '2027-06-07'])
  assert.throws(() => A.publicarHorario(D, 'central', '2027-05-24', PATRICIA), /No hay un horario/)
  let d = A.prepararHorario(D, 'central')
  assert.throws(() => A.publicarHorario(d, 'central', '2027-05-24', PATRICIA), /genera/)
  d = A.editarBorrador(d, 'central', { celdas: H.horarioBase('central') })
  assert.throws(() => A.publicarHorario(d, 'central', '2027-05-24', PATRICIA), /igual al actual/)
  // Otro docente toma la Matemática de 4.° B y Carlos no puede los lunes
  const otro = plantelDe('central').find((x) => x.area === 'Matemática' && x.dni !== CARLOS)!
  d = A.editarBorrador(d, 'central', { docentes: { 'central-P4-B|Matemática': otro.dni }, noDisponible: { [CARLOS]: [0, 1, 2, 3, 4, 5, 6] }, reglas: { ...H.REGLAS_BASE, conservar: true, maxHoras: 28 } })
  assert.throws(() => A.publicarHorario(d, 'central', '2027-05-24', PATRICIA), /No se puede publicar/)
  d = A.editarBorrador(d, 'central', { celdas: H.generar(R.problemaDe(d, 'central', d.borradores.central)) })
  assert.throws(() => A.publicarHorario(d, 'central', '2027-05-25', PATRICIA), /qué lunes/)
  const [r, n] = A.publicarHorario(d, 'central', '2027-05-24', PATRICIA)
  assert.ok(n.secciones > 0 && !r.borradores.central)
  // Hasta el viernes sigue el horario anterior
  assert.deepEqual(R.horarioDe(r, P4A, '2027-05-21'), R.horarioDe(D, P4A, '2027-05-21'))
  assert.ok(R.clasesDocente(r, CARLOS, '2027-05-17').length > 0 && !R.clasesDocente(r, CARLOS, '2027-05-24').length)
  assert.equal(R.proximoHorario(r, 'central')!.desde, '2027-05-24')
  assert.equal(R.seccionesDocente(r, CARLOS).length, 4)
  const lunes = { ...r, hoy: '2027-05-24' }
  assert.equal(R.seccionesDocente(lunes, CARLOS).length, 3, 'ya no tiene 4.° B')
  assert.equal(R.quienRegistra(lunes, R.seccionPor(r, 'central-P4-B')!, 'Matemática'), `${otro.nombres} ${otro.apellidos}`)
  assert.ok(R.avisosDe(r, CARLOS, []).some((x) => /Tu horario cambia/.test(x.titulo)))
  if (r.horarios[0].celdas[m.seccion] !== H.horarioBase('central')[m.seccion]) assert.ok(R.avisosDe(r, ROSA.dni, [m]).some((x) => /Nuevo horario desde el lun 24 may/.test(x.titulo)))
  // Un segundo cambio antes de que empiece reemplaza al primero
  assert.equal(r.horarios.length, 1)
})

test('inicial: jornada de 6 horas pedagógicas con las áreas repartidas en la semana', () => {
  const s = R.seccionPor(D, 'central-I5-A')!
  const semana = [17, 18, 19, 20, 21].map((x) => R.horarioDe(D, s, `2027-05-${x}`))
  assert.ok(semana.every((x) => x[0].inicio === '8:00' && x.at(-1)!.fin === '12:50'))
  assert.deepEqual(new Set(semana.map((x) => x[2].area)), new Set(AREAS.inicial.map((x) => x.nombre)))
  assert.deepEqual(R.horarioDe(D, s, '2027-05-22'), [], 'sábado')
})
