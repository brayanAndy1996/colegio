// Asistencia del colegio: ausencias prolongadas, ingresos y salidas fuera de hora y registro mensual.
import { FIN_CLASES, diasEntre, esLectivo, fechaMedia, iso, lectivosEntre, nombreMes, sumarDias, ultimoDia } from './base.ts'
import { DIRECCION, SECRETARIA, avisar, falla, horaActual, nuevoId, salir } from './acciones.ts'
import { alumnoPor, alumnosDelAnio, asistenciaPendiente, lista, marcaDe, memo, nombreCorto, nombreLista, seccionPor, todasSecciones, vacantes } from './reglas.ts'
import type { Alumno, Datos, Marca, Seguimiento, TipoSeguimiento } from './tipos.ts'

const enSede = (d: Datos, sede: string) => alumnosDelAnio(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)

// ---------- Ausencias seguidas ----------
export interface Ausencia { a: Alumno; desde: string; clases: number; dias: number; etapa: 'seguir' | 'demuna' | 'retiro'; gestiones: Seguimiento[] }
/** Faltas seguidas sin justificar hasta el último día registrado. */
function seguidas(d: Datos, a: Alumno) {
  let [n, desde] = [0, '']
  for (let f = d.hoy; f >= a.ingreso; f = sumarDias(f, -1)) {
    if (!esLectivo(f)) continue
    const m = marcaDe(d, a, f)
    if (!m) continue
    if (m.e !== 'falta') break
    n++; desde = f
  }
  return { n, desde }
}
export const DIAS_DEMUNA = 15
export const DIAS_RETIRO = 60
export const ausencias = (d: Datos, sede = 'todas'): Ausencia[] => memo(d, `aus${sede}`, () => enSede(d, sede).flatMap((a): Ausencia[] => {
  const { n, desde } = seguidas(d, a)
  if (n < 3) return []
  const dias = diasEntre(desde, d.hoy) + 1
  const gestiones = d.seguimientos.filter((s) => s.alumno === a.id && s.fecha >= desde)
  return [{ a, desde, clases: n, dias, etapa: dias > DIAS_RETIRO ? 'retiro' : dias > DIAS_DEMUNA ? 'demuna' : 'seguir', gestiones }]
}).sort((x, y) => y.dias - x.dias))
export const SEGUIMIENTO: Record<TipoSeguimiento, string> = { llamada: 'Llamada', visita: 'Visita o carta', demuna: 'Aviso a la DEMUNA', retorno: 'Vuelve a clases', retiro: 'Retiro' }
/** RM 010-2026-MINEDU, VIII.2: aun con 60 días sin venir, solo se retira si no quedan vacantes y otra familia pide el lugar. */
export function impideRetiro(d: Datos, a: Alumno): string {
  const s = seccionPor(d, a.seccion)!
  const libres = vacantes(d, d.anio, s.sede, s.grado).libres
  if (libres) return `Hay ${libres} ${libres === 1 ? 'vacante' : 'vacantes'} en su grado: conserva su lugar`
  return d.postulaciones.some((p) => p.anio === d.anio && p.sede === s.sede && p.grado === s.grado && ['recibida', 'citada', 'espera'].includes(p.etapa)) ? '' : 'Nadie espera una vacante en su grado: conserva su lugar'
}
/** Qué corresponde hacer ahora con un alumno que no viene. */
export function siguienteAusencia(x: Ausencia, d?: Datos): string {
  if (!x.gestiones.length) return 'Llamar a la familia'
  if (x.etapa === 'seguir') return 'Insistir con la familia'
  if (!x.gestiones.some((g) => g.tipo === 'demuna')) return 'Informar a la DEMUNA'
  if (x.etapa === 'retiro' && d) { const no = impideRetiro(d, x.a); if (no) return no }
  return x.etapa === 'retiro' ? 'Evaluar el retiro' : 'Esperar respuesta de la DEMUNA'
}
export function seguirAusencia(d: Datos, alumno: string, tipo: TipoSeguimiento, texto: string, por: string, vuelve?: string): Datos {
  const a = alumnoPor(d, alumno)!
  const x = ausencias(d).find((y) => y.a.id === alumno) ?? falla(`${nombreCorto(a)} ya volvió a clases`)
  if (tipo === 'demuna' && x.etapa === 'seguir') falla(`Se informa a la DEMUNA desde los ${DIAS_DEMUNA} días sin respuesta; van ${x.dias}`)
  if (tipo === 'demuna' && !x.gestiones.some((g) => ['llamada', 'visita'].includes(g.tipo))) falla('Antes intenta comunicarte con la familia')
  if (tipo === 'retiro' && x.etapa !== 'retiro') falla(`El retiro procede después de ${DIAS_RETIRO} días seguidos; van ${x.dias}`)
  if (tipo === 'retiro' && !x.gestiones.some((g) => g.tipo === 'demuna')) falla('Falta el aviso a la DEMUNA')
  if (tipo === 'retiro' && impideRetiro(d, a)) falla(impideRetiro(d, a))
  if (tipo === 'retorno' && (!vuelve || vuelve < d.hoy || !esLectivo(vuelve))) falla('Indica qué día de clases vuelve')
  if (texto.trim().length < 5) falla('Anota qué respondió la familia o qué se hizo')
  const r: Datos = { ...d, seguimientos: [{ id: nuevoId('sg'), alumno, tipo, fecha: d.hoy, texto: texto.trim(), por }, ...d.seguimientos], ...(tipo === 'retorno' ? { retornos: { ...d.retornos, [alumno]: vuelve! } } : {}) }
  if (tipo === 'retiro') return salir(r, alumno, 'retiro')
  return tipo === 'retorno' ? avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} vuelve a clases`, `El ${fechaMedia(vuelve!)}. ${texto.trim()}`, { ruta: 'asistencia' }) : r
}

// ---------- Ingresos tarde y salidas antes de hora ----------
export function registrarIngreso(d: Datos, alumno: string, hora: string, por: string): Datos {
  if (!alumno) falla('Elige al estudiante')
  if (!esLectivo(d.hoy)) falla('Hoy no hay clases')
  const a = alumnoPor(d, alumno)!
  const m = marcaDe(d, a, d.hoy)
  if (m?.e === 'tardanza') falla(`Ya figura con ingreso a las ${m.h}`)
  if (m?.e === 'presente') falla(`${a.nombres} ya figura presente`)
  if (!hora || hora < '08:01') falla('Desde las 8:01 es tardanza')
  const h = `${+hora.slice(0, 2) % 12 || 12}:${hora.slice(3)}`
  return avisar({ ...d, asistencia: { ...d.asistencia, [`${d.hoy}|${alumno}`]: { e: 'tardanza', h } } }, a.apoderado, `${a.nombres} llegó tarde`, `Ingresó a las ${h}. Lo registró ${por}.`, { ruta: 'asistencia', alumno })
}
export function registrarSalida(d: Datos, f: { alumno: string; motivo: string; recoge: string }, por: string): Datos {
  if (!f.alumno) falla('Elige al estudiante')
  if (!esLectivo(d.hoy)) falla('Hoy no hay clases')
  const a = alumnoPor(d, f.alumno)!
  const m = marcaDe(d, a, d.hoy)
  if (m && !['presente', 'tardanza'].includes(m.e)) falla(`${a.nombres} no figura presente hoy`)
  if (d.salidas.some((s) => s.alumno === a.id && s.fecha === d.hoy)) falla('Su salida de hoy ya está registrada')
  if (!f.recoge) falla('Elige quién lo recoge')
  if (d.salieron[`${d.hoy}|${a.id}`]) falla(`${a.nombres} ya salió`)
  if (f.motivo.trim().length < 5) falla('Escribe el motivo')
  const s = { id: nuevoId('sa'), alumno: a.id, fecha: d.hoy, hora: horaActual(), motivo: f.motivo.trim(), recoge: f.recoge, por }
  const r = avisar({ ...d, salidas: [s, ...d.salidas], salieron: { ...d.salieron, [`${d.hoy}|${a.id}`]: { hora: s.hora, modo: 'persona', quien: f.recoge, por, antes: s.motivo } } }, a.apoderado, `${a.nombres} salió antes de hora`, `A las ${s.hora}, con ${f.recoge}. ${s.motivo}`, { ruta: 'asistencia', alumno: a.id })
  return avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} salió antes de hora`, `${s.hora} · ${s.motivo}`, { ruta: 'asistencia' })
}

// ---------- Hoy y registro mensual ----------
export function hoyPorSeccion(d: Datos, sede = 'todas') {
  return todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede).map((s) => {
    const l = lista(d, s.id).filter((a) => a.ingreso <= d.hoy)
    const m = l.map((a) => marcaDe(d, a, d.hoy))
    return { s, falta: asistenciaPendiente(d, s.id), total: l.length, faltas: m.filter((x) => x?.e === 'falta' || x?.e === 'justificada').length, tardanzas: m.filter((x) => x?.e === 'tardanza').length }
  })
}
export const recordarAsistencia = (d: Datos): [Datos, number] => {
  const l = hoyPorSeccion(d).filter((x) => x.falta)
  return [l.reduce((r, x) => avisar(r, x.s.tutor, 'Falta tomar asistencia', x.s.nombre, { ruta: 'asistencia' }), d), l.length]
}
/** Último día del mes; en diciembre, el último de clases. */
export const finDeMes = (d: Datos, m: number) => (m === 12 ? FIN_CLASES[d.anio] : iso(d.anio, m, ultimoDia(d.anio, m)))
const letra = (m: Marca | null) => (!m ? '' : m.s ? 'S' : { presente: '•', tardanza: m.j ? 'U' : 'T', falta: 'F', justificada: 'J' }[m.e])
/** Cuadro del mes: una fila por alumno y una columna por día de clase. */
export function hojaMensual(d: Datos, seccion: string, mes: number) {
  const fin = finDeMes(d, mes)
  const dias = lectivosEntre(iso(d.anio, mes, 1), fin < d.hoy ? fin : d.hoy)
  return {
    dias, filas: lista(d, seccion).map((a) => {
      const ms = dias.map((f) => marcaDe(d, a, f))
      const n = (e: Marca['e']) => ms.filter((m) => m?.e === e).length
      return { a, celdas: ms.map(letra), faltas: n('falta'), justificadas: n('justificada'), tardanzas: n('tardanza') }
    }),
  }
}
export function csvAsistencia(d: Datos, seccion: string, mes: number) {
  const h = hojaMensual(d, seccion, mes)
  const c = (v: string | number) => { const t = String(v).replace('•', 'A'); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  return [['DNI', 'Estudiante', ...h.dias.map((f) => +f.slice(8)), 'Faltas', 'Justificadas', 'Tardanzas'], ...h.filas.map((x) => [x.a.id, nombreLista(x.a), ...x.celdas, x.faltas, x.justificadas, x.tardanzas])].map((f) => f.map(c).join(';')).join('\r\n')
}
const clave = (d: Datos, mes: number, s: string) => `${d.anio}-${String(mes).padStart(2, '0')}|${s}`
/** Los meses anteriores a la prueba ya estaban registrados. */
export const enSiagieMes = (d: Datos, s: string, mes: number) => d.siagieAsistencia[clave(d, mes, s)] ?? (d.anio === 2027 && mes <= 4 ? finDeMes(d, mes) : undefined)
/** Meses ya terminados que falta registrar en SIAGIE. */
export const mesesPorRegistrar = (d: Datos, sede = 'todas') => [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((m) => d.hoy > finDeMes(d, m)).flatMap((mes) => {
  const secs = todasSecciones(d).filter((s) => (sede === 'todas' || s.sede === sede) && !enSiagieMes(d, s.id, mes))
  return secs.length ? [{ mes, secs }] : []
})
export function registrarMes(d: Datos, mes: number, secs: string[]): Datos {
  if (d.hoy <= finDeMes(d, mes)) falla(`${nombreMes(mes)} todavía no termina`)
  return { ...d, siagieAsistencia: { ...d.siagieAsistencia, ...Object.fromEntries(secs.map((s) => [clave(d, mes, s), d.hoy])) } }
}
export { DIRECCION, SECRETARIA }
