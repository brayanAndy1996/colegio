// Tutoría y psicología: la hora de tutoría, las conversaciones personales y los casos que ve psicología.
import { DIRECCION, avisar, cod, falla, horaActual, nuevoId } from './acciones.ts'
import { FIN_CLASES, INICIO_CLASES, azar, diaSemana, diasEntre, elegir, esLectivo, fechaMedia, habilesHasta, hora12, minutos, semilla, siguienteLectivo, sumarDias, sumarHabiles } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, TUTORIA, empleado } from './catalogo.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, apoderadoPor, areasEnRiesgo, dondeEstudia, gradoDe, horarioDe, lista, memo, nombreCorto, promedio, resumenAsistencia, seccionPor, ultimoCerrado } from './reglas.ts'
import { frecuentes } from './salud.ts'
import type { Alumno, CasoPsico, Conversacion, Datos, Nivel, PasoRiesgo, Rol, Seccion } from './tipos.ts'

export const PSICOLOGIA = '99300006'
/** Quien prueba lleva a mano estas cuentas; las demás familias y docentes responden con los días. */
const familiaSimulada = (d: Datos, a: Alumno) => !!a.ejemplo && a.apoderado !== ROSA.dni && !d.apoderados[a.apoderado]
const activo = (d: Datos, id: string) => alumnoPor(d, id)?.estado === 'matriculado'
const tutorDe = (d: Datos, a: Alumno) => seccionPor(d, a.seccion)!.tutor
const de = (a: Alumno) => a.nombres.split(' ')[0]

// ---------- La hora de tutoría ----------
export type Dimension = 'personal' | 'social' | 'aprendizajes'
export const DIMENSION: Record<Dimension, string> = { personal: 'Personal', social: 'Social', aprendizajes: 'Aprendizajes' }
export interface Tema { id: string; t: string; d: string; dim: Dimension; solo?: 'primaria' | 'secundaria' }
/** Temas para talleres de dos semanas. Son propuestas nuestras dentro de las tres dimensiones de la norma. */
export const TEMAS: Tema[] = [
  { id: 'normas', t: 'Nos conocemos y acordamos normas', d: 'Se presentan por parejas y escriben juntos las normas del aula.', dim: 'social' },
  { id: 'emociones', t: 'Lo que siento y cómo lo digo', d: 'Ponen nombre a lo que sienten y practican decirlo sin herir.', dim: 'personal' },
  { id: 'estudio', t: 'Cómo organizo mi estudio', d: 'Arman su horario de la semana y prueban dos formas de estudiar.', dim: 'aprendizajes' },
  { id: 'acoso', t: 'Nadie se queda solo', d: 'Reconocen el acoso, qué hace quien mira y a quién se le cuenta.', dim: 'social' },
  { id: 'pantallas', t: 'Celular y redes con cuidado', d: 'Revisan qué se comparte, qué no, y cómo pedir ayuda.', dim: 'personal' },
  { id: 'amistad', t: 'Amistades que hacen bien', d: 'Comparan ejemplos y acuerdan cómo resolver un malentendido.', dim: 'social' },
  { id: 'calma', t: 'Qué hago cuando me enojo', d: 'Prueban tres maneras de calmarse y eligen la suya.', dim: 'personal' },
  { id: 'cuerpo', t: 'Mi cuerpo y mis límites', d: 'Hablan de respeto, de decir que no y de los adultos de confianza.', dim: 'personal' },
  { id: 'equipo', t: 'Trabajar en equipo', d: 'Resuelven un reto con papeles repartidos y evalúan cómo les fue.', dim: 'social' },
  { id: 'distintos', t: 'Todos aprendemos distinto', d: 'Cuentan qué les ayuda a aprender y cómo apoyar a otra persona.', dim: 'social' },
  { id: 'errores', t: 'Equivocarme también enseña', d: 'Revisan un error propio y qué harían la próxima vez.', dim: 'aprendizajes' },
  { id: 'metas', t: 'Mi meta de este periodo', d: 'Escriben una meta, los pasos y quién los acompaña.', dim: 'aprendizajes' },
  { id: 'ayuda', t: 'A quién le pido ayuda', d: 'Hacen su mapa de personas y servicios de confianza.', dim: 'personal' },
  { id: 'casa', t: 'Conversar en casa', d: 'Ensayan cómo contar un problema y cómo escuchar.', dim: 'personal' },
  { id: 'recreo', t: 'Recreos donde todos juegan', d: 'Proponen juegos y cómo invitar a quien está aparte.', dim: 'social', solo: 'primaria' },
  { id: 'miedos', t: 'Mis miedos y cómo los enfrento', d: 'Dibujan un miedo y una acción pequeña para enfrentarlo.', dim: 'personal', solo: 'primaria' },
  { id: 'leer', t: 'Leer a mi manera', d: 'Comparten lecturas y eligen qué leer este mes.', dim: 'aprendizajes', solo: 'primaria' },
  { id: 'comun', t: 'Cuidar lo que es de todos', d: 'Eligen un espacio del colegio y lo mejoran.', dim: 'social', solo: 'primaria' },
  { id: 'nervios', t: 'Nervios antes de un examen', d: 'Practican respiración y un plan para la noche anterior.', dim: 'aprendizajes', solo: 'secundaria' },
  { id: 'futuro', t: 'Qué me gustaría hacer después', d: 'Exploran intereses, carreras y oficios.', dim: 'personal', solo: 'secundaria' },
  { id: 'pareja', t: 'Relaciones con respeto', d: 'Distinguen cuidado de control y cómo salir de una relación que daña.', dim: 'social', solo: 'secundaria' },
  { id: 'decir-no', t: 'Decir que no', d: 'Alcohol, tabaco y vapeo: presión del grupo y respuestas posibles.', dim: 'personal', solo: 'secundaria' },
]
export const tema = (id: string) => TEMAS.find((x) => x.id === id)!
/** Lo que se puede pedir: las normas del aula se acuerdan siempre al empezar. */
export const temasParaPedir = (n: Nivel) => temasDe(n).filter((x) => x.id !== 'normas')
export const temasDe = (n: Nivel) => (n === 'inicial' ? [] : TEMAS.filter((x) => !x.solo || x.solo === n))
const nivelDe = (s: Seccion) => GRADO[s.grado].nivel
/** Lunes de las semanas con clases. */
export const semanas = (d: Datos): string[] => memo(d, 'semTut', () => {
  const r: string[] = []
  for (let f = sumarDias(INICIO_CLASES[d.anio], 1 - diaSemana(INICIO_CLASES[d.anio])); f <= FIN_CLASES[d.anio]; f = sumarDias(f, 7)) if ([0, 1, 2, 3, 4].some((k) => esLectivo(sumarDias(f, k)))) r.push(f)
  return r
})
export const lunesDe = (f: string) => sumarDias(f, 1 - (diaSemana(f) || 7))
/** Semana de clases que corre, o la siguiente si hoy no hay. */
export const semanaActual = (d: Datos) => { const l = semanas(d); const i = l.findIndex((x) => x >= lunesDe(d.hoy)); return i < 0 ? l.length - 1 : i }
const base = (s: Seccion) => { const l = temasDe(nivelDe(s)).map((x) => x.id); return ['normas', ...l.filter((x) => x !== 'normas').sort((x, y) => semilla(`${s.id}${x}`) - semilla(`${s.id}${y}`))] }
export const ordenDe = (d: Datos, s: Seccion) => d.ordenTemas[s.id] ?? base(s)
/** Cada taller dura dos semanas. */
export const temaDe = (d: Datos, s: Seccion, semana: number): Tema => { const o = ordenDe(d, s); return tema(o[Math.min(Math.floor(semana / 2), o.length - 1)]) }
/** Horas de tutoría de esa semana, según el horario vigente. En inicial no hay hora aparte. */
export const horasTutoria = (d: Datos, s: Seccion, semana: number) => { const l = semanas(d)[semana]; return [0, 1, 2, 3, 4].map((k) => sumarDias(l, k)).filter(esLectivo).flatMap((f) => horarioDe(d, s, f).filter((c) => c.area === TUTORIA.nombre).map((c) => ({ f, inicio: hora12(c.inicio), fin: hora12(c.fin) }))) }
export type EstadoSemana = 'hecha' | 'falta' | 'toca' | 'próxima'
const INICIO_PRUEBA = '2027-05-17'
export function estadoSemana(d: Datos, s: Seccion, semana: number): EstadoSemana {
  const l = semanas(d)[semana]
  if (d.sesiones[`${s.id}|${l}`]) return 'hecha'
  if (l > d.hoy) return 'próxima'
  const h = horasTutoria(d, s, semana)
  if (!h.length || h[0].f > d.hoy) return 'toca'
  // Lo de docentes sin cuenta, lo anterior a la prueba y lo que se saltó se da por hecho
  if (!CUENTAS_DOCENTE.includes(s.tutor) || (l < INICIO_PRUEBA && d.anio === 2027) || d.saltos.some(([a, b]) => l >= a && sumarDias(l, 6) < b)) return 'hecha'
  return h.at(-1)!.f >= d.hoy && l === lunesDe(d.hoy) ? 'toca' : 'falta'
}
export const porRegistrar = (d: Datos, s: Seccion) => (nivelDe(s) === 'inicial' ? [] : semanas(d).map((_, i) => i).filter((i) => estadoSemana(d, s, i) === 'falta'))
export function registrarSesion(d: Datos, seccion: string, semana: number, f: { otro?: string; nota?: string }, dni: string): Datos {
  const s = seccionPor(d, seccion)!
  if (s.tutor !== dni) falla('Solo quien tiene la tutoría la registra')
  const l = semanas(d)[semana]
  const h = horasTutoria(d, s, semana)
  if (!h.length || h[0].f > d.hoy) falla(h.length ? `La hora de tutoría es el ${fechaMedia(h[0].f)}` : 'Esa semana no hubo hora de tutoría')
  if (d.sesiones[`${seccion}|${l}`]) falla('Esa semana ya está registrada')
  if (f.otro !== undefined && f.otro.trim().length < 8) falla('Cuenta qué se conversó en lugar del taller')
  return { ...d, sesiones: { ...d.sesiones, [`${seccion}|${l}`]: { fecha: d.hoy, por: dni, tema: temaDe(d, s, semana).id, ...(f.otro ? { otro: f.otro.trim() } : {}), ...(f.nota?.trim() ? { nota: f.nota.trim() } : {}) } } }
}
/** Pasa un tema al siguiente taller. Lo ya trabajado no se mueve. */
export function adelantar(d: Datos, seccion: string, id: string, dni: string): Datos {
  const s = seccionPor(d, seccion)!
  if (s.tutor !== dni) falla('Solo quien tiene la tutoría cambia el plan')
  const o = [...ordenDe(d, s)]
  const ahora = Math.floor(semanaActual(d) / 2)
  const k = o.indexOf(id)
  if (k < 0) falla('Ese tema no es de este nivel')
  if (k <= ahora) falla(k === ahora ? 'Es el tema de esta semana' : 'Ese tema ya se trabajó')
  if (k === ahora + 1) falla('Ya es el siguiente taller')
  o.splice(k, 1); o.splice(ahora + 1, 0, id)
  return { ...d, ordenTemas: { ...d.ordenTemas, [seccion]: o } }
}
/** De qué quiere conversar la sección: cuántos lo pidieron, sin nombres. */
export const pedidosTema = (d: Datos, s: Seccion): { t: Tema; n: number }[] => memo(d, `pt${s.id}`, () => {
  const l = temasParaPedir(nivelDe(s))
  if (!l.length) return []
  const n: Record<string, number> = {}
  for (const a of lista(d, s.id)) {
    const suyos = d.temasPedidos[a.id] ?? (a.ejemplo && a.apoderado !== ROSA.dni ? [0, 1].map((k) => l[Math.floor(azar(`tp${s.id}${a.id}${k}`) ** 1.7 * l.length + semilla(s.id)) % l.length].id) : [])
    for (const x of new Set(suyos)) n[x] = (n[x] ?? 0) + 1
  }
  return Object.entries(n).map(([id, k]) => ({ t: tema(id), n: k })).sort((x, y) => y.n - x.n || x.t.t.localeCompare(y.t.t, 'es'))
})
export function pedirTemas(d: Datos, alumno: string, ids: string[]): Datos {
  const a = alumnoPor(d, alumno)!
  const hay = temasParaPedir(gradoDe(d, a).nivel).map((x) => x.id)
  if (!ids.length) falla('Elige al menos un tema')
  if (ids.length > 3) falla('Elige hasta tres temas')
  if (ids.some((x) => !hay.includes(x))) falla('Ese tema no es de tu nivel')
  return { ...d, temasPedidos: { ...d.temasPedidos, [alumno]: ids } }
}

// ---------- A quién conviene acercarse ----------
/** Hechos del sistema que sugieren conversar. No son un diagnóstico y la familia no ve esta lista. */
export function senales(d: Datos, a: Alumno): string[] {
  const r: string[] = []
  const s = resumenAsistencia(d, a, sumarDias(d.hoy, -30), d.hoy)
  if (s.falta >= 3) r.push(`${s.falta} faltas sin justificar en 30 días`)
  const per = ultimoCerrado(d, a.seccion)
  if (per >= 0) {
    const n = areasEnRiesgo(d, a, per).length
    if (n >= 3) r.push(`${n} áreas por debajo del mínimo`)
    const [x, y] = [per > 0 ? promedio(d, a, per - 1) : null, promedio(d, a, per)]
    if (x !== null && y !== null && x - y >= 2) r.push(`Su promedio bajó ${(x - y).toFixed(1)} puntos`)
  }
  if (frecuentes(d).some((x) => x.a.id === a.id)) r.push('Va seguido a tópico')
  if (d.incidencias.some((i) => i.estado !== 'cerrada' && ['responsable', 'afectado'].includes(i.papeles[a.id] ?? ''))) r.push('Tiene un caso abierto en Convivencia')
  return r
}
const reciente = (d: Datos, a: string) => conversaciones(d).some((c) => c.alumno === a && (c.estado === 'pedida' || c.estado === 'acordada' || (c.estado === 'hecha' && diasEntre(c.fecha!, d.hoy) <= 30)))
export const conviene = (d: Datos, seccion: string) => memo(d, `cvn${seccion}`, () => lista(d, seccion).map((a) => ({ a, por: senales(d, a) })).filter((x) => x.por.length && !reciente(d, x.a.id) && !casoAbierto(d, x.a.id)).sort((x, y) => y.por.length - x.por.length))

// ---------- Conversaciones personales ----------
export const MOTIVOS: Record<string, { t: string; yo: string }> = {
  estudio: { t: 'Cómo le va en sus estudios', yo: 'Mis estudios' },
  animo: { t: 'Cómo se siente', yo: 'Cómo me siento' },
  amigos: { t: 'Relación con sus compañeros', yo: 'Mis compañeros' },
  casa: { t: 'Algo de su casa', yo: 'Algo de mi casa' },
  metas: { t: 'Sus metas e intereses', yo: 'Mis metas' },
  otro: { t: 'Otro tema', yo: 'Prefiero contarlo en persona' },
}
/** La norma pide un lugar a la vista de otras personas adultas. */
export const LUGARES = ['Aula, con la puerta abierta', 'Patio o corredor', 'Biblioteca', 'Sala de tutoría, con ventana']
const ACUERDOS = ['Escribir en la agenda qué hará cada tarde y revisarlo juntos en una semana.', 'Avisar cuando algo le incomode y buscar a un adulto antes de responder.', 'Dormir más temprano y dejar el celular fuera del cuarto.']
/** Con docentes sin cuenta, el pedido se acuerda al día siguiente y luego se conversa. */
const conversaAlDia = (d: Datos, c: Conversacion): Conversacion => {
  if (CUENTAS_DOCENTE.includes(c.con) || c.estado === 'hecha' || c.estado === 'anulada') return c
  const dia = c.fecha ?? sumarHabiles(c.creada, 2)
  if (d.hoy > dia) return { ...c, estado: 'hecha', fecha: dia, hora: c.hora ?? '10:45 a. m.', lugar: c.lugar ?? LUGARES[0], acuerdos: elegir(ACUERDOS, c.id) }
  return c.estado === 'pedida' && d.hoy > c.creada ? { ...c, estado: 'acordada', fecha: dia, hora: '10:45 a. m.', lugar: LUGARES[0] } : c
}
export const conversaciones = (d: Datos) => memo(d, 'cnv', () => d.conversaciones.map((c) => conversaAlDia(d, c)).filter((c) => activo(d, c.alumno)))
export const conversacionesDe = (d: Datos, alumno: string) => conversaciones(d).filter((c) => c.alumno === alumno && c.estado !== 'anulada').sort((x, y) => (y.fecha ?? y.creada).localeCompare(x.fecha ?? x.creada))
const revisarHora = (d: Datos, fecha: string, hora: string) => {
  if (fecha < d.hoy) falla('Elige una fecha desde hoy')
  if (!esLectivo(fecha)) falla(`El ${fechaMedia(fecha)} no hay clases`)
  const m = minutos(hora)
  if (m < 480 || m > 930) falla('Elige una hora entre las 8:00 a. m. y las 3:30 p. m.')
}
export function acordar(d: Datos, dni: string, f: { id?: string; alumno: string; motivo: string; fecha: string; hora: string; lugar: string }): Datos {
  const a = alumnoPor(d, f.alumno) ?? falla('Elige al estudiante')
  if (tutorDe(d, a) !== dni) falla('Solo conversa quien tiene su tutoría')
  revisarHora(d, f.fecha, f.hora)
  if (!LUGARES.includes(f.lugar)) falla('Elige un lugar a la vista de otros adultos')
  if (!f.id && d.conversaciones.some((c) => c.alumno === a.id && ['pedida', 'acordada'].includes(c.estado))) falla(`Ya hay una conversación pendiente con ${de(a)}`)
  const c: Conversacion = { ...(f.id ? d.conversaciones.find((x) => x.id === f.id)! : { id: nuevoId('cv'), pide: 'tutor' as const, creada: d.hoy }), alumno: a.id, con: dni, motivo: f.motivo, estado: 'acordada', fecha: f.fecha, hora: f.hora, lugar: f.lugar }
  const r = { ...d, conversaciones: [c, ...d.conversaciones.filter((x) => x.id !== c.id)] }
  // La familia se entera de que habrá una conversación; si la pidió el estudiante, sin decir el tema
  return avisar(r, a.apoderado, `Tutoría conversará con ${de(a)}`, `${nombreCorto(empleado(dni)!)}, el ${fechaMedia(f.fecha)} a las ${f.hora}.${c.pide === 'tutor' ? ` Tema: ${MOTIVOS[f.motivo].t.toLowerCase()}.` : ''}`, { ruta: 'tutoria', alumno: a.id })
}
export function registrarConversacion(d: Datos, id: string, f: { acuerdos: string; reserva: string; vuelve?: string }, dni: string): Datos {
  const c = d.conversaciones.find((x) => x.id === id)!
  if (c.con !== dni) falla('La registra quien conversó')
  if (c.estado !== 'acordada') falla('Primero acuerda el día')
  if (c.fecha! > d.hoy) falla(`La conversación es el ${fechaMedia(c.fecha!)}`)
  if (f.acuerdos.trim().length < 10) falla('Escribe a qué acuerdo llegaron')
  if (f.vuelve && f.vuelve <= d.hoy) falla('El seguimiento debe ser desde mañana')
  const a = alumnoPor(d, c.alumno)!
  const r = { ...d, conversaciones: d.conversaciones.map((x) => (x.id === id ? { ...x, estado: 'hecha' as const, acuerdos: f.acuerdos.trim(), reserva: f.reserva.trim() || undefined, vuelve: f.vuelve || undefined } : x)) }
  return avisar(r, a.apoderado, `Acuerdo de tutoría con ${de(a)}`, f.acuerdos.trim(), { ruta: 'tutoria', alumno: a.id })
}
export const anularConversacion = (d: Datos, id: string): Datos => ({ ...d, conversaciones: d.conversaciones.map((c) => (c.id === id && c.estado !== 'hecha' ? { ...c, estado: 'anulada' } : c)) })
/** Lo que ve cada quien. La nota reservada queda entre quien conversó y psicología. */
export const verConversacion = (c: Conversacion, rol: Rol, dni: string): Conversacion => (dni === c.con || rol === 'psicologia' ? c : { ...c, reserva: undefined, ...(c.pide === 'estudiante' && rol !== 'alumno' ? { motivo: 'otro' } : {}) })

// ---------- Psicología ----------
export const LINEAS = [{ n: '113', t: 'Salud mental', d: 'Opción 5, gratis, todo el día' }, { n: '100', t: 'Violencia', d: 'Gratis, todo el día' }, { n: '106', t: 'SAMU', d: 'Emergencia médica' }] as const
/** Centros de prueba para derivar. */
export const CENTROS_MENTAL: Record<string, string> = { central: 'Centro de Salud Mental Comunitario de Prueba, San Borja', norte: 'Centro de Salud Mental Comunitario de Prueba, Los Olivos', sur: 'Centro de Salud Mental Comunitario de Prueba, Surco' }
/** Las familias sin cuenta responden al día siguiente. Pocas dicen que no. */
const casoAlDia = (d: Datos, c: CasoPsico): CasoPsico => {
  const a = alumnoPor(d, c.alumno)
  if (!a || !familiaSimulada(d, a)) return c
  // Cuando lo pide el estudiante, el permiso se pide después de la primera escucha
  const pedido = c.pide === 'estudiante' ? c.citas.find((x) => x.estado === 'hecha')?.fecha : c.abre
  const permiso = c.permiso ?? (pedido && habilesHasta(pedido, d.hoy) >= 1 ? { si: azar(`ps${c.id}`) < 0.88, fecha: sumarHabiles(pedido, 1), por: nombreCorto(apoderadoPor(d, a.apoderado)!) } : undefined)
  const salud = c.salud && !c.salud.fue && habilesHasta(c.salud.fecha, d.hoy) >= 6 ? { ...c.salud, fue: sumarHabiles(c.salud.fecha, 6) } : c.salud
  return { ...c, ...(permiso ? { permiso } : {}), ...(salud ? { salud } : {}) }
}
export const casos = (d: Datos) => memo(d, 'cps', () => d.casosPsico.filter((c) => activo(d, c.alumno)).map((c) => casoAlDia(d, c)))
export const casoPor = (d: Datos, id: string) => casos(d).find((c) => c.id === id)
export const casoAbierto = (d: Datos, alumno: string) => casos(d).find((c) => c.alumno === alumno && !c.cierra)
const PASOS_BASE: { id: PasoRiesgo; t: string; d: string }[] = [
  { id: 'acompanar', t: 'No dejarle sin compañía', d: 'En un lugar tranquilo, con un adulto. Quién se queda' },
  { id: 'familia', t: 'Llamar a su familia ahora', d: 'Con quién hablaste y qué acordaron' },
  { id: 'salud', t: 'Pedir atención de salud', d: 'SAMU 106, emergencia más cercana o 113 opción 5. Con quién hablaste' },
  { id: 'entrega', t: 'Dejarle en buenas manos', d: 'A quién se le entregó: su familia o personal de salud' },
  { id: 'volver', t: 'Acordar cómo vuelve a clases', d: 'Quién acompaña, qué cuidar y cuándo se revisa' },
]
/** Si el peligro puede venir de su casa, no se avisa a esa familia: se pide protección. */
export const pasosRiesgo = (c: CasoPsico) => PASOS_BASE.map((p) => (!c.riesgo?.casa ? p : p.id === 'familia' ? { ...p, t: 'Pedir protección', d: 'Línea 100, comisaría o DEMUNA. No llames a quien podría hacerle daño' } : p.id === 'entrega' ? { ...p, d: 'A la autoridad, al personal de salud o a un familiar seguro' } : p))
export const riesgoAbierto = (c: CasoPsico) => !!c.riesgo && !c.cierra && pasosRiesgo(c).some((p) => p.id !== 'volver' && !c.riesgo!.pasos[p.id])
export type EstadoCaso = 'riesgo' | 'nuevo' | 'espera' | 'sin permiso' | 'en curso' | 'en salud' | 'cerrado'
export const ESTADO_CASO: Record<EstadoCaso, { t: string; c: 'default' | 'accent' | 'success' | 'warning' | 'danger' }> = {
  riesgo: { t: 'Atender ahora', c: 'danger' }, nuevo: { t: 'Por escuchar', c: 'accent' }, espera: { t: 'Falta el permiso', c: 'warning' }, 'sin permiso': { t: 'Sin permiso', c: 'default' },
  'en curso': { t: 'En curso', c: 'accent' }, 'en salud': { t: 'Centro de salud', c: 'accent' }, cerrado: { t: 'Cerrado', c: 'success' },
}
const escuchado = (c: CasoPsico) => c.citas.some((x) => x.estado === 'hecha')
export function estadoCaso(c: CasoPsico): EstadoCaso {
  if (c.cierra) return 'cerrado'
  if (riesgoAbierto(c)) return 'riesgo'
  if (c.salud) return 'en salud'
  if (c.riesgo && !c.permiso) return 'en curso'
  if (c.permiso) return c.permiso.si ? 'en curso' : 'sin permiso'
  return c.pide === 'estudiante' && !escuchado(c) ? 'nuevo' : 'espera'
}
/** Hay que ir ahora: un riesgo sin atender, o alguien que pidió ayuda para hoy. */
export const urgente = (c: CasoPsico) => riesgoAbierto(c) || (!!c.hoy && !c.riesgo && estadoCaso(c) === 'nuevo')
export const etiquetaCaso = (c: CasoPsico) => (urgente(c) && !c.riesgo ? { t: 'Pide ayuda hoy', c: 'danger' as const } : ESTADO_CASO[estadoCaso(c)])
/** Se puede citar con permiso de la familia. Sin él, solo la primera escucha que pidió el propio estudiante, o si hay un riesgo. */
export const impideCitar = (c: CasoPsico): string => (c.cierra ? 'El caso está cerrado' : c.permiso?.si || c.riesgo || (c.pide === 'estudiante' && !c.permiso && !escuchado(c)) ? '' : c.permiso ? 'Su familia no dio permiso' : 'Falta el permiso de su familia')
const poner = (d: Datos, id: string, f: (c: CasoPsico) => CasoPsico): Datos => ({ ...d, casosPsico: d.casosPsico.map((c) => (c.id === id ? f(c) : c)) })
const buscar = (d: Datos, id: string) => casoPor(d, id) ?? falla('No encontramos ese caso')
const pedirPermiso = (d: Datos, a: Alumno) => avisar(d, a.apoderado, `Tu permiso para ${de(a)}`, 'Queremos que converse con la psicóloga del colegio. Léelo y responde en Tutoría y apoyo.', { ruta: 'tutoria', alumno: a.id })
const DIAGNOSTICO = /depresi|ansiedad|tdah|autis|asperger|bipolar|esquizofr|hiperactiv|trastorno|paranoi/i
export interface FormCaso { alumno: string; motivo: string; observado: string; intento?: string; riesgo?: boolean; casa?: boolean; violencia?: boolean }
const abrir = (d: Datos, c: Omit<CasoPsico, 'id' | 'codigo' | 'abre' | 'citas'>): [Datos, CasoPsico] => {
  const x: CasoPsico = { ...c, id: nuevoId('ps'), codigo: cod('PSI', d.anio, d.corr.psi), abre: d.hoy, citas: [] }
  return [{ ...d, corr: { ...d.corr, psi: d.corr.psi + 1 }, casosPsico: [x, ...d.casosPsico] }, x]
}
/** Tutoría o dirección pide apoyo a psicología. Se cuentan hechos; el diagnóstico lo hace un profesional de salud. */
export function derivar(d: Datos, f: FormCaso, dni: string): [Datos, string] {
  const a = alumnoPor(d, f.alumno) ?? falla('Elige al estudiante')
  if (tutorDe(d, a) !== dni && dni !== DIRECCION) falla('Deriva quien tiene su tutoría')
  if (casoAbierto(d, a.id)) falla(`${de(a)} ya tiene un caso abierto en psicología`)
  if (f.observado.trim().length < (f.riesgo ? 10 : 20)) falla('Cuenta qué viste, cuándo y cuántas veces')
  if (DIAGNOSTICO.test(f.observado)) falla('Describe lo que viste, sin poner un diagnóstico')
  if (!f.riesgo && (f.intento ?? '').trim().length < 10) falla('Cuenta qué se hizo antes de derivar')
  let [r, c] = abrir(d, {
    alumno: a.id, de: dni, pide: 'tutor', motivo: f.motivo, observado: f.observado.trim(), intento: f.intento?.trim() || undefined,
    ...(f.riesgo ? { riesgo: { fecha: d.hoy, hora: horaActual(), por: nombreCorto(empleado(dni)!), casa: !!f.casa, pasos: {} } } : {}),
  })
  if (f.riesgo) r = avisarRiesgo(r, a)
  else r = avisar(pedirPermiso(r, a), PSICOLOGIA, 'Nuevo caso de tutoría', `${nombreCorto(a)}, ${dondeEstudia(d, a)}`, { ruta: 'inicio' })
  if (f.violencia) r = avisar(r, DIRECCION, 'Posible violencia: abre el caso en Convivencia', `${nombreCorto(a)}. El registro tiene plazo de 24 horas`, { ruta: 'convivencia' })
  return [r, c.codigo]
}
/** Al teléfono no van detalles: cualquiera puede leer la pantalla. */
const avisarRiesgo = (d: Datos, a: Alumno) => [PSICOLOGIA, DIRECCION, ...(CUENTAS_DOCENTE.includes(tutorDe(d, a)) ? [tutorDe(d, a)] : [])].reduce((r, x) => avisar(r, x, 'Atender ahora', `${nombreCorto(a)}, ${dondeEstudia(d, a)}. Abre el caso y sigue los pasos`, { ruta: x === PSICOLOGIA ? 'inicio' : 'tutoria' }), d)
/** El estudiante pide conversar con su tutor o con psicología. "Hoy" avisa también a dirección. */
export function pedirConversar(d: Datos, alumno: string, f: { con: 'tutor' | 'psicologia'; motivo: string; hoy: boolean }): Datos {
  const a = alumnoPor(d, alumno)!
  if (f.con === 'psicologia' || f.hoy) {
    if (casoAbierto(d, a.id)) {
      if (!f.hoy) falla('Ya pediste conversar con psicología')
      const c = casoAbierto(d, a.id)!
      if (c.hoy) falla('Ya avisamos. Te buscarán hoy mismo')
      return avisarHoy(poner(d, c.id, (x) => ({ ...x, hoy: true })), a)
    }
    const [r] = abrir(d, { alumno: a.id, de: a.id, pide: 'estudiante', motivo: f.motivo, observado: '', ...(f.hoy ? { hoy: true } : {}) })
    return f.hoy ? avisarHoy(r, a) : avisar(r, PSICOLOGIA, 'Pide conversar contigo', `${nombreCorto(a)}, ${dondeEstudia(d, a)}`, { ruta: 'inicio' })
  }
  if (d.conversaciones.some((c) => c.alumno === a.id && ['pedida', 'acordada'].includes(conversaAlDia(d, c).estado))) falla('Ya tienes una conversación pendiente')
  const con = tutorDe(d, a)
  const c: Conversacion = { id: nuevoId('cv'), alumno, con, pide: 'estudiante', motivo: f.motivo, estado: 'pedida', creada: d.hoy }
  const r = { ...d, conversaciones: [c, ...d.conversaciones] }
  return CUENTAS_DOCENTE.includes(con) ? avisar(r, con, `${de(a)} quiere conversar contigo`, 'Acuerda el día en Tutoría', { ruta: 'tutoria' }) : r
}
const avisarHoy = (d: Datos, a: Alumno) => [PSICOLOGIA, DIRECCION].reduce((r, x) => avisar(r, x, 'Pide ayuda hoy', `${nombreCorto(a)}, ${dondeEstudia(d, a)}. Búsquenle ahora`, { ruta: x === PSICOLOGIA ? 'inicio' : 'tutoria' }), d)
/** La familia pide apoyo; con eso ya da su permiso. */
export function pedirApoyo(d: Datos, alumno: string, f: { motivo: string; texto: string }, dni: string): Datos {
  const a = alumnoPor(d, alumno)!
  if (casoAbierto(d, alumno)) falla('Psicología ya está acompañando')
  if (f.texto.trim().length < 15) falla('Cuéntanos un poco más')
  const [r] = abrir(d, { alumno, de: dni, pide: 'familia', motivo: f.motivo, observado: f.texto.trim(), permiso: { si: true, fecha: d.hoy, por: nombreCorto(apoderadoPor(d, dni)!) } })
  return avisar(r, PSICOLOGIA, 'Una familia pide apoyo', `${nombreCorto(a)}, ${dondeEstudia(d, a)}`, { ruta: 'inicio' })
}
export function darPermiso(d: Datos, id: string, si: boolean, dni: string, texto = ''): Datos {
  const c = buscar(d, id)
  const a = alumnoPor(d, c.alumno)!
  if (a.apoderado !== dni) falla('Responde la familia')
  if (c.cierra) falla('El caso está cerrado')
  const r = poner(d, id, (x) => ({ ...x, permiso: { si, fecha: d.hoy, por: nombreCorto(apoderadoPor(d, dni)!), ...(texto.trim() ? { texto: texto.trim() } : {}) }, citas: si ? x.citas : x.citas.filter((y) => y.estado !== 'acordada') }))
  return avisar(r, PSICOLOGIA, si ? 'La familia dio permiso' : 'La familia no dio permiso', nombreCorto(a), { ruta: 'inicio' })
}
export function citar(d: Datos, id: string, fecha: string, hora: string): Datos {
  const c = buscar(d, id)
  const no = impideCitar(c)
  if (no) falla(no)
  revisarHora(d, fecha, hora)
  if (c.citas.some((x) => x.estado === 'acordada')) falla('Ya tiene una cita pendiente')
  if (casos(d).some((x) => x.citas.some((y) => y.estado === 'acordada' && y.fecha === fecha && Math.abs(minutos(y.hora) - minutos(hora)) < 40))) falla('Ya tienes una cita a esa hora')
  const a = alumnoPor(d, c.alumno)!
  const r = poner(d, id, (x) => ({ ...x, citas: [...x.citas, { id: nuevoId('ct'), fecha, hora, estado: 'acordada' }] }))
  // La primera escucha que pidió el estudiante queda entre él o ella y psicología
  const conAlumno = gradoDe(d, a).nivel === 'secundaria' ? avisar(r, a.id, 'Tu cita con psicología', `${fechaMedia(fecha)}, ${hora}`, { ruta: 'tutoria' }) : r
  return c.permiso?.si ? avisar(conAlumno, a.apoderado, `Cita de ${de(a)} con psicología`, `${fechaMedia(fecha)}, ${hora}`, { ruta: 'tutoria', alumno: a.id }) : conAlumno
}
export function registrarCita(d: Datos, id: string, cita: string, vino: boolean, nota: string): Datos {
  const c = buscar(d, id)
  const x = c.citas.find((y) => y.id === cita)!
  if (x.fecha > d.hoy) falla(`La cita es el ${fechaMedia(x.fecha)}`)
  if (vino && nota.trim().length < 10) falla('Escribe tu nota de la sesión')
  const r = poner(d, id, (y) => ({ ...y, citas: y.citas.map((z) => (z.id === cita ? { ...z, estado: vino ? 'hecha' as const : 'no vino' as const, nota: nota.trim() || undefined } : z)) }))
  // Para seguir después de la primera escucha hace falta el permiso
  return vino && !c.permiso && c.pide === 'estudiante' && !c.riesgo ? pedirPermiso(r, alumnoPor(d, c.alumno)!) : r
}
/** Lo que el aula y la casa necesitan saber, sin contar lo conversado. */
export function orientar(d: Datos, id: string, f: { aula: string; casa: string }): Datos {
  const c = buscar(d, id)
  if (!f.aula.trim() && !f.casa.trim()) falla('Escribe al menos una recomendación')
  const a = alumnoPor(d, c.alumno)!
  let r = poner(d, id, (x) => ({ ...x, ...(f.aula.trim() ? { aula: { texto: f.aula.trim(), fecha: d.hoy } } : {}), ...(f.casa.trim() ? { casa: { texto: f.casa.trim(), fecha: d.hoy } } : {}) }))
  if (f.aula.trim() && f.aula.trim() !== c.aula?.texto && CUENTAS_DOCENTE.includes(tutorDe(d, a))) r = avisar(r, tutorDe(d, a), `Recomendación de psicología para ${de(a)}`, f.aula.trim(), { ruta: 'tutoria' })
  if (f.casa.trim() && f.casa.trim() !== c.casa?.texto) r = avisar(r, a.apoderado, `Recomendación de psicología para ${de(a)}`, 'Léela en Tutoría y apoyo', { ruta: 'tutoria', alumno: a.id })
  return r
}
/** El colegio orienta y acompaña; el tratamiento lo da un establecimiento de salud. */
export function derivarSalud(d: Datos, id: string, centro: string, motivo: string): Datos {
  const c = buscar(d, id)
  if (!c.permiso?.si && !c.riesgo) falla(impideCitar(c) || 'Falta el permiso de su familia')
  if (c.salud) falla('Ya se derivó')
  if (centro.trim().length < 5) falla('Escribe a qué centro va')
  if (motivo.trim().length < 15) falla('Escribe para qué se deriva, en una línea')
  const a = alumnoPor(d, c.alumno)!
  return avisar(poner(d, id, (x) => ({ ...x, salud: { centro: centro.trim(), motivo: motivo.trim(), fecha: d.hoy, avances: [] } })), a.apoderado, `Ficha de derivación de ${de(a)}`, `Llévala a ${centro.trim()} y avísanos cuando vayan`, { ruta: 'tutoria', alumno: a.id })
}
export function fueASalud(d: Datos, id: string): Datos {
  const c = buscar(d, id)
  if (!c.salud || c.salud.fue) falla('No hay una derivación pendiente')
  return avisar(poner(d, id, (x) => ({ ...x, salud: { ...x.salud!, fue: d.hoy } })), PSICOLOGIA, 'Ya fue al centro de salud', nombreCorto(alumnoPor(d, c.alumno)!), { ruta: 'inicio' })
}
export function anotarAvance(d: Datos, id: string, texto: string, por: string): Datos {
  const c = buscar(d, id)
  if (!c.salud) falla('No tiene una derivación')
  if (texto.trim().length < 10) falla('Escribe cómo va')
  return poner(d, id, (x) => ({ ...x, salud: { ...(c.salud ?? x.salud)!, avances: [{ fecha: d.hoy, texto: texto.trim(), por }, ...x.salud!.avances] } }))
}
/** Con seguimiento cada mes, como pide la norma para quien recibe atención fuera. */
export const faltaAvance = (d: Datos, c: CasoPsico) => !!c.salud && !c.cierra && diasEntre(c.salud.avances[0]?.fecha ?? c.salud.fecha, d.hoy) > 30
export function marcarRiesgo(d: Datos, id: string, casa: boolean, por: string): Datos {
  const c = buscar(d, id)
  if (c.riesgo) falla('Ya se están siguiendo los pasos')
  return avisarRiesgo(poner(d, id, (x) => ({ ...x, riesgo: { fecha: d.hoy, hora: horaActual(), por, casa, pasos: {} } })), alumnoPor(d, c.alumno)!)
}
export function hacerPaso(d: Datos, id: string, paso: PasoRiesgo, nota: string, por: string): Datos {
  const c = buscar(d, id)
  if (!c.riesgo) falla('Este caso no tiene un riesgo registrado')
  if (c.riesgo!.pasos[paso]) falla('Ese paso ya está registrado')
  if (nota.trim().length < 8) falla('Escribe con quién y qué se hizo')
  if (paso === 'volver' && riesgoAbierto(c)) falla('Primero completa los pasos de hoy')
  return poner(d, id, (x) => ({ ...x, riesgo: { ...x.riesgo!, pasos: { ...x.riesgo!.pasos, [paso]: { fecha: d.hoy, hora: horaActual(), por, nota: nota.trim() } } } }))
}
export function cerrarCaso(d: Datos, id: string, motivo: string): Datos {
  const c = buscar(d, id)
  if (c.riesgo && pasosRiesgo(c).some((p) => !c.riesgo!.pasos[p.id])) falla('Faltan pasos del riesgo por completar')
  if (motivo.trim().length < 10) falla('Escribe por qué se cierra')
  const a = alumnoPor(d, c.alumno)!
  const r = poner(d, id, (x) => ({ ...x, citas: x.citas.filter((y) => y.estado !== 'acordada'), cierra: { fecha: d.hoy, motivo: motivo.trim() } }))
  return c.permiso?.si ? avisar(r, a.apoderado, `Terminó el acompañamiento de ${de(a)}`, 'Si vuelve a necesitarlo, escríbenos desde Tutoría y apoyo', { ruta: 'tutoria', alumno: a.id }) : r
}
/** Lo que puede ver cada perfil de un caso. Las notas de las sesiones nunca salen de psicología. */
export function verCaso(d: Datos, c: CasoPsico, rol: Rol, dni: string): CasoPsico | null {
  const a = alumnoPor(d, c.alumno)
  if (!a) return null
  if (rol === 'psicologia') return c
  const sin: CasoPsico = { ...c, citas: c.citas.map(({ nota: _, ...x }) => x), ...(c.cierra ? { cierra: { fecha: c.cierra.fecha, motivo: '' } } : {}) }
  // Dirección sabe que hay un caso y en qué va; de los hechos, solo los de un riesgo
  if (rol === 'direccion') return { ...sin, observado: c.riesgo ? c.observado : '', intento: undefined, casa: undefined, salud: c.salud && { ...c.salud, motivo: '' } }
  if (rol === 'docente') return tutorDe(d, a) === dni ? { ...sin, ...(c.de === dni ? {} : { observado: '', intento: undefined, motivo: 'otro' }), casa: undefined, salud: c.salud && { ...c.salud, motivo: '' } } : null
  if (rol === 'apoderado') {
    // Lo que pidió el estudiante no se cuenta en casa hasta pedir el permiso; ante un riesgo se llama, no se escribe
    if (a.apoderado !== dni || c.riesgo?.casa || (c.pide === 'estudiante' && !escuchado(c) && !c.permiso)) return null
    return { ...sin, observado: c.pide === 'familia' ? c.observado : '', intento: undefined, aula: undefined, riesgo: undefined, hoy: undefined, ...(c.pide === 'estudiante' ? { motivo: 'otro' } : {}) }
  }
  if (rol === 'alumno') return a.id === dni ? { ...sin, observado: '', intento: undefined, aula: undefined, casa: undefined, riesgo: undefined, salud: c.salud && { ...c.salud, motivo: '', avances: [] } } : null
  return null
}

// ---------- Resúmenes ----------
export interface CitaDia { c: CasoPsico; a: Alumno; cita: CasoPsico['citas'][number] }
export function agenda(d: Datos): { riesgo: CasoPsico[]; hoy: CitaDia[]; atrasadas: CitaDia[]; nuevos: CasoPsico[]; citar: CasoPsico[]; avances: CasoPsico[] } {
  const l = casos(d).filter((c) => !c.cierra)
  const citas = l.flatMap((c) => c.citas.filter((x) => x.estado === 'acordada').map((cita) => ({ c, a: alumnoPor(d, c.alumno)!, cita })))
  return {
    riesgo: l.filter(urgente),
    hoy: citas.filter((x) => x.cita.fecha === d.hoy).sort((x, y) => minutos(x.cita.hora) - minutos(y.cita.hora)), atrasadas: citas.filter((x) => x.cita.fecha < d.hoy),
    nuevos: l.filter((c) => estadoCaso(c) === 'nuevo' && !c.hoy && !c.citas.length), citar: l.filter((c) => estadoCaso(c) === 'en curso' && !c.citas.some((x) => x.estado === 'acordada')), avances: l.filter((c) => faltaAvance(d, c)),
  }
}
/** Lo que espera a quien tiene una tutoría. */
export function pendientesTutor(d: Datos, dni: string) {
  const mias = memo(d, `tut${dni}`, () => conversaciones(d).filter((c) => c.con === dni))
  return { pedidas: mias.filter((c) => c.estado === 'pedida'), hoy: mias.filter((c) => c.estado === 'acordada' && c.fecha! <= d.hoy), seguir: mias.filter((c) => c.estado === 'hecha' && c.vuelve && c.vuelve <= d.hoy && !mias.some((x) => x.alumno === c.alumno && x.creada >= c.vuelve! )) }
}
export const proximaClase = (d: Datos) => (esLectivo(d.hoy) ? d.hoy : siguienteLectivo(d.hoy))
export const resumenTemas = (d: Datos, secciones: Seccion[]) => {
  const n: Record<string, number> = {}
  for (const s of secciones) for (const x of pedidosTema(d, s)) n[x.t.id] = (n[x.t.id] ?? 0) + x.n
  return Object.entries(n).map(([id, k]) => ({ t: tema(id), n: k })).sort((x, y) => y.n - x.n)
}
