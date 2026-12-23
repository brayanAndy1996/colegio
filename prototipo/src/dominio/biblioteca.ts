// Biblioteca escolar: catálogo por sede, reservas, préstamos, lista de espera, devoluciones y lecturas.
// Los plazos y límites los decide cada colegio. Un libro perdido se repone con otro igual o parecido, también usado: no hay multas.
import { FIN_CLASES, INICIO_CLASES, azar, diasEntre, esHabil, fechaMedia, relativa, semilla, sumarDias, sumarHabiles } from './base.ts'
import { SECRETARIA, avisar, falla, nuevoId } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, alumnosDelAnio, gradoDe, lista, memo, nombreCorto, seccionPor, seccionesDocente } from './reglas.ts'
import { DIAS_PRESTAMO, LIBROS } from './servicios.ts'
import type { Alumno, Datos, Libro, Prestamo, Tono } from './tipos.ts'

export const MAXIMO = 3
export const DIAS_RECOGER = 2
export const catalogo = (d: Datos): Libro[] => [...d.librosNuevos, ...LIBROS]
export const libroPor = (d: Datos, id: string) => catalogo(d).find((l) => l.id === id)!
const sedeDe = (d: Datos, alumno: string) => { const a = alumnoPor(d, alumno); return (a && seccionPor(d, a.seccion)?.sede) ?? d.config.sedes[0].id }
/** Las demás sedes tienen la mitad de ejemplares. Los libros nuevos se suman solo en la suya. */
const comprados = (d: Datos, l: Libro, sede: string) => (d.librosNuevos.includes(l) ? 0 : sede === d.config.sedes[0].id ? l.total : Math.ceil(l.total / 2)) + (d.ejemplares[`${sede}|${l.id}`] ?? 0)
export const ejemplaresDe = (d: Datos, l: Libro, sede: string) => comprados(d, l, sede) - (d.retirados[`${sede}|${l.id}`]?.length ?? 0)
export const enReparacion = (d: Datos, l: Libro, sede: string) => d.porReparar[`${sede}|${l.id}`]?.length ?? 0
export const activo = (p: Prestamo) => p.estado === 'reservado' || p.estado === 'prestado'
const propio = (d: Datos, alumno: string) => { const a = alumnoPor(d, alumno); return !!a && (!a.ejemplo || a.apoderado === ROSA.dni) }
const habil = (f: string) => { let x = f; while (!esHabil(x)) x = sumarDias(x, 1); return x }

// ---------- Préstamos simulados ----------
/** Préstamos de las familias sin cuenta: cada ejemplar entra y sale por semanas, y unos pocos vuelven tarde. */
export const simulados = (d: Datos, sede: string): Prestamo[] => memo(d, `bibsim${sede}`, () => {
  const [ini, fin] = [INICIO_CLASES[d.anio], FIN_CLASES[d.anio]]
  if (d.hoy < ini || d.hoy > fin) return []
  const porNivel = new Map<string, Alumno[]>()
  for (const a of alumnosDelAnio(d)) if (a.ejemplo && a.apoderado !== ROSA.dni && seccionPor(d, a.seccion)!.sede === sede) { const n = gradoDe(d, a).nivel; porNivel.set(n, [...(porNivel.get(n) ?? []), a]) }
  return catalogo(d).filter((l) => !l.sala).flatMap((l) => {
    const suyos = l.niveles.flatMap((n) => porNivel.get(n) ?? [])
    if (!suyos.length) return []
    const cola = d.colaLibros.filter((x) => x.libro === l.id && sedeDe(d, x.alumno) === sede)
    const k0 = `${sede}|${l.id}`
    const reales = d.prestamos.filter((p) => p.libro === l.id && sedeDe(d, p.alumno) === sede)
    const quieta = new Set([...(d.retirados[k0] ?? []), ...(d.porReparar[k0] ?? []), ...reales.filter(activo).map((p) => p.copia ?? 0)])
    let libera = 0
    return Array.from({ length: comprados(d, l, sede) }, (_, c) => c).flatMap((c): Prestamo[] => {
      if (quieta.has(c)) return []
      // Lo que acaba de volver queda libre hasta que alguien nuevo lo pida
      const volvio = reales.filter((p) => (p.copia ?? 0) === c && p.cierra).map((p) => p.cierra!).sort().at(-1) ?? ''
      const dia = diasEntre(ini, d.hoy) + (semilla(`${l.id}${sede}${c}`) % 7)
      const k = Math.floor(dia / 7)
      const desde = sumarDias(d.hoy, -(dia % 7))
      const sale = (n: number) => n >= 0 && azar(`pb${l.id}${sede}${c}|${n}`) < (l.pide ?? 0.45)
      const hecho = (n: number, inicio: string): Prestamo[] => {
        const id = `sim|${l.id}|${sede}|${c}|${n}`
        return d.devueltos[id] || inicio <= volvio ? [] : [{ id, copia: c, libro: l.id, alumno: suyos[semilla(id) % suyos.length].id, desde: inicio < ini ? ini : inicio, vence: habil(sumarDias(inicio, DIAS_PRESTAMO)), estado: 'prestado' }]
      }
      if (sale(k)) {
        // El que vuelve cuando alguien ya esperaba no se presta otra vez: se guarda para esa persona
        if (libera < cola.length && cola[libera].fecha <= desde && cola[libera].fecha < d.hoy) { libera++; return [] }
        return hecho(k, desde)
      }
      return sale(k - 1) && dia % 7 < 6 && azar(`tarde${l.id}${sede}${c}${k}`) < 0.5 ? hecho(k - 1, sumarDias(desde, -7)) : []
    })
  })
})
/** Todo lo que está fuera o reservado en una sede, lo más urgente primero. */
export const enMostrador = (d: Datos, sede = 'todas'): Prestamo[] => memo(d, `bibmos${sede}`, () => [
  ...d.prestamos.filter((p) => activo(p) && (sede === 'todas' || sedeDe(d, p.alumno) === sede)), ...d.config.sedes.filter((s) => sede === 'todas' || s.id === sede).flatMap((s) => simulados(d, s.id)),
].sort((a, b) => a.vence.localeCompare(b.vence)))
export const libres = (d: Datos, l: Libro, sede: string) => ejemplaresDe(d, l, sede) - enReparacion(d, l, sede) - enMostrador(d, sede).filter((p) => p.libro === l.id).length
/** El primer ejemplar que está en el estante. */
function copiaLibre(d: Datos, l: Libro, sede: string) {
  const k = `${sede}|${l.id}`
  const fuera = new Set([...(d.retirados[k] ?? []), ...(d.porReparar[k] ?? []), ...enMostrador(d, sede).filter((p) => p.libro === l.id).map((p) => p.copia ?? 0)])
  for (let c = 0; c < comprados(d, l, sede); c++) if (!fuera.has(c)) return c
  return 0
}
export const vencido = (d: Datos, p: Prestamo) => p.estado === 'prestado' && p.vence < d.hoy
export const suyos = (d: Datos, alumno: string) => d.prestamos.filter((p) => p.alumno === alumno && activo(p))
export const enEspera = (d: Datos, libro: string, sede: string) => d.colaLibros.filter((x) => x.libro === libro && sedeDe(d, x.alumno) === sede)
/** Los libros para el nivel de cada alumno, más los de consulta. */
export const catalogoDe = (d: Datos, a: Alumno) => catalogo(d).filter((l) => l.niveles.includes(gradoDe(d, a).nivel) && ejemplaresDe(d, l, seccionPor(d, a.seccion)!.sede) > 0)

// ---------- Reservar y prestar ----------
function puedeLlevar(d: Datos, a: Alumno, l: Libro) {
  const m = suyos(d, a.id)
  if (l.sala) falla('Es de consulta: se lee en la biblioteca')
  if (m.some((p) => p.libro === l.id)) falla(`${a.nombres} ya lo tiene`)
  if (d.prestamos.some((p) => p.alumno === a.id && p.estado === 'perdido')) falla(`Primero hay que reponer el libro que ${a.nombres} perdió`)
  if (m.some((p) => vencido(d, p))) falla('Primero devuelve el libro que ya venció')
  if (m.length >= MAXIMO) falla(`Hasta ${MAXIMO} libros a la vez`)
}
export function reservar(d: Datos, alumno: string, libro: string): Datos {
  const [a, l] = [alumnoPor(d, alumno)!, libroPor(d, libro)]
  puedeLlevar(d, a, l)
  if (libres(d, l, seccionPor(d, a.seccion)!.sede) < 1) falla('Todos los ejemplares están prestados')
  return { ...d, colaLibros: d.colaLibros.filter((x) => x.libro !== libro || x.alumno !== alumno), prestamos: [{ id: nuevoId('pr'), libro, alumno, copia: copiaLibre(d, l, seccionPor(d, a.seccion)!.sede), vence: sumarHabiles(d.hoy, DIAS_RECOGER), estado: 'reservado' }, ...d.prestamos] }
}
export function esperar(d: Datos, alumno: string, libro: string): Datos {
  const [a, l] = [alumnoPor(d, alumno)!, libroPor(d, libro)]
  puedeLlevar(d, a, l)
  if (libres(d, l, seccionPor(d, a.seccion)!.sede) > 0) falla('Hay un ejemplar libre: resérvalo')
  if (d.colaLibros.some((x) => x.alumno === alumno && x.libro === libro)) falla('Ya está en la lista')
  return { ...d, colaLibros: [...d.colaLibros, { libro, alumno, fecha: d.hoy }] }
}
export const dejarEspera = (d: Datos, alumno: string, libro: string): Datos => ({ ...d, colaLibros: d.colaLibros.filter((x) => x.alumno !== alumno || x.libro !== libro) })
const cambiar = (d: Datos, id: string, x: Partial<Prestamo>): Datos => ({ ...d, prestamos: d.prestamos.map((p) => (p.id === id ? { ...p, ...x } : p)) })
const real = (d: Datos, id: string) => d.prestamos.find((p) => p.id === id)!
export function cancelar(d: Datos, id: string): Datos {
  if (real(d, id).estado !== 'reservado') falla('Ya se entregó')
  return atenderCola({ ...d, prestamos: d.prestamos.filter((p) => p.id !== id) })
}
export function entregar(d: Datos, id: string): Datos {
  const p = real(d, id)
  if (p.estado !== 'reservado') falla('Ya se entregó')
  if (suyos(d, p.alumno).some((x) => vencido(d, x))) falla('Tiene un libro vencido por devolver')
  return cambiar(d, id, { estado: 'prestado', desde: d.hoy, vence: habil(sumarDias(d.hoy, DIAS_PRESTAMO)) })
}
/** Préstamo directo en el mostrador, con el carné. */
export function prestar(d: Datos, alumno: string, libro: string): Datos {
  const r = reservar(d, alumno, libro)
  return entregar(r, r.prestamos[0].id)
}
export function renovar(d: Datos, id: string): Datos {
  const p = real(d, id)
  if (p.renovado) falla('Solo se renueva una vez')
  if (vencido(d, p)) falla('Ya venció: devuélvelo en la biblioteca')
  if (enEspera(d, p.libro, sedeDe(d, p.alumno)).length) falla('Alguien más lo está esperando')
  return cambiar(d, id, { renovado: true, vence: habil(sumarDias(p.vence, DIAS_PRESTAMO)), avisado: undefined })
}
const sumar = (r: Record<string, number[]>, k: string, copia: number) => ({ ...r, [k]: [...(r[k] ?? []), copia] })
const quitar = (r: Record<string, number[]>, k: string, copia: number) => ({ ...r, [k]: (r[k] ?? []).filter((c) => c !== copia) })
export function devolver(d: Datos, id: string, como: 'bien' | 'dañado', nota = ''): Datos {
  const p = enMostrador(d).find((x) => x.id === id)
  if (!p || p.estado !== 'prestado') return falla('Ese préstamo ya se cerró')
  if (como === 'dañado' && nota.trim().length < 5) falla('Escribe qué daño tiene')
  let r: Datos = como === 'dañado' ? { ...d, porReparar: sumar(d.porReparar, `${sedeDe(d, p.alumno)}|${p.libro}`, p.copia ?? 0) } : d
  if (id.startsWith('sim|')) return atenderCola({ ...r, devueltos: { ...r.devueltos, [id]: d.hoy } })
  r = cambiar(r, id, { estado: 'devuelto', como, cierra: d.hoy, ...(nota.trim() ? { nota: nota.trim() } : {}) })
  const a = alumnoPor(d, p.alumno)!
  if (como === 'dañado') r = avisar(r, a.apoderado, `Libro devuelto con daño: ${libroPor(d, p.libro).titulo}`, `${nota.trim()}. Lo repara la biblioteca, no se cobra.`, { ruta: 'biblioteca', alumno: a.id })
  return atenderCola(r)
}
/** El ejemplar reparado vuelve al estante; si no se pudo, sale del catálogo. */
export function reparar(d: Datos, sede: string, libro: string, ok: boolean): Datos {
  const k = `${sede}|${libro}`
  const c = d.porReparar[k]?.[0]
  if (c === undefined) return falla('No hay ejemplares por reparar')
  const r = { ...d, porReparar: quitar(d.porReparar, k, c) }
  return ok ? atenderCola(r) : { ...r, retirados: sumar(d.retirados, k, c) }
}
export function perder(d: Datos, id: string, texto: string): Datos {
  const p = real(d, id)
  if (p.estado !== 'prestado') falla('Ese préstamo ya se cerró')
  if (texto.trim().length < 5) falla('Cuenta qué pasó')
  const k = `${sedeDe(d, p.alumno)}|${p.libro}`
  return avisar({ ...cambiar(d, id, { estado: 'perdido', nota: texto.trim() }), retirados: sumar(d.retirados, k, p.copia ?? 0) }, SECRETARIA, 'Libro perdido', `${nombreCorto(alumnoPor(d, p.alumno)!)}: ${libroPor(d, p.libro).titulo}`, { ruta: 'biblioteca' })
}
/** Se repone con el mismo libro o uno parecido, nuevo o usado. */
export function reponer(d: Datos, id: string, conque: string): Datos {
  const p = real(d, id)
  if (p.estado !== 'perdido') falla('No está pendiente de reponer')
  if (conque.trim().length < 3) falla('Escribe con qué libro se repuso')
  const a = alumnoPor(d, p.alumno)!
  return avisar({ ...cambiar(d, id, { estado: 'devuelto', como: 'repuesto', cierra: d.hoy, nota: conque.trim() }), retirados: quitar(d.retirados, `${sedeDe(d, p.alumno)}|${p.libro}`, p.copia ?? 0) }, a.apoderado, 'Libro repuesto', `Recibimos ${conque.trim()}. ${a.nombres} ya puede pedir libros.`, { ruta: 'biblioteca', alumno: a.id })
}
export const perdidos = (d: Datos) => d.prestamos.filter((p) => p.estado === 'perdido')
export function recordar(d: Datos, ids: string[]): [Datos, number] {
  const l = enMostrador(d).filter((p) => ids.includes(p.id) && vencido(d, p) && d.recordatorios[`lib|${p.id}`] !== d.hoy)
  if (!l.length) falla('Ya enviaste el recordatorio de hoy')
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios, ...Object.fromEntries(l.map((p) => [`lib|${p.id}`, d.hoy])) } }
  for (const p of l) if (propio(d, p.alumno)) { const a = alumnoPor(d, p.alumno)!; r = avisar(r, a.apoderado, `Devuelve ${libroPor(d, p.libro).titulo}`, `Venció ${relativa(p.vence, d.hoy)}. Otros alumnos pueden estar esperándolo.`, { ruta: 'biblioteca', alumno: a.id }) }
  return [r, l.length]
}

// ---------- Lista de espera y paso de los días ----------
/** Si hay un ejemplar libre, se guarda para quien espera primero. */
export function atenderCola(d: Datos): Datos {
  let r = d
  for (const x of d.colaLibros) {
    const a = alumnoPor(r, x.alumno)
    if (!a || libres(r, libroPor(r, x.libro), sedeDe(r, x.alumno)) < 1 || suyos(r, x.alumno).length >= MAXIMO) continue
    const vence = sumarHabiles(r.hoy, DIAS_RECOGER)
    r = avisar({ ...r, colaLibros: r.colaLibros.filter((y) => y !== x), prestamos: [{ id: nuevoId('pr'), libro: x.libro, alumno: x.alumno, copia: copiaLibre(r, libroPor(r, x.libro), sedeDe(r, x.alumno)), vence, estado: 'reservado' }, ...r.prestamos] }, a.apoderado, `Ya llegó ${libroPor(r, x.libro).titulo}`, `Está guardado para ${a.nombres} hasta el ${fechaMedia(vence)}.`, { ruta: 'biblioteca', alumno: a.id })
    if (gradoDe(r, a).nivel === 'secundaria') r = avisar(r, a.id, `Ya llegó ${libroPor(r, x.libro).titulo}`, `Recógelo hasta el ${fechaMedia(vence)}.`, { ruta: 'biblioteca' })
  }
  return r
}
/** Al cambiar de día vencen las reservas, avanza la lista de espera y salen los avisos. */
export function pasarBiblioteca(d: Datos, antes: string): Datos {
  const lejos = diasEntre(antes, d.hoy) > 4
  let r: Datos = d
  for (const p of d.prestamos) {
    const a = alumnoPor(d, p.alumno)
    if (!a) continue
    const t = libroPor(d, p.libro).titulo
    // En un salto de varios días, los libros se devolvieron a tiempo
    if (lejos && p.estado === 'prestado' && p.vence < d.hoy) r = cambiar(r, p.id, { estado: 'devuelto', como: 'bien', cierra: p.vence })
    else if (p.estado === 'reservado' && p.vence < d.hoy) r = avisar({ ...r, prestamos: r.prestamos.filter((x) => x.id !== p.id) }, a.apoderado, 'Venció una reserva', `Nadie recogió ${t}. Puedes reservarlo otra vez.`, { ruta: 'biblioteca', alumno: a.id })
    else if (p.estado === 'prestado' && p.vence < d.hoy && p.avisado !== 'vencido') r = avisar(cambiar(r, p.id, { avisado: 'vencido' }), a.apoderado, `Venció el préstamo de ${t}`, `Devuélvelo para que ${a.nombres} pueda pedir otro.`, { ruta: 'biblioteca', alumno: a.id })
    else if (p.estado === 'prestado' && p.vence <= sumarHabiles(d.hoy, 1) && !p.avisado) r = avisar(cambiar(r, p.id, { avisado: 'pronto' }), a.apoderado, `Devolver ${t}`, `Vence ${relativa(p.vence, d.hoy)}.`, { ruta: 'biblioteca', alumno: a.id })
  }
  return atenderCola(r)
}

// ---------- Catálogo ----------
export function agregarLibro(d: Datos, sede: string, f: { titulo: string; autor: string; categoria: string; niveles: Libro['niveles']; n: string }): Datos {
  const n = Number(f.n)
  if (f.titulo.trim().length < 2) falla('Escribe el título')
  if (f.autor.trim().length < 3) falla('Escribe el autor')
  if (!f.niveles.length) falla('Elige para qué nivel es')
  if (!Number.isInteger(n) || n < 1 || n > 100) falla('Indica cuántos ejemplares llegaron, de 1 a 100')
  const ya = catalogo(d).find((l) => l.titulo.toLowerCase() === f.titulo.trim().toLowerCase())
  const l: Libro = ya ?? { id: nuevoId('l'), titulo: f.titulo.trim(), autor: f.autor.trim(), categoria: f.categoria, niveles: f.niveles, total: 0, color: (['mint', 'peach', 'lav', 'sky', 'rose'] as Tono[])[semilla(f.titulo) % 5], pide: 0.3 }
  return atenderCola({ ...d, librosNuevos: ya ? d.librosNuevos : [l, ...d.librosNuevos], ejemplares: { ...d.ejemplares, [`${sede}|${l.id}`]: (d.ejemplares[`${sede}|${l.id}`] ?? 0) + n } })
}

// ---------- Lecturas ----------
export const leidos = (d: Datos, alumno: string) => d.prestamos.filter((p) => p.alumno === alumno && p.estado === 'devuelto' && p.como !== 'repuesto').sort((a, b) => (b.cierra ?? '').localeCompare(a.cierra ?? ''))
export function opinar(d: Datos, id: string, gusto: number, opinion: string): Datos {
  if (real(d, id).estado !== 'devuelto') falla('Cuéntalo al devolverlo')
  if (gusto < 1 || gusto > 5) falla('Elige cuánto te gustó')
  return cambiar(d, id, { gusto, opinion: opinion.trim() })
}
/** Cuántos libros leyó cada alumno de una sección este año. Los de familias sin cuenta son simulados. */
export const lecturasSeccion = (d: Datos, seccion: string) => lista(d, seccion).map((a) => {
  const semanas = Math.max(0, Math.floor(diasEntre(INICIO_CLASES[d.anio], d.hoy < FIN_CLASES[d.anio] ? d.hoy : FIN_CLASES[d.anio]) / 7))
  const n = propio(d, a.id) ? leidos(d, a.id).length : Math.floor(azar(`lee${a.id}`) ** 1.4 * semanas * 0.45)
  return { a, n, ahora: enMostrador(d, seccionPor(d, seccion)!.sede).filter((p) => p.alumno === a.id && p.estado === 'prestado').map((p) => libroPor(d, p.libro).titulo) }
})
export function recomendar(d: Datos, seccion: string, libro: string, motivo: string, dni: string): Datos {
  if (!seccionesDocente(d, dni).some((s) => s.id === seccion)) falla('Solo a las secciones donde enseñas')
  if (motivo.trim().length < 10) falla('Cuenta por qué lo recomiendas')
  if (d.recomendados.some((x) => x.seccion === seccion && x.libro === libro)) falla('Ya está recomendado a esa sección')
  let r: Datos = { ...d, recomendados: [{ id: nuevoId('rl'), seccion, libro, motivo: motivo.trim(), por: dni, fecha: d.hoy }, ...d.recomendados] }
  for (const a of lista(d, seccion)) if (propio(d, a.id)) r = avisar(r, a.apoderado, `Lectura para ${a.nombres}: ${libroPor(d, libro).titulo}`, motivo.trim(), { ruta: 'biblioteca', alumno: a.id })
  return r
}
export const recomendadosPara = (d: Datos, a: Alumno) => d.recomendados.filter((x) => x.seccion === a.seccion)
/** Lo que un alumno que se fue todavía tiene de la biblioteca. No impide darle sus documentos. */
export const librosDeSalidas = (d: Datos) => d.prestamos.filter((p) => p.estado === 'prestado' && alumnoPor(d, p.alumno)?.estado === 'trasladado')
