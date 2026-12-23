import assert from 'node:assert/strict'
import { test } from 'node:test'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { cambiarAlumno, irADia, salir } from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { meLlega } from '../src/dominio/comunicados.ts'
import { alumnosDelAnio, asistenciaGrupo, asistio, marcaDe, nivelDe, notaArea, areasDe, seccionPor } from '../src/dominio/reglas.ts'
import { lectivosEntre } from '../src/dominio/base.ts'
import * as R from '../src/dominio/reportes.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [ROSA, CARLOS, NELLY, PATRICIA] = ['98100001', '99200001', '99300001', '99300002']
const MENSAJE = 'Terminó el primer bimestre. Gracias por acompañar a los estudiantes en casa.'
const accion = (d: Datos, indicador: Parameters<typeof R.crearMejora>[1]['indicador'] = 'logro') => R.crearMejora(d, { indicador, que: 'Revisar juntos las tareas de las tres áreas más bajas', quien: 'coordinacion', hasta: '2027-06-25' })
const enviar = (d: Datos, x: Partial<R.FormInforme> = {}) => R.enviarInforme(d, { para: 'familias', per: 0, sede: 'todas', mensaje: MENSAJE, ...x })
const v = (d: Datos, id: Parameters<typeof R.cifra>[1], per = 0, sede = 'todas') => R.cifra(d, id, per, sede)

test('las cifras salen de los mismos registros que ven los demás módulos', () => {
  const al = alumnosDelAnio(D)
  let [van, total] = [0, 0]
  for (const f of lectivosEntre('2027-03-08', '2027-05-07')) { const g = asistenciaGrupo(D, al, f); van += g.van; total += g.total }
  assert.deepEqual([v(D, 'asistencia').num, v(D, 'asistencia').den], [van, total])
  const notas = al.flatMap((a) => areasDe(D, a).map((ar) => notaArea(D, a, 0, ar))).filter((x) => x !== null)
  assert.equal(v(D, 'logro').den, notas.length)
  assert.equal(v(D, 'logro').num, notas.filter((x) => ['A', 'AD'].includes(nivelDe(x!))).length)
  assert.equal(v(D, 'inicio').num, notas.filter((x) => nivelDe(x!) === 'C').length)
})
test('las sedes, los niveles, los grados y las secciones suman el total', () => {
  for (const id of ['asistencia', 'logro', 'cobrado', 'aprobado', 'salud'] as const) for (const dim of ['sede', 'nivel', 'grado', 'seccion'] as const) {
    const l = R.partes(D, id, 0, 'todas', dim)
    assert.equal(Math.round(l.reduce((n, x) => n + x.num, 0)), Math.round(v(D, id).num), `${id} por ${dim}`)
    assert.equal(Math.round(l.reduce((n, x) => n + x.den, 0)), Math.round(v(D, id).den), `${id} por ${dim}`)
  }
  assert.equal(R.partes(D, 'logro', 0, 'todas', 'area').reduce((n, x) => n + x.den, 0), v(D, 'logro').den)
  assert.equal(R.partes(D, 'visitas', 0, 'todas', 'sede').reduce((n, x) => n + x.den, 0), v(D, 'visitas').den)
})
test('el semáforo respeta si conviene subir o bajar', () => {
  assert.deepEqual([95, 94, 90].map((x) => R.estadoDe('asistencia', x, 95)), ['cumple', 'cerca', 'lejos'])
  assert.deepEqual([5, 6.5, 9].map((x) => R.estadoDe('inicio', x, 5)), ['cumple', 'cerca', 'lejos'])
  assert.deepEqual(R.cambio({ id: 'inicio', v: 4, antes: 6 }), { n: -2, bueno: true })
  assert.deepEqual(R.cambio({ id: 'asistencia', v: 94, antes: 96 }), { n: -2, bueno: false })
})
test('un traslado no cuenta como dejar de estudiar; un retiro, sí', () => {
  const [a, b] = alumnosDelAnio(D).filter((x) => x.apoderado !== ROSA)
  assert.equal(v(salir(D, a.id, 'traslado'), 'interrumpen', 1).num, 0)
  const d = salir(D, b.id, 'retiro')
  assert.equal(v(d, 'interrumpen', 1).num, 1)
  assert.equal(v(d, 'interrumpen', 1).den, v(D, 'interrumpen', 1).den, 'quien se va sigue contando como matriculado al inicio')
  assert.equal(v(d, 'interrumpen', 0).num, 0, 'se retiró después del I bimestre')
})
test('el ausentismo se mide desde diez días de clase y junta lo justificado', () => {
  assert.equal(v(D, 'ausentismo', 1).v, null)
  const x = R.quienesFaltan(D, 0)
  assert.equal(x.length, v(D, 'ausentismo').num)
  const { a, n, de } = x[0]
  const m = lectivosEntre('2027-03-08', '2027-05-07').map((f) => marcaDe(D, a, f)).filter(Boolean)
  assert.deepEqual([n, de], [m.filter((y) => !asistio(y)).length, m.length])
  assert.ok(n / de >= 0.1)
})
test('se compara con 2026 al empezar, con el periodo anterior después y con 2027 al año siguiente', () => {
  assert.deepEqual([v(D, 'asistencia').antes, v(D, 'asistencia').contra], [94.1, '2026'])
  assert.equal(v(D, 'asistencia', 0, 'sur').antes, undefined, 'de 2026 solo se cargó el total')
  assert.deepEqual([v(D, 'asistencia', 1).antes, v(D, 'asistencia', 1).contra], [v(D, 'asistencia').v, 'I bimestre'])
  assert.ok(R.otraEscala(D, 'logro', '2026'))
  // Lo que se acumula no se compara con el total de otro año, y su meta se mide a la fecha
  assert.equal(v(D, 'visitas').antes, undefined)
  assert.ok(v(D, 'visitas').meta < 30 && R.metaDe(D, 'visitas') === 90)
  const e = irADia(completarHasta2028(D), '2028-05-22')
  const c = v(e, 'asistencia')
  assert.equal(c.contra, 'I bimestre de 2027')
  assert.equal(c.antes, R.cifra(e.previo!, 'asistencia', 0).v)
  assert.equal(R.otraEscala(e, 'logro', v(e, 'logro').contra), false)
})
test('en el público no hay pensiones y por sede no se separan los comunicados', () => {
  const p = { ...D, config: { ...D.config, gestion: 'publica' as const } }
  assert.ok(!R.indicadoresDe(p).some((x) => ['cobrado', 'morosidad'].includes(x.id)))
  assert.ok(R.indicadoresDe(D).some((x) => x.id === 'cobrado'))
  assert.ok(!R.indicadoresDe(D, 'sur').some((x) => x.id === 'leidos'))
  assert.equal(R.nombrePublico(p, 'promotoria'), 'UGEL')
})
test('cambiar una meta pide el motivo y deja historia', () => {
  assert.throws(() => R.ponerMeta(D, 'asistencia', { v: '96', motivo: '' }), /por qué/)
  assert.throws(() => R.ponerMeta(D, 'asistencia', { v: '140', motivo: 'Prueba' }), /0 a 100/)
  assert.throws(() => R.ponerMeta(D, 'asistencia', { v: '95', motivo: 'Prueba' }), /No cambiaste/)
  const d = R.ponerMeta(D, 'asistencia', { v: '96,5', motivo: 'Lo acordó el equipo directivo' })
  assert.equal(R.metaDe(d, 'asistencia'), 96.5)
  assert.deepEqual(d.metas.asistencia!.cambios, [{ fecha: D.hoy, de: 95, motivo: 'Lo acordó el equipo directivo' }])
  assert.equal(v(d, 'asistencia').estado, 'cerca')
  assert.equal(v(R.ponerMeta(D, 'asistencia', { v: '95', base: '93', motivo: '' }), 'asistencia').antes, 93)
})
test('las acciones avisan a quien se hace cargo, y la cumple esa persona', () => {
  assert.throws(() => R.crearMejora(D, { indicador: 'inicio', que: 'Refuerzo', quien: CARLOS, hasta: '2027-06-25' }), /qué se hará/)
  assert.throws(() => R.crearMejora(D, { indicador: 'inicio', que: 'Refuerzo los martes', quien: CARLOS, hasta: '2027-06-26' }), /día hábil/)
  const d = R.crearMejora(D, { indicador: 'inicio', que: 'Refuerzo los martes', quien: CARLOS, hasta: '2027-06-25' })
  assert.equal(d.avisos[0].para, CARLOS)
  const id = d.mejoras[0].id
  assert.throws(() => R.cumplirMejora(d, id, 'Fueron 14 de 16 alumnos', NELLY), /quien está a cargo/)
  const e = R.cumplirMejora(d, id, 'Fueron 14 de 16 alumnos', CARLOS)
  assert.equal(R.estadoMejora(e, e.mejoras[0]), 'hecha')
  assert.equal(e.avisos[0].para, PATRICIA)
  assert.throws(() => R.quitarMejora(e, id), /queda en el registro/)
  assert.equal(R.estadoMejora(R.crearMejora({ ...D, hoy: '2027-05-18' }, { indicador: 'inicio', que: 'Refuerzo los martes', quien: CARLOS, hasta: '2027-05-19' }), { ...d.mejoras[0], hasta: '2027-05-17' }), 'vencida')
})
test('un informe exige periodo terminado, mensaje, acción para lo que está lejos y ningún nombre', () => {
  assert.throws(() => enviar(D, { per: 1 }), /termina el/)
  assert.throws(() => enviar(D, { mensaje: 'Hola' }), /mensaje de dirección/)
  assert.throws(() => enviar(D), /acción de mejora para: logro esperado/)
  const d = accion(D)
  assert.throws(() => enviar(d, { mensaje: `${MENSAJE} Felicitamos a Mateo Huamán por su nota.` }), /nombra a Mateo Huamán/)
  assert.throws(() => enviar(d, { mensaje: `${MENSAJE} Primer puesto: Huamán Quispe, Mateo.` }), /nombra a/)
  assert.doesNotThrow(() => enviar(d, { mensaje: `${MENSAJE} Felicitamos a toda la promoción.` }))
})
test('cada público recibe lo que le toca', () => {
  const d = accion(D)
  const ids = (p: 'promotoria' | 'equipo' | 'familias') => enviar(d, { para: p })[1].cifras.map((c) => c.id)
  assert.ok(['cobrado', 'morosidad', 'personal'].every((x) => ids('promotoria').includes(x as never)))
  for (const p of ['equipo', 'familias'] as const) assert.ok(!ids(p).some((x) => ['cobrado', 'morosidad', 'personal'].includes(x)))
  assert.ok(!ids('familias').includes('compromisos'))
  // Tres casos de convivencia: con tan pocos se sabría de quién se habla
  assert.equal(v(d, 'casos').den, 3)
  assert.equal(enviar(d)[1].cifras.find((c) => c.id === 'casos')!.num, -1)
  assert.equal(enviar(d, { para: 'promotoria' })[1].cifras.find((c) => c.id === 'casos')!.den, 3)
  assert.ok(!enviar(d)[1].principal.some((x) => x.texto.includes('convivencia')))
})
test('a las familias les llega como comunicado, con reunión si se cita', () => {
  const [d, r] = enviar(accion(D), { reunion: { fecha: '2027-05-27', hora: '6:00 p. m.', lugar: 'Auditorio' } })
  const c = d.comunicados[0]
  assert.deepEqual([c.informe, c.tipo, c.evento?.lugar], [r.id, 'reunion', 'Auditorio'])
  assert.ok(meLlega(d, c, ROSA, 'apoderado'))
  assert.equal(R.informesPara(d, ROSA, 'apoderado').length, 1)
  assert.equal(R.informesPara(d, CARLOS, 'docente').length, 0)
  assert.equal(R.porInformar(D), 0); assert.equal(R.porInformar(d), null)
  const [e] = enviar(accion(D), { sede: 'sur' })
  assert.equal(R.informesPara(e, ROSA, 'apoderado').length, 0, 'sus hijos estudian en otras sedes')
})
test('lo enviado no cambia; si los datos cambian se avisa y se envía otra versión', () => {
  const [d, r] = enviar(accion(D), { para: 'equipo' })
  assert.deepEqual(R.yaNoCoincide(d, r), [])
  const fechas = lectivosEntre('2027-03-08', '2027-05-07')
  const al = alumnosDelAnio(d).slice(0, 60)
  const e = { ...d, asistencia: { ...d.asistencia, ...Object.fromEntries(al.flatMap((a) => fechas.map((f) => [`${f}|${a.id}`, { e: 'presente' as const }]))) } }
  assert.ok(R.yaNoCoincide(e, r).some((x) => x.id === 'asistencia'))
  assert.equal(e.reportes[0].cifras.find((c) => c.id === 'asistencia')!.v, v(D, 'asistencia').v)
  assert.throws(() => enviar(e, { para: 'equipo' }), /qué cambia/)
  const [g, r2] = enviar(e, { para: 'equipo', motivo: 'Se corrigió la asistencia de dos secciones' })
  assert.equal(r2.version, 2)
  assert.equal(g.reportes.find((x) => x.id === r.id)!.reemplazado, true)
  assert.deepEqual(R.yaNoCoincide(g, g.reportes[1]), [])
})
test('con notas sin cerrar sale preliminar, y nunca a las familias', () => {
  const d = irADia(D, '2027-07-26')
  assert.ok(R.cerradas(d, 1).faltan > 0)
  const con = R.sinAccion(d, 1, 'todas', 'promotoria').reduce((x, i) => R.crearMejora(x, { indicador: i.id, que: 'Revisar los casos abiertos cada lunes', quien: PATRICIA, hasta: '2027-08-20' }), d)
  assert.throws(() => enviar(con, { per: 1 }), /Falta cerrar/)
  assert.equal(enviar(con, { per: 1, para: 'promotoria' })[1].preliminar, true)
})
test('el censo cuenta la matrícula por grado y sexo, y pide el motivo de cada retiro', () => {
  const suma = (d: Datos) => d.config.sedes.flatMap((s) => (['inicial', 'primaria', 'secundaria'] as const).map((n) => R.cedula(d, n, s.id))).flatMap((c) => c.filas).reduce((n, x) => n + x.h + x.m, 0)
  assert.equal(suma(D), alumnosDelAnio(D).filter((a) => a.ingreso <= D.hoy).length)
  const a = alumnosDelAnio(D).find((x) => seccionPor(D, x.seccion)!.id === 'central-P4-B')!
  const nee = (d: Datos) => { const x = R.cedula(d, 'primaria', 'central').filas.find((y) => y.g === 'P4')!; return x.neeH + x.neeM }
  assert.deepEqual([nee(D), nee(cambiarAlumno(D, a.id, { nee: true }))], [1, 2])
  assert.throws(() => R.enviarCenso(D, 'matricula', 'Patricia'), /Se abre el 20 de julio/)
  assert.ok(R.enviarCenso({ ...D, hoy: '2027-07-20' }, 'matricula', 'Patricia').censos.matricula)
  const d = irADia(salir(D, a.id, 'retiro'), '2028-01-14')
  assert.equal(R.cerradas(d, 4).faltan, 0)
  assert.throws(() => R.enviarCenso(d, 'resultado', 'Patricia'), /por qué se retiró/)
  assert.throws(() => R.ponerMotivo(d, a.id, 'No sé'), /lista/)
  assert.ok(R.enviarCenso(R.ponerMotivo(d, a.id, 'Situación económica'), 'resultado', 'Patricia').censos.resultado)
  const r = R.resultadoEjercicio(d, 'primaria', 'central')
  const de = (t: string) => r.filas.find((x) => x.t === t)!.celdas.reduce((n, x) => n + x.h + x.m, 0)
  assert.equal(de('Retirados'), 1)
  assert.equal(de('Matrícula total'), ['Promovidos', 'En recuperación', 'Permanecen en el grado', 'Trasladados a otro colegio', 'Retirados'].reduce((n, t) => n + de(t), 0))
})
