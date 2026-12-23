// Tareas, comunicados, visitas de estudio, mensajes y permiso de imagen.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { esLectivo, sumarDias } from '../src/dominio/base.ts'
import * as C from '../src/dominio/comunicados.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import * as M from '../src/dominio/mensajes.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import * as T from '../src/dominio/tareas.ts'
import type { Datos } from '../src/dominio/tipos.ts'
import * as V from '../src/dominio/visitas.ts'

const D = datosIniciales()
const [CARLOS, MILAGROS, NELLY, PATRICIA] = ['99200001', '99200002', '99300001', '99300002']
const P4A = 'central-P4-A'
const al = (d: Datos, id: string) => R.alumnoPor(d, id)!
const hoy = (h: string, d: Datos = D): Datos => ({ ...d, hoy: h })
const nueva = (x: Partial<T.FormTarea> = {}): T.FormTarea => ({ secciones: [P4A], area: 'Matemática', docente: CARLOS, clase: 'tarea', titulo: 'Tabla de equivalencias', detalle: 'Completar la tabla de la ficha 10.', vence: '2027-05-21', comp: 0, ...x })

test('en inicial no hay tareas: solo actividades en familia, voluntarias y sin nota', () => {
  assert.throws(() => T.crearTarea(D, nueva({ secciones: ['central-I5-A'], area: 'Comunicación', docente: MILAGROS })), /En inicial no se envían tareas/)
  assert.throws(() => T.crearTarea(D, nueva({ clase: 'familia' })), /es para inicial/)
  const d = T.crearTarea(D, nueva({ secciones: ['central-I5-A'], area: 'Comunicación', docente: MILAGROS, clase: 'familia', comp: undefined }))
  const v = al(d, VALENTINA)
  assert.equal(T.estadoTarea(d, d.tareas[0], v), 'libre')
  assert.equal(T.estadoTarea(hoy('2027-05-24', d), d.tareas[0], v), 'libre', 'nunca aparece como vencida')
  const e = T.entregarTarea(d, d.tareas[0].id, VALENTINA, 'dibujo.jpg', '', 'apoderado')
  assert.throws(() => T.calificarTarea(e, d.tareas[0].id, VALENTINA, 'A', ''), /comentario/)
  assert.equal(T.entregaDe(T.calificarTarea(e, d.tareas[0].id, VALENTINA, 'A', '¡Qué lindo!'), d.tareas[0], v)!.nota, undefined)
})

test('una sección no recibe más entregas por día que el máximo', () => {
  const max = D.config.tareas.primaria
  let d = D
  const libre = T.fechasPara(D, R.seccionPor(D, P4A)!, 'Matemática').find((x) => !x.carga)!.f
  for (let k = 0; k < max; k++) d = T.crearTarea(d, nueva({ titulo: `Ficha ${k + 1}`, vence: libre }))
  assert.throws(() => T.crearTarea(d, nueva({ vence: libre })), new RegExp(`ya tiene ${max} entregas.*Con espacio`))
  assert.doesNotThrow(() => T.crearTarea(d, nueva({ vence: libre, clase: 'materiales' })), 'los materiales no cuentan')
  assert.doesNotThrow(() => T.crearTarea(d, nueva({ vence: libre, alumnos: [MATEO] })), 'un refuerzo para algunos no cuenta')
  assert.throws(() => T.crearTarea(T.crearTarea(D, nueva({ vence: libre, clase: 'evaluacion' })), nueva({ vence: libre, clase: 'evaluacion' })), /ya tiene una evaluación/)
  assert.throws(() => T.crearTarea(D, nueva({ vence: '2027-05-22' })), /no hay clases/)
  assert.throws(() => T.crearTarea(D, nueva({ area: 'Comunicación' })), /No dictas Comunicación/)
})

test('la carga simulada también respeta el máximo, todo el año', () => {
  for (const f of ['2027-05-31', '2027-09-20', '2027-11-15']) {
    const d = A.irADia(D, f)
    for (const s of T.conTareas(d)) for (const t of T.simuladas(d, s)) {
      assert.ok(t.creada <= f && t.vence > t.creada && esLectivo(t.vence), `${s.id} ${t.creada} ${t.vence}`)
      assert.ok(T.cargaDe(d, s.id, t.vence).filter((x) => T.simuladas(d, s).includes(x)).length <= T.porDia(d, s))
      assert.notEqual(t.docente, CARLOS)
    }
    assert.ok(T.tareasDe(d, al(d, MATEO)).length > 5)
  }
})

test('entregar, devolver, corregir y revisar', () => {
  const t = D.tareas.find((x) => x.id === 't1')!
  const e = T.entregarTarea(D, 't1', MATEO, 'ficha.jpg', '', 'apoderado')
  assert.throws(() => T.entregarTarea(e, 't1', MATEO, 'otra.jpg', ''), /Ya está entregada/)
  assert.throws(() => T.devolverTarea(e, 't1', MATEO, 'mal'), /qué debe corregir/)
  const dv = T.devolverTarea(e, 't1', MATEO, 'Falta el dibujo del ejercicio 12.')
  assert.equal(T.estadoTarea(dv, t, al(dv, MATEO)), 'devuelta')
  assert.equal(T.pendientesDe(dv, al(dv, MATEO)).some((x) => x.t.id === 't1'), true)
  const c = T.entregarTarea(hoy('2027-05-20', dv), 't1', MATEO, 'ficha2.jpg', '')
  assert.deepEqual([c.entregas[`t1|${MATEO}`].veces, c.entregas[`t1|${MATEO}`].tarde], [2, undefined], 'corregir no cuenta como retraso')
  assert.throws(() => T.calificarTarea(c, 't1', MATEO, 9, ''), /qué debe mejorar/)
  assert.throws(() => T.calificarTarea(c, 't1', MATEO, 21, 'Muy bien hecho'), /0 a 20/)
  assert.equal(T.estadoTarea(T.calificarTarea(c, 't1', MATEO, 17, ''), t, al(c, MATEO)), 'revisada')
})

test('plazos: retraso con límite, prórroga y falta justificada', () => {
  const t = D.tareas.find((x) => x.id === 't1')! // vence el 18
  const m = al(D, MATEO)
  assert.equal(T.estadoTarea(hoy('2027-05-18'), t, m), 'pendiente')
  assert.equal(T.estadoTarea(hoy('2027-05-19'), t, m), 'vencida')
  assert.equal(T.entregarTarea(hoy('2027-05-19'), 't1', MATEO, 'a.jpg', '').entregas[`t1|${MATEO}`].tarde, true)
  assert.equal(T.cierraDe(D, t, m), '2027-05-25')
  assert.equal(T.estadoTarea(hoy('2027-05-26'), t, m), 'cerrada')
  assert.throws(() => T.entregarTarea(hoy('2027-05-26'), 't1', MATEO, 'a.jpg', ''), /Ya no se recibe/)
  assert.throws(() => T.alargarPlazo(D, 't1', '2027-05-17'), /solo se puede alargar/)
  assert.equal(T.alargarPlazo(D, 't1', '2027-05-25').tareas.find((x) => x.id === 't1')!.antes, '2027-05-18')
  // Faltó con justificación el día de la entrega: tiene un día de clase más desde que vuelve
  const f: Datos = { ...D, hoy: '2027-05-19', asistencia: { [`2027-05-18|${MATEO}`]: { e: 'justificada' }, [`2027-05-19|${MATEO}`]: { e: 'presente' } } }
  assert.deepEqual(T.plazoDe(f, t, m), { vence: '2027-05-20', extra: true })
  assert.equal(T.estadoTarea(f, t, m), 'pendiente')
})

test('en secundaria entrega el alumno, no su familia', () => {
  assert.throws(() => T.entregarTarea(D, 't9', SOFIA, 'p.pdf', '', 'apoderado'), /desde su cuenta/)
  const e = T.entregarTarea(D, 't9', SOFIA, 'p.pdf', '', 'alumno')
  const c = T.calificarTarea(e, 't9', SOFIA, 16, 'Bien')
  assert.ok(c.avisos.some((x) => x.para === SOFIA) && c.avisos.some((x) => x.para === ROSA.dni))
})

test('con los días llegan las entregas y se revisan en grupo', () => {
  // Quién entrega depende del código de la tarea: se fija para que la prueba dé siempre lo mismo
  const c = T.crearTarea(D, nueva())
  const d = { ...c, tareas: [{ ...c.tareas[0], id: 'nfija1' }, ...c.tareas.slice(1)] }
  const t = d.tareas[0]
  assert.equal(T.alumnosDe(d, t).filter((a) => T.entregaDe(d, t, a)).length, 0)
  const v = hoy('2027-05-24', d)
  const l = T.porRevisar(v, CARLOS).filter((x) => x.t.id === t.id)
  assert.ok(l.length >= 18, `${l.length} entregas`)
  assert.throws(() => T.anularTarea(v, t.id), /no se puede anular/)
  assert.equal(T.anularTarea(d, t.id).tareas.length, D.tareas.length)
  const r = T.calificarVarias(v, t.id, l.map((x) => x.a.id), 15, 'Bien')
  assert.equal(T.porRevisar(r, CARLOS).filter((x) => x.t.id === t.id).length, 0)
  const [rec, n] = T.recordarTarea(v, t.id)
  assert.ok(n >= 1)
  assert.throws(() => T.recordarTarea(rec, t.id), /recordatorio de hoy/)
})

test('las tareas orientan la nota de su competencia, no la ponen', () => {
  const [x] = R.lista(D, P4A).filter((a) => a.ejemplo)
  let d: Datos = { ...D, entregas: { ...D.entregas, [`t1|${MATEO}`]: { fecha: '2027-05-17', nota: 15, revisada: '2027-05-17' } }, hoy: '2027-05-19' }
  const l = T.evidencias(d, al(d, MATEO), 1, 'Matemática', 0)
  assert.deepEqual(l.map((y) => [y.t.id, y.e?.nota]).sort(), [['t1', 15], ['t6', 17]])
  assert.equal(T.notaSugerida(l), 16)
  assert.equal(R.notaDe(d, al(d, MATEO), 1, 'Matemática', 0), null)
  assert.equal(T.notaSugerida([]), null)
  d = hoy('2027-05-25', d)
  assert.ok(T.evidencias(d, x, 1, 'Matemática', 0).length >= 1)
})

test('un salto no deja a la familia con tareas de un mes sin hacer', () => {
  const d = A.irADia(D, '2027-09-20')
  const p = T.pendientesDe(d, al(d, MATEO)).filter((x) => x.e !== 'pendiente')
  assert.deepEqual(p, [])
  assert.ok(T.porRevisar(d, CARLOS).length < 10)
  const n = completarHasta2028(D)
  assert.deepEqual(n.tareas, [])
  assert.ok(T.tareasDe(A.irADia(n, '2028-04-10'), al(n, MATEO)).length > 3)
})

test('comunicados: a quién llegan y quién puede enviarlos', () => {
  const base = { tipo: 'general' as const, titulo: 'Aviso', cuerpo: 'Mensaje de prueba' }
  const [c, n] = C.publicarComunicado(D, CARLOS, { ...base, para: { tipo: 'seccion', id: P4A } })
  assert.equal(n, new Set(R.lista(D, P4A).map((a) => a.apoderado)).size)
  assert.ok(C.meLlega(c, c.comunicados[0], ROSA.dni, 'apoderado'))
  assert.throws(() => C.publicarComunicado(D, CARLOS, { ...base, para: { tipo: 'colegio' } }), /tus secciones/)
  assert.throws(() => C.publicarComunicado(D, CARLOS, { ...base, para: { tipo: 'seccion', id: 'norte-P1-A' } }), /tus secciones/)
  const sur = C.publicarComunicado(D, PATRICIA, { ...base, para: { tipo: 'sede', id: 'sur' } })
  assert.equal(C.meLlega(sur[0], sur[0].comunicados[0], ROSA.dni, 'apoderado'), false)
  const g = C.publicarComunicado(D, NELLY, { ...base, para: { tipo: 'grado', id: 'P4' } })[0]
  assert.ok(C.meLlega(g, g.comunicados[0], ROSA.dni, 'apoderado'))
  const u = C.publicarComunicado(D, CARLOS, { ...base, para: { tipo: 'alumnos', ids: [SOFIA] } })[0]
  assert.equal(C.audienciaTexto(u, u.comunicados[0]), 'Familia de Sofía Huamán')
  assert.equal(C.meLlega(u, u.comunicados[0], SOFIA, 'alumno'), false, 'lo privado va solo a la familia')
})

test('programar, corregir a la vista y anular', () => {
  const f = { tipo: 'importante' as const, titulo: 'Salida temprano', cuerpo: 'El viernes salimos a las 12:00.', para: { tipo: 'seccion' as const, id: P4A }, fecha: '2027-05-19' }
  const [d] = C.publicarComunicado(D, CARLOS, f)
  const c = d.comunicados[0]
  assert.equal(C.meLlega(d, c, ROSA.dni, 'apoderado'), false)
  assert.equal(C.meLlega(hoy('2027-05-19', d), c, ROSA.dni, 'apoderado'), true)
  assert.throws(() => C.publicarComunicado(D, CARLOS, { ...f, fecha: '2027-05-22' }), /días hábiles/)
  assert.equal(C.corregirComunicado(d, c.id, CARLOS, { ...f, titulo: 'Salida a las 12', motivo: '' }).comunicados[0].corregido, undefined, 'antes de enviarse se edita sin más')
  assert.equal(C.anularComunicado(d, c.id, CARLOS, '').comunicados.length, D.comunicados.length)
  const v = C.leer(hoy('2027-05-19', d), c.id, ROSA.dni)
  assert.throws(() => C.corregirComunicado(v, c.id, CARLOS, { titulo: 'Salida a las 12:30', cuerpo: f.cuerpo, motivo: '' }), /qué corriges/)
  const k = C.corregirComunicado(v, c.id, CARLOS, { titulo: 'Salida a las 12:30', cuerpo: f.cuerpo, motivo: 'Cambió la hora' })
  assert.equal(C.leyo(k, k.comunicados[0], ROSA.dni), false, 'lo vuelve a recibir')
  assert.throws(() => C.anularComunicado(v, 'c2', CARLOS, 'Se canceló'), /quien lo envió/)
  assert.equal(C.porResponder(C.anularComunicado(v, c.id, PATRICIA, 'Se canceló'), { ...c, anulado: { fecha: '', motivo: '' } }, ROSA.dni), false)
})

test('respuestas: enterado, consulta con opciones y reunión con acuerdos', () => {
  const c6 = D.comunicados.find((c) => c.id === 'c6')!
  assert.ok(C.porResponder(D, c6, ROSA.dni))
  const r = C.responder(D, 'c6', ROSA.dni, '1', ROSA.dni)
  assert.equal(C.porResponder(r, c6, ROSA.dni), false)
  assert.throws(() => C.responder(hoy('2027-05-24'), 'c6', ROSA.dni, '0', ROSA.dni), /plazo terminó/)
  const e = C.estadisticas(hoy('2027-05-20'), c6)
  assert.equal(Object.values(e.conteo).reduce((x, y) => x + y, 0) + e.sin, e.total)
  assert.ok(e.leidos > e.n / 2 && e.sinApp > 0)
  const c3 = D.comunicados.find((c) => c.id === 'c3')!
  assert.throws(() => C.registrarReunion(D, 'c3', [], 'Acuerdos de la reunión'), /día de la reunión/)
  const dia = hoy('2027-05-21', C.responder(D, 'c3', ROSA.dni, 'si', ROSA.dni))
  assert.ok(C.asistenciaPrevista(dia, c3).includes(ROSA.dni))
  const a = C.registrarReunion(dia, 'c3', [], 'Se formarán grupos de lectura los viernes.')
  assert.ok(a.avisos.some((x) => x.para === ROSA.dni && /No pudiste asistir/.test(x.detalle)))
  const f = { para: { tipo: 'seccion' as const, id: P4A }, tipo: 'reunion' as const, titulo: 'Reunión', cuerpo: 'Reunión de sección' }
  assert.throws(() => C.publicarComunicado(D, CARLOS, { ...f, evento: { fecha: '2027-05-18', hora: '6:00 p. m.', lugar: 'Aula 207' } }), /dos días hábiles/)
})

test('recordar insiste a quien falta, y quien no usa la app firma en papel', () => {
  const d = hoy('2027-05-19')
  const [r, n] = C.recordarComunicado(d, 'c1')
  assert.ok(n > 0 && r.avisos.some((x) => x.para === ROSA.dni))
  assert.throws(() => C.recordarComunicado(r, 'c1'), /recordatorio de hoy/)
  const c1 = D.comunicados.find((c) => c.id === 'c1')!
  const falta = R.lista(d, P4A).find((a) => !C.respuestaAlumno(d, c1, a))!
  const p = C.firmaEnPapel(d, 'c1', falta.id, 'si', 'Nelly Cáceres')
  assert.equal(C.respuestaAlumno(p, c1, falta), 'si')
  assert.equal(p.firmas[`c1|${falta.id}`].papel, 'Nelly Cáceres')
})

const visita = (x: Partial<V.FormVisita> = {}): V.FormVisita => ({ secciones: [P4A], destino: 'Parque de las Leyendas', lugar: 'San Miguel', objetivo: 'Observar animales de las tres regiones para Ciencia y Tecnología.', actividades: ['Recorrido'], acompanan: ['99200003'], fecha: '2027-06-10', vuelve: '2027-06-10', sale: '8:30 a. m.', regresa: '1:00 p. m.', traslado: 'transporte', proveedor: 'Transportes de Prueba S.A.C.', horas: 1, docs: {}, ...x })

test('visita de un día: documentos, permisos, verificación y regreso', () => {
  assert.throws(() => V.pedirVisita(D, CARLOS, visita({ fecha: '2027-05-20', vuelve: '2027-05-20' })), /cinco días hábiles/)
  assert.throws(() => V.pedirVisita(D, CARLOS, visita({ secciones: ['central-P1-A'] })), /tus secciones/)
  const [d, codigo] = V.pedirVisita(D, CARLOS, visita())
  assert.equal(codigo, 'VE-2027-0005')
  const id = d.visitas[0].id
  assert.throws(() => V.aprobarVisita(d, id, PATRICIA), /RUC activo/)
  const o = V.observarVisita(d, id, 'Falta la autorización de la empresa')
  assert.throws(() => V.aprobarVisita(V.corregirVisita(o, id, visita({ docs: { ruc: 'r.pdf', mtc: 'm.pdf' } })), id, PATRICIA), /estudiantes con discapacidad/)
  const c = V.corregirVisita(o, id, visita({ docs: { ruc: 'r.pdf', mtc: 'm.pdf', accesible: 'a.pdf' } }))
  const p = V.aprobarVisita(c, id, PATRICIA)
  const v = V.visitaPor(p, id)!
  const com = V.comunicadoDe(p, v)!
  assert.equal(com.limite, '2027-06-08')
  assert.ok(C.porResponder(p, com, ROSA.dni))
  const s = C.responder(p, com.id, MATEO, 'si', ROSA.dni, ['Recorrido'])
  assert.deepEqual(V.permisos(s, v).l.find((x) => x.a.id === MATEO)!.sin, ['Recorrido'])
  const dia = hoy('2027-06-10', s)
  const e = V.permisos(dia, v)
  const docs = V.verificarDe(v).map((x) => x.id)
  assert.deepEqual(docs, ['soat', 'itv', 'tuc', 'licencia'])
  assert.throws(() => V.embarcar(dia, id, ['soat'], e.si.map((x) => x.a.id)), /sin verificar/)
  const sinPermiso = [...e.no, ...e.faltan][0]
  assert.throws(() => V.embarcar(dia, id, docs, [...e.si.map((x) => x.a.id), sinPermiso.a.id]), /se queda en el colegio/)
  const van = V.embarcar(dia, id, docs, e.si.map((x) => x.a.id))
  assert.throws(() => V.regresar(van, id, e.si.slice(1).map((x) => x.a.id), ''), /Escribe qué pasó/)
  assert.equal(V.visitaPor(V.regresar(van, id, e.si.map((x) => x.a.id), ''), id)!.estado, 'realizada')
})

test('una visita de un docente sin cuenta se corrige y se realiza sola', () => {
  assert.throws(() => V.aprobarVisita(D, 'v2', PATRICIA), /Autorización vigente de transporte/)
  const o = V.observarVisita(D, 'v2', 'Falta la autorización de la empresa')
  assert.equal(V.visitaPor(o, 'v2')!.estado, 'observada')
  const m = hoy('2027-05-18', o)
  assert.equal(V.visitaPor(m, 'v2')!.estado, 'por aprobar')
  const p = V.aprobarVisita(m, 'v2', PATRICIA)
  assert.equal(V.visitaPor({ ...p, hoy: '2027-06-14' }, 'v2')!.estado, 'realizada')
  assert.equal(V.visitaPor(hoy('2027-06-14'), 'v2')!.estado, 'suspendida', 'si nadie la aprueba, no se hace')
  assert.equal(V.visitaPor(hoy('2027-05-31'), 'v1')!.estado, 'suspendida', 'Carlos no registró la salida')
  assert.equal(V.visitaPor(A.irADia(D, '2027-06-01'), 'v1')!.estado, 'realizada')
})

test('viaje de más de 24 horas: dos meses, 45 días, resolución y UGEL', () => {
  assert.throws(() => V.pedirVisita(D, CARLOS, visita({ vuelve: '2027-06-12', presupuesto: 'x' })), /dos meses antes/)
  const f = visita({ fecha: '2027-08-19', vuelve: '2027-08-20', horas: 6, docs: { ruc: 'r', mtc: 'm', accesible: 'a' } })
  assert.throws(() => V.pedirVisita(D, CARLOS, f), /presupuesto/)
  const [d] = V.pedirVisita(D, CARLOS, { ...f, presupuesto: 'Lo cubre el colegio' })
  const id = d.visitas[0].id
  assert.throws(() => V.aprobarVisita(hoy('2027-07-20', d), id, PATRICIA), /45 días/)
  const p = V.aprobarVisita(d, id, PATRICIA)
  const v = V.visitaPor(p, id)!
  assert.match(v.aprobada!.resolucion!, /^RD-2027-/)
  assert.equal(V.limiteUgel(v), sumarDias(D.hoy, 7))
  assert.ok(V.verificarDe(v).some((x) => x.id === 'segundo'))
  const s = V.suspenderVisita(p, id, 'Alerta de lluvias')
  assert.ok(V.comunicadoDe(s, v)!.anulado)
})

test('mensajes: solo familia y docente del alumno, sin grupos', () => {
  assert.ok(M.docentesDe(D, al(D, MATEO))[0].dni === CARLOS)
  assert.throws(() => M.escribir(D, { alumno: MATEO, docente: MILAGROS, asunto: 'x', de: ROSA.dni, texto: 'Hola' }), /no es docente/)
  assert.throws(() => M.escribir(D, { alumno: MATEO, docente: CARLOS, asunto: 'x', de: SOFIA, texto: 'Hola' }), /Solo escriben/)
  const [d, id] = M.escribir(D, { alumno: MATEO, docente: '99200004', asunto: 'Germinador', de: ROSA.dni, texto: '¿Puede ser de lenteja?' })
  assert.equal(M.hilosDe(d, ROSA.dni).find((h) => h.id === id)!.mensajes.length, 1)
  const m = hoy('2027-05-18', d)
  assert.equal(M.hilosDe(m, ROSA.dni).find((h) => h.id === id)!.mensajes.length, 2, 'el docente sin cuenta contesta al día hábil siguiente')
  assert.equal(M.mensajesNuevos(m, ROSA.dni), 2)
  assert.equal(M.mensajesNuevos(M.verHilo(m, id, ROSA.dni), ROSA.dni), 1)
  assert.equal(M.mensajesNuevos(D, CARLOS), 1)
})

test('fotos: sin consentimiento no se publica, y se puede retirar', () => {
  const m = al(D, MATEO)
  assert.equal(C.imagenDe(D, m), null)
  assert.ok(C.sinPermisoImagen(D, [m], 'web').length)
  const d = C.permitirImagen(D, MATEO, ['web'], ROSA.dni)
  assert.deepEqual(C.imagenDe(d, m), { web: true, redes: false, impreso: false })
  assert.equal(C.sinPermisoImagen(d, [m], 'web').length, 0)
  assert.equal(C.sinPermisoImagen(C.permitirImagen(d, MATEO, [], ROSA.dni), [m], 'web').length, 1)
})
