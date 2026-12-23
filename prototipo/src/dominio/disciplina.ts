// Convivencia: Libro de Incidencias, medidas disciplinarias y protocolos de violencia escolar.
import { diasEntre, enumerar, esLectivo, fechaMedia, habilesHasta, siguienteLectivo, sumarHabiles } from './base.ts'
import { NOTA_MINIMA, alumnoPor, conductaAnual, dondeEstudia, gradoDe, marcaDe, nombreCorto, periodoActual, periodos, seccionPor } from './reglas.ts'
import { DIRECCION, avisar, cod, falla, nuevoId, salir } from './acciones.ts'
import { MEDIDAS, RESERVADOS, SIN_PLAZO, faltaPor, protocoloPor, type TareaProtocolo } from './faltas.ts'
import { lectivosEntre } from './base.ts'
import type { Alumno, Datos, Gravedad, Incidencia, Medida, Papel, Rol, TipoMedida } from './tipos.ts'

const cambiar = (d: Datos, id: string, f: (i: Incidencia) => Incidencia): Datos => ({ ...d, incidencias: d.incidencias.map((x) => (x.id === id ? f(x) : x)) })
export const casoPor = (d: Datos, id: string) => d.incidencias.find((x) => x.id === id)
export const gravedadDe = (i: Incidencia): Gravedad | undefined => (i.duda ? undefined : faltaPor(i.falta)?.g)
export const conPapel = (i: Incidencia, p: Papel) => i.alumnos.filter((a) => i.papeles[a] === p)
export const reservado = (i: Incidencia) => !!i.protocolo && RESERVADOS.includes(i.protocolo)
export const tituloCaso = (i: Incidencia) => (i.tipo === 'reporte' ? 'Reporte por revisar' : i.falta ? faltaPor(i.falta)!.t : i.protocolo ? protocoloPor(i.protocolo)!.corto : { conducta: 'Conducta', violencia: 'Violencia', accidente: 'Accidente', otro: 'Otro' }[i.tipo])
const edad = (a: Alumno, hoy: string) => Math.floor(diasEntre(a.nacimiento, hoy) / 365.25)

// ---------- Historial ----------
/** Faltas de un alumno en el año o en un tramo de fechas. */
export const faltasDe = (d: Datos, alumno: string, desde = `${d.anio}-01-01`, hasta = `${d.anio}-12-31`) =>
  d.incidencias.filter((i) => i.papeles[alumno] === 'responsable' && gravedadDe(i) && i.fecha >= desde && i.fecha <= hasta && !i.decisiones.some((m) => m.alumno === alumno && m.reconsidera?.resultado === 'revoca'))
const deGravedad = (l: Incidencia[], g: Gravedad) => l.filter((i) => gravedadDe(i) === g)
export const suspensionesDe = (d: Datos, alumno: string) => d.incidencias.flatMap((i) => i.decisiones.filter((m) => m.alumno === alumno && m.tipo === 'suspension'))
/** Tardanzas sin justificar en un periodo. */
export const tardanzasDe = (d: Datos, a: Alumno, per: number) => { const p = periodos(d)[per]; return lectivosEntre(p.desde, p.hasta < d.hoy ? p.hasta : d.hoy).filter((f) => { const m = marcaDe(d, a, f); return m?.e === 'tardanza' && !m.j }).length }
export function historial(d: Datos, alumno: string, per = periodoActual(d)) {
  const p = periodos(d)[per]
  const anio = faltasDe(d, alumno)
  const bim = faltasDe(d, alumno, p.desde, p.hasta)
  const n = (l: Incidencia[]) => ({ leves: deGravedad(l, 'leve').length, graves: deGravedad(l, 'grave').length, muyGraves: deGravedad(l, 'muy grave').length })
  return { anio: n(anio), periodo: n(bim), suspensiones: suspensionesDe(d, alumno).length, meritos: d.meritos.filter((m) => m.alumno === alumno).length }
}
const cuantas = (n: number, uno: string, varios: string) => (n ? `${n} ${n === 1 ? uno : varios}` : '')
/** "2 faltas leves, 1 grave y 1 suspensión", o "Sin faltas". */
export function textoHistorial(h: ReturnType<typeof historial>): string {
  const l = [cuantas(h.anio.leves, 'falta leve', 'faltas leves'), cuantas(h.anio.graves, 'falta grave', 'faltas graves'), cuantas(h.anio.muyGraves, 'falta muy grave', 'faltas muy graves'), cuantas(h.suspensiones, 'suspensión', 'suspensiones')].filter(Boolean)
  return l.length ? enumerar(l) : 'Sin faltas'
}
/** Faltas graves que nacen de repetir faltas leves o tardanzas y todavía no se registran. En inicial llegar tarde no depende del niño: se conversa con la familia. */
export function porReiteracion(d: Datos, alumnos: Alumno[]): { a: Alumno; falta: 'gb' | 'gd'; motivo: string }[] {
  const per = periodoActual(d)
  const p = periodos(d)[per]
  const r: { a: Alumno; falta: 'gb' | 'gd'; motivo: string }[] = []
  for (const a of alumnos) {
    if (gradoDe(d, a).nivel === 'inicial') continue
    const t = tardanzasDe(d, a, per)
    if (t > 3 && !faltasDe(d, a.id, p.desde, p.hasta).some((i) => i.falta === 'gd')) r.push({ a, falta: 'gd', motivo: `${t} tardanzas sin justificar en el ${p.n} ${d.config.periodo}` })
    const anio = faltasDe(d, a.id)
    const leves = deGravedad(anio, 'leve')
    const ultima = anio.filter((i) => i.falta === 'gb').map((i) => i.fecha).sort().at(-1) ?? ''
    const nuevas = leves.filter((i) => i.fecha > ultima)
    if (nuevas.length >= 3) r.push({ a, falta: 'gb', motivo: `${nuevas.length} faltas leves en el año` })
  }
  return r
}
/** Causas previstas para la matrícula condicional que ya se cumplen. */
export function causasCondicional(d: Datos, a: Alumno): string[] {
  const h = historial(d, a.id)
  const c = conductaAnual(d, a)
  return [h.suspensiones >= 2 && `${h.suspensiones} suspensiones en el año`, h.anio.leves >= 3 && `${h.anio.leves} faltas leves reiteradas`, c !== null && c < NOTA_MINIMA && `Conducta anual desaprobada: ${c}`].filter((x): x is string => !!x)
}

// ---------- Registro ----------
export interface FormCaso {
  tipo: Incidencia['tipo']; falta?: string; duda?: boolean; protocolo?: number; alumnos: string[]; papeles: Record<string, Papel>
  fecha: string; hora: string; lugar: string; descripcion: string; medidas: string; registra: string; reporte?: string
}
/** Protocolo que corresponde a una falta, según quiénes participan y su edad. */
export function protocoloDe(d: Datos, falta: string | undefined, f: Pick<FormCaso, 'alumnos' | 'papeles'>): { n?: number; nota?: string } {
  const n = faltaPor(falta)?.protocolo
  if (!n) return {}
  const al = f.alumnos.map((x) => alumnoPor(d, x)!).filter(Boolean)
  const de = (p: Papel) => al.filter((a) => f.papeles[a.id] === p)
  if (n === 3 && !de('afectado').length) return { nota: 'El protocolo se activa si el arma se usó para amenazar o agredir. Igual se avisa a la Policía y a la familia.' }
  const pares = [...de('responsable'), ...de('afectado')]
  if (n === 1 && pares.length && pares.every((a) => gradoDe(d, a).nivel === 'inicial')) return { nota: 'Entre niños de inicial no se aplica el protocolo: se acompaña desde tutoría.' }
  if (n === 2 && de('responsable').some((a) => edad(a, d.hoy) < 9)) return { n: 1, nota: 'En menores de 9 años no se habla de acoso: se atiende como violencia entre estudiantes.' }
  return { n }
}
export function registrarCaso(d: Datos, f: FormCaso): [Datos, string] {
  const resp = f.alumnos.filter((a) => f.papeles[a] === 'responsable')
  const afec = f.alumnos.filter((a) => f.papeles[a] === 'afectado')
  if (!f.alumnos.length) falla('Elige al menos un estudiante')
  if (f.tipo === 'conducta' && !f.falta) falla('Elige la falta')
  if (f.tipo === 'conducta' && !resp.length) falla('Indica quién cometió la falta')
  if (faltaPor(f.falta)?.protocolo && f.falta !== 'mn' && !afec.length) falla('Indica quién fue afectado')
  if (f.tipo === 'violencia' && !afec.length) falla('Indica quién fue afectado')
  if (f.fecha > d.hoy) falla('La fecha no puede ser futura')
  if (!f.lugar.trim()) falla('Indica dónde ocurrió')
  if (f.descripcion.trim().length < 15) falla('Describe los hechos con más detalle')
  const pr = f.tipo === 'violencia' ? f.protocolo : f.tipo === 'conducta' && !f.duda ? protocoloDe(d, f.falta, f).n : undefined
  const g = f.duda ? undefined : faltaPor(f.falta)?.g
  const previo = f.reporte ? casoPor(d, f.reporte) : undefined
  const i: Incidencia = {
    id: previo?.id ?? nuevoId('i'), codigo: previo?.codigo ?? cod('LRI', d.anio, d.corr.inc), fecha: f.fecha, hora: f.hora, lugar: f.lugar.trim(), tipo: f.tipo, falta: f.falta, protocolo: pr,
    ...(f.duda ? { duda: sumarHabiles(d.hoy, 3) } : {}), alumnos: f.alumnos, papeles: f.papeles, seccion: (alumnoPor(d, resp[0] ?? f.alumnos[0]))!.seccion,
    descripcion: f.descripcion.trim(), medidas: f.medidas.trim(), registra: f.registra, familia: true, reporta: previo?.reporta, estado: 'abierta', versiones: [], decisiones: [], tareas: {},
    seguimiento: previo ? [{ fecha: d.hoy, quien: f.registra, texto: 'Reporte revisado y clasificado' }] : [],
  }
  let r: Datos = { ...d, incidencias: previo ? d.incidencias.map((x) => (x.id === previo.id ? i : x)) : [i, ...d.incidencias], corr: previo ? d.corr : { ...d.corr, inc: d.corr.inc + 1 } }
  // En violencia sexual o familiar el aviso lo hace dirección en persona, a un familiar no involucrado
  if (!reservado(i)) for (const id of [...resp, ...afec, ...(f.tipo === 'accidente' || f.tipo === 'otro' ? f.alumnos : [])].filter((x, k, l) => l.indexOf(x) === k)) {
    const a = alumnoPor(d, id)!
    r = avisar(r, a.apoderado, f.tipo === 'accidente' ? `${a.nombres} tuvo un accidente` : `Registramos un hecho con ${a.nombres}`, f.tipo === 'accidente' ? i.descripcion : g === 'leve' ? `Falta leve: ${faltaPor(f.falta)!.t.toLowerCase()}. Puedes ver el registro y dar su versión.` : 'Dirección se comunicará contigo. Puedes ver el registro y dar su versión.', { ruta: 'convivencia', alumno: id })
  }
  if (g !== 'leve' && f.tipo !== 'accidente') r = avisar(r, DIRECCION, pr ? `Activar protocolo: ${protocoloPor(pr)!.corto.toLowerCase()}` : f.duda ? 'Falta por clasificar en 3 días hábiles' : g ? `Falta ${g} por atender` : 'Nuevo registro de convivencia', `${i.codigo} · ${seccionPor(d, i.seccion)?.nombre ?? ''}`, { ruta: 'convivencia' })
  return [r, i.codigo]
}
/** Un estudiante o su familia cuenta un hecho. Su identidad queda reservada para dirección. */
export function reportar(d: Datos, f: { alumno: string; dni: string; de: 'Familia' | 'Estudiante'; papel: Papel; lugar: string; texto: string }): [Datos, string] {
  if (f.texto.trim().length < 15) falla('Cuéntanos qué pasó con un poco más de detalle')
  const a = alumnoPor(d, f.alumno)!
  const i: Incidencia = {
    id: nuevoId('i'), codigo: cod('LRI', d.anio, d.corr.inc), fecha: d.hoy, hora: '', lugar: f.lugar.trim(), tipo: 'reporte', alumnos: [a.id], papeles: { [a.id]: f.papel }, seccion: a.seccion,
    descripcion: f.texto.trim(), medidas: '', registra: f.de, reporta: f.dni, familia: false, estado: 'abierta', versiones: [], decisiones: [], tareas: {}, seguimiento: [],
  }
  return [avisar({ ...d, incidencias: [i, ...d.incidencias], corr: { ...d.corr, inc: d.corr.inc + 1 } }, DIRECCION, 'Reporte de convivencia por revisar', i.codigo, { ruta: 'convivencia' }), i.codigo]
}
/** El comité resuelve la duda sobre la gravedad. */
export function clasificar(d: Datos, id: string, falta: string, quien: string): Datos {
  const i = casoPor(d, id)!
  if (!i.duda) falla('Ese registro ya está clasificado')
  const pr = protocoloDe(d, falta, i).n
  return cambiar(d, id, (x) => ({ ...x, falta, duda: undefined, protocolo: pr, seguimiento: [...x.seguimiento, { fecha: d.hoy, quien, texto: `El comité la clasificó como falta ${faltaPor(falta)!.g}: ${faltaPor(falta)!.t.toLowerCase()}` }] }))
}
export function anotar(d: Datos, id: string, quien: string, texto: string): Datos {
  if (texto.trim().length < 5) falla('Escribe qué se hizo')
  return cambiar(d, id, (x) => ({ ...x, estado: x.estado === 'abierta' ? 'en seguimiento' : x.estado, seguimiento: [...x.seguimiento, { fecha: d.hoy, quien, texto: texto.trim() }] }))
}

// ---------- Versiones y medidas ----------
export function darVersion(d: Datos, id: string, alumno: string, quien: string, texto: string): Datos {
  const i = casoPor(d, id)!
  if (reservado(i)) falla('En este caso el colegio no toma declaraciones: las recibe la Fiscalía o la Policía')
  if (i.estado === 'cerrada') falla('El caso ya está cerrado')
  if (texto.trim().length < 5) falla('Escribe la versión')
  const r = cambiar(d, id, (x) => ({ ...x, versiones: [...x.versiones, { alumno, quien, texto: texto.trim(), fecha: d.hoy }] }))
  return quien === 'Familia' ? avisar(r, gravedadDe(i) === 'leve' ? seccionPor(d, i.seccion)!.tutor : DIRECCION, 'La familia dio su versión', i.codigo, { ruta: 'convivencia' }) : r
}
export interface FormMedida { tipo: TipoMedida; detalle: string; dias?: number; desde?: string; familia?: boolean; reunion?: { fecha: string; hora: string } }
/** Por qué no se puede aplicar una medida; vacío si se puede. */
export function impide(d: Datos, i: Incidencia, alumno: string, tipo: TipoMedida, rol: Rol): string {
  const g = gravedadDe(i)
  const a = alumnoPor(d, alumno)!
  if (reservado(i)) return 'En este caso actúan la Fiscalía y la Policía; el colegio aplica las medidas de protección del protocolo'
  if (!g) return 'Primero el comité define la gravedad'
  if (g !== 'leve' && rol !== 'direccion') return 'En faltas graves y muy graves decide dirección'
  if (MEDIDAS[tipo].sancion && rol !== 'direccion') return 'Las sanciones las decide dirección'
  if (!i.versiones.some((v) => v.alumno === alumno)) return `Antes hay que escuchar a ${a.nombres}: registra su versión`
  if (i.decisiones.some((m) => m.alumno === alumno && m.tipo === tipo)) return 'Esa medida ya se aplicó en este caso'
  if (MEDIDAS[tipo].sancion && gradoDe(d, a).nivel === 'inicial') return 'En inicial no se aplican sanciones'
  if (tipo === 'suspension' && g === 'leve' && historial(d, alumno).periodo.leves < 3) return 'Por faltas leves se suspende solo desde la tercera en el bimestre'
  if (tipo === 'separacion' && g !== 'muy grave' && suspensionesDe(d, alumno).length < 3) return 'Procede por una falta muy grave o después de tres suspensiones en el año'
  return ''
}
const lectivosDesde = (f: string, n: number) => { const r: string[] = []; let x = esLectivo(f) ? f : siguienteLectivo(f); while (r.length < n) { r.push(x); x = siguienteLectivo(x) } return r }
export function decidir(d: Datos, id: string, alumno: string, f: FormMedida, por: string, rol: Rol): Datos {
  const i = casoPor(d, id)!
  const a = alumnoPor(d, alumno)!
  const no = impide(d, i, alumno, f.tipo, rol)
  if (no) falla(no)
  const g = gravedadDe(i)!
  if (f.tipo === 'suspension' && !(f.dias! >= 1 && f.dias! <= 3)) falla('La suspensión es de 1 a 3 días hábiles')
  if (f.tipo === 'suspension' && (!f.desde || f.desde <= d.hoy)) falla('La suspensión empieza desde el siguiente día de clases')
  const causas = causasCondicional(d, a)
  if (f.tipo === 'condicional' && !causas.length && !f.familia) falla('Falta una causa: dos suspensiones, faltas reiteradas, conducta anual desaprobada o falta de compromiso de la familia')
  if (f.tipo !== 'verbal' && f.detalle.trim().length < 5) falla(f.tipo === 'reparacion' ? 'Describe cómo reparará el daño' : 'Explica el motivo de la medida')
  if (g !== 'leve' && !i.reunion && !f.reunion) falla('Cita a la familia: la medida se informa en una reunión')
  const dias = f.tipo === 'suspension' ? lectivosDesde(f.desde!, f.dias!) : undefined
  const m: Medida = { alumno, tipo: f.tipo, detalle: f.detalle.trim(), fecha: d.hoy, por, ...(dias ? { dias } : {}) }
  const reunion = i.reunion ?? f.reunion
  let r = cambiar(d, id, (x) => ({ ...x, estado: 'en seguimiento', decisiones: [...x.decisiones, m], reunion }))
  if (dias) {
    r = { ...r, asistencia: { ...r.asistencia, ...Object.fromEntries(dias.map((x) => [`${x}|${alumno}`, { e: 'justificada' as const, s: true }])) } }
    r = avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} no asistirá`, `Suspensión del ${enumerar(dias.map((x) => fechaMedia(x)))}. Prepárale tareas para casa.`, { ruta: 'asistencia' })
  }
  if (f.tipo === 'condicional') r = { ...r, condicionales: { ...r.condicionales, [alumno]: { fecha: d.hoy, motivo: causas[0] ?? 'Falta de compromiso de la familia' } } }
  const cita = !i.reunion && f.reunion ? ` Te esperamos el ${fechaMedia(f.reunion.fecha)}, ${f.reunion.hora}.` : ''
  return avisar(r, a.apoderado, `Medida para ${a.nombres}: ${MEDIDAS[f.tipo].t.toLowerCase()}`, `${faltaPor(i.falta)!.t}.${dias ? ` No asiste el ${enumerar(dias.map((x) => fechaMedia(x)))}.` : ''}${cita}${f.tipo === 'separacion' ? ' Puedes pedir una reconsideración en 3 días hábiles.' : ''}`, { ruta: 'convivencia', alumno, canal: 'correo' })
}
export function guardarAcuerdos(d: Datos, id: string, texto: string, quien: string): Datos {
  const i = casoPor(d, id)!
  if (!i.reunion) falla('No hay una reunión citada')
  if (i.reunion!.fecha > d.hoy) falla(`La reunión es el ${fechaMedia(i.reunion!.fecha)}`)
  if (texto.trim().length < 10) falla('Escribe los acuerdos y compromisos')
  return cambiar(d, id, (x) => ({ ...x, reunion: { ...x.reunion!, acuerdos: texto.trim() }, seguimiento: [...x.seguimiento, { fecha: d.hoy, quien, texto: 'Reunión con la familia: se firmaron los acuerdos' }] }))
}

// ---------- Separación definitiva ----------
export const separacionDe = (i: Incidencia) => i.decisiones.find((m) => m.tipo === 'separacion')
export type EstadoSeparacion = 'en plazo' | 'por resolver' | 'firme' | 'revocada'
export const plazoReconsiderar = (m: Medida) => sumarHabiles(m.fecha, 3)
export function estadoSeparacion(d: Datos, m: Medida): EstadoSeparacion {
  if (m.reconsidera) return m.reconsidera.resultado === 'revoca' ? 'revocada' : m.reconsidera.resultado ? 'firme' : 'por resolver'
  return d.hoy > plazoReconsiderar(m) ? 'firme' : 'en plazo'
}
const cambiarMedida = (d: Datos, id: string, c: (m: Medida) => Medida) => cambiar(d, id, (x) => ({ ...x, decisiones: x.decisiones.map((m) => (m.tipo === 'separacion' ? c(m) : m)) }))
export function pedirReconsideracion(d: Datos, id: string, texto: string): Datos {
  const m = separacionDe(casoPor(d, id)!)!
  if (estadoSeparacion(d, m) !== 'en plazo') falla('El plazo de 3 días hábiles ya venció')
  if (texto.trim().length < 15) falla('Explica por qué pides la reconsideración')
  return avisar(cambiarMedida(d, id, (x) => ({ ...x, reconsidera: { fecha: d.hoy, texto: texto.trim(), limite: sumarHabiles(d.hoy, 5) } })), DIRECCION, 'Reconsideración por resolver', `${casoPor(d, id)!.codigo} · 5 días hábiles`, { ruta: 'convivencia' })
}
export function resolverReconsideracion(d: Datos, id: string, resultado: 'confirma' | 'revoca', respuesta: string): Datos {
  const i = casoPor(d, id)!
  const m = separacionDe(i)!
  if (estadoSeparacion(d, m) !== 'por resolver') falla('No hay una reconsideración pendiente')
  if (respuesta.trim().length < 15) falla('Explica la decisión del comité')
  const a = alumnoPor(d, m.alumno)!
  return avisar(cambiarMedida(d, id, (x) => ({ ...x, reconsidera: { ...x.reconsidera!, resultado, respuesta: respuesta.trim(), resuelta: d.hoy } })), a.apoderado, resultado === 'revoca' ? `${a.nombres} continúa en el colegio` : 'Se confirmó la separación', respuesta.trim(), { ruta: 'convivencia', alumno: a.id, canal: 'correo' })
}
export const avisarUgel = (d: Datos, id: string, quien: string): Datos => ({ ...cambiarMedida(anotar(d, id, quien, 'Se informó a la UGEL para asegurar que siga estudiando'), id, (x) => ({ ...x, ugel: d.hoy })) })
/** Registra la salida cuando la decisión es firme y la UGEL ya está informada. */
export function ejecutarSeparacion(d: Datos, id: string): Datos {
  const m = separacionDe(casoPor(d, id)!)!
  if (estadoSeparacion(d, m) !== 'firme') falla('Todavía se puede reconsiderar la decisión')
  if (!m.ugel) falla('Antes informa a la UGEL para asegurar que siga estudiando')
  return salir(d, m.alumno, 'separación')
}

// ---------- Protocolos ----------
export const diaDe = (d: Datos, i: Incidencia) => habilesHasta(i.fecha, d.hoy)
export const limiteTarea = (i: Incidencia, t: TareaProtocolo) => (t.hasta >= SIN_PLAZO ? null : t.hasta === 0 ? i.fecha : sumarHabiles(i.fecha, t.hasta))
export const abreTarea = (i: Incidencia, t: TareaProtocolo) => (t.desde ? sumarHabiles(i.fecha, t.desde) : i.fecha)
export function hacerTarea(d: Datos, id: string, n: number, nota: string, por: string): Datos {
  const i = casoPor(d, id)!
  const t = protocoloPor(i.protocolo)!.tareas.find((x) => x.n === n)!
  if (i.tareas[n]) falla('Esa tarea ya está hecha')
  if (d.hoy < abreTarea(i, t)) falla(`Corresponde desde el ${fechaMedia(abreTarea(i, t))}`)
  if (t.siseve && !/^[A-Za-z0-9-]{5,20}$/.test(nota.trim())) falla('Escribe el código que da el portal SíseVe')
  if (!t.siseve && nota.trim().length < 5) falla('Anota qué se hizo')
  return cambiar(d, id, (x) => ({ ...x, estado: 'en seguimiento', ...(t.siseve ? { siseve: nota.trim() } : {}), tareas: { ...x.tareas, [n]: { fecha: d.hoy, por, nota: nota.trim() } } }))
}
export interface Pendiente { t: string; limite?: string; tarde: boolean }
/** Lo que falta para poder cerrar un caso, con sus plazos. */
export function pendientesDe(d: Datos, i: Incidencia): Pendiente[] {
  if (i.estado === 'cerrada') return []
  const r: Pendiente[] = []
  const pon = (t: string, limite?: string | null) => r.push({ t, limite: limite ?? undefined, tarde: !!limite && d.hoy > limite })
  if (i.tipo === 'reporte') { pon('Revisar y clasificar el reporte', sumarHabiles(i.fecha, 1)); return r }
  if (i.duda) pon('El comité define la gravedad', i.duda)
  const g = gravedadDe(i)
  if (g && !reservado(i)) for (const x of conPapel(i, 'responsable')) {
    const n = alumnoPor(d, x)?.nombres ?? ''
    if (!i.versiones.some((v) => v.alumno === x)) pon(`Escuchar a ${n}`)
    else if (!i.decisiones.some((m) => m.alumno === x)) pon(`Decidir la medida para ${n}`)
  }
  if (i.reunion && !i.reunion.acuerdos) pon('Reunión con la familia y acuerdos', i.reunion.fecha)
  const s = separacionDe(i)
  if (s && estadoSeparacion(d, s) === 'por resolver') pon('Resolver la reconsideración', s.reconsidera!.limite)
  if (s && estadoSeparacion(d, s) !== 'revocada' && !s.ugel) pon('Informar a la UGEL')
  for (const t of protocoloPor(i.protocolo)?.tareas ?? []) if (!i.tareas[t.n] && t.etapa !== 'Cierre') pon(t.t, limiteTarea(i, t))
  return r
}
export function cerrarCaso(d: Datos, id: string, nota: string, por: string): Datos {
  const i = casoPor(d, id)!
  const p = pendientesDe(d, i)[0]
  if (p) falla(`Falta: ${p.t.charAt(0).toLowerCase()}${p.t.slice(1)}`)
  if (nota.trim().length < 10) falla('Escribe cómo termina el caso')
  const cierre = protocoloPor(i.protocolo)?.tareas.find((t) => t.etapa === 'Cierre')
  let r = cambiar(d, id, (x) => ({ ...x, estado: 'cerrada', cerrada: d.hoy, seguimiento: [...x.seguimiento, { fecha: d.hoy, quien: por, texto: nota.trim() }], ...(cierre ? { tareas: { ...x.tareas, [cierre.n]: { fecha: d.hoy, por, nota: nota.trim() } } } : {}) }))
  if (i.protocolo && !reservado(i)) for (const x of [...conPapel(i, 'responsable'), ...conPapel(i, 'afectado')]) { const a = alumnoPor(d, x); if (a) r = avisar(r, a.apoderado, 'Caso cerrado', `Se cumplieron las acciones del registro ${i.codigo}.`, { ruta: 'convivencia', alumno: x, canal: 'correo' }) }
  return r
}

// ---------- Reconocimientos ----------
export function reconocer(d: Datos, alumno: string, texto: string, por: string): Datos {
  if (!alumno) falla('Elige al estudiante')
  if (texto.trim().length < 8) falla('Cuenta qué hizo bien')
  const a = alumnoPor(d, alumno)!
  return avisar({ ...d, meritos: [{ id: nuevoId('me'), alumno, fecha: d.hoy, texto: texto.trim(), por }, ...d.meritos] }, a.apoderado, `Reconocimiento para ${a.nombres}`, texto.trim(), { ruta: 'convivencia', alumno })
}
/** Lo que una familia puede ver: solo los casos de su hijo, sin nombres de otros alumnos. */
export const casosDeFamilia = (d: Datos, alumno: string) => d.incidencias.filter((i) => ['responsable', 'afectado'].includes(i.papeles[alumno]) && i.tipo !== 'reporte' && !reservado(i))
/** Hechos sin los nombres de los demás estudiantes, para la copia de una familia. */
export function sinNombres(d: Datos, i: Incidencia, alumno: string): string {
  const otros = i.alumnos.filter((x) => x !== alumno).map((x) => alumnoPor(d, x)).filter((x): x is Alumno => !!x)
  return otros.reduce((t, a) => t.replaceAll(`${a.nombres} ${a.apellidos}`, 'otro estudiante').replaceAll(nombreCorto(a), 'otro estudiante').replaceAll(a.nombres, 'otro estudiante'), i.descripcion)
}
export const etiquetaAlumno = (d: Datos, id: string) => { const a = alumnoPor(d, id); return a ? `${nombreCorto(a)}, ${dondeEstudia(d, a)}` : 'Estudiante retirado' }
