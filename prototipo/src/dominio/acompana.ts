// Acompañamiento docente: visitas al aula con las rúbricas del Minedu, conversación, compromisos, visitas entre colegas y trabajo colegiado.
// Es formativo: no reemplaza la Evaluación del Desempeño Docente ni sirve para sancionar.
import { azar, diasEntre, elegir, enumerar, esLectivo, fechaMedia, habilesHasta, hora12, lectivosEntre, minutos, semilla, sumarDias, sumarHabiles } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, empleado, type Empleado } from './catalogo.ts'
import { DIRECCION, avisar, falla, nuevoId } from './acciones.ts'
import { ausenciasEl, clasesDocente, horarioDe, lista, memo, nombreCorto, plantel, seccionPor, seccionesDocente, type Clase } from './reglas.ts'
import type { Colegiado, Compromiso, Datos, NivelRubrica, Nota, Observacion, RubricaId } from './tipos.ts'

const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }

// ---------- Rúbricas ----------
export interface Rubrica { id: RubricaId; t: string; corto: string; que: string; mira: string[]; niveles: [string, string, string, string]; preguntas: string[]; ideas: string[] }
/** Textos del manual de aplicación del Minedu, resumidos. Las preguntas y las ideas son del colegio. */
export const RUBRICAS: Rubrica[] = [
  { id: 'involucra', t: 'Involucra activamente a los estudiantes en el proceso de aprendizaje', corto: 'Involucra', que: 'Promueve el interés por las actividades y ayuda a ver el sentido, la importancia o la utilidad de lo que se aprende.',
    mira: ['Qué hace para despertar el interés', 'Cuántos estudiantes participan o están atentos', 'Si ayuda a entender para qué sirve lo que aprenden'],
    niveles: ['No alcanza las condiciones del nivel II.', 'Involucra al menos a la mitad de los estudiantes en las actividades propuestas.', 'Involucra a la gran mayoría de los estudiantes en las actividades propuestas.', 'Involucra activamente a todos o casi todos. Además, promueve que comprendan el sentido de lo que aprenden.'],
    preguntas: ['¿Quiénes participaron más y quiénes menos? ¿Qué los diferencia?', '¿En qué momento sentiste que la clase se enganchó?'],
    ideas: ['Empezar cada sesión con un reto y decir para qué sirve lo que se aprenderá', 'Usar turnos por sorteo para que participen quienes no levantan la mano'] },
  { id: 'razona', t: 'Promueve el razonamiento, la creatividad y/o el pensamiento crítico', corto: 'Razonamiento', que: 'Propone actividades e interacciones que llevan a crear ideas propias, comprender principios, relacionar conceptos o desarrollar estrategias.',
    mira: ['Actividades y preguntas, del docente o entre estudiantes, que hacen pensar de verdad'],
    niveles: ['No alcanza las condiciones del nivel II.', 'Intenta promover el razonamiento, la creatividad o el pensamiento crítico al menos una vez, pero no lo logra.', 'Lo promueve de manera efectiva al menos en una ocasión.', 'Lo promueve de manera efectiva durante la sesión en su conjunto.'],
    preguntas: ['¿Qué pregunta de la clase los hizo pensar más?', '¿Qué hiciste cuando alguien respondió algo que no esperabas?'],
    ideas: ['Preparar dos preguntas abiertas por sesión y pedir el porqué de cada respuesta', 'Comparar dos soluciones distintas en la pizarra antes de decir cuál es correcta'] },
  { id: 'retro', t: 'Evalúa el progreso de los aprendizajes para retroalimentar a los estudiantes y adecuar su enseñanza', corto: 'Retroalimentación', que: 'Monitorea los avances y las dificultades y, a partir de eso, retroalimenta o adecúa las actividades.',
    mira: ['Cuánto recorre, pregunta y revisa: al menos la cuarta parte de la sesión', 'Qué tipo de retroalimentación da y si adapta la enseñanza'],
    niveles: ['No alcanza las condiciones del nivel II.', 'Monitorea activamente, pero solo da retroalimentación elemental: dice si está bien o mal, o da la respuesta.', 'Monitorea activamente y da retroalimentación descriptiva o adapta las actividades a lo que necesitan.', 'Monitorea activamente y da retroalimentación por descubrimiento o reflexión: los guía para que encuentren la solución.'],
    preguntas: ['¿Cómo supiste quién había comprendido?', '¿Qué le dijiste a quien se equivocó? ¿Qué hizo después?'],
    ideas: ['Pasar por todos los grupos con una lista de cotejo y anotar una dificultad de cada uno', 'Responder a un error con una pregunta, no con la respuesta'] },
  { id: 'respeto', t: 'Propicia un ambiente de respeto y proximidad', corto: 'Respeto', que: 'Se comunica con respeto, transmite calidez y atiende con empatía las necesidades afectivas o físicas.',
    mira: ['Trato respetuoso y consideración por lo que piensan los estudiantes', 'Cordialidad y calidez', 'Empatía ante lo que necesitan'],
    niveles: ['No alcanza las condiciones del nivel II, o falta el respeto a un estudiante.', 'Es siempre respetuoso, aunque frío o distante. Interviene si nota faltas de respeto entre estudiantes.', 'Es siempre respetuoso, cordial y cálido, y se muestra empático. Interviene si nota faltas de respeto.', 'Además, muestra consideración hacia las perspectivas de los estudiantes.'],
    preguntas: ['¿Cómo crees que se sintió quien participó por primera vez?', '¿Qué haces cuando se burlan de una respuesta?'],
    ideas: ['Llamar a cada estudiante por su nombre y agradecer cada participación', 'Recoger la opinión de la sección sobre cómo organizar una actividad'] },
  { id: 'regula', t: 'Regula positivamente el comportamiento de los estudiantes', corto: 'Convivencia', que: 'Las normas son claras y el comportamiento se previene o redirige con mecanismos formativos.',
    mira: ['Qué usa: mecanismos formativos, de control externo o de maltrato', 'Si la sesión avanza sin interrupciones importantes'],
    niveles: ['No alcanza las condiciones del nivel II, o usa un mecanismo de maltrato.', 'Usa sobre todo mecanismos formativos con poca eficacia, o de control externo con eficacia. Nunca de maltrato.', 'Usa sobre todo mecanismos formativos, nunca de maltrato, y es eficaz.', 'Siempre usa mecanismos formativos y toda la sesión se desarrolla sin interrupciones.'],
    preguntas: ['¿Qué norma ayudó más hoy?', '¿Qué pasó justo antes de cada interrupción?'],
    ideas: ['Recordar una norma antes de cada trabajo en grupo, acordada con la sección', 'Reconocer en voz alta el comportamiento concreto que ayudó a la clase'] },
]
export const rubrica = (id: RubricaId) => RUBRICAS.find((x) => x.id === id)!
export const IDS = RUBRICAS.map((x) => x.id)
export const NIVEL: Record<NivelRubrica, { r: string; t: string }> = { 1: { r: 'I', t: 'Muy deficiente' }, 2: { r: 'II', t: 'En proceso' }, 3: { r: 'III', t: 'Suficiente' }, 4: { r: 'IV', t: 'Destacado' } }
/** Lo que se revisa de la planificación, según la ficha de Lima Metropolitana. */
export const PLANIFICACION = [
  { id: 'anual', t: 'La planificación anual parte del diagnóstico de los estudiantes' }, { id: 'unidad', t: 'La unidad o el proyecto parte de una situación significativa y desafiante' }, { id: 'secuencia', t: 'Las sesiones siguen una secuencia y atienden a la diversidad' },
  { id: 'activa', t: 'Las estrategias son activas y promueven la reflexión' }, { id: 'recursos', t: 'Usa recursos y materiales con sentido pedagógico' },
] as const
export const PROMEDIO_MINIMO = 2.6
/** Promedio simple de los cinco desempeños. */
export const promedio = (n?: Observacion['niveles']) => (n ? Math.round((IDS.reduce((t, i) => t + n[i], 0) / IDS.length) * 100) / 100 : 0)
/** Porcentaje involucrado que pide cada nivel. Con estudiantes con discapacidad en el aula baja. */
export const CORTES = { sin: [50, 75, 90], con: [40, 65, 80] } as const
export function topeInvolucra(o: Pick<Observacion, 'presentes' | 'involucrados' | 'apoyos'>): NivelRubrica {
  const p = o.presentes ? ((o.involucrados ?? 0) / o.presentes) * 100 : 0
  const [dos, tres, cuatro] = o.apoyos ? CORTES.con : CORTES.sin
  return p >= cuatro && (o.apoyos || p > cuatro) ? 4 : p >= tres && (o.apoyos || p > tres) ? 3 : p >= dos ? 2 : 1
}
/** El manual pide hechos, no conclusiones: avisa si el texto parece un juicio. */
export const pareceJuicio = (t: string) => /\bnivel\s+(I{1,3}|IV|[1-4])\b|\b(excelente|buen[oa]?s?|bien|mal[oa]?s?|pésim\w*|adecuad\w*|correct\w*|deficiente|débil|domina|no sabe|se nota que|buena disposición)\b/i.test(t)

// ---------- Momentos del año ----------
export const MOMENTOS = [{ id: 'inicio', t: 'Primera visita', desde: '03-22', hasta: '06-30' }, { id: 'proceso', t: 'Visita de seguimiento', desde: '07-01', hasta: '09-30' }, { id: 'cierre', t: 'Visita de cierre', desde: '10-01', hasta: '11-30' }] as const
export type Momento = (typeof MOMENTOS)[number]['id']
export const momentoDe = (f: string) => MOMENTOS.find((m) => f.slice(5) >= m.desde && f.slice(5) <= m.hasta) ?? (f.slice(5) < '03-22' ? MOMENTOS[0] : MOMENTOS[2])
/** Días hábiles de aviso, visitas por día de cada observador, y plazo para conversar. */
export const REGLA = { aviso: 2, porDia: 2, conversar: 2, minimo: 45, maximo: 90, charla: 45 }

// ---------- Visitas simuladas ----------
const HECHOS: Record<RubricaId, [string, string, string, string]> = {
  involucra: ['14 de 26 estudiantes conversan de otro tema mientras copia en la pizarra.', '16 de 28 responden las preguntas; 5 dibujan en el cuaderno y nadie los llama.', 'Propone un juego de compras; 23 de 27 cotizan y anotan precios.', 'Pregunta para qué usarían lo aprendido. Los 27 discuten en parejas; invita a hablar a dos que estaban callados.'],
  razona: ['Dicta la definición y pide repetirla en coro tres veces.', 'Pregunta «¿por qué creen que pasó?». Responden tres y pasa al siguiente punto.', 'Pide comparar dos soluciones y explicar cuál conviene; cuatro grupos argumentan.', 'Durante toda la clase los grupos proponen hipótesis, las prueban y explican por qué cambiaron de idea.'],
  retro: ['Permanece en su escritorio 40 minutos mientras resuelven solos.', 'Recorre las mesas y dice «está bien» o «revisa» sin explicar.', 'A un grupo le dice: «Te falta igualar los denominadores antes de sumar».', 'Ante un error pregunta: «¿Cómo llegaste a ese número?». La estudiante encuentra dónde se equivocó.'],
  respeto: ['Un estudiante se burla de otro; mira y sigue escribiendo en la pizarra.', 'Saluda, dicta la clase y responde con frases cortas. Pide silencio cuando dos se insultan.', 'Se agacha a la altura de quien pregunta y lo llama por su nombre.', 'Pide opiniones sobre cómo seguir y cambia el orden de la actividad según lo que votan.'],
  regula: ['La clase se detiene ocho veces; varios caminan por el aula sin que nadie intervenga.', 'Baja puntos dos veces para que guarden silencio. La clase continúa.', 'Antes del trabajo en grupo recuerda las normas que acordaron; hay una sola interrupción.', 'Los estudiantes se organizan solos; un encargado recuerda los turnos sin que intervenga.'],
}
const FORTALEZA: Record<RubricaId, string> = { involucra: 'Casi todos participaron y sabían para qué servía lo que hacían.', razona: 'Las preguntas hicieron que los grupos defendieran sus ideas.', retro: 'Las respuestas a los errores ayudaron a corregir.', respeto: 'El trato es cercano y los estudiantes se animan a hablar.', regula: 'Las normas están claras y la clase avanza sin pausas.' }
/** Quién visita en cada sede. En la central es dirección; en las otras, su coordinación. */
export const observadorDe = (d: Datos, sede: string) => (sede === d.config.sedes[0].id ? DIRECCION : `coord-${sede}`)
export const nombreObserva = (dni: string) => (dni.startsWith('coord-') ? 'Coordinación de la sede' : quien(dni))
const nivelSim = (dni: string, r: RubricaId, n: number): NivelRubrica => {
  const base = { involucra: 0.02, razona: -0.16, retro: -0.2, respeto: 0.16, regula: 0.04 }[r]
  const x = azar(`nv${dni}${r}`) + base + n * 0.09
  // El nivel I es raro: menos de uno de cada quince docentes
  return azar(`n1${dni}${r}`) < 0.06 - n * 0.02 ? 1 : x < 0.4 ? 2 : x < 0.9 ? 3 : 4
}
/** Sus clases de siempre en una fecha: se buscan solo en sus secciones. */
const suyas = (d: Datos, dni: string, fecha: string) => seccionesDocente(d, dni).flatMap((s) => horarioDe(d, s, fecha)).filter((c) => c.dni === dni && c.color !== 'gris' && !c.titular).sort((a, b) => a.hora - b.hora)
const enSalto = (d: Datos, f: string) => d.saltos.some(([a, b]) => f >= a && f < b)
/** Primera clase de 45 a 90 minutos del docente en una fecha. */
const observable = (c: Clase) => c.color !== 'gris' && minutos(c.fin) - minutos(c.inicio) >= REGLA.minimo && minutos(c.fin) - minutos(c.inicio) <= REGLA.maximo
function simular(d: Datos, dni: string, n: number, fecha: string, base?: Observacion): Observacion | null {
  const c = base ? { seccion: base.seccion, area: base.area, hora: base.hora, inicio: base.inicio, fin: base.fin } : suyas(d, dni, fecha).find(observable)
  if (!c) return null
  const s = seccionPor(d, c.seccion)!
  const niveles = Object.fromEntries(IDS.map((r) => [r, nivelSim(dni, r, n)])) as Record<RubricaId, NivelRubrica>
  const mejora = [...IDS].sort((a, b) => niveles[a] - niveles[b])[0]
  const buena = [...IDS].sort((a, b) => niveles[b] - niveles[a])[0]
  const total = lista(d, c.seccion).length
  const id = base?.id ?? `os${dni}${n}`
  const plazo = sumarHabiles(fecha, 20)
  const pasa = plazo < d.hoy || !!base
  return {
    id, docente: dni, observa: base?.observa ?? observadorDe(d, s.sede), seccion: c.seccion, area: c.area, fecha, hora: c.hora, inicio: c.inicio, fin: c.fin, estado: 'cerrada', avisada: base?.avisada ?? sumarDias(fecha, -4), foco: base?.foco, sesion: base?.sesion ?? 'sesion.pdf',
    notas: IDS.map((r, i) => ({ id: `${id}${r}`, hora: hora12(`${Math.floor((minutos(c.inicio) + 6 + i * 8) / 60)}:${String((minutos(c.inicio) + 6 + i * 8) % 60).padStart(2, '0')}`), texto: HECHOS[r][niveles[r] - 1], rubricas: [r] })),
    minutos: minutos(c.fin) - minutos(c.inicio), presentes: total, involucrados: Math.round(total * [0.42, 0.62, 0.84, 0.97][niveles.involucra - 1]), niveles, valorada: fecha,
    planifica: Object.fromEntries(PLANIFICACION.map((p) => [p.id, (azar(`pl${dni}${p.id}${n}`) < 0.35 ? 2 : 3) as NivelRubrica])),
    auto: base?.auto ?? { niveles: Object.fromEntries(IDS.map((r) => [r, Math.min(4, Math.max(2, niveles[r] + (azar(`au${dni}${r}${n}`) < 0.3 ? 1 : 0))) as NivelRubrica])) as Record<RubricaId, NivelRubrica>, texto: 'Me gustó la participación. Me faltó tiempo para el cierre.' },
    conversa: { fecha: sumarHabiles(fecha, 1), minutos: 45, fortaleza: FORTALEZA[buena], mejora },
    compromisos: [{ id: `${id}c`, rubrica: mejora, texto: elegir(rubrica(mejora).ideas, id), plazo, ...(pasa ? { evidencia: { texto: 'Lo apliqué en tres sesiones y guardé las fichas.', archivo: 'evidencia.pdf', fecha: plazo }, cumplido: { fecha: plazo, por: nombreObserva(base?.observa ?? observadorDe(d, s.sede)) } } : {}) }],
    firma: { fecha: sumarHabiles(fecha, 1) }, simon: d.config.gestion === 'publica' ? sumarHabiles(fecha, 2) : undefined,
  }
}
/** Días en que cada docente sin cuenta recibe sus visitas, repartidos dentro de cada momento. */
const calendario = (d: Datos, dni: string) => MOMENTOS.map((m, n) => { const l = lectivosEntre(`${d.anio}-${m.desde}`, sumarDias(`${d.anio}-${m.hasta}`, -7)); return { m: m.id, n, f: l[semilla(`cal${dni}${n}`) % Math.max(1, l.length)] } })
/** Todas las visitas del año: las que se registran a mano y las de los demás docentes. */
export const visitas = (d: Datos): Observacion[] => memo(d, 'obs', () => {
  const reales = d.observaciones
  const ya = new Set(reales.filter((o) => !o.par && o.estado !== 'suspendida').map((o) => `${o.docente}|${momentoDe(o.fecha).id}`))
  const arranque = d.anio === 2027 ? '2027-05-17' : '0'
  const sim = d.config.sedes.flatMap((s, i) => plantel(d, s.id).filter((e) => !CUENTAS_DOCENTE.includes(e.dni) && seccionesDocente(d, e.dni).length).flatMap((e) => calendario(d, e.dni).flatMap(({ m, n, f }) => {
    if (!f || f >= d.hoy || ya.has(`${e.dni}|${m}`)) return []
    // En la sede central las visitas las hace quien prueba; al saltar varios días, quedan hechas
    if (i === 0 && f >= arranque && !enSalto(d, f)) return []
    const o = simular(d, e.dni, n, f)
    return o ? [o] : []
  })))
  return [...reales, ...sim].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.hora - a.hora)
})
export const visitaPor = (d: Datos, id: string) => visitas(d).find((o) => o.id === id)
const cerradas = ['observada', 'valorada', 'conversada', 'cerrada']
/** Visitas de dirección a un docente, de la más reciente a la más antigua. */
export const historial = (d: Datos, dni: string) => (CUENTAS_DOCENTE.includes(dni) ? [...d.observaciones].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.hora - a.hora) : visitas(d)).filter((o) => o.docente === dni && !o.par && o.estado !== 'suspendida')
export const abiertas = (d: Datos) => d.observaciones.filter((o) => !['cerrada', 'suspendida'].includes(o.estado))
/** El docente ve los niveles recién cuando conversaron. */
export const veNiveles = (o: Observacion, dni: string) => o.observa === dni || dni === DIRECCION || ['conversada', 'cerrada'].includes(o.estado)

// ---------- Programar ----------
export interface Opcion { fecha: string; c: Clase; nombre: string }
/** Clases que se pueden visitar en una fecha. */
export const clasesPara = (d: Datos, dni: string, fecha: string): Opcion[] => (esLectivo(fecha) ? suyas(d, dni, fecha).filter((c) => observable(c) && !c.visita).map((c) => ({ fecha, c, nombre: seccionPor(d, c.seccion)!.nombre })) : [])
const chocan = (a: { inicio: string; fin: string }, b: { inicio: string; fin: string }) => minutos(a.inicio) < minutos(b.fin) && minutos(b.inicio) < minutos(a.fin)
export const minimaFecha = (d: Datos) => { let f = sumarHabiles(d.hoy, REGLA.aviso); while (!esLectivo(f) && diasEntre(d.hoy, f) < 60) f = sumarDias(f, 1); return f }
const delDia = (d: Datos, observa: string, fecha: string, sin = '') => d.observaciones.filter((o) => o.observa === observa && o.fecha === fecha && o.id !== sin && o.estado !== 'suspendida')
function revisarHora(d: Datos, observa: string, docente: string, fecha: string, seccion: string, hora: number, sin = ''): Clase {
  if (habilesHasta(d.hoy, fecha) < REGLA.aviso) falla(`Se avisa con ${REGLA.aviso} días hábiles: desde el ${fechaMedia(minimaFecha(d))}`)
  if (!esLectivo(fecha)) falla('Elige un día de clases')
  if (ausenciasEl(d, fecha).some((x) => x.dni === docente && !x.horas)) falla(`${quien(docente)} no estará ese día`)
  const c = clasesPara(d, docente, fecha).find((x) => x.c.seccion === seccion && x.c.hora === hora)?.c ?? falla('A esa hora no tiene una clase de 45 a 90 minutos')
  const l = delDia(d, observa, fecha, sin)
  if (l.length >= REGLA.porDia) falla(`Ese día ya hay ${REGLA.porDia} visitas`)
  const x = l.find((o) => chocan(o, c)); if (x) falla(`A esa hora ya visitas a ${quien(x.docente)}`)
  return c
}
/** Lo que conviene mirar: el último compromiso o el aspecto que quedó por mejorar. */
export const focoDe = (d: Datos, dni: string): RubricaId | undefined => historial(d, dni).find((o) => o.conversa)?.conversa?.mejora
const nueva = (d: Datos, docente: string, observa: string, fecha: string, c: Clase): Observacion => ({ id: nuevoId('ob'), docente, observa, seccion: c.seccion, area: c.area, fecha, hora: c.hora, inicio: c.inicio, fin: c.fin, estado: 'programada', avisada: d.hoy, foco: focoDe(d, docente), notas: [], compromisos: [] })
const conAviso = (d: Datos, o: Observacion): Datos => avisar({ ...d, observaciones: [o, ...d.observaciones] }, o.docente, 'Tendrás una visita en tu clase', `${fechaMedia(o.fecha)}, ${o.inicio} · ${seccionPor(d, o.seccion)!.nombre}, ${o.area}. Es para acompañarte, no para calificarte${o.foco ? `. Miraremos: ${rubrica(o.foco).corto.toLowerCase()}` : ''}`, { ruta: 'acompanamiento' })
export function programar(d: Datos, f: { docente: string; fecha: string; seccion: string; hora: number }, observa = DIRECCION): Datos {
  if (abiertas(d).some((o) => o.docente === f.docente && !o.par)) falla(`${quien(f.docente)} ya tiene una visita en curso`)
  return conAviso(d, nueva(d, f.docente, observa, f.fecha, revisarHora(d, observa, f.docente, f.fecha, f.seccion, f.hora)))
}
const poner = (d: Datos, id: string, x: Partial<Observacion>): Datos => ({ ...d, observaciones: d.observaciones.map((o) => (o.id === id ? { ...o, ...x } : o)) })
const obs = (d: Datos, id: string) => d.observaciones.find((o) => o.id === id)!
export function reprogramar(d: Datos, id: string, f: { fecha: string; seccion: string; hora: number }): Datos {
  const o = obs(d, id)
  if (o.estado !== 'programada') falla('La visita ya empezó')
  const c = revisarHora(d, o.observa, o.docente, f.fecha, f.seccion, f.hora, id)
  return avisar(poner(d, id, { ...f, area: c.area, inicio: c.inicio, fin: c.fin, avisada: d.hoy }), o.par ? o.docente : o.docente, 'Cambió la fecha de tu visita', `Ahora es el ${fechaMedia(f.fecha)}, ${c.inicio}`, { ruta: 'acompanamiento' })
}
export function suspender(d: Datos, id: string, motivo: string): Datos {
  if (motivo.trim().length < 5) falla('Escribe el motivo')
  const o = obs(d, id)
  if (o.estado !== 'programada') falla('La visita ya empezó')
  return avisar(poner(d, id, { estado: 'suspendida', motivo: motivo.trim() }), o.docente, 'Se suspendió la visita', motivo.trim(), { ruta: 'acompanamiento' })
}
/** Docentes de una sede sin visita en el momento actual. Primero, quien nunca tuvo una y quien es nuevo. */
export const porVisitar = (d: Datos, sede: string): Empleado[] => memo(d, `pvi${sede}`, () => {
  const m = momentoDe(d.hoy).id
  const con = new Set(visitas(d).filter((o) => !o.par && o.estado !== 'suspendida' && momentoDe(o.fecha).id === m).map((o) => o.docente))
  const suplentes = d.suplencias.filter((s) => s.desde <= d.hoy && d.hoy <= s.hasta).map((s) => empleado(s.dni)!).filter((e) => seccionesDocente(d, e.dni).some((s) => s.sede === sede))
  const l = [...suplentes, ...plantel(d, sede).filter((e) => seccionesDocente(d, e.dni).length)]
  return l.filter((e) => !con.has(e.dni)).sort((a, b) => historial(d, a.dni).length - historial(d, b.dni).length || Number(suplentes.includes(b)) - Number(suplentes.includes(a)) || a.apellidos.localeCompare(b.apellidos, 'es'))
})
/** Arma las visitas de los próximos cinco días de clases, sin pasar el máximo por día. */
export function proponerSemana(d: Datos, sede: string): [Datos, number] {
  const dias: string[] = []
  for (let f = minimaFecha(d); dias.length < 5 && diasEntre(d.hoy, f) < 40; f = sumarDias(f, 1)) if (esLectivo(f)) dias.push(f)
  const faltan = porVisitar(d, sede).filter((e) => !abiertas(d).some((o) => o.docente === e.dni && !o.par))
  // Se elige todo sobre los mismos datos y se guarda al final: así no se recalcula el colegio en cada visita
  const elegidas: Observacion[] = []
  for (const f of dias) for (const e of [...faltan]) {
    const l = [...delDia(d, DIRECCION, f), ...elegidas.filter((o) => o.fecha === f)]
    if (l.length >= REGLA.porDia) break
    if (ausenciasEl(d, f).some((x) => x.dni === e.dni && !x.horas)) continue
    const o = clasesPara(d, e.dni, f).find((x) => !l.some((y) => chocan(y, x.c)))
    if (!o) continue
    elegidas.push(nueva(d, e.dni, DIRECCION, f, o.c))
    faltan.splice(faltan.indexOf(e), 1)
  }
  return [elegidas.reduce(conAviso, d), elegidas.length]
}
export function subirSesion(d: Datos, id: string, archivo: string): Datos {
  if (!archivo) falla('Adjunta tu sesión')
  const o = obs(d, id)
  return avisar(poner(d, id, { sesion: archivo }), o.observa, `${quien(o.docente)} envió su sesión`, archivo, { ruta: 'acompanamiento' })
}

// ---------- Observar ----------
/** El docente tiene licencia o permiso a esa hora. */
export const noEsta = (d: Datos, o: Observacion) => ausenciasEl(d, o.fecha).some((x) => x.dni === o.docente && (!x.horas || (o.hora <= x.horas[1] && o.hora >= x.horas[0])))
export function anotar(d: Datos, id: string, texto: string, rubricas: RubricaId[]): Datos {
  const o = obs(d, id)
  if (!['programada', 'en curso'].includes(o.estado)) falla('La observación ya terminó')
  if (o.fecha !== d.hoy) falla(o.fecha > d.hoy ? `La visita es el ${fechaMedia(o.fecha)}` : 'Ese día ya pasó: reprograma la visita')
  if (noEsta(d, o)) falla(`${quien(o.docente)} no está hoy: reprograma la visita`)
  if (texto.trim().length < 10) falla('Describe lo que viste o escuchaste')
  if (!o.par && !rubricas.length) falla('Marca para qué rúbrica sirve')
  // Cada nota avanza unos minutos dentro de la clase
  const m = Math.min(minutos(o.fin), minutos(o.inicio) + 4 + o.notas.length * 7)
  const n: Nota = { id: nuevoId('nt'), hora: hora12(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`), texto: texto.trim(), rubricas }
  return poner(d, id, { estado: 'en curso', notas: [...o.notas, n] })
}
export const quitarNota = (d: Datos, id: string, nota: string): Datos => { const o = obs(d, id); if (o.estado !== 'en curso') falla('La observación ya terminó'); return poner(d, id, { notas: o.notas.filter((n) => n.id !== nota) }) }
export const sinEvidencia = (o: Observacion) => IDS.filter((r) => !o.notas.some((n) => n.rubricas.includes(r)))
export function terminar(d: Datos, id: string, f: { minutos: number; presentes: number; involucrados: number; apoyos: boolean; marca?: Observacion['marca'] }): Datos {
  const o = obs(d, id)
  if (o.estado !== 'en curso') falla('Primero anota lo que observas')
  const faltan = sinEvidencia(o)
  if (faltan.length) falla(`Falta una evidencia de ${enumerar(faltan.map((r) => rubrica(r).corto.toLowerCase()))}`)
  if (f.minutos < REGLA.minimo || f.minutos > REGLA.maximo) falla(`Se observa entre ${REGLA.minimo} y ${REGLA.maximo} minutos`)
  if (f.presentes < 1 || f.involucrados < 0 || f.involucrados > f.presentes) falla('Revisa cuántos estudiantes hay y cuántos participan')
  if (f.marca && f.marca.texto.trim().length < 15) falla('Describe el hecho con detalle')
  const r = avisar(poner(d, id, { ...f, estado: 'observada' }), o.docente, 'Gracias por abrir tu clase', 'Antes de conversar, mira tu clase con las mismas rúbricas', { ruta: 'acompanamiento' })
  return f.marca ? avisar(r, DIRECCION, 'Posible maltrato en una clase', `${quien(o.docente)}, ${seccionPor(d, o.seccion)!.nombre}. Regístralo en Convivencia hoy mismo`, { ruta: 'convivencia' }) : r
}

// ---------- Valorar ----------
/** Nivel más alto que permiten las reglas del manual en cada rúbrica. */
export const topeNivel = (o: Observacion, r: RubricaId): NivelRubrica => (o.marca?.rubrica === r ? 1 : r === 'involucra' ? topeInvolucra(o) : 4)
export function valorar(d: Datos, id: string, niveles: Partial<Record<RubricaId, NivelRubrica>>, planifica: Record<string, NivelRubrica>): Datos {
  const o = obs(d, id)
  if (o.estado !== 'observada') falla(o.estado === 'valorada' ? 'Ya la valoraste' : 'Primero termina la observación')
  const falta = IDS.filter((r) => !niveles[r])
  if (falta.length) falla(`Falta valorar: ${enumerar(falta.map((r) => rubrica(r).corto.toLowerCase()))}`)
  for (const r of IDS) if (niveles[r]! > topeNivel(o, r)) falla(r === 'involucra' ? `Con ${o.involucrados} de ${o.presentes} estudiantes involucrados llega como máximo al nivel ${NIVEL[topeNivel(o, r)].r}` : `Con ese hecho, ${rubrica(r).corto.toLowerCase()} queda en el nivel I`)
  return poner(d, id, { niveles: niveles as Record<RubricaId, NivelRubrica>, planifica, valorada: d.hoy, estado: 'valorada' })
}
/** El docente mira su propia clase antes de conocer la valoración. */
export function autoevaluar(d: Datos, id: string, niveles: Partial<Record<RubricaId, NivelRubrica>>, texto: string): Datos {
  const o = obs(d, id)
  if (!['observada', 'valorada'].includes(o.estado)) falla('Se hace después de la visita y antes de conversar')
  if (IDS.some((r) => !niveles[r])) falla('Completa las cinco rúbricas')
  if (texto.trim().length < 10) falla('Cuenta qué salió bien y qué cambiarías')
  return avisar(poner(d, id, { auto: { niveles: niveles as Record<RubricaId, NivelRubrica>, texto: texto.trim() } }), o.observa, `${quien(o.docente)} ya miró su clase`, 'Pueden conversar', { ruta: 'acompanamiento' })
}
export const limiteConversar = (o: Observacion) => sumarHabiles(o.fecha, REGLA.conversar)

// ---------- Conversar y acordar ----------
export interface FormConversa { minutos: number; fortaleza: string; mejora: RubricaId; compromisos: { rubrica: RubricaId; texto: string; plazo: string }[] }
export function conversar(d: Datos, id: string, f: FormConversa): Datos {
  const o = obs(d, id)
  if (o.estado !== 'valorada') falla('Primero valora la clase')
  if (f.minutos < REGLA.charla) falla(`La conversación dura al menos ${REGLA.charla} minutos`)
  if (f.fortaleza.trim().length < 10) falla('Empieza por una fortaleza, con un hecho de la clase')
  if (!f.compromisos.length) falla('Acuerden al menos un compromiso')
  if (f.compromisos.length > 3) falla('Hasta tres compromisos: mejor pocos y que se cumplan')
  for (const c of f.compromisos) {
    if (c.texto.trim().length < 10) falla('Escribe qué hará, para que se pueda comprobar')
    if (!esLectivo(c.plazo) || c.plazo <= d.hoy) falla('El plazo debe ser un día de clases')
    if (diasEntre(d.hoy, c.plazo) > 60) falla('Pongan un plazo de hasta dos meses')
  }
  const simula = !CUENTAS_DOCENTE.includes(o.docente)
  const r = poner(d, id, { conversa: { fecha: d.hoy, minutos: f.minutos, fortaleza: f.fortaleza.trim(), mejora: f.mejora }, compromisos: f.compromisos.map((c) => ({ ...c, texto: c.texto.trim(), id: nuevoId('cp') })), estado: simula ? 'cerrada' : 'conversada', ...(simula ? { firma: { fecha: d.hoy } } : {}) })
  return simula ? r : avisar(r, o.docente, 'Revisa lo que acordaron', enumerar(f.compromisos.map((c) => c.texto.trim().charAt(0).toLowerCase() + c.texto.trim().slice(1))), { ruta: 'acompanamiento' })
}
/** El docente da su conformidad y puede dejar un comentario. */
export function firmar(d: Datos, id: string, comentario: string): Datos {
  const o = obs(d, id)
  if (o.estado !== 'conversada') falla('Todavía no conversan')
  return avisar(poner(d, id, { firma: { fecha: d.hoy, comentario: comentario.trim() || undefined }, estado: 'cerrada' }), o.observa, `${quien(o.docente)} dio su conformidad`, comentario.trim() || 'Sin comentarios', { ruta: 'acompanamiento' })
}
export const registrarSimon = (d: Datos, id: string): Datos => poner(d, id, { simon: d.hoy })

// ---------- Compromisos ----------
export type EstadoComp = 'pendiente' | 'vencido' | 'por verificar' | 'cumplido'
export const estadoComp = (d: Datos, o: Observacion, c: Compromiso): EstadoComp => {
  if (c.cumplido) return 'cumplido'
  // Los docentes sin cuenta entregan su evidencia en el plazo
  if (c.evidencia || (!CUENTAS_DOCENTE.includes(o.docente) && c.plazo <= d.hoy)) return 'por verificar'
  return c.plazo < d.hoy ? 'vencido' : 'pendiente'
}
export const evidenciaDe = (d: Datos, o: Observacion, c: Compromiso) => c.evidencia ?? (estadoComp(d, o, c) === 'por verificar' ? { texto: 'Lo apliqué en tres sesiones y guardé las fichas.', archivo: 'evidencia.pdf', fecha: c.plazo } : undefined)
const ponerComp = (d: Datos, id: string, comp: string, x: Partial<Compromiso>): Datos => poner(d, id, { compromisos: obs(d, id).compromisos.map((c) => (c.id === comp ? { ...c, ...x } : c)) })
export function evidenciar(d: Datos, id: string, comp: string, texto: string, archivo: string): Datos {
  if (texto.trim().length < 10) falla('Cuenta qué hiciste y qué cambió')
  const o = obs(d, id)
  return avisar(ponerComp(d, id, comp, { evidencia: { texto: texto.trim(), archivo: archivo || undefined, fecha: d.hoy }, falta: undefined }), o.observa, `${quien(o.docente)} cumplió un compromiso`, texto.trim(), { ruta: 'acompanamiento' })
}
export function verificar(d: Datos, id: string, comp: string, ok: boolean, texto: string, por: string): Datos {
  const o = obs(d, id)
  if (!ok && texto.trim().length < 5) falla('Escribe qué falta')
  const c = o.compromisos.find((x) => x.id === comp)!
  return avisar(ponerComp(d, id, comp, ok ? { evidencia: evidenciaDe(d, o, c), cumplido: { fecha: d.hoy, por } } : { evidencia: undefined, falta: texto.trim(), plazo: sumarHabiles(d.hoy, 10) }), o.docente, ok ? 'Compromiso cumplido' : 'Falta algo en tu compromiso', ok ? c.texto : texto.trim(), { ruta: 'acompanamiento' })
}
export const porVerificar = (d: Datos) => d.observaciones.flatMap((o) => o.compromisos.filter((c) => estadoComp(d, o, c) === 'por verificar').map((c) => ({ o, c })))
export const misCompromisos = (d: Datos, dni: string) => historial(d, dni).filter((o) => o.estado === 'cerrada' || o.estado === 'conversada').flatMap((o) => o.compromisos.map((c) => ({ o, c, e: estadoComp(d, o, c) })))

// ---------- Entre colegas ----------
/** Clases de colegas que muestran bien un aspecto y a las que el docente puede ir. No se dice el nivel de nadie. */
export function colegasPara(d: Datos, dni: string, r: RubricaId): (Opcion & { e: Empleado })[] {
  const sede = seccionesDocente(d, dni)[0]?.sede
  if (!sede) return []
  const nivel = GRADO[seccionesDocente(d, dni)[0].grado].nivel
  const buenos = plantel(d, sede).filter((e) => e.dni !== dni && (historial(d, e.dni).find((o) => o.niveles)?.niveles?.[r] ?? 0) >= 3)
  const salen: (Opcion & { e: Empleado })[] = []
  for (let f = minimaFecha(d); salen.length < 6 && diasEntre(d.hoy, f) < 21; f = sumarDias(f, 1)) {
    if (!esLectivo(f)) continue
    const mias = clasesDocente(d, dni, f)
    if (ausenciasEl(d, f).some((x) => x.dni === dni)) continue
    for (const e of buenos) {
      if (salen.some((x) => x.e.dni === e.dni)) continue
      const o = clasesPara(d, e.dni, f).find((x) => !mias.some((m) => chocan(m, x.c)))
      if (o) salen.push({ ...o, e })
    }
  }
  return salen.sort((a, b) => Number(GRADO[seccionPor(d, b.c.seccion)!.grado].nivel === nivel) - Number(GRADO[seccionPor(d, a.c.seccion)!.grado].nivel === nivel)).slice(0, 6)
}
export function visitarColega(d: Datos, dni: string, docente: string, o: Opcion, foco: RubricaId): Datos {
  if (abiertas(d).some((x) => x.par && x.observa === dni)) falla('Ya tienes una visita a un colega pendiente')
  if (clasesDocente(d, dni, o.fecha).some((c) => chocan(c, o.c))) falla('A esa hora tienes clase')
  const c = revisarHora(d, dni, docente, o.fecha, o.c.seccion, o.c.hora)
  const x: Observacion = { id: nuevoId('ob'), par: true, docente, observa: dni, seccion: c.seccion, area: c.area, fecha: o.fecha, hora: c.hora, inicio: c.inicio, fin: c.fin, estado: 'programada', avisada: d.hoy, foco, notas: [], compromisos: [] }
  return avisar(avisar({ ...d, observaciones: [x, ...d.observaciones] }, docente, `${quien(dni)} quiere aprender de tu clase`, `${fechaMedia(o.fecha)}, ${c.inicio} · ${o.nombre}`, { ruta: 'acompanamiento' }), DIRECCION, 'Visita entre colegas', `${quien(dni)} irá a la clase de ${quien(docente)}`, { ruta: 'acompanamiento' })
}
export function cerrarPar(d: Datos, id: string, aprendi: string): Datos {
  const o = obs(d, id)
  if (!o.notas.length) falla('Anota al menos algo que viste')
  if (aprendi.trim().length < 10) falla('Escribe qué probarás en tu clase')
  return avisar(poner(d, id, { estado: 'cerrada', aprendi: aprendi.trim() }), o.docente, `${quien(o.observa)} te agradece la visita`, `Probará esto: ${aprendi.trim()}`, { ruta: 'acompanamiento' })
}
export const deColegas = (d: Datos, dni: string) => d.observaciones.filter((o) => o.par && (o.observa === dni || o.docente === dni) && o.estado !== 'suspendida')

// ---------- Trabajo colegiado ----------
export function crearColegiado(d: Datos, f: { tema: RubricaId; que: string; fecha: string; hora: string; sede: string }): Datos {
  if (f.que.trim().length < 10) falla('Escribe qué harán')
  if (!esLectivo(f.fecha) || habilesHasta(d.hoy, f.fecha) < REGLA.aviso) falla(`Elige un día de clases desde el ${fechaMedia(minimaFecha(d))}`)
  const asisten = plantel(d, f.sede).filter((e) => seccionesDocente(d, e.dni).length).map((e) => e.dni)
  const c: Colegiado = { ...f, que: f.que.trim(), id: nuevoId('cl'), asisten }
  return asisten.reduce((r, dni) => (CUENTAS_DOCENTE.includes(dni) ? avisar(r, dni, `Reunión colegiada: ${rubrica(f.tema).corto.toLowerCase()}`, `${fechaMedia(f.fecha)}, ${f.hora}. ${f.que.trim()}`, { ruta: 'acompanamiento' }) : r), { ...d, colegiados: [c, ...d.colegiados] })
}
export function cerrarColegiado(d: Datos, id: string, acuerdos: string): Datos {
  const c = d.colegiados.find((x) => x.id === id)!
  if (c.fecha > d.hoy) falla(`La reunión es el ${fechaMedia(c.fecha)}`)
  if (acuerdos.trim().length < 10) falla('Escribe qué acordaron')
  const vinieron = c.asisten.filter((x) => !ausenciasEl(d, c.fecha).some((a) => a.dni === x))
  return { ...d, colegiados: d.colegiados.map((x) => (x.id === id ? { ...x, vinieron, acuerdos: acuerdos.trim() } : x)) }
}

// ---------- Mirada del colegio ----------
export interface Mirada { docentes: number; visitados: number; valorados: number; reparto: Record<RubricaId, [number, number, number, number]>; bien: Record<RubricaId, number>; tema: RubricaId; cambio: { n: number; antes: number; ahora: number } | null; cumplidos: number; compromisos: number }
/** Última valoración de cada docente. Con menos de cinco no se muestra, para no señalar a nadie. */
export const MINIMO = 5
export const mirada = (d: Datos, sede = 'todas'): Mirada => memo(d, `mir${sede}`, () => {
  const l = d.config.sedes.filter((s) => sede === 'todas' || s.id === sede).flatMap((s) => plantel(d, s.id)).filter((e) => seccionesDocente(d, e.dni).length)
  const m = momentoDe(d.hoy).id
  const reparto = Object.fromEntries(IDS.map((r) => [r, [0, 0, 0, 0]])) as Mirada['reparto']
  let [visitados, valorados, n, antes, ahora, cumplidos, compromisos] = [0, 0, 0, 0, 0, 0, 0]
  const por = new Map<string, Observacion[]>()
  for (const o of visitas(d)) if (!o.par && o.estado !== 'suspendida') por.set(o.docente, [...(por.get(o.docente) ?? []), o])
  for (const e of l) {
    const h = por.get(e.dni) ?? []
    if (h.some((o) => cerradas.includes(o.estado) && momentoDe(o.fecha).id === m)) visitados++
    const v = h.filter((o) => o.niveles)
    if (v.length) { valorados++; for (const r of IDS) reparto[r][v[0].niveles![r] - 1]++ }
    if (v.length > 1) { n++; antes += promedio(v.at(-1)!.niveles); ahora += promedio(v[0].niveles) }
    for (const o of h) for (const c of o.compromisos) { compromisos++; if (c.cumplido) cumplidos++ }
  }
  const bien = Object.fromEntries(IDS.map((r) => [r, valorados ? Math.round(((reparto[r][2] + reparto[r][3]) / valorados) * 100) : 0])) as Mirada['bien']
  return { docentes: l.length, visitados, valorados, reparto, bien, tema: [...IDS].sort((a, b) => bien[a] - bien[b])[0], cambio: n >= MINIMO ? { n, antes: Math.round((antes / n) * 100) / 100, ahora: Math.round((ahora / n) * 100) / 100 } : null, cumplidos, compromisos }
})

// ---------- Pendientes ----------
export type Tarea = { o: Observacion; que: 'reprogramar' | 'observar' | 'valorar' | 'conversar' | 'simon'; t: string; urge: boolean }
/** Lo que sigue para quien acompaña, en orden de urgencia. */
export const tareas = (d: Datos): Tarea[] => d.observaciones.filter((o) => !o.par).flatMap((o): Tarea[] => {
  if (['programada', 'en curso'].includes(o.estado)) {
    if (o.fecha < d.hoy) return [{ o, que: 'reprogramar', t: 'No se hizo: reprográmala', urge: true }]
    if (noEsta(d, o)) return [{ o, que: 'reprogramar', t: 'No estará ese día: reprográmala', urge: true }]
    return o.fecha === d.hoy ? [{ o, que: 'observar', t: `Hoy, ${o.inicio}`, urge: true }] : []
  }
  if (o.estado === 'observada') return [{ o, que: 'valorar', t: 'Valora con tus notas, de preferencia hoy', urge: true }]
  if (o.estado === 'valorada') return [{ o, que: 'conversar', t: `Conversen hasta el ${fechaMedia(limiteConversar(o))}`, urge: limiteConversar(o) <= d.hoy }]
  if (o.estado === 'cerrada' && d.config.gestion === 'publica' && !o.simon) return [{ o, que: 'simon', t: 'Regístrala en SIMON', urge: false }]
  return []
})
export const programadas = (d: Datos) => d.observaciones.filter((o) => !o.par && o.estado === 'programada' && o.fecha > d.hoy && !noEsta(d, o)).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora - b.hora)
/** Al saltar varios días, las visitas que quedaron en medio se hicieron. */
export function saltarAcompana(d: Datos, hasta: string): Datos {
  const j = { ...d, hoy: hasta }
  return {
    ...d,
    observaciones: d.observaciones.map((o) => {
      if (o.par) return o.estado !== 'cerrada' && o.estado !== 'suspendida' && o.fecha < hasta ? { ...o, estado: 'cerrada' as const, notas: o.notas.length ? o.notas : [{ id: `${o.id}n`, hora: hora12(o.inicio), texto: HECHOS[o.foco ?? 'retro'][2], rubricas: [] }], aprendi: o.aprendi ?? elegir(rubrica(o.foco ?? 'retro').ideas, o.id) } : o
      if (['cerrada', 'suspendida'].includes(o.estado)) return { ...o, compromisos: o.compromisos.map((c) => (!c.cumplido && c.plazo < hasta ? { ...c, evidencia: c.evidencia ?? { texto: 'Lo apliqué en tres sesiones y guardé las fichas.', archivo: 'evidencia.pdf', fecha: c.plazo }, cumplido: { fecha: c.plazo, por: 'Patricia Salazar' } } : c)) }
      if (o.fecha >= hasta || limiteConversar(o) >= hasta) return o
      const s = simular(j, o.docente, historial(d, o.docente).length - 1, o.fecha, o)
      if (!s) return o
      // Se conserva lo que ya se registró a mano
      return { ...s, ...Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && !['estado', 'compromisos'].includes(k) && !(k === 'notas' && !o.notas.length))), estado: 'cerrada' as const, compromisos: o.compromisos.length ? o.compromisos : s.compromisos } as Observacion
    }),
    colegiados: d.colegiados.map((c) => (!c.acuerdos && c.fecha < hasta ? { ...c, vinieron: c.asisten, acuerdos: elegir(rubrica(c.tema).ideas, c.id) } : c)),
  }
}
