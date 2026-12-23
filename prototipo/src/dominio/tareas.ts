// Tareas, evaluaciones, materiales y actividades en familia: quién las envía, cuántas caben por día, cómo se revisan y qué aportan a las notas.
import { INICIO_CLASES, azar, diaSemana, elegir, enumerar, esLectivo, fechaMedia, habilesHasta, semilla, sumarDias, sumarHabiles } from './base.ts'
import { AREAS, CUENTAS_DOCENTE, GRADO, empleado } from './catalogo.ts'
import { avisar, falla, nuevoId } from './acciones.ts'
import { BANCO, BANCO_SECUNDARIA } from './banco.ts'
import { ajustesDe } from './inclusion.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, asistio, docenteId, escalaDe, gradoDe, horarioDe, lista, marcaDe, memo, NOTA_MINIMA, nombreCorto, periodos, seccionPor, seccionesDocente, todasSecciones } from './reglas.ts'
import type { Alumno, ClaseTarea, Datos, Entrega, Rol, Seccion, Tarea } from './tipos.ts'

export const CLASES: Record<ClaseTarea, { t: string; un: string; fem: boolean }> = {
  tarea: { t: 'Tarea', un: 'tarea', fem: true }, evaluacion: { t: 'Evaluación', un: 'evaluación', fem: true }, materiales: { t: 'Materiales', un: 'pedido de materiales', fem: false }, familia: { t: 'Actividad en familia', un: 'actividad en familia', fem: true },
}
export const claseDe = (t: Tarea): ClaseTarea => t.clase ?? 'tarea'
/** Solo las tareas y las actividades en familia reciben una entrega. */
export const seEntrega = (t: Tarea) => claseDe(t) === 'tarea' || claseDe(t) === 'familia'
const esInicial = (s: Seccion) => GRADO[s.grado].nivel === 'inicial'
const simulado = (dni: string) => !CUENTAS_DOCENTE.includes(dni)
/** Un salto de varios días en la prueba: lo que venció en medio se dio por hecho. */
const enSalto = (d: Datos, f: string) => d.saltos.some(([a, b]) => f >= a && f < b)

// ---------- Tareas de los docentes simulados ----------
/** Días de la semana (1 a 5) en que una sección tiene cada área. */
const diasPorArea = (d: Datos, s: Seccion) => memo(d, `dpa${s.id}`, () => {
  const lunes = sumarDias(d.hoy, 1 - (diaSemana(d.hoy) || 7))
  const r: Record<string, number[]> = {}
  for (let k = 0; k < 5; k++) for (const c of horarioDe(d, s, sumarDias(lunes, k))) if (c.color !== 'gris') r[c.area] = [...(r[c.area] ?? []), k + 1]
  return r
})
const tieneClase = (d: Datos, s: Seccion, area: string, f: string) => esLectivo(f) && (esInicial(s) || !!diasPorArea(d, s)[area]?.includes(diaSemana(f)))
/** Próximas clases de un área, desde el día siguiente. */
export function proximasClases(d: Datos, s: Seccion, area: string, desde: string, n: number): string[] {
  const r: string[] = []
  for (let f = sumarDias(desde, 1), k = 0; r.length < n && k < 40; f = sumarDias(f, 1), k++) if (tieneClase(d, s, area, f)) r.push(f)
  return r
}
export const porDia = (d: Datos, s: Seccion) => (esInicial(s) ? 0 : d.config.tareas[GRADO[s.grado].nivel as 'primaria'])
const cuenta = (t: Tarea) => (claseDe(t) === 'tarea' || claseDe(t) === 'evaluacion') && !t.alumnos
const SEMANAS = 4
/** Lo que envían los docentes sin cuenta, de las últimas cuatro semanas. Siempre lo mismo para la misma semana. */
export const simuladas = (d: Datos, s: Seccion): Tarea[] => memo(d, `tsim${s.id}`, () => {
  if (esInicial(s)) return []
  const lunes = sumarDias(d.hoy, 1 - (diaSemana(d.hoy) || 7))
  // Las secciones con tareas de ejemplo ya traen las de mayo de 2027
  const desde = [sumarDias(INICIO_CLASES[d.anio], 2), d.tareas.some((t) => t.id.startsWith('t') && t.seccion === s.id) ? '2027-05-18' : ''].sort()[1]
  const r: Tarea[] = []
  const carga: Record<string, number> = {}
  for (let w = SEMANAS; w >= 0; w--) {
    const l = sumarDias(lunes, -7 * w)
    for (const area of AREAS[GRADO[s.grado].nivel]) {
      const docente = docenteId(d, s, area.nombre)
      const c = `gt${l}${s.id}${area.corto}`
      if (!simulado(docente) || azar(c) > (['Ma', 'Co'].includes(area.corto) ? 0.6 : 0.32)) continue
      const creada = proximasClases(d, s, area.nombre, sumarDias(l, -1), 1)[0]
      if (!creada || creada > d.hoy || creada < desde || creada > sumarDias(l, 4)) continue
      const banco = (GRADO[s.grado].nivel === 'secundaria' && BANCO_SECUNDARIA[area.nombre]) || BANCO[area.nombre] || BANCO['Personal Social']
      const [clase, comp, titulo, detalle] = elegir(banco, c + 'b')
      const vence = proximasClases(d, s, area.nombre, sumarDias(creada, 1), 4).find((f) => (carga[f] ?? 0) < porDia(d, s))
      if (!vence) continue
      if (clase !== 'materiales') carga[vence] = (carga[vence] ?? 0) + 1
      r.push({ id: `g${semilla(c).toString(36)}`, seccion: s.id, area: area.nombre, docente, titulo, detalle, creada, vence, clase, comp: Math.min(comp, area.competencias.length - 1) })
    }
  }
  return r
})
/** Todo lo que tiene una sección: lo que se registró y lo simulado. */
export const deSeccion = (d: Datos, seccion: string): Tarea[] => memo(d, `tsec${seccion}`, () => { const s = seccionPor(d, seccion); return [...d.tareas.filter((t) => t.seccion === seccion), ...(s ? simuladas(d, s) : [])] })
export const tareaPor = (d: Datos, id: string): Tarea | undefined => d.tareas.find((t) => t.id === id) ?? todasSecciones(d).flatMap((s) => simuladas(d, s)).find((t) => t.id === id)
export const tareasDe = (d: Datos, a: Alumno): Tarea[] => deSeccion(d, a.seccion).filter((t) => t.vence >= a.ingreso && (!t.alumnos || t.alumnos.includes(a.id)))

// ---------- Plazos y entregas ----------
/** Quien faltó con justificación el día de la entrega tiene un día de clase más desde que vuelve. */
export function plazoDe(d: Datos, t: Tarea, a: Alumno): { vence: string; extra: boolean; apoyo?: boolean } {
  // Dirección autorizó postergar sus evaluaciones: lo que vencía en esas fechas se entrega al volver
  const pr = d.prorrogas.find((x) => x.alumno === a.id && x.modo === 'postergar' && t.vence >= x.desde && t.vence <= x.hasta)
  if (pr) return { vence: masLectivos(pr.hasta, 1), extra: true }
  // Quien tiene «más tiempo» entre sus apoyos cuenta con un día de clase adicional
  if (claseDe(t) === 'tarea' && ajustesDe(d, a.id).includes('tiempo') && (t.vence > d.hoy || marcaDe(d, a, t.vence)?.e !== 'justificada')) return { vence: masLectivos(t.vence, 1), extra: true, apoyo: true }
  if (t.vence > d.hoy || marcaDe(d, a, t.vence)?.e !== 'justificada') return { vence: t.vence, extra: false }
  let f = t.vence
  for (let k = 0; k < 40; k++) { f = sumarDias(f, 1); if (esLectivo(f) && (f > d.hoy || asistio(marcaDe(d, a, f)))) break }
  return { vence: masLectivos(f, 1), extra: true }
}
function masLectivos(f: string, n: number) { let x = f; for (let k = 0; n > 0 && k < 60; k++) { x = sumarDias(x, 1); if (esLectivo(x)) n-- } return x }
/** Hasta cuándo se recibe con retraso. */
export const cierraDe = (d: Datos, t: Tarea, a: Alumno) => {
  const e = d.entregas[`${t.id}|${a.id}`]
  return masLectivos([plazoDe(d, t, a).vence, e?.devuelta ?? ''].sort()[1], d.config.tareas.tarde)
}
const RETROS = ['Buen trabajo. Se nota que entendiste el tema.', 'Bien resuelto. Explica un poco más tus pasos.', 'Cumple con lo pedido. Cuida el orden y la ortografía.', 'Muy completo. Sigue así.']
const RETRO_BAJA = 'Revisa los ejemplos de clase y corrige lo que marqué. Lo vemos juntos en la próxima clase.'
const revision = (d: Datos, t: Tarea, a: Alumno, fecha: string): Partial<Entrega> => {
  if (claseDe(t) === 'familia') return { revisada: fecha, retro: 'Gracias por compartirlo.' }
  const n = 10 + (semilla(`nt${t.id}${a.id}`) % 10)
  const lit = gradoDe(d, a).escala === 'literal'
  return { nota: lit ? (n > 17 ? 'AD' : n > 12 ? 'A' : 'B') : n, retro: n < NOTA_MINIMA ? RETRO_BAJA : elegir(RETROS, `rt${t.id}${a.id}`), revisada: fecha }
}
/** La entrega de un alumno. Las de familias y docentes sin cuenta se simulan con el paso de los días. */
export function entregaDe(d: Datos, t: Tarea, a: Alumno): Entrega | null {
  if (!seEntrega(t)) return null
  const g = d.entregas[`${t.id}|${a.id}`]
  if (g) {
    if (!simulado(t.docente) || g.nota !== undefined || g.revisada || g.devuelta || habilesHasta(g.fecha, d.hoy) < 2) return g
    return { ...g, ...revision(d, t, a, sumarHabiles(g.fecha, 2)) }
  }
  const { vence } = plazoDe(d, t, a)
  const propio = !a.ejemplo || a.apoderado === ROSA.dni
  if (propio && !enSalto(d, vence)) return null
  const x = azar(`en${t.id}${a.id}`)
  if (!propio && x > (claseDe(t) === 'familia' ? 0.55 : 0.93)) return null
  // Más de la mitad entrega el último día
  const y = azar(`cu${t.id}${a.id}`)
  const antes = [sumarDias(vence, y < 0.55 ? 0 : y < 0.85 ? -1 : -3), sumarDias(t.creada, 1)].sort()[1]
  const fecha = propio ? vence : x > 0.86 ? masLectivos(vence, 1 + (semilla(`rz${t.id}${a.id}`) % 3)) : antes
  if (fecha > d.hoy) return null
  const e: Entrega = { fecha, archivo: 'foto-cuaderno.jpg', ...(fecha > vence ? { tarde: true } : {}) }
  // Los docentes con cuenta revisan lo suyo, salvo lo anterior a la prueba y lo que quedó dentro de un salto
  const ya = simulado(t.docente) ? habilesHasta(fecha, d.hoy) >= 2 : t.vence < '2027-05-17' || enSalto(d, sumarDias(fecha, 5))
  return ya ? { ...e, ...revision(d, t, a, sumarHabiles(fecha, 2)) } : e
}
export type EstadoTarea = 'pendiente' | 'vencida' | 'cerrada' | 'entregada' | 'devuelta' | 'revisada' | 'aviso' | 'pasada' | 'libre'
export function estadoTarea(d: Datos, t: Tarea, a: Alumno): EstadoTarea {
  if (!seEntrega(t)) return d.hoy <= t.vence ? 'aviso' : 'pasada'
  const e = entregaDe(d, t, a)
  const tarde = () => (d.hoy <= cierraDe(d, t, a) ? 'vencida' : 'cerrada')
  if (e?.devuelta) return d.hoy <= cierraDe(d, t, a) ? 'devuelta' : 'cerrada'
  if (e) return e.nota !== undefined || e.revisada ? 'revisada' : 'entregada'
  if (claseDe(t) === 'familia') return d.hoy <= sumarDias(t.vence, 7) ? 'libre' : 'pasada'
  return d.hoy <= plazoDe(d, t, a).vence ? 'pendiente' : tarde()
}
export const porHacer = (e: EstadoTarea) => ['pendiente', 'vencida', 'devuelta', 'aviso', 'libre'].includes(e)
/** Lo que un alumno tiene que atender ahora, primero lo más urgente. */
export const pendientesDe = (d: Datos, a: Alumno) => tareasDe(d, a).map((t) => ({ t, e: estadoTarea(d, t, a), vence: plazoDe(d, t, a).vence })).filter((x) => ['pendiente', 'vencida', 'devuelta'].includes(x.e)).sort((x, y) => x.vence.localeCompare(y.vence))

// ---------- Carga por día y agenda ----------
export const cargaDe = (d: Datos, seccion: string, f: string) => deSeccion(d, seccion).filter((t) => t.vence === f && cuenta(t))
export interface Dia { f: string; carga: number; lleno: boolean }
/** Próximas clases del área con la carga que ya tiene la sección. */
export const fechasPara = (d: Datos, s: Seccion, area: string, n = 6): Dia[] => proximasClases(d, s, area, d.hoy, n).map((f) => { const carga = cargaDe(d, s.id, f).length; return { f, carga, lleno: carga >= porDia(d, s) && !esInicial(s) } })
/** Agenda de una sección o de un alumno, día por día. */
export const agenda = (tareas: Tarea[], desde: string, dias: number) => {
  const r: { f: string; l: Tarea[] }[] = []
  for (let k = 0; k < dias; k++) { const f = sumarDias(desde, k); const l = tareas.filter((t) => t.vence === f); if (l.length || esLectivo(f)) r.push({ f, l }) }
  return r
}

// ---------- Lo que hace el docente ----------
export interface FormTarea {
  secciones: string[]; area: string; docente: string; clase: ClaseTarea; titulo: string; detalle: string; vence: string
  comp?: number; criterios?: string[]; alumnos?: string[]; archivo?: string; conNota?: boolean
}
export function crearTarea(d: Datos, f: FormTarea): Datos {
  if (!f.secciones.length) falla('Elige al menos una sección')
  if (f.titulo.trim().length < 4) falla('Escribe un título')
  if (f.detalle.trim().length < 10) falla('Escribe las indicaciones')
  if (f.vence <= d.hoy) falla('La fecha debe ser desde mañana')
  if (!esLectivo(f.vence)) falla(`El ${fechaMedia(f.vence)} no hay clases`)
  let r = d
  for (const id of f.secciones) {
    const s = seccionPor(d, id)!
    if (esInicial(s) !== (f.clase === 'familia')) falla(esInicial(s) ? 'En inicial no se envían tareas a casa. Propón una actividad en familia, voluntaria y sin nota' : 'La actividad en familia es para inicial')
    if (docenteId(d, s, f.area) !== f.docente) falla(`No dictas ${f.area} en ${s.nombre}`)
    if (f.clase === 'tarea' && f.comp === undefined) falla('Elige la competencia que se trabaja')
    const hay = cargaDe(d, id, f.vence)
    if (cuenta({ clase: f.clase, alumnos: f.alumnos } as Tarea) && hay.length) {
      const libres = fechasPara(d, s, f.area).filter((x) => !x.lleno && x.f !== f.vence).slice(0, 2).map((x) => fechaMedia(x.f))
      const otra = libres.length ? `. Con espacio: ${enumerar(libres)}` : ''
      if (hay.length >= porDia(d, s)) falla(`${s.nombre} ya tiene ${hay.length} entregas el ${fechaMedia(f.vence)}${otra}`)
      if (f.clase === 'evaluacion' && hay.some((t) => claseDe(t) === 'evaluacion')) falla(`${s.nombre} ya tiene una evaluación el ${fechaMedia(f.vence)}${otra}`)
    }
    const alumnos = f.alumnos?.filter((x) => alumnoPor(d, x)?.seccion === id)
    const t: Tarea = {
      id: nuevoId('n'), seccion: id, area: f.area, docente: f.docente, clase: f.clase, titulo: f.titulo.trim(), detalle: f.detalle.trim(), creada: d.hoy, vence: f.vence, comp: f.comp, archivo: f.archivo || undefined,
      criterios: f.criterios?.map((x) => x.trim()).filter(Boolean), alumnos: alumnos?.length ? alumnos : undefined, conNota: f.clase === 'tarea' ? f.conNota ?? true : undefined,
    }
    if (!t.criterios?.length) delete t.criterios
    r = { ...r, tareas: [t, ...r.tareas] }
    const [tt, det] = [`${CLASES[f.clase].t}${f.clase === 'tarea' ? ' nueva' : ''}: ${t.titulo}`, `${f.area} · ${fechaMedia(f.vence)}`]
    if (t.alumnos) for (const x of t.alumnos) r = aCasa(r, alumnoPor(r, x)!, tt, det)
    else r = avisar(r, `sec:${id}`, tt, det, { ruta: 'tareas' })
  }
  return r
}
const mia = (d: Datos, id: string) => d.tareas.find((t) => t.id === id) ?? falla('Esa tarea es de otro docente')
/** El plazo solo se alarga: nadie pierde días que ya tenía. */
export function alargarPlazo(d: Datos, id: string, vence: string): Datos {
  const t = mia(d, id)
  if (vence <= t.vence) falla('El plazo solo se puede alargar')
  if (!esLectivo(vence)) falla(`El ${fechaMedia(vence)} no hay clases`)
  const s = seccionPor(d, t.seccion)!
  if (cuenta(t) && cargaDe(d, t.seccion, vence).length >= porDia(d, s)) falla(`${s.nombre} ya tiene ${porDia(d, s)} entregas el ${fechaMedia(vence)}`)
  return avisar({ ...d, tareas: d.tareas.map((x) => (x.id === id ? { ...x, vence, antes: x.antes ?? x.vence } : x)) }, `sec:${t.seccion}`, `Más plazo: ${t.titulo}`, `Ahora es el ${fechaMedia(vence)}`, { ruta: 'tareas' })
}
export const alumnosDe = (d: Datos, t: Tarea) => lista(d, t.seccion).filter((a) => a.ingreso <= t.vence && (!t.alumnos || t.alumnos.includes(a.id)))
export function anularTarea(d: Datos, id: string): Datos {
  const t = mia(d, id)
  const n = alumnosDe(d, t).filter((a) => entregaDe(d, t, a)).length
  if (n) falla(`Ya hay ${n} ${n === 1 ? 'entrega' : 'entregas'}: no se puede anular`)
  return avisar({ ...d, tareas: d.tareas.filter((x) => x.id !== id) }, `sec:${t.seccion}`, `Se anuló: ${t.titulo}`, `${t.area}. Ya no hay que hacerla.`, { ruta: 'tareas' })
}
/** En secundaria entrega el alumno desde su cuenta; antes, su familia. */
export const entregaElAlumno = (d: Datos, a: Alumno) => gradoDe(d, a).nivel === 'secundaria'
export function entregarTarea(d: Datos, tarea: string, alumno: string, archivo: string, comentario: string, por?: Rol): Datos {
  const t = tareaPor(d, tarea)!
  const a = alumnoPor(d, alumno)!
  if (por === 'apoderado' && entregaElAlumno(d, a)) falla(`${a.nombres} entrega desde su cuenta`)
  if (!archivo && comentario.trim().length < 3) falla('Sube un archivo o escribe tu respuesta')
  const e = estadoTarea(d, t, a)
  if (e === 'cerrada') falla('Ya no se recibe. Escríbele al docente')
  if (!porHacer(e)) falla('Ya está entregada')
  const tarde = claseDe(t) !== 'familia' && e !== 'devuelta' && d.hoy > plazoDe(d, t, a).vence
  const veces = (d.entregas[`${tarea}|${alumno}`]?.veces ?? 0) + 1
  const r = { ...d, entregas: { ...d.entregas, [`${tarea}|${alumno}`]: { fecha: d.hoy, archivo: archivo || undefined, comentario: comentario.trim() || undefined, tarde: tarde || undefined, veces } } }
  return avisar(r, t.docente, e === 'devuelta' ? 'Tarea corregida' : claseDe(t) === 'familia' ? 'Una familia compartió su actividad' : 'Tarea entregada', `${nombreCorto(a)} · ${t.titulo}`, { ruta: 'tareas' })
}
/** Avisa a la familia y, en secundaria, también al alumno. */
const aCasa = (d: Datos, a: Alumno, t: string, det: string): Datos => {
  const r = avisar(d, a.apoderado, t, det, { ruta: 'tareas', alumno: a.id })
  return entregaElAlumno(d, a) ? avisar(r, a.id, t, det, { ruta: 'tareas' }) : r
}
const literal = (d: Datos, a: Alumno) => escalaDe(d, seccionPor(d, a.seccion)!) === 'literal'
const baja = (n: number | string | undefined) => n === 'C' || (typeof n === 'number' && n < NOTA_MINIMA)
/** Revisa una entrega. Sin nota si la tarea es solo para comentar. */
export function calificarTarea(d: Datos, tarea: string, alumno: string, nota: number | string | undefined, retro: string, criterios?: boolean[]): Datos {
  const t = mia(d, tarea)
  const a = alumnoPor(d, alumno)!
  const e = entregaDe(d, t, a) ?? falla('El alumno aún no entrega')
  const conNota = claseDe(t) === 'tarea' && t.conNota !== false
  if (conNota) {
    if (literal(d, a) ? !['AD', 'A', 'B', 'C'].includes(String(nota)) : typeof nota !== 'number' || !Number.isInteger(nota) || nota < 0 || nota > 20) falla(literal(d, a) ? 'Elige el nivel de logro' : 'La nota va de 0 a 20')
    if (baja(nota) && retro.trim().length < 10) falla('Escribe qué debe mejorar')
  } else if (retro.trim().length < 3) falla('Escribe un comentario')
  const { devuelta: _, ...resto } = e
  const r = { ...d, entregas: { ...d.entregas, [`${tarea}|${alumno}`]: { ...resto, nota: conNota ? nota : undefined, retro: retro.trim() || undefined, criterios, revisada: d.hoy } } }
  return aCasa(r, a, conNota ? `Tarea revisada: ${nota}` : 'Tarea revisada', `${a.nombres} · ${t.titulo}`)
}
/** Pone la misma revisión a varias entregas. */
export const calificarVarias = (d: Datos, tarea: string, ids: string[], nota: number | string | undefined, retro: string): Datos => (ids.length ? ids.reduce((r, id) => calificarTarea(r, tarea, id, nota, retro), d) : falla('No hay entregas por revisar'))
/** Devuelve la tarea para que la corrija. Vuelve a tener plazo. */
export function devolverTarea(d: Datos, tarea: string, alumno: string, retro: string): Datos {
  const t = mia(d, tarea)
  const a = alumnoPor(d, alumno)!
  const e = entregaDe(d, t, a) ?? falla('El alumno aún no entrega')
  if (retro.trim().length < 10) falla('Escribe qué debe corregir')
  const r: Datos = { ...d, entregas: { ...d.entregas, [`${tarea}|${alumno}`]: { fecha: e.fecha, archivo: e.archivo, comentario: e.comentario, veces: e.veces ?? 1, devuelta: d.hoy, retro: retro.trim() } } }
  return aCasa(r, a, `Para corregir: ${t.titulo}`, `${a.nombres} · ${retro.trim()}`)
}
export const sinEntregar = (d: Datos, t: Tarea) => alumnosDe(d, t).filter((a) => ['pendiente', 'vencida'].includes(estadoTarea(d, t, a)))
export function recordarTarea(d: Datos, id: string): [Datos, number] {
  const t = mia(d, id)
  if (d.recordatorios[`tar:${id}`] === d.hoy) falla('Ya enviaste el recordatorio de hoy')
  const l = sinEntregar(d, t)
  if (!l.length) falla('Todos entregaron')
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios, [`tar:${id}`]: d.hoy } }
  for (const a of l) r = aCasa(r, a, `Falta entregar: ${t.titulo}`, `${a.nombres} · ${t.area} · ${fechaMedia(plazoDe(d, t, a).vence)}`)
  return [r, l.length]
}

// ---------- Lo que aportan a las notas ----------
export interface Evidencia { t: Tarea; e: Entrega | null; estado: EstadoTarea }
/** Tareas con nota de una competencia en un periodo. Orientan al docente; no se promedian solas. */
export const evidencias = (d: Datos, a: Alumno, per: number, area: string, comp: number): Evidencia[] => {
  const p = periodos(d)[per]
  return deSeccion(d, a.seccion).filter((t) => t.area === area && t.comp === comp && claseDe(t) === 'tarea' && t.conNota !== false && t.vence >= p.desde && t.vence <= p.hasta && (!t.alumnos || t.alumnos.includes(a.id)))
    .map((t) => ({ t, e: entregaDe(d, t, a), estado: estadoTarea(d, t, a) })).filter((x) => x.t.vence < d.hoy || x.estado === 'revisada')
}
const ORDEN = ['C', 'B', 'A', 'AD']
export function notaSugerida(l: Evidencia[]): number | string | null {
  const v = l.map((x) => x.e?.nota).filter((x) => x !== undefined)
  if (!v.length) return null
  if (typeof v[0] === 'string') return v.map((x) => ORDEN.indexOf(String(x))).sort((x, y) => x - y).map((i) => ORDEN[i])[Math.floor((v.length - 1) / 2)]
  return Math.round((v as number[]).reduce((x, y) => x + y, 0) / v.length)
}

// ---------- Seguimiento ----------
/** Días hábiles que tiene el docente para revisar una entrega. */
export const DIAS_REVISION = 5
export const porRevisar = (d: Datos, dni: string) => memo(d, `prv${dni}`, () => d.tareas.filter((t) => t.docente === dni && seEntrega(t)).flatMap((t) => alumnosDe(d, t).flatMap((a) => { const e = entregaDe(d, t, a); return e && e.nota === undefined && !e.revisada && !e.devuelta ? [{ t, a, atrasada: habilesHasta(e.fecha, d.hoy) > DIAS_REVISION }] : [] })))
/** Alumnos que dejaron varias tareas sin entregar en las últimas cuatro semanas. */
export const sinCumplir = (d: Datos, seccion: string, min = 3) => memo(d, `sc${seccion}${min}`, () => {
  const ts = deSeccion(d, seccion).filter((t) => claseDe(t) === 'tarea' && t.vence < d.hoy && t.vence >= sumarDias(d.hoy, -28))
  return lista(d, seccion).map((a) => ({ a, l: ts.filter((t) => ['vencida', 'cerrada'].includes(estadoTarea(d, t, a)) && (!t.alumnos || t.alumnos.includes(a.id)) && t.vence >= a.ingreso) })).filter((x) => x.l.length >= min).sort((x, y) => y.l.length - x.l.length)
})
/** Panorama de una sección para el tutor y dirección. */
export const resumenSeccion = (d: Datos, s: Seccion) => memo(d, `rs${s.id}`, () => {
  const l = deSeccion(d, s.id)
  const lunes = sumarDias(d.hoy, 1 - (diaSemana(d.hoy) || 7))
  const semana = l.filter((t) => cuenta(t) && t.vence >= lunes && t.vence <= sumarDias(lunes, 4)).length
  const pasadas = l.filter((t) => claseDe(t) === 'tarea' && t.vence < d.hoy && t.vence >= sumarDias(d.hoy, -14))
  let [hechas, total] = [0, 0]
  for (const t of pasadas) for (const a of alumnosDe(d, t)) { total++; if (entregaDe(d, t, a)) hechas++ }
  return { semana, hechas, total, pct: total ? Math.round((hechas / total) * 100) : null, sin: sinCumplir(d, s.id).length }
})
export const conTareas = (d: Datos, sede = 'todas') => todasSecciones(d).filter((s) => !esInicial(s) && (sede === 'todas' || s.sede === sede))
/** Docentes con entregas esperando más de lo debido. */
export const revisionesAtrasadas = (d: Datos) => CUENTAS_DOCENTE.map((dni) => ({ dni, e: empleado(dni)!, n: porRevisar(d, dni).filter((x) => x.atrasada).length })).filter((x) => x.n > 0)
export const seccionesPara = (d: Datos, dni: string, area: string) => seccionesDocente(d, dni).filter((s) => docenteId(d, s, area) === dni)
