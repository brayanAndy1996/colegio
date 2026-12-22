// Reglas y consultas: todo lo que se calcula a partir de los datos guardados.
import {
  PERIODOS, azar, diaSemana, elegir, esLectivo, fechaCorta, habilesHasta, iso, lectivosEntre, nombreMes, partes, semilla, sinTildes, sumarDias, ultimoDia,
} from './base.ts'
import { AREAS, CONDUCTA, GRADO, GRADOS, SECCIONES_DOCENTE, empleado, secciones, siguienteGrado, type Area } from './catalogo.ts'
import { EJEMPLO, MATEO, ROSA, SOFIA, VALENTINA, saludEjemplo } from './poblacion.ts'
import type {
  Alumno, Anio, Apoderado, Comunicado, Cuota, Datos, DocPost, Escala, GradoId, Marca, NotaReg, PagoHecho, Postulacion, Rol, Salud, Seccion, Tarea, Entrega,
} from './tipos.ts'

// ---------- Personas ----------
const cache = new WeakMap<object, Map<string, unknown>>()
/** Recuerda un cálculo mientras los datos no cambien. */
export function memo<T>(d: Datos, clave: string, f: () => T): T {
  let m = cache.get(d)
  if (!m) cache.set(d, (m = new Map()))
  if (!m.has(clave)) m.set(clave, f())
  return m.get(clave) as T
}

export const todasSecciones = (d: Datos) => memo(d, 'sec', () => secciones(d.config))
export const seccionPor = (d: Datos, id: string): Seccion | undefined => memo(d, 'secmap', () => new Map(todasSecciones(d).map((s) => [s.id, s]))).get(id)

/** Alumnos con matrícula registrada, de este año y del siguiente. */
const registrados = (d: Datos) => memo(d, 'reg', () => {
  const ok = new Set(todasSecciones(d).map((s) => s.id))
  return [...EJEMPLO.alumnos, ...d.alumnos].map((a) => (d.cambios[a.id] ? { ...a, ...d.cambios[a.id] } : a)).filter((a) => ok.has(a.seccion))
})
export const alumnosDe2027 = (d: Datos) => memo(d, 'al27', () => registrados(d).filter((a) => a.estado === 'matriculado' && a.ingreso < '2028-01-01'))
export const alumnosDe2028 = (d: Datos) => memo(d, 'al28', () => registrados(d).filter((a) => a.ingreso >= '2028-01-01'))
export const alumnoPor = (d: Datos, id: string) => memo(d, 'alid', () => new Map(registrados(d).map((a) => [a.id, a]))).get(id)
export const lista = (d: Datos, seccion: string) => memo(d, `lista${seccion}`, () =>
  alumnosDe2027(d).filter((a) => a.seccion === seccion).sort((x, y) => `${x.apellidos} ${x.nombres}`.localeCompare(`${y.apellidos} ${y.nombres}`, 'es')))
export const apoderadoPor = (d: Datos, dni: string): Apoderado | undefined => d.apoderados[dni] ?? EJEMPLO.apoderados[dni]
export const hijosDe = (d: Datos, dni: string) => registrados(d).filter((a) => a.apoderado === dni && a.estado === 'matriculado')
export const gradoDe = (d: Datos, a: Alumno) => GRADO[seccionPor(d, a.seccion)!.grado]
export const nombreCorto = (a: { nombres: string; apellidos: string }) => `${a.nombres} ${a.apellidos.split(' ')[0]}`
export const nombreLista = (a: { nombres: string; apellidos: string }) => `${a.apellidos}, ${a.nombres}`
export const iniciales = (a: { nombres: string; apellidos: string }) => `${a.nombres[0] ?? ''}${a.apellidos[0] ?? ''}`.toUpperCase()
export const dondeEstudia = (d: Datos, a: Alumno) => {
  const s = seccionPor(d, a.seccion)!
  return GRADO[s.grado].nivel === 'inicial' ? s.nombre : `${GRADO[s.grado].nombre} ${s.letra}`
}
export const saludDe = (d: Datos, a: Alumno): Salud => d.salud[a.id] ?? (a.ejemplo ? saludEjemplo(a) : { sangre: '', alergias: '', condiciones: '', seguro: '', emergencia: '' })

export function buscarAlumnos(alumnos: Alumno[], q: string) {
  const p = sinTildes(q).split(/\s+/).filter(Boolean)
  return p.length ? alumnos.filter((a) => { const t = sinTildes(`${a.nombres} ${a.apellidos} ${a.id}`); return p.every((x) => t.includes(x)) }) : alumnos
}

// ---------- Ingreso al sistema ----------
export const CLAVE_PRUEBA = 'colegio2027'
export function perfilesDe(d: Datos, dni: string): Rol[] {
  const r: Rol[] = []
  const emp = empleado(dni)
  if (emp) r.push(emp.rol)
  if (hijosDe(d, dni).length || d.postulaciones.some((p) => p.apoderado.dni === dni && d.claves[dni])) r.push('apoderado')
  const al = alumnoPor(d, dni)
  if (al && al.estado === 'matriculado' && GRADO[seccionPor(d, al.seccion)!.grado].nivel === 'secundaria') r.push('alumno')
  return r
}
export function ingresar(d: Datos, dni: string, clave: string): { error?: string; roles?: Rol[] } {
  if (!/^\d{8}$/.test(dni)) return { error: 'El DNI tiene 8 dígitos' }
  const roles = perfilesDe(d, dni)
  if (!roles.length) return { error: alumnoPor(d, dni) ? 'Los alumnos tienen cuenta propia desde 1.° de secundaria. Entra con la cuenta de la familia.' : 'No encontramos una cuenta con ese DNI' }
  if (clave !== (d.claves[dni] ?? CLAVE_PRUEBA)) return { error: 'La contraseña no es correcta' }
  return { roles }
}

// ---------- Admisión ----------
/** Edad cumplida al 31 de marzo del año escolar. */
export function edadAl31Marzo(nacimiento: string, anio: number) {
  const n = partes(nacimiento)
  return anio - n.a - (n.m > 3 ? 1 : 0)
}
/** Desde qué grado se puede tomar una prueba de ubicación: nunca en inicial ni en 1.° de primaria. */
export const puedeEvaluarse = (grado: GradoId, nacimiento: string, anio: number) => GRADO[grado].edad > 6 && edadAl31Marzo(nacimiento, anio) >= 7
/** Hasta los 6 años el grado lo decide la edad; después, el último grado aprobado. */
export function gradoSugerido(nacimiento: string, anio: number): GradoId | null {
  const e = edadAl31Marzo(nacimiento, anio)
  return GRADOS.find((x) => x.edad === e)?.id ?? null
}
export function revisarGrado(nacimiento: string, grado: GradoId, anio: number): { error?: string; aviso?: string } {
  const e = edadAl31Marzo(nacimiento, anio)
  const gr = GRADO[grado]
  if (e < 3) return { error: `Al 31 de marzo de ${anio} no ${anio > 2027 ? 'habrá' : 'había'} cumplido 3 años. Se ingresa desde los 3 años cumplidos.` }
  if (gr.edad <= 6 && e !== gr.edad) {
    const s = gradoSugerido(nacimiento, anio)
    if (!(grado === 'P1' && e === 7)) return { error: `Con ${e} años cumplidos al 31 de marzo de ${anio} le corresponde ${s ? GRADO[s].nombre : 'otro grado'}.` }
  }
  if (gr.edad > 6 && e < gr.edad - 1) return { error: `Con ${e} años no corresponde ${gr.nombre}. Revisa la fecha de nacimiento o el grado.` }
  if (gr.edad > 6 && e !== gr.edad) return { aviso: `La edad habitual de ${gr.nombre} es ${gr.edad} años y al 31 de marzo son ${e}. Se confirma con el certificado de estudios.` }
  return {}
}
export function documentosPara(grado: GradoId, parentesco: string, nee: boolean): DocPost[] {
  const r: [string, string][] = [['dni-alumno', 'DNI o partida de nacimiento del estudiante'], ['dni-apoderado', 'DNI del apoderado']]
  if (!['Madre', 'Padre'].includes(parentesco)) r.push(['representacion', 'Documento que acredita la representación'])
  if (GRADO[grado].edad > 6) r.push(['estudios', 'Certificado de estudios o constancia de logros'])
  if (nee) r.push(['nee', 'Certificado de discapacidad o informe psicopedagógico'])
  return r.map(([id, nombre]) => ({ id, nombre, estado: 'falta' }))
}
export function dniOcupado(d: Datos, dni: string): string {
  const a = alumnoPor(d, dni)
  if (a) return `${nombreCorto(a)} ya está ${a.sexo === 'F' ? 'matriculada' : 'matriculado'} con ese DNI`
  const p = d.postulaciones.find((x) => x.alumno.dni === dni && !['no-admitida', 'desistida', 'matriculada'].includes(x.etapa))
  return p ? `Ya hay una postulación en curso con ese DNI (${p.codigo})` : ''
}

const RESERVAN = ['admitida', 'pagada']
export const vacantesSeccion = (d: Datos, s: Seccion) => s.aforo - lista(d, s.id).length
/** Vacantes por grado y sede. Para 2028 descuenta a quienes pasan de grado y reserva 2 por aula para inclusión. */
export function vacantes(d: Datos, anio: Anio, sede: string, grado: GradoId) {
  const secs = todasSecciones(d).filter((s) => s.sede === sede && s.grado === grado)
  const aforo = secs.reduce((n, s) => n + s.aforo, 0)
  const posts = d.postulaciones.filter((p) => p.anio === anio && p.sede === sede && p.grado === grado && RESERVAN.includes(p.etapa))
  if (anio === 2027) {
    const ocupadas = secs.reduce((n, s) => n + lista(d, s.id).length, 0)
    return { aforo, ocupadas, separadas: posts.length, inclusion: 0, libres: Math.max(0, aforo - ocupadas - posts.length) }
  }
  const previo = GRADOS[GRADOS.findIndex((x) => x.id === grado) - 1]
  const pasan = previo ? alumnosDe2027(d).filter((a) => { const s = seccionPor(d, a.seccion)!; return s.sede === sede && s.grado === previo.id && d.ratificaciones[a.id]?.continua !== false }).length : 0
  const nuevos = alumnosDe2028(d).filter((a) => { const s = seccionPor(d, a.seccion)!; return s.sede === sede && s.grado === grado })
  const quedan = Math.max(0, aforo - pasan - nuevos.length - posts.length)
  const inclusion = Math.min(quedan, Math.max(0, secs.length * 2 - nuevos.filter((a) => a.nee).length - posts.filter((p) => p.nee).length))
  return { aforo, ocupadas: pasan + nuevos.length, separadas: posts.length, inclusion, libres: quedan - inclusion }
}
/** Un postulante con necesidades de inclusión también puede usar las vacantes reservadas. */
export const hayVacante = (d: Datos, p: Pick<Postulacion, 'anio' | 'sede' | 'grado' | 'nee'>) => {
  const v = vacantes(d, p.anio, p.sede, p.grado)
  return v.libres + (p.nee ? v.inclusion : 0) > 0
}
export function costosAdmision(d: Datos, grado: GradoId, anio: number) {
  if (d.config.gestion === 'publica') return null
  const pension = d.config.pension[GRADO[grado].nivel]
  return { ingreso: d.config.cuotaIngreso, matricula: pension, pension, total: d.config.cuotaIngreso + pension, anio }
}
export const ETAPA: Record<Postulacion['etapa'], { t: string; c: 'default' | 'accent' | 'success' | 'warning' | 'danger' }> = {
  recibida: { t: 'En revisión', c: 'accent' },
  citada: { t: 'Cita programada', c: 'accent' },
  espera: { t: 'Lista de espera', c: 'warning' },
  admitida: { t: 'Admitido', c: 'success' },
  pagada: { t: 'Lista para matricular', c: 'success' },
  matriculada: { t: 'Matriculado', c: 'success' },
  'no-admitida': { t: 'No admitido', c: 'danger' },
  desistida: { t: 'Desistió', c: 'default' },
}

// ---------- Asistencia ----------
const RIESGO = (id: string) => azar(`ri${id}`) < 0.06
const FIJAS: Record<string, Record<string, Marca>> = {
  [MATEO]: { '2027-04-13': { e: 'tardanza', h: '8:09' }, '2027-05-06': { e: 'tardanza', h: '8:12' } },
  [VALENTINA]: { '2027-04-20': { e: 'falta' }, '2027-05-04': { e: 'falta' }, '2027-05-11': { e: 'justificada' } },
  [SOFIA]: { '2027-05-12': { e: 'tardanza', h: '7:58' } },
}
function marcaEjemplo(a: Alumno, f: string): Marca {
  if (FIJAS[a.id]) return FIJAS[a.id][f] ?? { e: 'presente' }
  const x = azar(`${a.id}${f}`) / (RIESGO(a.id) ? 3.2 : 1)
  if (x < 0.028) return { e: 'falta' }
  if (x < 0.04) return { e: 'justificada' }
  if (x < 0.085) return { e: 'tardanza', h: `8:${String(3 + (semilla(`${f}${a.id}`) % 25)).padStart(2, '0')}` }
  return { e: 'presente' }
}
/** Secciones cuya asistencia de hoy espera a un docente de la prueba. */
const LA_TOMA_LA_PRUEBA = new Set(Object.values(SECCIONES_DOCENTE).map((x) => x[0].seccion))
export const asistenciaPendiente = (d: Datos, seccion: string) => esLectivo(d.hoy) && LA_TOMA_LA_PRUEBA.has(seccion) && !d.tomas[`${d.hoy}|${seccion}`]

export function marcaDe(d: Datos, a: Alumno, f: string): Marca | null {
  if (f < a.ingreso || f > d.hoy || !esLectivo(f)) return null
  const g = d.asistencia[`${f}|${a.id}`]
  if (g) return g
  if (f === d.hoy && asistenciaPendiente(d, a.seccion)) return null
  return a.ejemplo ? marcaEjemplo(a, f) : { e: 'presente' }
}
export const asistio = (m: Marca | null) => m?.e === 'presente' || m?.e === 'tardanza'
export function resumenAsistencia(d: Datos, a: Alumno, desde: string, hasta: string) {
  const r = { presente: 0, tardanza: 0, falta: 0, justificada: 0, total: 0, pct: 0 }
  for (const f of lectivosEntre(desde, hasta)) {
    const m = marcaDe(d, a, f)
    if (m) { r[m.e]++; r.total++ }
  }
  r.pct = r.total ? Math.round(((r.presente + r.tardanza) / r.total) * 100) : 0
  return r
}
/** Días de clase seguidos sin faltar, contados hacia atrás. */
export function racha(d: Datos, a: Alumno) {
  let n = 0
  for (let f = d.hoy; f >= a.ingreso; f = sumarDias(f, -1)) {
    if (!esLectivo(f)) continue
    const m = marcaDe(d, a, f)
    if (m && !asistio(m)) break
    if (m) n++
  }
  return n
}
export function asistenciaGrupo(d: Datos, alumnos: Alumno[], f: string) {
  let [van, total, sin] = [0, 0, 0]
  for (const a of alumnos) {
    const m = marcaDe(d, a, f)
    if (!m) { if (a.ingreso <= f) sin++; continue }
    total++
    if (asistio(m)) van++
  }
  return { van, total, sin, pct: total ? Math.round((van / total) * 1000) / 10 : 0 }
}

// ---------- Notas ----------
export const periodos = (d: Datos) => PERIODOS[d.config.periodo]
export function periodoActual(d: Datos) {
  const ps = periodos(d)
  const i = ps.findIndex((p) => d.hoy <= p.hasta)
  return i < 0 ? ps.length - 1 : i
}
export const NOTA_MINIMA = 11
const LETRAS = ['C', 'B', 'A', 'AD']
export const claveNota = (a: string, per: number, area: string, comp: number) => `${a}|${per}|${area}|${comp}`
export function notaDe(d: Datos, a: Alumno, per: number, area: string, comp: number): NotaReg | null {
  const g = d.notas[claveNota(a.id, per, area, comp)]
  if (g) return g
  const p = periodos(d)[per]
  if (!a.ejemplo || !p || d.hoy < p.desde) return null
  const cerrado = d.hoy > p.hasta
  if (!cerrado && !(comp === 0 && azar(`pa${a.seccion}${area}`) < 0.4 && area !== 'Matemática' && area !== 'Conducta')) return null
  const base = { [MATEO]: 15.6, [SOFIA]: 17.2, [VALENTINA]: 15.4 }[a.id] ?? 10.6 + azar(`ba${a.id}`) * 7
  const nivel = base + (azar(`aa${a.id}${area}`) - 0.5) * 3.6 + (azar(`nn${a.id}${per}${area}${comp}`) - 0.5) * 2.4 + ({ 'Inglés': -0.9, 'Arte y Cultura': 1.3, Conducta: 2.4 }[area] ?? 0)
  const v = Math.max(7, Math.min(20, Math.round(nivel)))
  return { v: gradoDe(d, a).escala === 'literal' ? LETRAS[v < 10 ? 0 : v < 13 ? 1 : v < 18 ? 2 : 3] : v, pub: true }
}
/** Nota del área: promedio redondeado de sus competencias; con letras, el nivel que más se repite. */
export function notaArea(d: Datos, a: Alumno, per: number, ar: Area, soloPublicadas = true): number | string | null {
  const vs = ar.competencias.map((_, i) => notaDe(d, a, per, ar.nombre, i)).filter((n): n is NotaReg => !!n && (n.pub || !soloPublicadas)).map((n) => n.v)
  if (!vs.length) return null
  if (typeof vs[0] === 'number') return Math.round((vs as number[]).reduce((x, y) => x + y, 0) / vs.length)
  return LETRAS.map((l) => ({ l, n: vs.filter((v) => v === l).length })).sort((x, y) => y.n - x.n || LETRAS.indexOf(x.l) - LETRAS.indexOf(y.l))[0].l
}
export const areasDe = (d: Datos, a: Alumno) => AREAS[gradoDe(d, a).nivel]
export function promedio(d: Datos, a: Alumno, per: number): number | null {
  const ns = areasDe(d, a).map((x) => notaArea(d, a, per, x)).filter((n): n is number => typeof n === 'number')
  return ns.length ? Math.round((ns.reduce((x, y) => x + y, 0) / ns.length) * 10) / 10 : null
}
export function areasEnRiesgo(d: Datos, a: Alumno, per: number) {
  return areasDe(d, a).filter((x) => { const n = notaArea(d, a, per, x); return typeof n === 'number' ? n < NOTA_MINIMA : n === 'C' })
}
export const notaConducta = (d: Datos, a: Alumno, per: number) => { const n = notaDe(d, a, per, CONDUCTA.nombre, 0); return n?.pub ? n.v : null }
export const escalaDe = (d: Datos, s: Seccion): Escala => (d ? GRADO[s.grado].escala : 'vigesimal')

// ---------- Tareas ----------
export const tareasDe = (d: Datos, a: Alumno) => d.tareas.filter((t) => t.seccion === a.seccion && t.vence >= a.ingreso)
export function entregaDe(d: Datos, t: Tarea, a: Alumno): Entrega | null {
  const e = d.entregas[`${t.id}|${a.id}`]
  if (e) return e
  if (!a.ejemplo || !t.id.startsWith('t') || a.apoderado === ROSA.dni) return null
  const vencida = t.vence < d.hoy
  if (azar(`en${t.id}${a.id}`) > (vencida ? 0.93 : 0.35)) return null
  const fecha = vencida ? t.vence : d.hoy < t.creada ? t.creada : sumarDias(t.creada, 1)
  if (fecha > d.hoy) return null
  return { fecha, archivo: 'foto-cuaderno.jpg', ...(vencida ? { nota: gradoDe(d, a).escala === 'literal' ? 'A' : 11 + (semilla(`nt${t.id}${a.id}`) % 9), retro: 'Revisado.' } : {}) }
}
export type EstadoTarea = 'pendiente' | 'vencida' | 'entregada' | 'revisada'
export function estadoTarea(d: Datos, t: Tarea, a: Alumno): EstadoTarea {
  const e = entregaDe(d, t, a)
  return e?.nota !== undefined ? 'revisada' : e ? 'entregada' : t.vence < d.hoy ? 'vencida' : 'pendiente'
}

// ---------- Pagos ----------
function pagoEjemplo(d: Datos, a: Alumno, id: string, vence: string, monto: number): PagoHecho | null {
  const boleta = `B001-${String(4000 + (semilla(`${a.id}${id}`) % 5000)).padStart(6, '0')}`
  const hecho = (fecha: string): PagoHecho => ({ fecha, medio: elegir(['Yape', 'Banco', 'Tarjeta', 'Caja'], `${id}${a.id}`), boleta, monto })
  if (id === 'mat') return hecho(a.matricula.fecha)
  const rosa = a.apoderado === ROSA.dni
  if (vence < d.hoy) {
    const x = rosa ? 1 : azar(`mo${a.id}`)
    const debe = x < 0.02 ? id >= 'p03' : x < 0.035 ? id >= 'p04' : x < 0.1 ? id === 'p04' || (id >= 'p05' && azar(`m2${id}${a.id}`) < 0.6) : azar(`m3${id}${a.id}`) < (id > 'p04' && !rosa ? 0.02 : 0)
    return debe || (rosa && id > 'p04') ? null : hecho(sumarDias(vence, -(semilla(`${id}f${a.id}`) % 20)))
  }
  const { a: an, m } = partes(d.hoy)
  if (!rosa && vence.startsWith(iso(an, m, 1).slice(0, 7)) && azar(`ad${id}${a.id}`) < 0.42) return hecho(iso(an, m, 1 + (semilla(`${a.id}${id}d`) % Math.max(1, partes(d.hoy).d - 1))))
  return null
}
export function cuotas(d: Datos, a: Alumno): Cuota[] {
  if (d.config.gestion === 'publica') return []
  const monto = d.config.pension[gradoDe(d, a).nivel]
  const anio = partes(a.ingreso).a
  const desde = Math.max(3, partes(a.ingreso).m)
  const defs: { id: string; concepto: string; monto: number; vence: string }[] = []
  if (!a.ejemplo && !d.cambios[a.id]?.ejemplo) defs.push({ id: 'ing', concepto: 'Cuota de ingreso', monto: d.config.cuotaIngreso, vence: a.matricula.fecha })
  defs.push({ id: 'mat', concepto: `Matrícula ${anio}`, monto, vence: a.ejemplo ? '2027-02-26' : a.matricula.fecha })
  for (let m = desde; m <= 12; m++) defs.push({ id: `p${String(m).padStart(2, '0')}`, concepto: `Pensión de ${nombreMes(m)}`, monto, vence: m === 12 ? iso(anio, 12, 17) : iso(anio, m, ultimoDia(anio, m)) })
  return defs.map((c) => {
    const pago = d.pagos[`${a.id}|${c.id}`] ?? (a.ejemplo ? pagoEjemplo(d, a, c.id, c.vence, c.monto) : null) ?? undefined
    return { ...c, monto: pago?.monto ?? c.monto, pago, estado: pago ? 'pagado' : c.vence < d.hoy ? 'vencido' : c.vence.slice(0, 7) === d.hoy.slice(0, 7) ? 'pendiente' : 'programado' }
  })
}
export const deuda = (d: Datos, a: Alumno) => cuotas(d, a).filter((c) => c.estado === 'vencido').reduce((n, c) => n + c.monto, 0)
export const cobranza = (d: Datos, alumnos: Alumno[]) => {
  const mes = `p${d.hoy.slice(5, 7)}`
  const r = { esperado: 0, recaudado: 0, vencido: 0, morosos: [] as { a: Alumno; monto: number; cuotas: string[] }[] }
  for (const a of alumnos) {
    const cs = cuotas(d, a)
    const c = cs.find((x) => x.id === mes)
    if (c) { r.esperado += c.monto; if (c.pago) r.recaudado += c.monto }
    const v = cs.filter((x) => x.estado === 'vencido')
    if (v.length) { const monto = v.reduce((n, x) => n + x.monto, 0); r.vencido += monto; r.morosos.push({ a, monto, cuotas: v.map((x) => x.concepto.replace('Pensión de ', '')) }) }
  }
  r.morosos.sort((x, y) => y.monto - x.monto)
  return r
}

// ---------- Comunicados ----------
export function destinatarios(d: Datos, c: Comunicado): string[] {
  if (c.para.tipo === 'docentes') return []
  const p = c.para
  return [...new Set(alumnosDe2027(d).filter((a) => p.tipo === 'colegio' || (p.tipo === 'nivel' ? gradoDe(d, a).nivel === p.id : p.tipo === 'seccion' && a.seccion === p.id)).map((a) => a.apoderado))]
}
export function audienciaTexto(d: Datos, c: Comunicado) {
  const p = c.para
  if (p.tipo === 'colegio') return 'Todo el colegio'
  if (p.tipo === 'docentes') return 'Docentes'
  if (p.tipo === 'nivel') return `Familias de ${p.id}`
  const s = seccionPor(d, p.id)
  return s ? `Familias de ${s.nombre}` : 'Una sección'
}
export function meLlega(d: Datos, c: Comunicado, dni: string, rol: Rol) {
  if (rol === 'secretaria' || rol === 'direccion') return true
  const p = c.para
  if (rol === 'docente') return c.de === dni || p.tipo === 'docentes' || p.tipo === 'colegio' || (p.tipo === 'seccion' && (SECCIONES_DOCENTE[dni] ?? []).some((x) => x.seccion === p.id))
  const mios = rol === 'alumno' ? [alumnoPor(d, dni)!] : hijosDe(d, dni)
  return mios.some((a) => a && (p.tipo === 'colegio' || (p.tipo === 'nivel' ? gradoDe(d, a).nivel === p.id : p.tipo === 'seccion' && a.seccion === p.id)))
}
export const leyo = (d: Datos, c: Comunicado, dni: string) =>
  !!d.lecturas[`${c.id}|${dni}`] || (c.id.startsWith('c') && dni !== ROSA.dni && azar(`le${c.id}${dni}`) < Math.min(0.92, 0.45 + 0.16 * -Math.min(0, habilesHasta(d.hoy, c.fecha))))
export function respuestaDe(d: Datos, c: Comunicado, a: Alumno): 'si' | 'no' | null {
  const r = d.respuestas[`${c.id}|${a.id}`]
  if (r) return r
  if (!c.id.startsWith('c') || a.apoderado === ROSA.dni || !a.ejemplo || !leyo(d, c, a.apoderado)) return null
  return azar(`re${c.id}${a.id}`) < 0.9 ? 'si' : 'no'
}

// ---------- Alertas ----------
export interface Alerta { a: Alumno; motivo: string; tipo: 'asistencia' | 'notas' }
export function alertas(d: Datos, alumnos: Alumno[]): Alerta[] {
  const desde = iso(partes(d.hoy).a, partes(d.hoy).m, 1)
  const cerrado = periodoActual(d) - 1
  const r: (Alerta & { peso: number })[] = []
  for (const a of alumnos) {
    const s = resumenAsistencia(d, a, desde, d.hoy)
    if (s.falta >= 3) r.push({ a, motivo: `${s.falta} faltas sin justificar en ${nombreMes(partes(d.hoy).m)}`, tipo: 'asistencia', peso: s.falta * 2 })
    else if (cerrado >= 0) {
      const ar = areasEnRiesgo(d, a, cerrado)
      if (ar.length >= 4) r.push({ a, motivo: `${ar.length} áreas por debajo del mínimo en el ${periodos(d)[cerrado].n} ${d.config.periodo}`, tipo: 'notas', peso: ar.length })
    }
  }
  return r.sort((x, y) => y.peso - x.peso)
}
export const plazo = (hoy: string, limite: string) => {
  const n = habilesHasta(hoy, limite)
  return n < 0 ? `Venció el ${fechaCorta(limite)}` : n === 0 ? 'Vence hoy' : `${n} ${n === 1 ? 'día hábil' : 'días hábiles'}`
}
export const siguienteDe = (d: Datos, a: Alumno) => siguienteGrado(seccionPor(d, a.seccion)!.grado)
export const esFinDeSemana = (f: string) => [0, 6].includes(diaSemana(f))
export const LETRA_TEXTO: Record<string, string> = { AD: 'Logro destacado', A: 'Logro esperado', B: 'En proceso', C: 'En inicio' }
