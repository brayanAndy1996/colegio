// Horarios: periodos del día, generador y validador. No depende de los datos guardados: recibe un problema y lo resuelve.
import { semilla } from './base.ts'
import { AREAS, GRADO, LIBRE_BASE, MAX_HORAS, TUTORIA, areaPor, docenteBase, empleado, horasDe, seccionesDe, type Libre } from './catalogo.ts'
import { HORARIO_BASE } from './horario-base.ts'
import type { GradoId, Nivel, Seccion } from './tipos.ts'

// ---------- El día ----------
/** Horas pedagógicas de 45 minutos. Primaria usa las 6 primeras y secundaria las 7. */
export const HORAS_DIA = [['8:00', '8:45'], ['8:45', '9:30'], ['9:30', '10:15'], ['10:35', '11:20'], ['11:20', '12:05'], ['12:05', '12:50'], ['12:50', '13:35']]
export const RECREO = { inicio: '10:15', fin: '10:35', tras: 3 }
export const DIAS_CLASE = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
export const horasPorDia = (nivel: Nivel) => (nivel === 'secundaria' ? 7 : 6)
const T = 7
/** Lugar en la semana: día (0 a 4) y hora (0 a 6). */
export const lugar = (dia: number, hora: number) => dia * T + hora
export const textoLugar = (x: number) => `${DIAS_CLASE[Math.floor(x / T)].toLowerCase()}, ${HORAS_DIA[x % T][0]}`

/** Códigos de área de una sección, hora por hora, de lunes a viernes: "MaMaCo…". */
export type Celdas = Record<string, string>
export interface Bloque { area: string; dia: number; hora: number; largo: number }
const codigo = (nivel: Nivel, area: string) => (area === TUTORIA.nombre ? TUTORIA.corto : AREAS[nivel].find((x) => x.nombre === area)!.corto)
const mismoTramo = (a: number, b: number) => a < RECREO.tras === b < RECREO.tras
/** Junta las horas seguidas de una misma área. */
export function bloquesDe(celdas: string, nivel: Nivel): Bloque[] {
  const p = horasPorDia(nivel)
  const r: Bloque[] = []
  for (let dia = 0; dia < 5; dia++) for (let hora = 0; hora < p; hora++) {
    const c = celdas.slice((dia * p + hora) * 2, (dia * p + hora) * 2 + 2)
    const u = r.at(-1)
    if (u && u.dia === dia && u.hora + u.largo === hora && mismoTramo(u.hora, hora) && codigo(nivel, u.area) === c) u.largo++
    else if (c.trim()) r.push({ area: areaPor(nivel, c)!.nombre, dia, hora, largo: 1 })
  }
  return r
}
export function aCeldas(bloques: Bloque[], nivel: Nivel): string {
  const p = horasPorDia(nivel)
  const c = Array<string>(5 * p).fill('  ')
  for (const b of bloques) for (let k = 0; k < b.largo; k++) c[b.dia * p + b.hora + k] = codigo(nivel, b.area)
  return c.join('')
}

// ---------- El problema ----------
export interface Reglas {
  temprano: boolean // Matemática y Comunicación antes de las dos últimas horas
  sol: boolean // Educación Física fuera de las dos últimas horas
  huecos: boolean // pocas horas libres entre clases para el docente
  conservar: boolean // cambiar lo menos posible del horario actual
  losa: number // secciones que caben a la vez en la losa
  maxHoras: number // tope de horas de clase por docente
}
export const REGLAS_BASE: Reglas = { temprano: true, sol: true, huecos: true, conservar: false, losa: 2, maxHoras: MAX_HORAS }
export interface Problema {
  secciones: Seccion[]
  docente: (s: Seccion, area: string) => string
  libre: Libre
  /** Horas en que un docente no puede dictar. */
  noDisponible: Record<string, number[]>
  reglas: Reglas
  /** Bloques que no se mueven: seccion|lugar. */
  fijas: string[]
  /** Horario con el que se compara. */
  actual?: Celdas
  /** Desde dónde empieza la búsqueda, si no es el actual. */
  inicio?: Celdas
}
export const conHorario = (secs: Seccion[]) => secs.filter((s) => GRADO[s.grado].nivel !== 'inicial')

/**
 * Parte las horas de cada área en bloques: de dos en dos y, si sobra, una suelta en otro día.
 * En primaria cada día tiene dos tramos de 3 horas, así que hacen falta al menos 10 horas sueltas.
 */
const SE_PARTEN = ['Tutoría', 'Personal Social', 'Inglés', 'Ciencia y Tecnología', 'Arte y Cultura', 'Matemática', 'Comunicación']
export function repartir(g: GradoId, libre: Libre): { area: string; largo: number }[] {
  const r = Object.entries(horasDe(g, libre)).map(([area, h]) => ({ area, l: [...Array<number>(h >> 1).fill(2), ...(h % 2 ? [1] : [])] }))
  if (g[0] === 'P') {
    const sueltas = () => r.reduce((n, x) => n + x.l.filter((k) => k === 1).length, 0)
    // Con solo 2 horas de Inglés conviene verlo en dos días distintos
    for (const area of [...(horasDe(g, libre)['Inglés'] === 2 ? ['Tutoría', 'Inglés'] : []), ...SE_PARTEN, ...SE_PARTEN]) {
      if (sueltas() >= 10) break
      const x = r.find((y) => y.area === area)
      if (x?.l.includes(2) && x.l.length < 5) x.l.splice(x.l.indexOf(2), 1, 1, 1)
    }
  }
  return r.flatMap((x) => x.l.map((largo) => ({ area: x.area, largo })))
}

/**
 * Bloques de todas las secciones. Un tramo de 3 horas solo admite un bloque doble por docente, así que
 * quien tiene muchas secciones de primaria no puede dictar todo de dos en dos: a esos se les parten algunos.
 */
export function partesDe(p: Pick<Problema, 'secciones' | 'docente' | 'libre' | 'noDisponible'>) {
  const r = new Map(conHorario(p.secciones).map((s) => [s, repartir(s.grado, p.libre)]))
  const dobles = new Map<string, { s: Seccion; area: string }[]>()
  for (const [s, l] of r) for (const x of l) if (x.largo === 2) { const d = p.docente(s, x.area); dobles.set(d, [...(dobles.get(d) ?? []), { s, area: x.area }]) }
  for (const l of dobles.values()) {
    const enPrimaria = l.filter((x) => x.s.grado[0] === 'P')
    if (new Set(l.map((x) => x.s)).size < 2) continue
    // Cuántos dobles le caben según los tramos en que está disponible, con un margen para que haya combinaciones
    const no = p.noDisponible[p.docente(l[0].s, l[0].area)] ?? []
    const libre = (d: number, h: number) => !no.includes(lugar(d, h)) && !no.includes(lugar(d, h + 1))
    let caben = 0
    for (let d = 0; d < 5; d++) caben += (libre(d, 0) || libre(d, 1) ? 1 : 0) + (enPrimaria.length === l.length ? (libre(d, 3) || libre(d, 4) ? 1 : 0) : Number(libre(d, 3)) + Number(libre(d, 5)))
    let sobran = l.length - Math.ceil(caben * 0.75)
    for (const { s, area } of enPrimaria) {
      if (sobran <= 0) break
      const x = r.get(s)!
      if (x.filter((y) => y.area === area && y.largo === 2).length < 2 || x.filter((y) => y.area === area).length > 3) continue
      x.splice(x.findIndex((y) => y.area === area && y.largo === 2), 1, { area, largo: 1 }, { area, largo: 1 })
      sobran--
    }
  }
  return r
}

/** Lo que impide armar un horario, antes de intentarlo. */
export function revisarCuadro(p: Problema): string[] {
  const r: string[] = []
  const horas = cargas(p)
  const nombre = (id: string) => { const e = empleado(id)!; return `${e.nombres} ${e.apellidos.split(' ')[0]}` }
  for (const [id, h] of Object.entries(horas)) {
    const max = Math.max(...h.secciones.map((s) => horasPorDia(GRADO[s.grado].nivel)))
    const libres = 5 * max - (p.noDisponible[id] ?? []).filter((x) => x % T < max).length
    if (h.total > p.reglas.maxHoras) r.push(`${nombre(id)} tiene ${h.total} horas: el máximo es ${p.reglas.maxHoras}.`)
    else if (h.total > libres) r.push(`${nombre(id)} dicta ${h.total} horas y solo está disponible ${libres}.`)
  }
  const ef = conHorario(p.secciones).reduce((n, s) => n + (horasDe(s.grado, p.libre)['Educación Física'] ?? 0), 0)
  if (ef > p.reglas.losa * 35) r.push(`Educación Física necesita ${ef} horas de losa y hay ${p.reglas.losa * 35}.`)
  return r
}
export function cargas(p: Pick<Problema, 'secciones' | 'docente' | 'libre'>) {
  const r: Record<string, { total: number; secciones: Seccion[]; items: { s: Seccion; area: string; h: number }[] }> = {}
  for (const s of conHorario(p.secciones)) for (const [area, h] of Object.entries(horasDe(s.grado, p.libre))) {
    const x = (r[p.docente(s, area)] ??= { total: 0, secciones: [], items: [] })
    x.total += h
    if (!x.secciones.includes(s)) x.secciones.push(s)
    x.items.push({ s, area, h })
  }
  return r
}

// ---------- Generador ----------
interface B { sec: number; area: number; doc: number; largo: number; pos: number; ini: number; losa: boolean; clave: boolean; fija: boolean }
/**
 * Búsqueda local con enfriamiento: cada sección siempre está completa y se intercambian bloques
 * hasta que ningún docente ni la losa se crucen; después mejora las preferencias.
 */
export function crearGenerador(p: Problema, intento = 1, vueltas = 1400000, calor = 30) {
  let n = (semilla(`horario${intento}`) || 1) >>> 0
  const azar = () => { n ^= n << 13; n >>>= 0; n ^= n >>> 17; n ^= n << 5; n >>>= 0; return n / 4294967296 }
  const entero = (k: number) => Math.floor(azar() * k)
  const secs = conHorario(p.secciones)
  const docentes = [...new Set(secs.flatMap((s) => Object.keys(horasDe(s.grado, p.libre)).map((x) => p.docente(s, x))))]
  const idDoc = new Map(docentes.map((x, i) => [x, i]))
  const areas = [...new Set([...AREAS.primaria, ...AREAS.secundaria, TUTORIA].map((x) => x.nombre))]
  const bs: B[] = []
  const deSec: B[][] = secs.map(() => [])
  const dia = secs.map((s) => horasPorDia(GRADO[s.grado].nivel))

  const reparto = partesDe(p)
  secs.forEach((s, i) => {
    const nivel = GRADO[s.grado].nivel
    const partes = reparto.get(s)!
    const poner = (area: string, largo: number, pos: number, ini: number) => {
      const b: B = { sec: i, area: areas.indexOf(area), doc: idDoc.get(p.docente(s, area))!, largo, pos, ini, losa: area === 'Educación Física', clave: area === 'Matemática' || area === 'Comunicación', fija: p.fijas.includes(`${s.id}|${pos}`) }
      bs.push(b); deSec[i].push(b)
    }
    // Si la sección tiene las mismas horas que antes, se parte de su horario actual
    const previo = (p.inicio ?? p.actual)?.[s.id]
    const antes = previo ? bloquesDe(previo, nivel) : null
    const firma = (l: { area: string; largo: number }[]) => l.map((x) => `${x.area}${x.largo}`).sort().join()
    if (antes && (p.reglas.conservar || p.fijas.some((x) => x.startsWith(`${s.id}|`))) && firma(antes) === firma(partes)) {
      // Cada bloque recuerda dónde está en el horario actual, para volver ahí si se puede
      const quedan = p.actual?.[s.id] ? bloquesDe(p.actual[s.id], nivel) : []
      const tomar = (b: Bloque, igual: boolean) => { const i = quedan.findIndex((x) => x.area === b.area && x.largo === b.largo && (!igual || (x.dia === b.dia && x.hora === b.hora))); return i < 0 ? -1 : ((x) => lugar(x.dia, x.hora))(quedan.splice(i, 1)[0]) }
      const iguales = antes.map((b) => tomar(b, true))
      antes.forEach((b, k) => poner(b.area, b.largo, lugar(b.dia, b.hora), iguales[k] >= 0 ? iguales[k] : tomar(b, false)))
      return
    }
    const mezcla = <X,>(l: X[]) => l.map((x) => [azar(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])
    const [dobles, sueltas] = [2, 1].map((k) => mezcla(partes.filter((x) => x.largo === k)))
    const tramos = [0, 1, 2, 3, 4].flatMap((d) => [{ pos: lugar(d, 0), l: 3 }, { pos: lugar(d, 3), l: dia[i] - 3 }])
    // Primero una suelta en cada tramo impar; luego se llena con dobles y con las sueltas que queden
    for (const t of tramos) if (t.l % 2) { const x = sueltas.pop()!; poner(x.area, 1, t.pos + t.l - 1, -1); t.l-- }
    for (const t of mezcla(tramos)) for (let q = 0; q < t.l; q += 2) {
      const x = dobles.pop()
      if (x) poner(x.area, 2, t.pos + q, -1)
      else for (let k = 0; k < 2; k++) poner(sueltas.pop()!.area, 1, t.pos + q + k, -1)
    }
  })

  const D = docentes.length
  const occ = new Uint8Array(D * 35)
  const losa = new Uint8Array(35)
  const enDia = new Uint8Array(secs.length * areas.length * 5)
  const no = new Uint8Array(D * 35)
  docentes.forEach((x, i) => { for (const h of p.noDisponible[x] ?? []) no[i * 35 + h] = 1 })
  // Horas libres entre clases de un docente en un día
  const hueco = (doc: number, d: number) => {
    let [a, z, k] = [-1, -1, 0]
    for (let h = 0; h < T; h++) if (occ[doc * 35 + d * T + h]) { if (a < 0) a = h; z = h; k++ }
    return a < 0 ? 0 : z - a + 1 - k
  }
  const { temprano, sol, huecos, conservar } = p.reglas
  let duro = 0
  let blando = 0
  const mover = (b: B, signo: 1 | -1) => {
    const d = Math.floor(b.pos / T)
    if (huecos) blando -= hueco(b.doc, d)
    for (let k = 0; k < b.largo; k++) {
      const x = b.pos + k
      const o = b.doc * 35 + x
      if (signo > 0) { if (occ[o]) duro++; occ[o]++ } else { occ[o]--; if (occ[o]) duro-- }
      if (no[o]) duro += signo
      if (b.losa) { if (signo > 0) { if (losa[x] >= p.reglas.losa) duro++; losa[x]++ } else { losa[x]--; if (losa[x] >= p.reglas.losa) duro-- } }
      if (x % T >= dia[b.sec] - 2) { if (temprano && b.clave) blando += signo * 2; if (sol && b.losa) blando += signo * 2 }
    }
    const e = (b.sec * areas.length + b.area) * 5 + d
    if (signo > 0) { if (enDia[e]) duro++; enDia[e]++ } else { enDia[e]--; if (enDia[e]) duro-- }
    if (huecos) blando += hueco(b.doc, d)
    if (conservar && b.ini >= 0 && b.pos !== b.ini) blando += signo * 5
  }
  for (const b of bs) mover(b, 1)

  const moviles = bs.filter((b) => !b.fija)
  // Al conservar, los cruces pesan menos durante la búsqueda: así pueden pasar de una sección a otra hasta resolverse
  const peso = conservar && calor < 14 ? 34 : 60
  const costo = () => duro * peso + blando
  // Para quedarse con un horario, los cruces pesan siempre más que cualquier preferencia
  const valor = () => duro * 1e6 + blando
  let mejor = valor()
  let fotos = bs.map((b) => b.pos)
  const VUELTAS = vueltas
  const T0 = calor
  let paso = 0
  const choca = (b: B) => { for (let k = 0; k < b.largo; k++) { const o = b.doc * 35 + b.pos + k; if (occ[o] > 1 || no[o] || (b.losa && losa[b.pos + k] > p.reglas.losa)) return true } return enDia[(b.sec * areas.length + b.area) * 5 + Math.floor(b.pos / T)] > 1 }
  const cambio: [B, number][] = []
  const probar = (t: number) => {
    let a = moviles[entero(moviles.length)]
    // Con cruces pendientes insiste en los bloques que chocan
    if (duro && conservar) for (let i = 0; i < 12 && !choca(a); i++) a = moviles[entero(moviles.length)]
    const lista = deSec[a.sec]
    cambio.length = 0
    if (azar() < 0.72) {
      const b = lista[entero(lista.length)]
      if (b === a || b.fija || b.largo !== a.largo || b.area === a.area) return
      cambio.push([a, b.pos], [b, a.pos])
    } else {
      // Cambia el orden dentro de un tramo: doble y suelta pasan a suelta y doble
      const sig = lista.find((b) => b.pos === a.pos + a.largo && mismoTramo(a.pos % T, b.pos % T) && Math.floor(b.pos / T) === Math.floor(a.pos / T))
      if (!sig || sig.fija || sig.largo === a.largo) return
      cambio.push([a, a.pos + sig.largo], [sig, a.pos])
    }
    const antes = costo()
    const vuelta = cambio.map(([b]) => b.pos)
    for (const [b] of cambio) mover(b, -1)
    for (const [b, x] of cambio) b.pos = x
    for (const [b] of cambio) mover(b, 1)
    const dif = costo() - antes
    if (dif > 0 && azar() >= Math.exp(-dif / t)) {
      for (const [b] of cambio) mover(b, -1)
      cambio.forEach(([b], i) => { b.pos = vuelta[i] })
      for (const [b] of cambio) mover(b, 1)
    } else if (valor() < mejor) { mejor = valor(); fotos = bs.map((b) => b.pos) }
  }
  return {
    /** Avanza una parte del trabajo. Devuelve el progreso de 0 a 1. */
    avanzar(k: number) {
      const fin = Math.min(VUELTAS, paso + k)
      for (; paso < fin; paso++) probar(T0 * Math.pow(0.35 / T0, paso / VUELTAS) + 0.05)
      return moviles.length ? paso / VUELTAS : 1
    },
    resultado(): Celdas {
      const r: Celdas = {}
      const pos = new Map(bs.map((b, i) => [b, fotos[i]]))
      secs.forEach((s, i) => { r[s.id] = aCeldas(deSec[i].map((b) => ({ area: areas[b.area], dia: Math.floor(pos.get(b)! / T), hora: pos.get(b)! % T, largo: b.largo })), GRADO[s.grado].nivel) })
      return r
    },
  }
}
/**
 * Trabajo completo, por partes para no congelar la pantalla. Desde cero hace hasta tres intentos. Si hay que
 * conservar el horario actual, va de menos a más: primero cambios mínimos y luego más libertad, y al final
 * devuelve a su lugar lo que no hacía falta mover.
 */
export function crearTrabajo(p: Problema, vueltas = 1400000) {
  const planes = p.reglas.conservar && p.actual ? [2, 3, 3.6, 4.2, 5, 6, 7.5, 10, 14, 30].map((calor, i) => ({ calor, vueltas: calor < 14 ? Math.round(vueltas / 3) : vueltas, i: i + 1 })) : [1, 2, 3].map((i) => ({ calor: 30, vueltas, i }))
  let k = 0
  let pulido = false
  let g = crearGenerador(p, planes[0].i, planes[0].vueltas, planes[0].calor)
  let mejor: { c: Celdas; n: number } | null = null
  return {
    /** Avanza y dice cuánto lleva, de 0 a 1, y en qué intento va. */
    avanzar(pasos: number): { listo: boolean; progreso: number; intento: number } {
      const x = g.avanzar(pasos)
      if (x < 1) return { listo: false, progreso: pulido ? 0.8 + x * 0.2 : x * 0.8, intento: k + 1 }
      const c = g.resultado()
      const n = validar(p, c).problemas.length
      if (!mejor || n < mejor.n || (pulido && n === 0)) mejor = { c, n }
      if (pulido) return { listo: true, progreso: 1, intento: k + 1 }
      if (n === 0 && p.reglas.conservar && p.actual) { pulido = true; g = crearGenerador({ ...p, inicio: c }, 9, Math.round(vueltas / 2), 3); return { listo: false, progreso: 0.8, intento: k + 1 } }
      if (n === 0 || ++k >= planes.length) return { listo: true, progreso: 1, intento: Math.min(k + 1, planes.length) }
      g = crearGenerador(p, planes[k].i, planes[k].vueltas, planes[k].calor)
      return { listo: false, progreso: 0, intento: k + 1 }
    },
    resultado: () => mejor?.c ?? g.resultado(),
  }
}
export function generar(p: Problema, vueltas?: number): Celdas {
  const t = crearTrabajo(p, vueltas)
  while (!t.avanzar(200000).listo);
  return t.resultado()
}

/** Lleva un bloque a otro lugar aunque choque, lo fija ahí y reacomoda solo lo necesario. */
export function trabajoMover(p: Problema, c: Celdas, s: Seccion, a: Bloque, b: Bloque) {
  const nivel = GRADO[s.grado].nivel
  const es = (x: Bloque, y: Bloque) => x.dia === y.dia && x.hora === y.hora
  const bl = bloquesDe(c[s.id], nivel).map((x) => (es(x, a) ? { ...x, dia: b.dia, hora: b.hora } : es(x, b) ? { ...x, dia: a.dia, hora: a.hora } : x))
  const fijas = [...p.fijas.filter((f) => f !== `${s.id}|${lugar(a.dia, a.hora)}`), `${s.id}|${lugar(b.dia, b.hora)}`]
  return { fijas, trabajo: crearTrabajo({ ...p, fijas, inicio: { ...c, [s.id]: aCeldas(bl, nivel) }, actual: c, reglas: { ...p.reglas, conservar: true } }) }
}

// ---------- Validador ----------
export interface Revision {
  /** Errores que impiden publicar. */
  problemas: string[]
  temprano: number // % de horas de Matemática y Comunicación antes de las dos últimas
  sol: number // horas de Educación Física en las dos últimas
  huecos: number // horas libres entre clases, promedio semanal por docente
  dobles: number // % de las horas pares de secundaria que van en bloques de dos
  cambios: number // bloques que cambian respecto del horario actual
  bloques: number
}
/** Revisa un horario desde cero, sin usar nada del generador. */
export function validar(p: Problema, c: Celdas): Revision {
  const problemas: string[] = []
  const nombre = (id: string) => { const e = empleado(id); return e ? `${e.nombres} ${e.apellidos.split(' ')[0]}` : id }
  const ocupa = new Map<string, Seccion>()
  const losa = new Map<number, number>()
  const horasDoc = new Map<string, number[]>()
  let [clave, claveBien, sol, sec, secDoble, cambios, total] = [0, 0, 0, 0, 0, 0, 0]
  for (const s of conHorario(p.secciones)) {
    const nivel = GRADO[s.grado].nivel
    const n = horasPorDia(nivel)
    const bl = bloquesDe(c[s.id] ?? '', nivel)
    const antes = new Set(p.actual?.[s.id] ? bloquesDe(p.actual[s.id], nivel).map((b) => `${b.area}|${b.dia}|${b.hora}|${b.largo}`) : [])
    const horas: Record<string, number> = {}
    const dias: Record<string, number[]> = {}
    for (const b of bl) {
      total++
      if (!antes.has(`${b.area}|${b.dia}|${b.hora}|${b.largo}`)) cambios++
      horas[b.area] = (horas[b.area] ?? 0) + b.largo
      if (dias[b.area]?.includes(b.dia)) problemas.push(`${s.nombre} ${nivel}: ${b.area} se repite el ${DIAS_CLASE[b.dia].toLowerCase()}.`)
      ;(dias[b.area] ??= []).push(b.dia)
      const doc = p.docente(s, b.area)
      if (nivel === 'secundaria' && b.largo > 1) secDoble += b.largo
      for (let k = 0; k < b.largo; k++) {
        const x = lugar(b.dia, b.hora + k)
        const otra = ocupa.get(`${doc}|${x}`)
        if (otra) problemas.push(`${nombre(doc)} tiene ${otra.nombre} y ${s.nombre} a la vez: ${textoLugar(x)}.`)
        ocupa.set(`${doc}|${x}`, s)
        if (!horasDoc.has(doc)) horasDoc.set(doc, [])
        horasDoc.get(doc)!.push(x)
        if (p.noDisponible[doc]?.includes(x)) problemas.push(`${nombre(doc)} no está disponible el ${textoLugar(x)} (${s.nombre}).`)
        if (b.area === 'Educación Física') { losa.set(x, (losa.get(x) ?? 0) + 1); if (b.hora + k >= n - 2) sol++ }
        if (b.area === 'Matemática' || b.area === 'Comunicación') { clave++; if (b.hora + k < n - 2) claveBien++ }
      }
    }
    for (const h of nivel === 'secundaria' ? Object.values(horasDe(s.grado, p.libre)) : []) sec += h - (h % 2)
    for (const [area, h] of Object.entries(horasDe(s.grado, p.libre))) if ((horas[area] ?? 0) !== h) problemas.push(`${s.nombre} ${nivel}: ${area} tiene ${horas[area] ?? 0} de ${h} horas.`)
    if (Object.values(horas).reduce((x, y) => x + y, 0) !== 5 * n) problemas.push(`${s.nombre} ${nivel}: quedan horas sin clase.`)
  }
  for (const [x, k] of losa) if (k > p.reglas.losa) problemas.push(`La losa tiene ${k} secciones a la vez: ${textoLugar(x)}.`)
  let huecos = 0
  for (const xs of horasDoc.values()) for (let d = 0; d < 5; d++) { const h = xs.filter((x) => Math.floor(x / T) === d).map((x) => x % T); if (h.length) huecos += Math.max(...h) - Math.min(...h) + 1 - new Set(h).size }
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 100)
  return { problemas, temprano: pct(claveBien, clave), sol, huecos: Math.round((huecos / Math.max(1, horasDoc.size)) * 10) / 10, dobles: pct(secDoble, sec), cambios: p.actual ? cambios : 0, bloques: total }
}

// ---------- Ajuste a mano ----------
/** `imposible`: ni reacomodando el resto se puede (está fijado o el docente no puede ir a esa hora). */
export interface Cambio { b: Bloque; motivo: string; celdas: string; imposible: boolean }
/** Bloques de la misma sección con los que se puede intercambiar uno, y por qué no en los demás casos. */
export function cambiosPosibles(p: Problema, c: Celdas, s: Seccion, a: Bloque): Cambio[] {
  const nivel = GRADO[s.grado].nivel
  const bl = bloquesDe(c[s.id], nivel)
  const otras = new Map<string, Seccion>()
  const losa = new Map<number, number>()
  for (const o of conHorario(p.secciones)) if (o.id !== s.id) for (const b of bloquesDe(c[o.id] ?? '', GRADO[o.grado].nivel)) for (let k = 0; k < b.largo; k++) { const x = lugar(b.dia, b.hora + k); otras.set(`${p.docente(o, b.area)}|${x}`, o); if (b.area === 'Educación Física') losa.set(x, (losa.get(x) ?? 0) + 1) }
  const cabe = (b: Bloque, dia: number, hora: number, fuera: Bloque[]): string => {
    const doc = p.docente(s, b.area)
    const e = empleado(doc)!
    for (let k = 0; k < b.largo; k++) {
      const x = lugar(dia, hora + k)
      const o = otras.get(`${doc}|${x}`)
      if (o) return `${e.nombres} ${e.apellidos.split(' ')[0]} tiene ${o.nombre}`
      if (p.noDisponible[doc]?.includes(x)) return `${e.nombres} ${e.apellidos.split(' ')[0]} no está disponible`
      if (b.area === 'Educación Física' && (losa.get(x) ?? 0) >= p.reglas.losa) return 'La losa está ocupada'
    }
    return bl.some((y) => y.area === b.area && y.dia === dia && !fuera.includes(y)) ? `${b.area} ya está ese día` : ''
  }
  const yo = bl.find((b) => b.dia === a.dia && b.hora === a.hora)!
  return bl.filter((b) => b !== yo && b.largo === yo.largo && b.area !== yo.area).map((b) => {
    const fija = p.fijas.includes(`${s.id}|${lugar(b.dia, b.hora)}`)
    const motivo = fija ? 'Está fijado' : cabe(yo, b.dia, b.hora, [yo, b]) || cabe(b, yo.dia, yo.hora, [yo, b])
    const nuevos = bl.map((x) => (x === yo ? { ...yo, dia: b.dia, hora: b.hora } : x === b ? { ...b, dia: yo.dia, hora: yo.hora } : x))
    const no = p.noDisponible[p.docente(s, yo.area)] ?? []
    return { b, motivo, celdas: motivo ? '' : aCeldas(nuevos, nivel), imposible: fija || Array.from({ length: yo.largo }, (_, k) => lugar(b.dia, b.hora + k)).some((x) => no.includes(x)) }
  })
}

// ---------- Horario con que empieza el año ----------
export const problemaBase = (sede: string): Problema => ({ secciones: seccionesDe(sede), docente: docenteBase, libre: LIBRE_BASE, noDisponible: {}, reglas: REGLAS_BASE, fijas: [] })
const calculados = new Map<string, Celdas>()
/** Ya viene calculado para las sedes de la prueba; si se agrega otra, se genera la primera vez. */
export function horarioBase(sede: string): Celdas {
  if (HORARIO_BASE[sede]) return HORARIO_BASE[sede]
  if (!calculados.has(sede)) calculados.set(sede, generar(problemaBase(sede), 300000))
  return calculados.get(sede)!
}

// ---------- Jornada de inicial ----------
/** Momentos del día en el ciclo II, según las orientaciones del MINEDU: 6 horas pedagógicas. */
export const JORNADA_INICIAL = [
  { inicio: '8:00', fin: '8:30', t: 'Ingreso y asistencia', c: 'gris' }, { inicio: '8:30', fin: '9:30', t: 'Juego libre en sectores', c: 'mint' }, { inicio: '9:30', fin: '10:15', t: 'Unidad didáctica', c: 'lav' },
  { inicio: '10:15', fin: '10:45', t: 'Lonchera', c: 'gris' }, { inicio: '10:45', fin: '11:15', t: 'Juego al aire libre', c: 'gris' }, { inicio: '11:15', fin: '11:40', t: 'Hora del cuento', c: 'peach' },
  { inicio: '11:40', fin: '12:20', t: 'Taller', c: 'sky' }, { inicio: '12:20', fin: '12:50', t: 'Salida', c: 'gris' },
] as const
export const TALLERES_INICIAL = ['Psicomotricidad', 'Música', 'Gráfico plástico', 'Danza', 'Dramatización']
