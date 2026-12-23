// Cierre de notas: revisión de registros, entrega, cierre por sección, rectificación, SIAGIE y recuperación.
import { avisar, faltaTexto, falla, notaValida, nuevoId } from './acciones.ts'
import { fechaMedia } from './base.ts'
import { CONDUCTA, empleado, type Area } from './catalogo.ts'
import {
  NE, SITUACION, alumnoPor, alumnosDelAnio, areasCierre, areasDe, cargoDe, cierreDe, claveNota, comentarioDe, esBaja, fechasCierre, gradoDe, lista,
  nombreCorto, nombreLista, nombrePeriodo, notaAnual, notaArea, notaDe, periodos, quienRegistra, recuperacionDe, registroDe, seccionPor, situacionDe, todasSecciones,
} from './reglas.ts'
import type { Alumno, Datos, NotaReg, Rectificacion, Seccion } from './tipos.ts'

const DIRECCION = '99300002'
const SECRETARIA = '99300001'

// ---------- Revisión de un registro ----------
export interface Falta { a: Alumno; comp: number; tipo: 'nota' | 'texto' }
/** Qué le falta a un registro para poder entregarse y cómo quedaron las notas. */
export function revisarRegistro(d: Datos, per: number, s: Seccion, ar: Area) {
  const faltan: Falta[] = []
  const areas: (number | string)[] = []
  let total = 0
  for (const a of lista(d, s.id)) {
    if (a.ingreso > periodos(d)[per].hasta) continue
    ar.competencias.forEach((_, comp) => {
      total++
      const n = notaDe(d, a, per, ar.nombre, comp)
      if (!n) faltan.push({ a, comp, tipo: 'nota' })
      else if (faltaTexto(n)) faltan.push({ a, comp, tipo: 'texto' })
    })
    const v = notaArea(d, a, per, ar, false)
    if (v !== null && v !== NE) areas.push(v)
  }
  faltan.sort((x, y) => x.comp - y.comp)
  const nums = areas.filter((v): v is number => typeof v === 'number')
  return {
    total, faltan, evaluados: areas.length,
    promedio: nums.length ? Math.round((nums.reduce((x, y) => x + y, 0) / nums.length) * 10) / 10 : null,
    bajas: areas.filter(esBaja).length,
  }
}
export function resumenFaltas(f: Falta[]) {
  const n = f.filter((x) => x.tipo === 'nota').length
  const t = f.length - n
  return [n && `${n} ${n === 1 ? 'nota' : 'notas'}`, t && `${t} ${t === 1 ? 'recomendación' : 'recomendaciones'}`].filter(Boolean).join(' y ')
}
/** Registros a cargo de una cuenta de prueba. */
export const registrosDe = (d: Datos, dni: string) => todasSecciones(d).flatMap((s) => areasCierre(s).filter((ar) => cargoDe(d, s, ar.nombre) === dni).map((ar) => ({ s, ar })))

// ---------- Entrega ----------
const clave = (per: number, s: string, area: string) => `${per}|${s}|${area}`
export function entregarRegistro(d: Datos, per: number, seccion: string, area: string, dni: string): Datos {
  const s = seccionPor(d, seccion)!
  const ar = areasCierre(s).find((x) => x.nombre === area)!
  const f = fechasCierre(d, per)
  if (cierreDe(d, per, seccion)) falla(`El ${nombrePeriodo(d, per)} de ${s.nombre} ya está cerrado`)
  if (d.hoy < f.abre) falla(`La entrega se abre el ${fechaMedia(f.abre)}`)
  if (registroDe(d, per, s, area).estado === 'entregado') falla('Este registro ya está entregado')
  const { faltan } = revisarRegistro(d, per, s, ar)
  if (faltan.length) falla(`Falta completar ${resumenFaltas(faltan)}`)
  // Al entregar, las notas quedan fijas y visibles para la familia
  const notas = { ...d.notas }
  for (const a of lista(d, seccion)) ar.competencias.forEach((_, i) => { const n = notaDe(d, a, per, area, i); if (n) notas[claveNota(a.id, per, area, i)] = { ...n, pub: true } })
  const e = empleado(dni)!
  const r: Datos = { ...d, notas, registros: { ...d.registros, [clave(per, seccion, area)]: { estado: 'entregado', fecha: d.hoy, por: nombreCorto(e) } } }
  return avisar(r, DIRECCION, 'Registro de notas entregado', `${s.nombre} · ${area} · ${nombreCorto(e)}`, { ruta: 'cierre' })
}
export function devolverRegistro(d: Datos, per: number, seccion: string, area: string, obs: string): Datos {
  const s = seccionPor(d, seccion)!
  if (cierreDe(d, per, seccion)) falla('El periodo está cerrado. Corresponde una rectificación.')
  if (registroDe(d, per, s, area).estado !== 'entregado') falla('Ese registro aún no se entrega')
  if (obs.trim().length < 10) falla('Explica qué debe corregirse')
  const r: Datos = { ...d, registros: { ...d.registros, [clave(per, seccion, area)]: { estado: 'observado', fecha: d.hoy, obs: obs.trim() } } }
  const dni = cargoDe(d, s, area)
  return dni ? avisar(r, dni, 'Dirección te devolvió un registro', `${s.nombre} · ${area}: ${obs.trim()}`, { ruta: 'cierre' }) : r
}
/** Recuerda a los docentes los registros que faltan. Devuelve cuántos recibieron el aviso. */
export function recordarRegistros(d: Datos, per: number, faltan: { s: Seccion; area: string }[]): [Datos, number] {
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios } }
  const quienes = new Set<string>()
  const cuentas: Record<string, string[]> = {}
  for (const { s, area } of faltan) {
    const k = `reg|${clave(per, s.id, area)}`
    if (r.recordatorios[k]) continue
    r.recordatorios[k] = d.hoy
    quienes.add(quienRegistra(d, s, area))
    const dni = cargoDe(d, s, area)
    if (dni) (cuentas[dni] ??= []).push(`${s.nombre} (${area})`)
  }
  if (!quienes.size) falla('Ya se les recordó')
  for (const [dni, x] of Object.entries(cuentas)) r = avisar(r, dni, 'Faltan notas por entregar', `${x.join(', ')}. Límite: ${fechaMedia(fechasCierre(d, per).entrega)}.`, { ruta: 'cierre' })
  return [r, quienes.size]
}
export function guardarComentario(d: Datos, alumno: string, per: number, texto: string): Datos {
  if (cierreDe(d, per, alumnoPor(d, alumno)!.seccion)) falla('La libreta ya se entregó')
  return { ...d, comentarios: { ...d.comentarios, [`${alumno}|${per}`]: texto.trim() } }
}

// ---------- Tablero y cierre ----------
export type EstadoSeccion = 'cerrada' | 'lista' | 'espera'
export function tablero(d: Datos, per: number, sede = 'todas') {
  const filas = todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede).map((s) => {
    const regs = areasCierre(s).map((ar) => ({ ar, r: registroDe(d, per, s, ar.nombre) }))
    const entregados = regs.filter((x) => x.r.estado === 'entregado').length
    const cierre = cierreDe(d, per, s.id)
    return { s, regs, entregados, total: regs.length, cierre, estado: (cierre ? 'cerrada' : entregados === regs.length ? 'lista' : 'espera') as EstadoSeccion }
  })
  const faltan = filas.filter((f) => f.estado === 'espera').flatMap((f) => f.regs.filter((x) => x.r.estado !== 'entregado').map((x) => ({ s: f.s, area: x.ar.nombre, r: x.r })))
  return {
    filas, faltan,
    listas: filas.filter((f) => f.estado === 'lista'), cerradas: filas.filter((f) => f.estado === 'cerrada'),
    entregados: filas.reduce((n, f) => n + f.entregados, 0), registros: filas.reduce((n, f) => n + f.total, 0),
  }
}
/** Cierra el periodo en una o más secciones: bloquea las notas y entrega las libretas. */
export function cerrarSecciones(d: Datos, per: number, secciones: string[], dni: string): [Datos, number] {
  const p = periodos(d)[per]
  if (d.hoy <= p.hasta) falla(`El ${nombrePeriodo(d, per)} termina el ${fechaMedia(p.hasta)}. Se puede cerrar desde el día siguiente.`)
  if (!secciones.length) falla('No hay secciones listas para cerrar')
  const por = nombreCorto(empleado(dni)!)
  let r: Datos = { ...d, cierres: { ...d.cierres } }
  for (const id of secciones) {
    const s = seccionPor(d, id)!
    if (cierreDe(d, per, id)) falla(`${s.nombre} ya está cerrada`)
    const falta = areasCierre(s).find((ar) => registroDe(d, per, s, ar.nombre).estado !== 'entregado')
    if (falta) falla(`En ${s.nombre} falta el registro de ${falta.nombre}`)
    r.cierres[`${per}|${id}`] = { fecha: d.hoy, por }
  }
  for (const id of secciones) {
    const fin = per === periodos(d).length - 1
    r = avisar(r, `sec:${id}`, `Libreta del ${nombrePeriodo(d, per)} disponible`, fin ? 'Incluye la situación final del año. Revísala y confirma.' : 'Revísala en Notas y confirma que la viste.', { ruta: 'notas' })
  }
  r = avisar(r, SECRETARIA, 'Notas por registrar en SIAGIE', `${secciones.length} ${secciones.length === 1 ? 'sección' : 'secciones'} del ${nombrePeriodo(d, per)}`, { ruta: 'cierre' })
  return [r, secciones.reduce((n, id) => n + lista(d, id).length, 0)]
}
export const confirmarLibreta = (d: Datos, alumno: string, per: number): Datos => {
  if (!cierreDe(d, per, alumnoPor(d, alumno)!.seccion)) falla('La libreta aún no se entrega')
  return { ...d, recibidas: { ...d.recibidas, [`${per}|${alumno}`]: d.hoy } }
}

// ---------- Rectificación después del cierre ----------
export function pedirRectificacion(d: Datos, dni: string, f: { alumno: string; per: number; area: string; comp: number; a: number | string; rec?: string; motivo: string; sustento?: string }): Datos {
  const a = alumnoPor(d, f.alumno) ?? falla('Elige al alumno')
  const s = seccionPor(d, a.seccion)!
  if (!cierreDe(d, f.per, s.id)) falla('El periodo sigue abierto: corrige la nota en el registro')
  const n = notaDe(d, a, f.per, f.area, f.comp) ?? falla('No hay una nota que corregir')
  notaValida(d, s, f.area, a, { v: f.a })
  if (n.v === f.a) falla('La nota nueva es igual a la actual')
  if (faltaTexto({ v: f.a, pub: true, rec: f.rec })) falla(f.area === CONDUCTA.nombre ? 'La nota nueva es baja: describe la conducta' : 'La nota nueva es baja: agrega la recomendación')
  if (f.motivo.trim().length < 15) falla('Explica el motivo con más detalle')
  if (d.rectificaciones.some((x) => x.estado === 'pendiente' && x.alumno === f.alumno && x.per === f.per && x.area === f.area && x.comp === f.comp)) falla('Ya hay un pedido pendiente para esa nota')
  const x: Rectificacion = { ...f, id: nuevoId('rc'), de: n.v, motivo: f.motivo.trim(), sustento: f.sustento || undefined, rec: f.rec?.trim() || undefined, pide: dni, fecha: d.hoy, estado: 'pendiente' }
  return avisar({ ...d, rectificaciones: [x, ...d.rectificaciones] }, DIRECCION, 'Rectificación de nota por aprobar', `${nombreCorto(a)} · ${f.area}: ${n.v} a ${f.a}`, { ruta: 'cierre' })
}
export function resolverRectificacion(d: Datos, id: string, aprobar: boolean, respuesta: string): Datos {
  const x = d.rectificaciones.find((y) => y.id === id)!
  if (x.estado !== 'pendiente') falla('Ese pedido ya se resolvió')
  if (!aprobar && respuesta.trim().length < 10) falla('Explica por qué no se aprueba')
  const a = alumnoPor(d, x.alumno)!
  let r: Datos = { ...d, rectificaciones: d.rectificaciones.map((y) => (y.id === id ? { ...y, estado: aprobar ? 'aprobada' : 'rechazada', respuesta: respuesta.trim() || undefined, resuelta: d.hoy } : y)) }
  if (aprobar) {
    const n: NotaReg = { v: x.a, pub: true, rec: x.rec }
    const siagieNotas = { ...d.siagieNotas }
    delete siagieNotas[`${x.per}|${a.seccion}`]
    const recibidas = { ...d.recibidas }
    delete recibidas[`${x.per}|${a.id}`]
    r = { ...r, notas: { ...d.notas, [claveNota(a.id, x.per, x.area, x.comp)]: n }, siagieNotas, recibidas }
    r = avisar(r, a.apoderado, `Se corrigió una nota de ${a.nombres}`, `${x.area}, ${nombrePeriodo(d, x.per)}: ${x.de} a ${x.a}. La libreta se actualizó.`, { ruta: 'notas', alumno: a.id })
    r = avisar(r, SECRETARIA, 'Nota corregida por actualizar en SIAGIE', `${nombreCorto(a)} · ${x.area}`, { ruta: 'cierre' })
  }
  return avisar(r, x.pide, aprobar ? 'Rectificación aprobada' : 'Rectificación no aprobada', `${nombreCorto(a)} · ${x.area}${respuesta.trim() ? `: ${respuesta.trim()}` : ''}`, { ruta: 'cierre' })
}

// ---------- SIAGIE ----------
/** Secciones cerradas durante la prueba, o rectificadas, que falta registrar en SIAGIE. */
export function porRegistrar(d: Datos, sede = 'todas') {
  return periodos(d).flatMap((_, per) => todasSecciones(d).filter((s) => (sede === 'todas' || s.sede === sede) && !d.siagieNotas[`${per}|${s.id}`]).flatMap((s) => {
    const cambios = d.rectificaciones.filter((x) => x.estado === 'aprobada' && x.per === per && alumnoPor(d, x.alumno)?.seccion === s.id).length
    return d.cierres[`${per}|${s.id}`] || cambios ? [{ s, per, cambios }] : []
  }))
}
export function registrarSiagie(d: Datos, per: number, seccion: string): Datos {
  if (!cierreDe(d, per, seccion)) falla('Primero dirección cierra el periodo')
  return { ...d, siagieNotas: { ...d.siagieNotas, [`${per}|${seccion}`]: d.hoy } }
}
/** Notas de una sección en columnas, para abrir en Excel. No es el formato oficial de SIAGIE. */
export function archivoNotas(d: Datos, per: number, seccion: string, sep = ';'): string {
  const s = seccionPor(d, seccion)!
  const cols = areasCierre(s).flatMap((ar) => ar.competencias.map((c, i) => ({ ar, c, i })))
  const celda = (v: unknown) => { const t = String(v ?? '').replaceAll('\n', ' '); return t.includes(sep) || t.includes('"') ? `"${t.replaceAll('"', '""')}"` : t }
  const filas = lista(d, seccion).map((a) => [a.id, nombreLista(a), ...cols.map((x) => notaDe(d, a, per, x.ar.nombre, x.i)?.v ?? ''), comentarioDe(d, a, per)])
  return [['DNI', 'Estudiante', ...cols.map((x) => (x.ar === CONDUCTA ? 'Conducta' : `${x.ar.nombre}: ${x.c}`)), 'Comentario del tutor'], ...filas].map((f) => f.map(celda).join(sep)).join('\r\n')
}

// ---------- Fin de año ----------
export function resumenAnual(d: Datos, sede = 'todas') {
  const per = periodos(d).length - 1
  const al = alumnosDelAnio(d).filter((a) => (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) && cierreDe(d, per, a.seccion)).map((a) => ({ a, x: situacionDe(d, a) }))
  const de = (e: string) => al.filter((y) => y.x.estado === e)
  return { total: al.length, promovidos: de('promovido').length, recuperacion: de('recuperacion'), permanecen: de('permanece'), condicionales: al.filter((y) => y.x.condicional), egresan: de('promovido').filter((y) => gradoDe(d, y.a).id === 'S5').length }
}
/** Competencias que un alumno tiene que recuperar, con su nota actual. */
export const porRecuperar = (d: Datos, a: Alumno) =>
  situacionDe(d, a).recuperar.map(({ area, comp }) => ({ area, comp, c: areasDe(d, a).find((x) => x.nombre === area)!.competencias[comp], v: notaAnual(d, a, area, comp)! }))
export function registrarRecuperacion(d: Datos, alumno: string, notas: Record<string, number | string>, dni: string): [Datos, string] {
  const a = alumnoPor(d, alumno)!
  if (situacionDe(d, a).estado !== 'recuperacion') falla(`${nombreCorto(a)} no está en recuperación`)
  if (d.hoy < recuperacionDe(d).evalua) falla(`La recuperación termina el ${fechaMedia(recuperacionDe(d).hasta)} de ${d.anio + 1}. El resultado se registra después.`)
  const s = seccionPor(d, a.seccion)!
  for (const c of porRecuperar(d, a)) {
    const v = notas[`${c.area}|${c.comp}`]
    if (v === undefined || v === '') falla(`Falta la nota de ${c.area}`)
    notaValida(d, s, c.area, a, { v })
  }
  const r: Datos = { ...d, recuperacion: { ...d.recuperacion, [alumno]: { fecha: d.hoy, por: nombreCorto(empleado(dni)!), notas } } }
  const x = situacionDe(r, a)
  const texto = `${SITUACION[x.estado].t}${x.cargo ? `, con ${x.cargo} por subsanar hasta diciembre de ${d.anio + 1}` : ''}`
  return [avisar(r, a.apoderado, `Resultado de la recuperación de ${a.nombres}`, texto, { ruta: 'notas', alumno }), texto]
}
