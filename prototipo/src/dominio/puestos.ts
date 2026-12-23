// Primeros puestos de cada salón. Las notas de un estudiante son datos personales: su familia ve siempre lo suyo,
// y las demás ven un nombre o un promedio solo si esa familia aceptó (Ley 29733 y Opinión Consultiva 39-2021-JUS/DGTAIPD).
import { azar } from './base.ts'
import { GRADO } from './catalogo.ts'
import { falla } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, areasDe, cierreDe, exoneracionDe, lista, memo, nombrePeriodo, notaArea, periodos, seccionPor } from './reglas.ts'
import type { Alumno, Datos, Seccion } from './tipos.ts'

/** Puestos que se muestran y puestos que se pueden compartir. */
export const LUGARES = 5
export const COMPARTE = 3
/** En un salón más pequeño, cinco nombres serían casi todos: se muestran tres. */
export const SALON_PEQUENO = 10
export type Tramo = number | 'anio'
export interface Lugar { a: Alumno; lugar: number; prom: number }

/** Con letras no hay promedio: inicial y 1.° de primaria no tienen puestos. */
export const conLetras = (s: Seccion) => GRADO[s.grado].escala === 'literal'
export const tienePuestos = (d: Datos, s: Seccion) => { const n = GRADO[s.grado].nivel; return d.config.puestos.activo && !conLetras(s) && n !== 'inicial' && d.config.puestos[n] }
/** Solo cuentan los periodos cerrados: con notas a medias, el puesto cambiaría cada día. */
export const cerrados = (d: Datos, seccion: string) => periodos(d).map((_, i) => i).filter((i) => cierreDe(d, i, seccion))
export const nombreTramo = (d: Datos, t: Tramo) => (t === 'anio' ? `Año ${d.anio}` : nombrePeriodo(d, t))

const dos = (n: number) => Math.round(n * 100) / 100
/** Promedio de las áreas de la libreta, con dos decimales. La conducta no cuenta. Sin alguna nota, no hay promedio; un área exonerada no se toma en cuenta. */
export function promedioDe(d: Datos, a: Alumno, t: Tramo): number | null {
  if (t === 'anio') {
    const l = cerrados(d, a.seccion).map((p) => promedioDe(d, a, p))
    return l.length && l.every((x) => x !== null) ? dos((l as number[]).reduce((x, y) => x + y, 0) / l.length) : null
  }
  const l: number[] = []
  for (const ar of areasDe(d, a)) {
    const n = notaArea(d, a, t, ar)
    if (typeof n === 'number') l.push(n)
    else if (!exoneracionDe(d, a, ar.nombre, t)) return null
  }
  return l.length ? dos(l.reduce((x, y) => x + y, 0) / l.length) : null
}
/** Todo el salón en orden. Con el mismo promedio comparten puesto: 1, 2, 3, 3, 5. */
export const orden = (d: Datos, seccion: string, t: Tramo): Lugar[] => memo(d, `pu${seccion}|${t}`, () => {
  if (!cerrados(d, seccion).length || (t !== 'anio' && !cierreDe(d, t, seccion))) return []
  const l = lista(d, seccion).map((a) => ({ a, prom: promedioDe(d, a, t) })).filter((x): x is { a: Alumno; prom: number } => x.prom !== null).sort((x, y) => y.prom - x.prom || x.a.apellidos.localeCompare(y.a.apellidos, 'es'))
  return l.map((x) => ({ ...x, lugar: l.findIndex((y) => y.prom === x.prom) + 1 }))
})
const cuantos = (d: Datos, seccion: string) => (lista(d, seccion).length < SALON_PEQUENO ? COMPARTE : LUGARES)
export const primeros = (d: Datos, seccion: string, t: Tramo) => orden(d, seccion, t).filter((x) => x.lugar <= cuantos(d, seccion))
/** Su lugar, solo si está entre los primeros. Fuera de ellos no se dice en qué puesto quedó. */
export const lugarDe = (d: Datos, a: Alumno, t: Tramo): (Lugar & { con: number }) | null => {
  const l = primeros(d, a.seccion, t)
  const x = l.find((y) => y.a.id === a.id)
  return x ? { ...x, con: l.filter((y) => y.lugar === x.lugar).length - 1 } : null
}
/** Cómo va frente a su periodo anterior, sin comparar con nadie. */
export function avance(d: Datos, a: Alumno, t: Tramo) {
  if (t === 'anio') return null
  const [hoy, antes] = [promedioDe(d, a, t), t > 0 && cierreDe(d, t - 1, a.seccion) ? promedioDe(d, a, t - 1) : null]
  return hoy !== null && antes !== null ? dos(hoy - antes) : null
}
export const mejorArea = (d: Datos, a: Alumno, t: number) => areasDe(d, a).map((x) => ({ t: x.nombre, n: notaArea(d, a, t, x) })).filter((x): x is { t: string; n: number } => typeof x.n === 'number').sort((x, y) => y.n - x.n)[0]

// ---------- Permisos ----------
const propio = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.apoderados[a.apoderado]
/** Ordinal como se lee: 1.er, 2.° y 3.er puesto. */
export const ordinal = (n: number) => `${n}.${n === 1 || n === 3 ? 'er' : '°'}`
export const edadHoy = (d: Datos, a: Alumno) => +d.hoy.slice(0, 4) - +a.nacimiento.slice(0, 4) - (d.hoy.slice(5) < a.nacimiento.slice(5) ? 1 : 0)
/** Sin respuesta cuenta como no. Si el estudiante no quiere, no se muestra aunque su familia acepte. */
export const visible = (d: Datos, a: Alumno) => (propio(d, a) ? d.verPuesto[a.id]?.familia === true && d.verPuesto[a.id]?.alumno !== false : azar(`vp13|${a.id}`) < 0.8)
export function permitirPuesto(d: Datos, alumno: string, si: boolean, dni: string): Datos {
  const a = alumnoPor(d, alumno)!
  if (a.apoderado !== dni && alumno !== dni) falla('Lo decide su familia o el propio estudiante')
  return { ...d, verPuesto: { ...d.verPuesto, [alumno]: { ...d.verPuesto[alumno], ...(alumno === dni ? { alumno: si } : { familia: si }) } } }
}
/** Lo que ve quien mira la lista. `mio`: su propio hijo o él mismo. El colegio ve todo. */
export function paraVer(d: Datos, x: Lugar, mios: string[], colegio = false) {
  const mio = mios.includes(x.a.id)
  const ve = colegio || mio || visible(d, x.a)
  return { lugar: x.lugar, mio, nombre: ve ? `${x.a.nombres} ${x.a.apellidos.split(' ')[0]}` : '', prom: ve && (colegio || mio || d.config.puestos.promedios) ? x.prom : null, reservado: colegio && !visible(d, x.a) }
}
/** Por qué no se puede compartir, o vacío. Solo los tres primeros, y solo su apoderado. */
export function impideCompartir(d: Datos, a: Alumno, t: Tramo): string {
  const x = lugarDe(d, a, t)
  if (!x || x.lugar > COMPARTE) return 'Se comparte cuando está entre los tres primeros'
  return d.verPuesto[a.id]?.alumno === false ? `${a.nombres} prefiere no aparecer. Conversen antes de compartirlo` : ''
}
/** Último periodo cerrado hace poco, para avisar en el inicio. */
export const DIAS_AVISO = 21
export function reciente(d: Datos, a: Alumno): number | null {
  const s = seccionPor(d, a.seccion)
  if (!s || !tienePuestos(d, s)) return null
  const t = cerrados(d, a.seccion).at(-1)
  if (t === undefined) return null
  const f = cierreDe(d, t, a.seccion)!.fecha
  return (Date.parse(d.hoy) - Date.parse(f)) / 86400000 <= DIAS_AVISO ? t : null
}
