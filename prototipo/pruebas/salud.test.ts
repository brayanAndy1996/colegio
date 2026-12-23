// Salud escolar y recojo.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { esLectivo } from '../src/dominio/base.ts'
import * as C from '../src/dominio/comunicados.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import * as P from '../src/dominio/recojo.ts'
import * as R from '../src/dominio/reglas.ts'
import * as S from '../src/dominio/salud.ts'
import type { Datos } from '../src/dominio/tipos.ts'

// En portería ya empezó la salida; en «Antes» todavía no
const Antes = datosIniciales()
const D = P.empezarSalida(Antes, 'central')
const [CARLOS, ROCIO, OSCAR, PATRICIA] = ['99200001', '99300003', '99300004', '99300002']
const al = (d: Datos, id: string) => R.alumnoPor(d, id)!
const hoy = (h: string, d: Datos = D): Datos => ({ ...d, hoy: h })
const para = (d: Datos, dni: string) => d.avisos.filter((x) => x.para === dni).map((x) => x.titulo)
const med = (x: Partial<S.FormMedicina> = {}): S.FormMedicina => ({ alumno: MATEO, nombre: 'Cetirizina 10 mg', dosis: '1 tableta', hora: '10:30 a. m.', motivo: 'Alergia al polvo', desde: '2027-05-17', hasta: '2027-05-21', receta: 'receta.pdf', caduca: '2028-01-31', ...x })

test('tópico y portería tienen su propia cuenta', () => {
  assert.deepEqual([R.perfilesDe(D, ROCIO), R.perfilesDe(D, OSCAR)], [['topico'], ['porteria']])
})

test('la ficha se confirma cada año, y una alergia grave exige decir qué hacer', () => {
  const m = al(D, MATEO)
  assert.equal(S.fichaAlDia(D, m), false)
  const s = { ...R.saludDe(D, m), emergencia: '900000002' }
  assert.throws(() => S.guardarFicha(D, MATEO, { ...s, grave: true }), /qué debemos hacer en una crisis/)
  assert.throws(() => S.guardarFicha(D, MATEO, { ...s, emergencia: '123' }), /9 dígitos/)
  const d = S.guardarFicha(D, MATEO, { ...s, grave: true, plan: 'Llamar al 106 y a su mamá.' })
  assert.equal(S.fichaAlDia(d, m), true)
  assert.equal(S.fichaAlDia({ ...d, anio: 2028 }, m), false)
  assert.ok(para(d, ROCIO).some((x) => /Nueva alerta/.test(x)))
  assert.ok(S.porEntrevistar(d).some((a) => a.id === MATEO))
})

test('el docente ve cómo actuar, no la historia', () => {
  const h = S.alertaDocente(D, al(D, VALENTINA))!
  assert.match(h.t, /avisa a tópico/)
  assert.doesNotMatch(h.t, /en su mochila/)
  assert.throws(() => S.guardarHistoria(D, MATEO, { escuela: 'x', hogar: '', docentes: '' }, 'Rocío'), /cuidados en el colegio/)
  const d = S.guardarHistoria(D, MATEO, { escuela: 'Alergia a la penicilina, confirmada por su pediatra.', hogar: '', docentes: 'No darle ninguna medicina.' }, 'Rocío')
  assert.equal(S.alertaDocente(d, al(d, MATEO))!.t, 'No darle ninguna medicina.')
  assert.ok(para(d, CARLOS).some((x) => /Cuidados de Mateo/.test(x)))
  assert.ok(S.cuidadosDocente(D, CARLOS).length > 0)
})

test('medicinas: solo con receta, vigentes y sin chocar con sus alergias', () => {
  assert.throws(() => S.pedirMedicina(D, ROSA.dni, med({ receta: '' })), /Sin receta/)
  assert.throws(() => S.pedirMedicina(D, ROSA.dni, med({ caduca: '2027-05-20' })), /vence antes de terminar/)
  assert.throws(() => S.pedirMedicina(D, ROSA.dni, med({ nombre: 'Amoxicilina 500 mg' })), /alergia a penicilina.*familia de la penicilina/)
  assert.throws(() => S.pedirMedicina(D, CARLOS, med()), /Solo lo pide la familia/)
  const d = S.pedirMedicina(D, ROSA.dni, med())
  const id = d.medicinas[0].id
  assert.throws(() => S.darDosis(d, id, true, '', 'Rocío'), /no está vigente/)
  assert.throws(() => S.recibirMedicina(d, id, 0, 'Rocío'), /Cuenta cuántas/)
  const r = S.recibirMedicina(d, id, 3, 'Rocío')
  const x = S.darDosis(r, id, true, '', 'Rocío')
  assert.equal(x.medicinas[0].unidades, 2)
  assert.ok(para(x, ROSA.dni).some((t) => /Mateo recibió Cetirizina/.test(t)) && para(x, ROSA.dni).some((t) => /Queda poco/.test(t)))
  assert.throws(() => S.darDosis(x, id, true, '', 'Rocío'), /ya está registrada/)
  assert.throws(() => S.darDosis(r, id, false, '', 'Rocío'), /por qué no se dio/)
  assert.throws(() => S.darDosis(hoy('2027-05-24', x), id, true, '', 'Rocío'), /no está vigente/)
  // La de rescate se da cuando la necesita, con el motivo
  assert.throws(() => S.darDosis(D, 'md1', true, '', 'Rocío'), /por qué la necesitó/)
  assert.equal(S.dosisDeHoy(D).some((y) => y.m.id === 'md1'), false)
  assert.deepEqual(S.dosisDeHoy(D).map((y) => y.m.id), ['md2'])
  const falta: Datos = { ...r, asistencia: { [`${D.hoy}|${MATEO}`]: { e: 'falta' } } }
  assert.throws(() => S.darDosis(falta, id, true, '', 'Rocío'), /no vino hoy/)
})

test('atención: fiebre, contagio y golpes tienen reglas', () => {
  const f: S.FormAtencion = { alumno: MATEO, motivo: 'Fiebre', accion: 'Paños de agua tibia', destino: 'clase', familia: false }
  assert.throws(() => S.atender(D, f, 'Rocío'), /Registra la temperatura/)
  assert.throws(() => S.atender(D, { ...f, temperatura: 38.5 }, 'Rocío'), /no vuelve a clase/)
  assert.throws(() => S.atender(D, { ...f, motivo: 'Signos de contagio' }, 'Rocío'), /irse a casa/)
  const d = S.atender(D, { ...f, temperatura: 38.5, destino: 'recogen' }, 'Rocío')
  assert.equal(d.atenciones[0].familia, true, 'se avisa aunque no se marque')
  assert.ok(para(d, ROSA.dni).includes('Ven por Mateo'))
  const t = d.avisos.find((x) => x.para === CARLOS)!
  assert.doesNotMatch(t.titulo + t.detalle, /fiebre|38/i, 'a tutoría no le llega el motivo')
  assert.equal(d.retiros[0].origen, 'topico')
})

test('emergencia: familia, traslado, informe y qué se corrige antes de cerrar', () => {
  const d = S.atender(D, { alumno: MATEO, motivo: 'Golpe en la cabeza', accion: 'Hielo y reposo, vomitó una vez', destino: 'derivado', familia: true, lugar: 'Patio' }, 'Rocío')
  const x = d.accidentes[0]
  assert.equal(x.codigo, 'ACC-2027-0004')
  assert.ok(para(d, PATRICIA).some((t) => /Emergencia: Mateo/.test(t)))
  assert.equal(S.faltaAcc(x)!.id, 'familia')
  assert.throws(() => S.cerrarAccidente(d, x.id), /hablar con la familia/)
  let r = S.llamarPorAccidente(d, x.id, 'Contestó su mamá, va al hospital', 'Rocío')
  assert.throws(() => S.trasladar(r, x.id, { medio: S.MEDIOS[0], lugar: 'Hospital', acompana: '', seguro: 'SIS' }), /Nunca va solo/)
  r = S.trasladar(r, x.id, { medio: S.MEDIOS[0], lugar: 'Hospital', acompana: 'Rocío Valdivia', seguro: 'SIS' })
  r = S.corregirCausa(S.adjuntarInforme(r, x.id, 'informe.pdf'), x.id, 'Se puso cinta en el escalón del patio', 'Patricia')
  assert.ok(S.cerrarAccidente(r, x.id).accidentes[0].cerrado)
})

test('contagio: se queda en casa hasta el alta y la sección se orienta sin dar nombres', () => {
  const d = S.registrarContagio(D, MATEO, 'Varicela', 'Rocío')
  const c = d.contagios[0]
  assert.equal(R.marcaDe(hoy('2027-05-18', d), al(d, MATEO), '2027-05-18')?.e, 'justificada')
  const o = S.orientarFamilias(d, c.id)
  assert.doesNotMatch(o.comunicados[0].cuerpo, /Mateo|Huamán/)
  assert.equal(o.contagios[0].comunicado, o.comunicados[0].id)
  assert.throws(() => S.darAlta(d, c.id, '', '2027-05-24'), /Adjunta el alta/)
  const v = S.darAlta(hoy('2027-05-21', d), c.id, 'alta.pdf', '2027-05-24')
  assert.equal(R.aislado(v, MATEO, '2027-05-21'), true)
  assert.equal(R.aislado(v, MATEO, '2027-05-24'), false)
  assert.equal(R.aislado(S.estadoContagio(d, c.id, 'descartado'), MATEO, '2027-05-18'), false)
  // El caso de ejemplo vuelve solo a los diez días
  const e = D.contagios[0]
  assert.deepEqual([R.aislado(D, e.alumno, '2027-05-17'), R.aislado(D, e.alumno, '2027-05-24')], [true, false])
})

test('campaña: sin consentimiento firmado no se aplica', () => {
  const c = D.campanas[0]
  const m = al(D, MATEO)
  assert.ok(C.porResponder(D, D.comunicados.find((x) => x.id === 'c7')!, ROSA.dni))
  const d = hoy('2027-06-03')
  assert.throws(() => S.aplicar(D, c.id, MATEO, 'aplicado'), /es el jue 3 jun/)
  assert.throws(() => S.aplicar(d, c.id, MATEO, 'aplicado'), /no tiene el consentimiento/)
  const f = { ...C.responder(D, 'c7', MATEO, 'si', ROSA.dni), hoy: '2027-06-03' }
  assert.equal(S.consentimientos(f, c).find((x) => x.a.id === MATEO)!.r, 'si')
  const [r, n] = S.aplicarTodos(f, c.id)
  assert.ok(n > 30 && r.campanas[0].resultados[m.id] === 'aplicado' && para(r, ROSA.dni).some((t) => /Vacuna contra el VPH: listo/.test(t)))
  const nc = S.crearCampana(D, { titulo: 'Despistaje de anemia', que: 'Un pinchazo en el dedo mide la hemoglobina.', fecha: '2027-05-26', centro: 'Centro de Salud', secciones: ['central-P1-A'] }, ROCIO)
  assert.equal(nc.comunicados[0].limite, '2027-05-25')
  assert.throws(() => S.crearCampana(D, { titulo: 'Despistaje', que: 'Un pinchazo en el dedo mide la hemoglobina.', fecha: '2027-05-20', centro: 'x', secciones: ['central-P1-A'] }, ROCIO), /cinco días hábiles/)
})

test('botiquín: faltantes, vencidos y revisión del mes', () => {
  const m = (s: string) => S.estadoBotiquin(D, s).filter((x) => x.mal).map((x) => x.mal)
  assert.deepEqual(m('central'), ['Faltan 6', 'Vence el lun 31 may'])
  assert.deepEqual(m('norte'), ['Vencido'])
  assert.deepEqual([S.tocaBotiquin(D, 'central'), S.tocaBotiquin(D, 'sur')], [true, false])
  assert.throws(() => S.revisarBotiquin(D, 'norte', 'Rocío'), /Retira lo vencido: suero/)
  assert.throws(() => S.reponer(D, 'norte', 'suero', 2, '2027-05-01'), /vencimiento/)
  assert.equal(S.tocaBotiquin(S.revisarBotiquin(S.reponer(D, 'norte', 'suero', 2, '2028-05-01'), 'norte', 'Rocío'), 'norte'), false)
})

test('recojo: código del día y DNI autorizado', () => {
  const m = al(D, MATEO)
  const c = P.codigoDe(D, m)
  assert.match(c, /^\d{6}$/)
  assert.equal(P.leerCodigo(D, c)!.id, MATEO)
  assert.notEqual(P.codigoDe(hoy('2027-05-18'), m), c)
  const papa = P.elegirRecojo(D, ROSA.dni, MATEO, { modo: 'persona', quien: '98100002' }, true)
  assert.notEqual(P.codigoDe(papa, m), c)
  assert.equal(P.planDe(hoy('2027-05-18', papa), m).quien, ROSA.dni, 'el cambio vale solo por hoy')
  assert.throws(() => P.entregar(D, MATEO, '12345678', 'Óscar'), /no está autorizado.*Llama a su familia/)
  const e = P.entregar(papa, MATEO, '98100002', 'Óscar')
  assert.ok(para(e, ROSA.dni).includes('Mateo ya salió'))
  assert.throws(() => P.entregar(e, MATEO, ROSA.dni, 'Óscar'), /ya salió a las/)
  assert.throws(() => P.entregar(hoy('2027-05-22'), MATEO, ROSA.dni, 'Óscar'), /no hay clases/)
})

test('antes de la salida solo se va quien tiene un retiro aprobado', () => {
  assert.throws(() => P.entregar(Antes, MATEO, ROSA.dni, 'Óscar'), /Todavía no es la salida/)
  const p = P.enPuerta(Antes, 'central')
  assert.equal(p.salieron, 0)
  const r = P.pedirRetiro(Antes, ROSA.dni, { alumno: MATEO, fecha: D.hoy, hora: '11:00 a. m.', motivo: 'Cita con el dentista', quien: ROSA.dni })
  assert.throws(() => P.entregar(r, MATEO, ROSA.dni, 'Óscar'), /Todavía no es la salida/)
  const e = P.entregar(P.resolverRetiro(r, r.retiros[0].id, true), MATEO, ROSA.dni, 'Óscar')
  assert.equal(P.enPuerta(e, 'central').salieron, 1)
  assert.throws(() => P.empezarSalida(hoy('2027-05-22'), 'norte'), /no hay clases/)
})

test('por una sola vez, y sin compañía solo en secundaria', () => {
  const d = P.autorizarUnaVez(D, ROSA.dni, MATEO, { nombre: 'lucía ramos paz', dni: '97000011', celular: '900000111', parentesco: 'Vecina' })
  assert.equal(P.personasDe(d, al(d, MATEO)).at(-1)!.nombre, 'Lucía Ramos Paz')
  assert.equal(P.personasDe(d, al(d, VALENTINA)).some((x) => x.dni === '97000011'), false)
  assert.equal(P.personasDe(d, al(d, MATEO), '2027-05-18').some((x) => x.dni === '97000011'), false)
  assert.doesNotThrow(() => P.entregar(d, MATEO, '97000011', 'Óscar'))
  assert.throws(() => P.elegirRecojo(D, ROSA.dni, MATEO, { modo: 'solo', quien: '' }, false), /desde 1.° de secundaria/)
  assert.throws(() => P.dejarSalir(D, SOFIA, 'Óscar'), /no tiene permiso/)
  const s = P.elegirRecojo(D, ROSA.dni, SOFIA, { modo: 'solo', quien: '' }, false)
  assert.equal(P.dejarSalir(s, SOFIA, 'Óscar').salieron[`${D.hoy}|${SOFIA}`].modo, 'solo')
})

test('restricción: hace falta la orden de una autoridad', () => {
  const f = { alumno: MATEO, nombre: 'Julio Huamán Torres', dni: '98100002', documento: '' }
  assert.throws(() => P.pedirRestriccion(D, ROSA.dni, f), /resolución judicial/)
  const d = P.pedirRestriccion(D, ROSA.dni, { ...f, documento: 'resolucion.pdf' })
  assert.throws(() => P.entregar(d, MATEO, '98100002', 'Óscar'), /por validar/)
  const v = P.validarRestriccion(d, d.restricciones[0].id, true, 'Patricia')
  assert.equal(P.personasDe(v, al(v, MATEO)).some((x) => x.dni === '98100002'), false)
  const i = P.reportarIntento(v, v.restricciones[0].id, 'Óscar')
  assert.ok(para(i, PATRICIA).some((t) => /Portería necesita ayuda/.test(t)) && para(i, ROSA.dni).some((t) => /Intentaron recoger a Mateo/.test(t)))
  const n = P.validarRestriccion(d, d.restricciones[0].id, false, 'Patricia')
  assert.doesNotThrow(() => P.entregar(n, MATEO, '98100002', 'Óscar'))
})

test('retiro antes de hora y aviso de tópico', () => {
  const d = P.pedirRetiro(D, ROSA.dni, { alumno: MATEO, fecha: D.hoy, hora: '11:00 a. m.', motivo: 'Cita con el dentista', quien: '98100003' })
  assert.throws(() => P.pedirRetiro(d, ROSA.dni, { alumno: MATEO, fecha: D.hoy, hora: '12:00 p. m.', motivo: 'Otra cita', quien: ROSA.dni }), /Ya pediste/)
  const ok = P.resolverRetiro(d, d.retiros[0].id, true)
  const e = P.entregar(ok, MATEO, '98100003', 'Óscar')
  assert.deepEqual([e.retiros[0].estado, e.salidas[0].motivo], ['entregado', 'Cita con el dentista'])
  assert.throws(() => P.resolverRetiro(d, d.retiros[0].id, false, ''), /por qué no se puede/)
  const t = S.atender(D, { alumno: MATEO, motivo: 'Fiebre', temperatura: 38.4, accion: 'Reposo y agua', destino: 'recogen', familia: true }, 'Rocío')
  const v = P.irPor(t, t.retiros[0].id, ROSA.dni, '98100002')
  assert.ok(para(v, OSCAR).some((x) => /Vienen por Mateo/.test(x)))
  assert.equal(P.planDe(v, al(v, MATEO)).quien, '98100002')
})

test('movilidad: con documentos vigentes y su conductor', () => {
  const [a, b] = D.moviles
  const l = P.alumnosMovil(D, a).filter((x) => P.estaDentro(D, x)).map((x) => x.id)
  assert.throws(() => P.subirMovil(D, b.id, P.alumnosMovil(D, b).map((x) => x.id), b.dni, 'Óscar'), /SOAT: venció/)
  assert.throws(() => P.subirMovil(D, a.id, l, '11111111', 'Óscar'), /no es del conductor/)
  const [d, n] = P.subirMovil(D, a.id, l, a.dni, 'Óscar')
  assert.equal(n, l.length)
  assert.equal(Object.keys(d.salieron).length, l.length)
  assert.doesNotThrow(() => P.subirMovil(P.renovarMovil(D, b.id, 'soat', '2028-05-10'), b.id, P.alumnosMovil(D, b).filter((x) => P.estaDentro(D, x)).map((x) => x.id), b.dni, 'Óscar'))
  const [c, k] = P.avisarMovil(D, b.id)
  assert.equal(k, P.alumnosMovil(D, b).filter((x) => P.estaDentro(D, x)).length)
  assert.equal(P.alumnosMovil(c, b).length, 0)
})

test('nadie se queda solo: llamadas y dirección', () => {
  assert.throws(() => P.escalarEspera(D, MATEO, 'Óscar'), /Primero llama/)
  const d = P.llamarEspera(D, MATEO, 'No contesta su mamá', 'Óscar')
  assert.ok(para(P.escalarEspera(d, MATEO, 'Óscar'), PATRICIA).some((x) => /Mateo Huamán sigue en el colegio/.test(x)))
  const p = P.enPuerta(D, 'central')
  assert.ok(p.l.length > 10 && p.l.length < 60, `${p.l.length} por atender`)
  assert.ok(p.salieron > p.total * 0.9)
  assert.equal(P.enPuerta(hoy('2027-05-22'), 'central').total, 0)
})

test('al saltar el tiempo, tópico siguió trabajando, pero lo tuyo espera', () => {
  const v = S.registrarContagio(D, MATEO, 'Varicela', 'Rocío')
  const n = A.irADia(v, '2027-07-05')
  const [mio, ej] = [n.contagios.find((c) => c.alumno === MATEO)!, n.contagios.find((c) => c.id === 'cg1')!]
  assert.ok(ej.centro && ej.ugel && ej.comunicado && !mio.centro && S.enCasa(n, mio))
  assert.equal(S.accidentesAbiertos(n).length, 0)
  assert.ok(Object.keys(n.campanas[0].resultados).length > 40 && n.hoy === '2027-07-05')
  assert.ok(!n.campanas[0].resultados[MATEO], 'sin consentimiento firmado, nunca')
  assert.equal(S.tocaBotiquin(n, 'central'), false)
  assert.deepEqual(S.estadoBotiquin(n, 'norte').filter((x) => x.mal), [])
  // La lista de tópico tiene lo de cada día, sin tocar a la familia con cuenta
  const l = S.atenciones(n)
  assert.ok(l.length > 150 && l.every((x, i) => !i || x.fecha <= l[i - 1].fecha) && S.atencionesDe(n, VALENTINA).length === 1)
  assert.ok(S.frecuentes(n).length < 8)
  assert.match(A.horaActual(), /^([7-9]|1[0-2]|[1-4]):\d\d [ap]\. m\.$/)
})

test('2028 empieza con la salud al día y sin arrastrar lo del año anterior', () => {
  const n = completarHasta2028(P.elegirRecojo(D, ROSA.dni, SOFIA, { modo: 'solo', quien: '' }, false))
  assert.deepEqual([n.medicinas.length, n.contagios.length, n.atenciones.length, Object.keys(n.salieron).length, S.accidentesAbiertos(n).length], [0, 0, 0, 0, 0])
  assert.equal(n.recojos[SOFIA].modo, 'solo')
  assert.equal(n.restricciones.length, D.restricciones.length)
  assert.ok(n.historias[VALENTINA] && !S.fichaAlDia(n, al(n, MATEO)))
  assert.ok(esLectivo(n.hoy) && P.enPuerta(n, 'central').total > 500)
  assert.equal(A.irADia(D, '2027-09-20').saltos.length, 1)
})
