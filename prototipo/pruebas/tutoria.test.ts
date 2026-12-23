import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/dominio/tutoria.ts'
import { irADia } from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { esLectivo, fechaMedia, hora12 } from '../src/dominio/base.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import { alumnoPor, horarioDe, lista, perfilesDe, seccionPor } from '../src/dominio/reglas.ts'
import type { CasoPsico, Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [CARLOS, MILAGROS, PATRICIA, TERESA] = ['99200001', '99200002', '99300002', '99300006']
const hoy = (f: string, d: Datos = D): Datos => ({ ...d, hoy: f })
const s4a = seccionPor(D, 'central-P4-A')!
const s2b = seccionPor(D, 'central-S2-B')!
const caso = (d: Datos, id = d.casosPsico[0].id) => T.casoPor(d, id)!
const para = (d: Datos, dni: string) => d.avisos.filter((x) => x.para === dni)
const pedido = { alumno: MATEO, motivo: 'animo', observado: 'Tres veces en dos semanas dejó la hoja en blanco y pidió salir.', intento: 'Conversé con Mateo el 21 de abril.' }

test('Teresa entra como psicóloga y la prueba empieza con cinco casos en distinto estado', () => {
  assert.deepEqual(perfilesDe(D, TERESA), ['psicologia'])
  assert.deepEqual(T.casos(D).map((c) => T.estadoCaso(c)), ['nuevo', 'espera', 'en curso', 'en salud', 'cerrado'])
})

test('la hora de tutoría sale del horario y cada taller dura dos semanas', () => {
  const k = T.semanaActual(D)
  assert.equal(T.semanas(D)[k], '2027-05-17')
  const h = T.horasTutoria(D, s4a, k)
  assert.equal(h.length > 0, true)
  for (const x of h) assert.ok(horarioDe(D, s4a, x.f).some((c) => c.area === 'Tutoría' && hora12(c.inicio) === x.inicio))
  assert.equal(T.temaDe(D, s4a, 0).id, 'normas')
  assert.equal(T.temaDe(D, s4a, 0), T.temaDe(D, s4a, 1))
  assert.notEqual(T.temaDe(D, s4a, 1), T.temaDe(D, s4a, 2))
  assert.equal(new Set(T.ordenDe(D, s4a)).size, T.temasDe('primaria').length)
  assert.ok(T.semanas(D).every((l) => [0, 1, 2, 3, 4].some((i) => esLectivo(new Date(Date.parse(l) + i * 864e5).toISOString().slice(0, 10)))))
  assert.equal(T.horasTutoria(D, seccionPor(D, 'central-I5-A')!, k).length, 0, 'en inicial no hay hora aparte')
})

test('quien tiene la tutoría registra su hora; lo que no registró queda pendiente', () => {
  const k = T.semanaActual(D)
  const h = T.horasTutoria(D, s4a, k)
  if (h[0].f > D.hoy) assert.throws(() => T.registrarSesion(D, s4a.id, k, {}, CARLOS), new RegExp(fechaMedia(h[0].f)))
  const v = hoy('2027-05-21')
  assert.throws(() => T.registrarSesion(v, s4a.id, k, {}, MILAGROS), /quien tiene la tutoría/)
  assert.throws(() => T.registrarSesion(v, s4a.id, k, { otro: 'Pelea' }, CARLOS), /qué se conversó/)
  const r = T.registrarSesion(v, s4a.id, k, { otro: 'Hablamos de una pelea en el recreo' }, CARLOS)
  assert.equal(T.estadoSemana(r, s4a, k), 'hecha')
  assert.throws(() => T.registrarSesion(r, s4a.id, k, {}, CARLOS), /ya está registrada/)
  assert.deepEqual(T.porRegistrar(hoy('2027-05-31'), s4a), [k, k + 1])
  assert.deepEqual(T.porRegistrar(hoy('2027-05-31', r), s4a), [k + 1])
  assert.equal(T.estadoSemana(hoy('2027-05-31'), s2b, k), 'hecha', 'docente sin cuenta')
  assert.deepEqual(T.porRegistrar(irADia(D, '2027-07-19'), s4a).filter((i) => T.semanas(D)[i] < '2027-07-12'), [], 'lo que se salta se da por hecho')
})

test('la sección propone temas y su tutor puede adelantarlos, sin mover lo ya trabajado', () => {
  assert.throws(() => T.pedirTemas(D, SOFIA, []), /al menos un tema/)
  assert.throws(() => T.pedirTemas(D, SOFIA, ['nervios', 'futuro', 'pareja', 'metas']), /hasta tres/)
  assert.throws(() => T.pedirTemas(D, SOFIA, ['recreo']), /nivel/)
  assert.ok(T.pedidosTema(D, s2b).every((x) => x.t.id !== 'normas'))
  const n = (d: Datos) => T.pedidosTema(d, s2b).find((x) => x.t.id === 'nervios')?.n ?? 0
  assert.equal(n(T.pedirTemas(D, SOFIA, ['nervios'])), n(D) + 1)
  const antes = T.ordenDe(D, s4a)
  const ahora = Math.floor(T.semanaActual(D) / 2)
  assert.throws(() => T.adelantar(D, s4a.id, antes[ahora - 1], CARLOS), /ya se trabajó/)
  assert.throws(() => T.adelantar(D, s4a.id, antes[ahora], CARLOS), /esta semana/)
  assert.throws(() => T.adelantar(D, s4a.id, antes.at(-1)!, MILAGROS), /quien tiene la tutoría/)
  const o = T.ordenDe(T.adelantar(D, s4a.id, antes.at(-1)!, CARLOS), s4a)
  assert.equal(o[ahora + 1], antes.at(-1))
  assert.deepEqual(o.slice(0, ahora + 1), antes.slice(0, ahora + 1))
  assert.equal(o.length, antes.length)
})

test('conversación personal: a la vista de adultos, con aviso a la familia y nota reservada', () => {
  const f = { alumno: MATEO, motivo: 'estudio', fecha: '2027-05-18', hora: '10:45 a. m.', lugar: T.LUGARES[0] }
  assert.throws(() => T.acordar(D, MILAGROS, f), /su tutoría/)
  assert.throws(() => T.acordar(D, CARLOS, { ...f, lugar: 'Oficina cerrada' }), /a la vista/)
  assert.throws(() => T.acordar(D, CARLOS, { ...f, fecha: '2027-05-22' }), /no hay clases/)
  assert.throws(() => T.acordar(D, CARLOS, { ...f, hora: '6:00 p. m.' }), /entre las 8:00/)
  const d = T.acordar(D, CARLOS, f)
  assert.match(para(d, ROSA.dni)[0].detalle, /Tema: cómo le va/)
  assert.throws(() => T.acordar(d, CARLOS, f), /Ya hay una conversación/)
  const id = d.conversaciones[0].id
  assert.throws(() => T.registrarConversacion(d, id, { acuerdos: 'Usará su agenda', reserva: '' }, CARLOS), /es el/)
  const r = T.registrarConversacion(hoy('2027-05-18', d), id, { acuerdos: 'Usará su agenda cada tarde', reserva: 'Le cuesta leer textos largos' }, CARLOS)
  const c = T.conversacionesDe(r, MATEO)[0]
  assert.equal(T.verConversacion(c, 'docente', CARLOS).reserva, 'Le cuesta leer textos largos')
  assert.equal(T.verConversacion(c, 'psicologia', TERESA).reserva, 'Le cuesta leer textos largos')
  for (const [rol, dni] of [['apoderado', ROSA.dni], ['direccion', PATRICIA]] as const) assert.equal(T.verConversacion(c, rol, dni).reserva, undefined)
  assert.doesNotMatch(JSON.stringify(r.avisos), /textos largos/, 'la nota reservada no sale en ningún aviso')
})

test('Sofía pide conversar con su tutor: se acuerda sola y su familia no ve el tema', () => {
  const d = T.pedirConversar(D, SOFIA, { con: 'tutor', motivo: 'casa', hoy: false })
  assert.throws(() => T.pedirConversar(d, SOFIA, { con: 'tutor', motivo: 'casa', hoy: false }), /pendiente/)
  assert.equal(T.conversacionesDe(hoy('2027-05-18', d), SOFIA)[0].estado, 'acordada')
  const c = T.conversacionesDe(hoy('2027-05-20', d), SOFIA)[0]
  assert.equal(c.estado, 'hecha')
  assert.equal(T.verConversacion(c, 'apoderado', ROSA.dni).motivo, 'otro')
  assert.equal(T.verConversacion(c, 'alumno', SOFIA).motivo, 'casa')
  assert.equal(para(d, ROSA.dni).length, 0)
})

test('derivar a psicología: hechos y no diagnósticos, un caso a la vez y permiso de la familia', () => {
  assert.throws(() => T.derivar(D, { ...pedido, observado: 'Está mal' }, CARLOS), /qué viste/)
  assert.throws(() => T.derivar(D, { ...pedido, observado: 'Creo que tiene TDAH porque se mueve mucho en clase' }, CARLOS), /sin poner un diagnóstico/)
  assert.throws(() => T.derivar(D, { ...pedido, intento: '' }, CARLOS), /antes de derivar/)
  assert.throws(() => T.derivar(D, pedido, MILAGROS), /su tutoría/)
  const [d, codigo] = T.derivar(D, pedido, CARLOS)
  assert.equal(codigo, 'PSI-2027-0008')
  assert.throws(() => T.derivar(d, pedido, CARLOS), /ya tiene un caso/)
  const id = d.casosPsico[0].id
  assert.equal(T.estadoCaso(caso(d)), 'espera')
  assert.throws(() => T.citar(d, id, '2027-05-18', '9:00 a. m.'), /permiso/)
  assert.throws(() => T.darPermiso(d, id, true, CARLOS), /familia/)
  const no = T.darPermiso(d, id, false, ROSA.dni, 'Ya va a un psicólogo')
  assert.equal(T.estadoCaso(caso(no, id)), 'sin permiso')
  assert.throws(() => T.citar(no, id, '2027-05-18', '9:00 a. m.'), /no dio permiso/)
  const si = T.darPermiso(d, id, true, ROSA.dni)
  assert.throws(() => T.citar(si, id, '2027-05-18', '11:00 a. m.'), /a esa hora/)
  const c = T.citar(si, id, '2027-05-18', '9:00 a. m.')
  assert.ok(para(c, ROSA.dni).some((x) => /Cita de Mateo/.test(x.titulo)))
  // Si la familia retira el permiso, la cita se cae
  assert.equal(caso(T.darPermiso(c, id, false, ROSA.dni), id).citas.length, 0)
  const m = hoy('2027-05-18', c)
  assert.throws(() => T.registrarCita(m, id, caso(c, id).citas[0].id, true, 'ok'), /nota/)
  assert.equal(caso(T.registrarCita(m, id, caso(c, id).citas[0].id, false, ''), id).citas[0].estado, 'no vino')
})

test('las notas de psicología no salen de su cuenta', () => {
  const secreto = 'Contó algo muy personal en la sesión'
  let [d] = T.derivar(D, pedido, CARLOS)
  const id = d.casosPsico[0].id
  d = T.citar(T.darPermiso(d, id, true, ROSA.dni), id, D.hoy, '9:00 a. m.')
  d = T.registrarCita(d, id, caso(d, id).citas[0].id, true, secreto)
  d = T.orientar(d, id, { aula: 'Darle un lugar cerca de la puerta', casa: 'Leer juntos diez minutos' })
  const c = caso(d, id)
  const ve = (rol: Parameters<typeof T.verCaso>[2], dni: string) => T.verCaso(d, c, rol, dni)
  assert.match(JSON.stringify(ve('psicologia', TERESA)), /muy personal/)
  for (const [rol, dni] of [['docente', CARLOS], ['direccion', PATRICIA], ['apoderado', ROSA.dni], ['alumno', MATEO]] as const) assert.doesNotMatch(JSON.stringify(ve(rol, dni)), /muy personal/, rol)
  assert.doesNotMatch(JSON.stringify(d.avisos), /muy personal/)
  assert.equal(ve('docente', MILAGROS), null)
  assert.equal(ve('secretaria', '99300001'), null)
  assert.equal(ve('apoderado', '98500020'), null)
  assert.ok(ve('docente', CARLOS)!.aula && !ve('docente', CARLOS)!.casa)
  assert.ok(ve('apoderado', ROSA.dni)!.casa && !ve('apoderado', ROSA.dni)!.aula)
  assert.equal(ve('direccion', PATRICIA)!.observado, '')
})

test('primera escucha: la pide el estudiante y va sin permiso; para seguir hace falta', () => {
  let d = T.pedirConversar(D, SOFIA, { con: 'psicologia', motivo: 'animo', hoy: false })
  const id = d.casosPsico[0].id
  assert.equal(T.estadoCaso(caso(d, id)), 'nuevo')
  assert.equal(T.verCaso(d, caso(d, id), 'apoderado', ROSA.dni), null, 'su familia todavía no lo ve')
  assert.equal(para(d, ROSA.dni).length, 0)
  d = T.citar(d, id, D.hoy, '12:00 p. m.')
  assert.equal(para(d, ROSA.dni).length, 0)
  assert.equal(para(d, SOFIA).length, 1)
  d = T.registrarCita(d, id, caso(d, id).citas[0].id, true, 'Escucha inicial sin riesgo')
  assert.equal(T.estadoCaso(caso(d, id)), 'espera')
  assert.match(para(d, ROSA.dni)[0].titulo, /permiso para Sofía/)
  assert.throws(() => T.citar(d, id, '2027-05-19', '12:00 p. m.'), /permiso/)
  assert.equal(T.verCaso(d, caso(d, id), 'apoderado', ROSA.dni)!.motivo, 'otro')
})

test('pide ayuda hoy: avisa a psicología y a dirección en el momento', () => {
  const d = T.pedirConversar(D, SOFIA, { con: 'tutor', motivo: 'otro', hoy: true })
  assert.ok([TERESA, PATRICIA].every((x) => para(d, x).some((y) => y.titulo === 'Pide ayuda hoy')))
  assert.equal(T.agenda(d).riesgo.length, 1)
  assert.equal(T.etiquetaCaso(caso(d)).t, 'Pide ayuda hoy')
  assert.throws(() => T.pedirConversar(d, SOFIA, { con: 'psicologia', motivo: 'otro', hoy: true }), /hoy mismo/)
})

test('riesgo: no espera permisos, sigue pasos con hora y no se cierra a medias', () => {
  const f = { alumno: MATEO, motivo: 'otro', observado: 'Dijo que quiere hacerse daño', riesgo: true }
  let [d] = T.derivar(D, f, CARLOS)
  const id = d.casosPsico[0].id
  assert.equal(T.estadoCaso(caso(d, id)), 'riesgo')
  assert.ok([TERESA, PATRICIA, CARLOS].every((x) => para(d, x).some((y) => y.titulo === 'Atender ahora')))
  assert.doesNotMatch(JSON.stringify(d.avisos), /hacerse daño/, 'el aviso no lleva detalles')
  assert.equal(T.impideCitar(caso(d, id)), '')
  assert.throws(() => T.hacerPaso(d, id, 'acompanar', 'ok', 'Carlos'), /con quién/)
  assert.throws(() => T.hacerPaso(d, id, 'volver', 'Vuelve el lunes con su mamá', 'Teresa'), /pasos de hoy/)
  for (const p of ['acompanar', 'familia', 'salud', 'entrega'] as const) d = T.hacerPaso(d, id, p, 'Hecho con su mamá presente', 'Teresa Valdez')
  assert.equal(T.riesgoAbierto(caso(d, id)), false)
  assert.deepEqual([T.urgente(caso(d, id)), T.estadoCaso(caso(d, id))], [false, 'en curso'])
  assert.throws(() => T.cerrarCaso(d, id, 'Está mejor y con tratamiento'), /Faltan pasos/)
  d = T.cerrarCaso(T.hacerPaso(d, id, 'volver', 'Vuelve el lunes; lo recibe Teresa', 'Teresa Valdez'), id, 'Está mejor y con tratamiento')
  assert.equal(T.estadoCaso(caso(d, id)), 'cerrado')
  // Si el peligro viene de su casa, no se le avisa a esa familia
  const [e] = T.derivar(D, { ...f, casa: true }, CARLOS)
  assert.match(T.pasosRiesgo(e.casosPsico[0]).find((p) => p.id === 'familia')!.d, /Línea 100/)
  assert.equal(para(e, ROSA.dni).length, 0)
  assert.equal(T.verCaso(e, e.casosPsico[0], 'apoderado', ROSA.dni), null)
})

test('centro de salud: ficha, visita y seguimiento cada mes', () => {
  let d = T.pedirApoyo(D, VALENTINA, { motivo: 'animo', texto: 'Desde abril le cuesta dormir y llora al venir' }, ROSA.dni)
  const id = d.casosPsico[0].id
  assert.equal(T.estadoCaso(caso(d, id)), 'en curso', 'quien pide el apoyo ya dio su permiso')
  assert.throws(() => T.derivarSalud(d, id, T.CENTROS_MENTAL.central, 'Sueño'), /para qué/)
  d = T.derivarSalud(d, id, T.CENTROS_MENTAL.central, 'Evaluar su sueño y orientar a la familia')
  assert.throws(() => T.derivarSalud(d, id, 'Otro centro', 'Evaluar su sueño y orientar'), /Ya se derivó/)
  assert.ok(caso(T.fueASalud(d, id), id).salud!.fue)
  assert.equal(T.faltaAvance(d, caso(d, id)), false)
  assert.equal(T.faltaAvance(hoy('2027-06-20', d), caso(hoy('2027-06-20', d), id)), true)
  assert.equal(T.faltaAvance(hoy('2027-06-20', d), caso(T.anotarAvance(hoy('2027-06-20', d), id, 'Va cada quince días', 'Teresa'), id)), false)
  assert.ok(T.agenda(D).avances.some((c) => c.id === 'ps4'))
})

test('las familias sin cuenta responden al día siguiente', () => {
  assert.equal(T.casoPor(D, 'ps6')!.permiso, undefined)
  assert.ok(T.casoPor(hoy('2027-05-18'), 'ps6')!.permiso)
})

test('a quién conviene acercarse: hechos del sistema, sin repetir a quien ya se atiende', () => {
  const l = T.conviene(D, 'central-P4-A')
  assert.ok(l.every((x) => x.por.length && x.a.seccion === 'central-P4-A'))
  const x = lista(D, 'norte-S2-A').find((a) => T.senales(D, a).some((t) => /faltas/.test(t)))!
  assert.ok(x)
  assert.ok(T.conviene(D, 'norte-S2-A').some((y) => y.a.id === x.id))
})

test('en 2028 siguen los casos abiertos y empieza otro plan de tutoría', () => {
  const [d] = T.derivar(D, pedido, CARLOS)
  const r = completarHasta2028(d)
  assert.equal(r.conversaciones.length, 0)
  assert.ok(T.casoAbierto(r, MATEO))
  assert.ok(r.casosPsico.every((c: CasoPsico) => !c.cierra))
  assert.equal(T.semanaActual(r), 0)
  assert.ok(alumnoPor(r, MATEO))
})
