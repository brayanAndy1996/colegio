// Reportes de dirección: indicadores por compromiso de gestión escolar, metas, acciones de mejora, informes según quién los lee y Censo Educativo.
// Los cinco compromisos y los indicadores de los dos primeros son oficiales; las metas y las demás medidas las decide cada colegio.
import { FIN_CLASES, INICIO_CLASES, azar, diaSemana, diasEntre, esHabil, fechaDoc, fechaMedia, lectivosEntre, sinTildes, sumarDias } from './base.ts'
import { GRADO, GRADOS, NIVELES, NIVEL_NOMBRE, empleado } from './catalogo.ts'
import { DIRECCION, avisar, falla, nuevoId } from './acciones.ts'
import { visitas } from './acompana.ts'
import { equiposCenso } from './bienes.ts'
import { catalogo, ejemplaresDe } from './biblioteca.ts'
import { materiales } from './textos.ts'
import { estadisticas, publicarComunicado } from './comunicados.ts'
import { APOYO, equipo, legajoDe, parteEntre, publica } from './personal.ts'
import { fichaAlDia } from './salud.ts'
import {
  alumnosDelAnio, anualArea, areasDe, asistio, ausenciasEl, cierreDe, cuotas, gradoDe, hijosDe, marcaDe, matriculadosDelAnio, memo, nivelDe, nombreCorto, nombrePeriodo, notaArea, periodoActual, periodos, plantel, seccionPor, seccionesDocente, situacionDe,
  tarifa, todasSecciones,
} from './reglas.ts'
import type { Alumno, CifraGuardada, Datos, EstadoMeta, GradoId, IndicadorId, Mejora, MetaIndicador, Nivel, Publico, Reporte, Rol, Seccion } from './tipos.ts'

// ---------- Compromisos e indicadores ----------
export type CompromisoId = 1 | 2 | 3 | 4 | 5
/** Nombres del DS 006-2021-MINEDU. Obligan al colegio público; al privado le sirven de guía. */
export const COMPROMISOS: { id: CompromisoId; t: string; oficial: string }[] = [
  { id: 1, t: 'Aprendizajes', oficial: 'Desarrollo integral de las y los estudiantes' },
  { id: 2, t: 'Permanencia', oficial: 'Acceso al sistema educativo hasta culminar la trayectoria educativa' },
  { id: 3, t: 'Condiciones para enseñar', oficial: 'Condiciones operativas que sostienen el servicio educativo' },
  { id: 4, t: 'Práctica docente', oficial: 'Práctica pedagógica orientada al logro de aprendizajes' },
  { id: 5, t: 'Bienestar', oficial: 'Bienestar escolar que promueve el desarrollo integral' },
]
export interface Indicador {
  id: IndicadorId; c: CompromisoId; t: string; /** Es mejor que suba. */ sube: boolean; meta: number
  /** Resultado de 2026 cargado al empezar a usar el sistema. */ base: number
  /** Hasta cuántos puntos de la meta se considera cerca. */ cerca: number
  frase: (v: string) => string; calculo: string; de: string
  ruta: string; ir: string; quien: Publico[]
  /** Se cuenta por sección, por sede o para todo el colegio. */ corte: 'seccion' | 'sede' | 'colegio'
  /** Suma desde el inicio del año: solo se compara con otro año a la misma fecha. */ acumula?: boolean
  /** La meta es para fin de año: antes se mide contra lo que toca a esa fecha. */ ritmo?: boolean
  solo?: 'privada'; oficial?: boolean
}
const TODOS: Publico[] = ['promotoria', 'equipo', 'familias']
export const INDICADORES: Indicador[] = [
  { id: 'logro', c: 1, t: 'Logro esperado o destacado', sube: true, meta: 68, base: 60.4, cerca: 5, frase: (v) => `${v} de las notas están en logro esperado o destacado`, calculo: 'Notas de área de 14 a 20, o con A y AD, entre todas las notas publicadas. No cuenta la conducta.', de: 'notas de área', ruta: 'cierre', ir: 'Notas', quien: TODOS, corte: 'seccion', oficial: true },
  { id: 'inicio', c: 1, t: 'Notas en inicio', sube: false, meta: 5, base: 6.8, cerca: 2, frase: (v) => `${v} de las notas están en inicio`, calculo: 'Notas de área menores a 11, o con C, entre todas las notas publicadas.', de: 'notas de área', ruta: 'cierre', ir: 'Notas', quien: TODOS, corte: 'seccion', oficial: true },
  { id: 'aprobado', c: 1, t: 'Alumnos con todas las áreas aprobadas', sube: true, meta: 80, base: 71.2, cerca: 5, frase: (v) => `${v} de los alumnos aprobó todas las áreas`, calculo: 'Alumnos sin ninguna área menor a 11 o con C, entre los que tienen notas.', de: 'alumnos', ruta: 'alumnos', ir: 'Alumnos', quien: TODOS, corte: 'seccion' },
  { id: 'interrumpen', c: 2, t: 'Alumnos que dejaron de estudiar', sube: false, meta: 0.5, base: 0.7, cerca: 0.5, frase: (v) => (v === '0%' ? 'Ningún alumno dejó de estudiar' : `${v} de los alumnos dejó de estudiar`), calculo: 'Retirados desde el inicio del año, entre los matriculados al empezar las clases. No cuenta a quien se trasladó a otro colegio.', de: 'matriculados al inicio', ruta: 'asistencia', ir: 'Ausencias', quien: TODOS, corte: 'seccion', acumula: true, oficial: true },
  { id: 'ausentismo', c: 2, t: 'Alumnos que faltan demasiado', sube: false, meta: 8, base: 11.5, cerca: 4, frase: (v) => `${v} de los alumnos faltó a una de cada diez clases o más`, calculo: 'Alumnos que faltaron al 10% de los días de clase o más, con o sin justificación. Se mide desde los 10 días de clase.', de: 'alumnos', ruta: 'asistencia', ir: 'Ausencias', quien: TODOS, corte: 'seccion' },
  { id: 'asistencia', c: 3, t: 'Asistencia de alumnos', sube: true, meta: 95, base: 94.1, cerca: 2, frase: (v) => `La asistencia de alumnos fue de ${v}`, calculo: 'Asistencias, también las que llegaron tarde, entre los registros del periodo.', de: 'asistencias', ruta: 'asistencia', ir: 'Asistencia', quien: TODOS, corte: 'seccion' },
  { id: 'tardanza', c: 3, t: 'Llegadas tarde', sube: false, meta: 2, base: 2.9, cerca: 1, frase: (v) => `${v} de las asistencias fue con tardanza`, calculo: 'Tardanzas, justificadas o no, entre las asistencias del periodo.', de: 'asistencias', ruta: 'asistencia', ir: 'Asistencia', quien: TODOS, corte: 'seccion' },
  { id: 'personal', c: 3, t: 'Asistencia del personal', sube: true, meta: 98, base: 98.4, cerca: 1, frase: (v) => `La asistencia del personal fue de ${v}`, calculo: 'Días trabajados entre los días de clase del periodo. Las licencias también restan.', de: 'días de trabajo', ruta: 'personal', ir: 'Personal', quien: ['promotoria'], corte: 'sede' },
  { id: 'cobrado', c: 3, t: 'Pensiones cobradas', sube: true, meta: 95, base: 91.3, cerca: 4, frase: (v) => `Se cobró ${v} de lo que venció en el periodo`, calculo: 'Soles cobrados hasta hoy de las cuotas que vencieron en el periodo. No cuenta lo que cubre una beca.', de: 'soles vencidos', ruta: 'cobranza', ir: 'Cobranza', quien: ['promotoria'], corte: 'seccion', solo: 'privada' },
  { id: 'morosidad', c: 3, t: 'Alumnos con cuotas sin pagar', sube: false, meta: 8, base: 10.6, cerca: 3, frase: (v) => `${v} de los alumnos aún debe una cuota del periodo`, calculo: 'Alumnos con alguna cuota del periodo vencida y sin pagar hasta hoy.', de: 'alumnos', ruta: 'cobranza', ir: 'Cobranza', quien: ['promotoria'], corte: 'seccion', solo: 'privada' },
  { id: 'visitas', c: 4, t: 'Docentes acompañados en el aula', sube: true, meta: 90, base: 84, cerca: 15, frase: (v) => `${v} de los docentes ya recibió una visita de acompañamiento`, calculo: 'Docentes con al menos una visita valorada en el año, entre todos los que dictan clases.', de: 'docentes', ruta: 'acompanamiento', ir: 'Acompañamiento', quien: TODOS, corte: 'sede', acumula: true, ritmo: true },
  { id: 'compromisos', c: 4, t: 'Compromisos docentes cumplidos', sube: true, meta: 80, base: 66, cerca: 10, frase: (v) => (v === '100%' ? 'Se cumplieron todos los compromisos acordados con docentes' : `Se cumplió ${v} de los compromisos acordados con docentes`), calculo: 'Compromisos verificados entre los que ya vencieron en el año.', de: 'compromisos', ruta: 'acompanamiento', ir: 'Acompañamiento', quien: ['promotoria', 'equipo'], corte: 'sede' },
  { id: 'casos', c: 5, t: 'Casos de convivencia resueltos', sube: true, meta: 90, base: 83, cerca: 15, frase: (v) => (v === '100%' ? 'Se resolvieron todos los casos de convivencia' : v === '0%' ? 'Todavía no se resuelve ningún caso de convivencia' : `Se resolvió ${v} de los casos de convivencia`), calculo: 'Casos cerrados hasta hoy entre los que se registraron en el periodo.', de: 'casos', ruta: 'convivencia', ir: 'Convivencia', quien: TODOS, corte: 'seccion' },
  { id: 'salud', c: 5, t: 'Fichas de salud al día', sube: true, meta: 95, base: 81, cerca: 5, frase: (v) => `${v} de los alumnos tiene su ficha de salud confirmada`, calculo: 'Alumnos con la ficha confirmada por su familia este año, a la fecha.', de: 'alumnos', ruta: 'topico', ir: 'Tópico', quien: TODOS, corte: 'seccion' },
  { id: 'leidos', c: 5, t: 'Comunicados leídos por las familias', sube: true, meta: 90, base: 74, cerca: 10, frase: (v) => `Las familias leyeron ${v} de los comunicados`, calculo: 'Lecturas entre envíos de los comunicados del periodo dirigidos a familias.', de: 'envíos', ruta: 'comunicados', ir: 'Comunicados', quien: TODOS, corte: 'colegio' },
]
export const indicador = (id: IndicadorId) => INDICADORES.find((x) => x.id === id)!
export const indicadoresDe = (d: Datos, sede = 'todas', para?: Publico) => INDICADORES.filter((x) => (!x.solo || !publica(d)) && (sede === 'todas' || x.corte !== 'colegio') && (!para || x.quien.includes(para)))

// ---------- Cálculo ----------
type Par = [number, number]
/** Numerador y denominador por sección, por sede (`@sede`) o de todo el colegio (`*`). */
type Cortes = Record<string, Par>
const mas = (c: Cortes, k: string, n: number, t: number) => { const x = (c[k] ??= [0, 0]); x[0] += n; x[1] += t }

// Calcular un periodo recorre todas las asistencias y notas. Lo que se guarda aquí mismo no las cambia, así que se reutiliza el resultado.
const AJENAS = new Set<string>(['ordenTemas', 'sesiones', 'temasPedidos', 'conversaciones', 'casosPsico', 'pedagogicos', 'planes', 'saei', 'metas', 'mejoras', 'reportes', 'motivosRetiro', 'censos', 'avisos', 'comunicados', 'lecturas', 'respuestas', 'firmas', 'hilos', 'tareas', 'entregas', 'reservas', 'corr', 'imagen', 'previo', 'prestamos', 'colaLibros', 'librosNuevos', 'ejemplares', 'retirados', 'porReparar', 'recomendados', 'devueltos', 'textosPrestados', 'pedidosTexto', 'donados', 'devolucionTextos', 'restaurados', 'bajaTextos', 'siagieTextos', 'textosUgel', 'bienes', 'bienesNuevos', 'averias', 'bajas', 'inventarios', 'saldos', 'limites', 'movimientos', 'bloqueos', 'menus', 'almuerzos', 'productos', 'concesion', 'supervisiones', 'quejasComida', 'caes', 'entregasPae', 'consumoPae', 'moviles', 'viajes', 'noVan', 'pedidosMovil', 'tramites', 'emitidos', 'reclamos', 'prorrogas', 'verPuesto'])
const vistos: Datos[] = []
const lugar = (d: Datos) => vistos.findIndex((x) => x === d || (Object.keys(d) as (keyof Datos)[]).every((k) => AJENAS.has(k) || x[k] === d[k]))
/** Si las cifras de estos datos ya se sumaron, la pantalla no necesita avisar que está calculando. */
export const calculado = (d: Datos) => lugar(d) >= 0
function fijo(d: Datos): Datos {
  const i = lugar(d)
  const x = i < 0 ? d : vistos.splice(i, 1)[0]
  vistos.unshift(x)
  vistos.length = Math.min(vistos.length, 3)
  return x
}
/** El número de periodos señala el año completo. */
export const esAnio = (d: Datos, per: number) => per === periodos(d).length
export const rango = (d: Datos, per: number) => (esAnio(d, per) ? { desde: periodos(d)[0].desde, hasta: periodos(d).at(-1)!.hasta } : periodos(d)[per])
export const nombreRango = (d: Datos, per: number) => (esAnio(d, per) ? `año ${d.anio}` : nombrePeriodo(d, per))
const tope = (d: Datos, per: number) => { const { hasta } = rango(d, per); return hasta < d.hoy ? hasta : d.hoy }
/** Periodos que ya empezaron y, desde que termina el último, el año completo. */
export const rangos = (d: Datos) => { const n = periodoActual(d); const r = Array.from({ length: n + 1 }, (_, i) => i); return d.hoy > periodos(d).at(-1)!.hasta ? [...r, periodos(d).length] : r }
/** El último periodo que terminó: es el que toca informar. */
export const porDefecto = (d: Datos) => { const l = rangos(d).filter((p) => d.hoy > rango(d, p).hasta); return l.at(-1) ?? 0 }

const LIMITE_FALTAS = 0.1
/** Con menos días de clase, una sola falta ya parecería demasiado. */
export const DIAS_MINIMOS = 10
/** Un solo recorrido de la asistencia: de aquí salen cuatro medidas. */
const asistenciaDe = (d0: Datos, per: number) => { const d = fijo(d0); return memo(d, `rpA${per}`, () => {
  const [asistencia, tardanza, ausentismo, semanas]: Cortes[] = [{}, {}, {}, {}]
  const faltan: { a: Alumno; n: number; de: number }[] = []
  const dias = lectivosEntre(rango(d, per).desde, tope(d, per))
  // Cada día apunta a su semana; se suma en arreglos para no armar una clave por cada una de las 70 mil marcas
  const lunes = [...new Set(dias.map((f) => sumarDias(f, -((diaSemana(f) + 6) % 7))))]
  const semana = dias.map((f) => lunes.indexOf(sumarDias(f, -((diaSemana(f) + 6) % 7))))
  const cuenta: Record<string, Par[]> = {}
  for (const a of alumnosDelAnio(d)) {
    let [van, tarde, n] = [0, 0, 0]
    const s = seccionPor(d, a.seccion)!
    const suya = (cuenta[`${s.sede}|${GRADO[s.grado].nivel}`] ??= lunes.map(() => [0, 0]))
    dias.forEach((f, i) => {
      const m = marcaDe(d, a, f)
      if (!m) return
      n++
      const vino = asistio(m)
      if (vino) van++
      if (m.e === 'tardanza') tarde++
      const w = suya[semana[i]]
      if (vino) w[0]++
      w[1]++
    })
    if (!n) continue
    mas(asistencia, a.seccion, van, n)
    mas(tardanza, a.seccion, tarde, van)
    if (n < DIAS_MINIMOS) continue
    const mucho = (n - van) / n >= LIMITE_FALTAS
    mas(ausentismo, a.seccion, mucho ? 1 : 0, 1)
    if (mucho) faltan.push({ a, n: n - van, de: n })
  }
  for (const [k, l] of Object.entries(cuenta)) l.forEach((x, i) => { semanas[`${k}|${lunes[i]}`] = x })
  return { asistencia, tardanza, ausentismo, semanas, faltan: faltan.sort((x, y) => y.n / y.de - x.n / x.de) }
}) }
export interface FilaArea { nombre: string; n: number; logro: number; inicio: number }
/** Un solo recorrido de las notas publicadas. */
const notasDe = (d0: Datos, per: number) => { const d = fijo(d0); return memo(d, `rpN${per}`, () => {
  const [logro, inicio, aprobado]: Cortes[] = [{}, {}, {}]
  const areas: Record<string, Record<string, FilaArea>> = {}
  const anual = esAnio(d, per)
  for (const a of alumnosDelAnio(d)) {
    let [n, bien, mal] = [0, 0, 0]
    const sede = seccionPor(d, a.seccion)!.sede
    for (const ar of areasDe(d, a)) {
      const v = anual ? anualArea(d, a, ar) : notaArea(d, a, per, ar)
      if (v === null) continue
      const x = nivelDe(v)
      n++
      if (x === 'A' || x === 'AD') bien++
      if (x === 'C') mal++
      const f = ((areas[sede] ??= {})[ar.nombre] ??= { nombre: ar.nombre, n: 0, logro: 0, inicio: 0 })
      f.n++; if (x === 'A' || x === 'AD') f.logro++; if (x === 'C') f.inicio++
    }
    if (!n) continue
    mas(logro, a.seccion, bien, n); mas(inicio, a.seccion, mal, n); mas(aprobado, a.seccion, mal ? 0 : 1, 1)
  }
  return { logro, inicio, aprobado, areas }
}) }
const dineroDe = (d0: Datos, per: number) => { const d = fijo(d0); return memo(d, `rpD${per}`, () => {
  const [cobrado, morosidad]: Cortes[] = [{}, {}]
  const { desde, hasta } = rango(d, per)
  for (const a of alumnosDelAnio(d)) {
    let [pagado, total, debe] = [0, 0, false]
    for (const c of cuotas(d, a)) {
      if (c.vence < desde || c.vence > hasta || c.estado === 'cubierto' || c.estado === 'programado' || (c.estado === 'pendiente' && c.vence >= d.hoy)) continue
      total += c.monto
      if (c.estado === 'pagado') pagado += c.monto
      if (c.estado === 'vencido') debe = true
    }
    if (total) mas(cobrado, a.seccion, pagado, total)
    mas(morosidad, a.seccion, debe ? 1 : 0, 1)
  }
  return { cobrado, morosidad }
}) }

/** Valores de un indicador en un periodo, con el mayor detalle disponible. */
function cortes(d: Datos, id: IndicadorId, per: number): Cortes {
  switch (id) {
    case 'asistencia': case 'tardanza': case 'ausentismo': return asistenciaDe(d, per)[id]
    case 'logro': case 'inicio': case 'aprobado': return notasDe(d, per)[id]
    case 'cobrado': case 'morosidad': return dineroDe(d, per)[id]
  }
  return memo(d, `rpX${id}${per}`, () => {
    const r: Cortes = {}
    const { desde } = rango(d, per)
    const fin = tope(d, per)
    if (id === 'interrumpen') for (const a of matriculadosDelAnio(d)) { if (a.ingreso <= INICIO_CLASES[d.anio]) mas(r, a.seccion, a.salida === 'retiro' && (a.baja ?? d.hoy) <= fin ? 1 : 0, 1) }
    if (id === 'salud') for (const a of alumnosDelAnio(d)) mas(r, a.seccion, fichaAlDia(d, a) ? 1 : 0, 1)
    if (id === 'casos') for (const i of d.incidencias) if (i.fecha >= desde && i.fecha <= fin && i.tipo !== 'accidente') mas(r, i.seccion, i.estado === 'cerrada' ? 1 : 0, 1)
    if (id === 'leidos') for (const c of d.comunicados) if (c.fecha >= desde && c.fecha <= fin && c.para.tipo !== 'docentes' && !c.anulado) { const e = estadisticas(d, c); mas(r, '*', e.leidos, e.n) }
    if (id === 'personal') for (const s of d.config.sedes) for (const f of parteEntre(d, desde, fin, s.id)) mas(r, `@${s.id}`, f.asistio, f.dias)
    if (id === 'visitas' || id === 'compromisos') {
      const suyas = new Map<string, ReturnType<typeof visitas>>()
      for (const o of visitas(d)) if (!o.par && o.estado !== 'suspendida' && o.fecha <= fin) suyas.set(o.docente, [...(suyas.get(o.docente) ?? []), o])
      for (const s of d.config.sedes) for (const e of plantel(d, s.id)) {
        if (!seccionesDocente(d, e.dni).length) continue
        const l = suyas.get(e.dni) ?? []
        if (id === 'visitas') mas(r, `@${s.id}`, l.some((o) => o.niveles) ? 1 : 0, 1)
        else for (const o of l) for (const c of o.compromisos) if (c.plazo <= fin) mas(r, `@${s.id}`, c.cumplido ? 1 : 0, 1)
      }
    }
    return r
  })
}
const sumar = (c: Cortes, ok: (k: string) => boolean): Par => Object.entries(c).reduce<Par>((t, [k, [n, m]]) => (ok(k) ? [t[0] + n, t[1] + m] : t), [0, 0])
const enSede = (d: Datos, sede: string) => (k: string) => sede === 'todas' || (k[0] === '@' ? k.slice(1) === sede : seccionPor(d, k)?.sede === sede)
const pct = ([n, t]: Par) => (t ? Math.round((n / t) * 1000) / 10 : null)

export const metaDe = (d: Datos, id: IndicadorId) => d.metas[id]?.v ?? indicador(id).meta
/** Parte del año escolar que ya pasó al terminar un periodo. */
const avance = (d: Datos, per: number) => { const { hasta } = rango(d, per); const fin = tope(d, per) < hasta ? tope(d, per) : hasta; return lectivosEntre(INICIO_CLASES[d.anio], fin).length / lectivosEntre(INICIO_CLASES[d.anio], FIN_CLASES[d.anio]).length }
/** La meta que corresponde a ese periodo. */
export const metaEn = (d: Datos, id: IndicadorId, per: number) => (indicador(id).ritmo ? Math.round(metaDe(d, id) * Math.min(1, avance(d, per))) : metaDe(d, id))
export const baseDe = (d: Datos, id: IndicadorId) => d.metas[id]?.base ?? indicador(id).base
export function estadoDe(id: IndicadorId, v: number, meta: number): EstadoMeta {
  const i = indicador(id)
  const falta = i.sube ? meta - v : v - meta
  return falta <= 0 ? 'cumple' : falta <= i.cerca ? 'cerca' : 'lejos'
}
export const ESTADO_META: Record<EstadoMeta, string> = { cumple: 'Cumple la meta', cerca: 'Cerca de la meta', lejos: 'Lejos de la meta' }

export interface Cifra { id: IndicadorId; v: number | null; num: number; den: number; meta: number; estado?: EstadoMeta; antes?: number; contra?: string }
const valor = (d: Datos, id: IndicadorId, per: number, sede: string) => pct(sumar(cortes(d, id, per), enSede(d, sede)))
/** Contra qué se compara: el periodo anterior, el mismo periodo del año pasado o el resultado de 2026 que cargó el colegio. */
function anterior(d: Datos, id: IndicadorId, per: number, sede: string): { v: number; t: string } | null {
  if (per > 0 && !esAnio(d, per)) { const v = valor(d, id, per - 1, sede); return v === null ? null : { v, t: nombrePeriodo(d, per - 1) } }
  if (d.previo) {
    if (d.previo.config.periodo !== d.config.periodo) return null
    const v = valor(d.previo, id, per, sede)
    return v === null ? null : { v, t: esAnio(d, per) ? '2027' : `${nombrePeriodo(d, per)} de 2027` }
  }
  // El resultado de 2026 es de todo el año: lo que se acumula solo se le compara al terminar
  return sede === 'todas' && (!indicador(id).acumula || per >= periodos(d).length - 1) ? { v: baseDe(d, id), t: '2026' } : null
}
export function cifra(d: Datos, id: IndicadorId, per: number, sede = 'todas'): Cifra {
  const [num, den] = sumar(cortes(d, id, per), enSede(d, sede))
  const v = pct([num, den])
  const meta = metaEn(d, id, per)
  const x = anterior(d, id, per, sede)
  return { id, v, num, den, meta, ...(v === null ? {} : { estado: estadoDe(id, v, meta) }), ...(x ? { antes: x.v, contra: x.t } : {}) }
}
export const cifras = (d: Datos, per: number, sede = 'todas', para?: Publico) => indicadoresDe(d, sede, para).map((x) => cifra(d, x.id, per, sede))
/** Los puntos que subió o bajó, y si eso es bueno. */
export function cambio(c: Pick<Cifra, 'id' | 'v' | 'antes'>): { n: number; bueno: boolean } | null {
  if (c.v === null || c.antes === undefined) return null
  const n = Math.round((c.v - c.antes) * 10) / 10
  return { n, bueno: n === 0 || n > 0 === indicador(c.id).sube }
}
export const conPct = (v: number) => `${v.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
export const puntos = (n: number) => { const x = Math.abs(n); return `${x} ${x === 1 ? 'punto' : 'puntos'}` }
/** De 2026 a 2027 cambió la escala: la comparación de notas solo orienta. */
export const otraEscala = (d: Datos, id: IndicadorId, contra?: string) => contra === '2026' && d.anio === 2027 && indicador(id).c === 1

export type Dimension = 'nivel' | 'sede' | 'grado' | 'seccion' | 'area'
export const dimensiones = (d: Datos, id: IndicadorId, sede: string): { id: Dimension; t: string }[] => {
  const i = indicador(id)
  return [
    ...(id === 'logro' || id === 'inicio' ? [{ id: 'area' as const, t: 'Área' }] : []), ...(i.corte === 'seccion' ? [{ id: 'nivel' as const, t: 'Nivel' }] : []), ...(d.config.sedes.length > 1 && sede === 'todas' && i.corte !== 'colegio' ? [{ id: 'sede' as const, t: 'Sede' }] : []),
    ...(i.corte === 'seccion' && id !== 'casos' ? [{ id: 'grado' as const, t: 'Grado' }, { id: 'seccion' as const, t: 'Sección' }] : []),
  ]
}
/** «4.° A de primaria, Central»: sin el nivel, la misma sección se repetiría. */
export function nombreSeccion(d: Datos, id: string, conSede = true) {
  const s = seccionPor(d, id)!
  const n = GRADO[s.grado].nivel
  return `${s.nombre}${n === 'inicial' ? '' : ` de ${n}`}${conSede && d.config.sedes.length > 1 ? `, ${d.config.sedes.find((x) => x.id === s.sede)!.nombre.replace('Sede ', '')}` : ''}`
}
export interface Parte { id: string; t: string; v: number; num: number; den: number }
/** El mismo indicador abierto por nivel, sede, grado, sección o área. En secciones y áreas, primero lo que más hay que mirar. */
export function partes(d: Datos, id: IndicadorId, per: number, sede: string, dim: Dimension): Parte[] {
  const c = cortes(d, id, per)
  const ok = enSede(d, sede)
  const fila = (k: string, t: string, p: Par): Parte[] => { const v = pct(p); return v === null ? [] : [{ id: k, t, v, num: p[0], den: p[1] }] }
  const peor = (l: Parte[]) => l.sort((a, b) => (indicador(id).sube ? a.v - b.v : b.v - a.v))
  if (dim === 'sede') return d.config.sedes.flatMap((s) => fila(s.id, s.nombre, sumar(c, enSede(d, s.id))))
  if (dim === 'nivel') return NIVELES.flatMap((n) => fila(n, NIVEL_NOMBRE[n], sumar(c, (k) => ok(k) && GRADO[seccionPor(d, k)!.grado].nivel === n)))
  if (dim === 'grado') return GRADOS.flatMap((g) => fila(g.id, g.nombre, sumar(c, (k) => ok(k) && seccionPor(d, k)!.grado === g.id)))
  if (dim === 'area') return peor(areasDelPeriodo(d, per, sede).flatMap((a) => fila(a.nombre, a.nombre, [id === 'inicio' ? a.inicio : a.logro, a.n])))
  return peor(Object.entries(c).filter(([k]) => ok(k)).flatMap(([k, p]) => fila(k, nombreSeccion(d, k, sede === 'todas'), p)))
}
export function areasDelPeriodo(d: Datos, per: number, sede = 'todas'): FilaArea[] {
  const r = new Map<string, FilaArea>()
  for (const [s, l] of Object.entries(notasDe(d, per).areas)) if (sede === 'todas' || s === sede) for (const x of Object.values(l)) { const y = r.get(x.nombre) ?? { nombre: x.nombre, n: 0, logro: 0, inicio: 0 }; r.set(x.nombre, { nombre: x.nombre, n: y.n + x.n, logro: y.logro + x.logro, inicio: y.inicio + x.inicio }) }
  return [...r.values()]
}
/** Valor de cada periodo hasta hoy, con el de antes como punto de partida. */
export function serie(d: Datos, id: IndicadorId, sede = 'todas'): { t: string; v: number; previo?: boolean; curso?: boolean }[] {
  const x = anterior(d, id, 0, sede)
  return [...(x ? [{ t: x.t.replace(' bimestre de', ' de').replace(' trimestre de', ' de'), v: x.v, previo: true }] : []), ...Array.from({ length: periodoActual(d) + 1 }, (_, p) => p).flatMap((p) => { const v = valor(d, id, p, sede); return v === null ? [] : [{ t: periodos(d)[p].n, v, ...(d.hoy <= periodos(d)[p].hasta ? { curso: true } : {}) }] })]
}
/** Asistencia semana a semana, por nivel. */
export function semanas(d: Datos, per: number, sede = 'todas') {
  const s = asistenciaDe(d, per).semanas
  const lunes = [...new Set(Object.keys(s).map((k) => k.split('|')[2]))].sort()
  const niveles = NIVELES.filter((n) => Object.keys(s).some((k) => k.split('|')[1] === n && (sede === 'todas' || k.startsWith(`${sede}|`))))
  return { niveles, filas: lunes.map((f) => ({ f, v: Object.fromEntries(niveles.map((n) => [n, pct(sumar(s, (k) => { const [a, b, c] = k.split('|'); return c === f && b === n && (sede === 'todas' || a === sede) })) ?? 0])) as Record<Nivel, number> })) }
}
export const quienesFaltan = (d: Datos, per: number, sede = 'todas') => asistenciaDe(d, per).faltan.filter((x) => sede === 'todas' || seccionPor(d, x.a.seccion)!.sede === sede)

// ---------- Metas ----------
export function ponerMeta(d: Datos, id: IndicadorId, f: { v: string; base?: string; motivo: string }): Datos {
  const n = (t: string) => { const x = Number(t.replace(',', '.')); if (!t.trim() || !Number.isFinite(x) || x < 0 || x > 100) falla('Escribe un porcentaje de 0 a 100'); return Math.round(x * 10) / 10 }
  const v = n(f.v)
  const base = f.base !== undefined && d.anio === 2027 ? n(f.base) : undefined
  const de = metaDe(d, id)
  if (v === de && (base === undefined || base === baseDe(d, id))) falla('No cambiaste nada')
  if (v !== de && f.motivo.trim().length < 5) falla('Escribe por qué cambia la meta')
  const m: MetaIndicador = { ...d.metas[id], v, ...(base !== undefined ? { base } : {}), cambios: v === de ? d.metas[id]?.cambios ?? [] : [{ fecha: d.hoy, de, motivo: f.motivo.trim() }, ...(d.metas[id]?.cambios ?? [])] }
  return { ...d, metas: { ...d.metas, [id]: m } }
}

// ---------- Acciones de mejora ----------
/** Quién puede hacerse cargo. La coordinación no tiene cuenta en la prueba. */
export const RESPONSABLES = ['99300002', 'coordinacion', '99300001', '99300003', '99200001', '99200002']
export const nombreResponsable = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : 'Coordinación académica' }
export type EstadoMejora = 'hecha' | 'vencida' | 'en curso'
/** Lo que queda a cargo de la coordinación se cumple solo al llegar la fecha, casi siempre. */
export const mejoraAlDia = (d: Datos, m: Mejora): Mejora => (m.hecha || m.quien !== 'coordinacion' || d.hoy < m.hasta || azar(`mj${m.id}`) > 0.85 ? m : { ...m, hecha: { fecha: m.hasta, nota: 'Se hizo como estaba previsto.' } })
export const mejorasDe = (d: Datos, id?: IndicadorId) => d.mejoras.filter((m) => !id || m.indicador === id).map((m) => mejoraAlDia(d, m))
export const estadoMejora = (d: Datos, m: Mejora): EstadoMejora => (mejoraAlDia(d, m).hecha ? 'hecha' : m.hasta < d.hoy ? 'vencida' : 'en curso')
export const misMejoras = (d: Datos, dni: string) => mejorasDe(d).filter((m) => m.quien === dni && !m.hecha).sort((a, b) => a.hasta.localeCompare(b.hasta))
export function crearMejora(d: Datos, f: { indicador: IndicadorId; que: string; quien: string; hasta: string }): Datos {
  if (f.que.trim().length < 10) falla('Escribe qué se hará')
  if (!RESPONSABLES.includes(f.quien)) falla('Elige quién se hace cargo')
  if (!f.hasta || f.hasta <= d.hoy) falla('La fecha debe ser después de hoy')
  if (!esHabil(f.hasta)) falla('Elige un día hábil')
  if (f.hasta > `${d.anio}-12-31`) falla(`La acción debe terminar en ${d.anio}`)
  const m: Mejora = { id: nuevoId('me'), indicador: f.indicador, que: f.que.trim(), quien: f.quien, hasta: f.hasta, creada: d.hoy }
  const r = { ...d, mejoras: [m, ...d.mejoras] }
  return empleado(f.quien) && f.quien !== DIRECCION ? avisar(r, f.quien, 'Tienes una acción a tu cargo', `${m.que}. Hasta el ${fechaMedia(m.hasta)}`, { ruta: 'informes' }) : r
}
export function cumplirMejora(d: Datos, id: string, nota: string, dni: string): Datos {
  const m = d.mejoras.find((x) => x.id === id)!
  if (m.hecha) falla('Ya está hecha')
  if (dni !== m.quien && dni !== DIRECCION) falla('La marca quien está a cargo')
  if (nota.trim().length < 10) falla('Cuenta qué se logró')
  const r = { ...d, mejoras: d.mejoras.map((x) => (x.id === id ? { ...x, hecha: { fecha: d.hoy, nota: nota.trim() } } : x)) }
  return dni === DIRECCION ? r : avisar(r, DIRECCION, 'Acción de mejora cumplida', `${nombreResponsable(dni)}: ${m.que}`, { ruta: 'reportes' })
}
export const quitarMejora = (d: Datos, id: string): Datos => { if (d.mejoras.find((m) => m.id === id)?.hecha) falla('Una acción cumplida queda en el registro'); return { ...d, mejoras: d.mejoras.filter((m) => m.id !== id) } }

// ---------- Informes ----------
export const PUBLICOS = (d: Datos): { id: Publico; t: string; que: string }[] => [
  { id: 'promotoria', ...(publica(d) ? { t: 'UGEL', que: 'Todas las cifras del colegio' } : { t: 'Promotoría', que: 'Todas las cifras, también cobranza y asistencia del personal' }) },
  { id: 'equipo', t: 'Docentes y personal', que: publica(d) ? 'Sin la asistencia del personal' : 'Sin cobranza ni asistencia del personal' },
  { id: 'familias', t: publica(d) ? 'Familias y CONEI' : 'Familias', que: 'Solo cifras del colegio completo. Lo que toca a menos de 5 alumnos no se detalla' },
]
export const nombrePublico = (d: Datos, p: Publico) => PUBLICOS(d).find((x) => x.id === p)!.t
export const MINIMO = 5
/** Con menos de cinco casos se podría saber de quién se habla. A la promotoría sí se le da la cifra, sin nombres. */
export const pocos = (c: Pick<Cifra, 'id' | 'num' | 'den'>, para?: Publico) => !!para && para !== 'promotoria' && ['interrumpen', 'casos'].includes(c.id) && ((c.num > 0 && c.num < MINIMO) || (c.den > 0 && c.den < MINIMO))
export const cerradas = (d: Datos, per: number, sede = 'todas') => {
  const l = todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede)
  const p = esAnio(d, per) ? periodos(d).length - 1 : per
  return { total: l.length, faltan: l.filter((s) => !cierreDe(d, p, s.id)).length }
}
const conAntes = (d: Datos, c: Cifra) => (c.antes === undefined || c.antes === c.v || otraEscala(d, c.id, c.contra) ? '' : `; en ${c.contra!.length > 4 ? `el ${c.contra}` : c.contra} fue ${conPct(c.antes)}`)
export interface Destacado { id: IndicadorId; bien: boolean; texto: string }
/** Lo primero que hay que saber: lo que mejor va y lo que más se aleja de su meta. */
export function principal(d: Datos, per: number, sede: string, para: Publico): Destacado[] {
  const l = cifras(d, per, sede, para).filter((c) => c.v !== null && !pocos(c, para)).map((c) => ({ c, d: (indicador(c.id).sube ? c.v! - c.meta : c.meta - c.v!) / indicador(c.id).cerca }))
  const texto = (c: Cifra) => `${indicador(c.id).frase(conPct(c.v!))}${conAntes(d, c)}. La meta ${c.meta === metaDe(d, c.id) ? `es ${indicador(c.id).sube ? 'llegar a' : 'no pasar de'}` : 'a esta fecha es'} ${conPct(c.meta)}.`
  const una = (x: typeof l) => { const v = new Set<number>(); return x.filter((y) => { const k = indicador(y.c.id).c; if (v.has(k)) return false; v.add(k); return true }) }
  return [
    // Primero los resultados (aprendizajes y permanencia); después, lo demás
    ...una(l.filter((x) => x.d >= 0).sort((a, b) => Number(indicador(a.c.id).c > 2) - Number(indicador(b.c.id).c > 2) || b.d - a.d)).sort((a, b) => indicador(a.c.id).c - indicador(b.c.id).c).slice(0, 3).map(({ c }) => ({ id: c.id, bien: true, texto: texto(c) })),
    ...l.filter((x) => x.d < 0).sort((a, b) => a.d - b.d).slice(0, 3).map(({ c }) => ({ id: c.id, bien: false, texto: texto(c) })),
  ]
}
/** Las acciones que van en el informe: las que siguen y las que se cumplieron desde que empezó el periodo. */
const mejorasPara = (d: Datos, per: number, sede: string, para: Publico) => { const ids = new Set(indicadoresDe(d, sede, para).map((x) => x.id)); return mejorasDe(d).filter((m) => ids.has(m.indicador) && (!m.hecha || m.hecha.fecha >= rango(d, per).desde)) }
export const versiones = (d: Datos, para: Publico, per: number, sede: string) => d.reportes.filter((r) => r.para === para && r.per === per && r.sede === sede)
export interface FormInforme { para: Publico; per: number; sede: string; quita?: IndicadorId[]; mensaje: string; motivo?: string; reunion?: { fecha: string; hora: string; lugar: string } }
/** El informe tal como saldría ahora. */
export function borrador(d: Datos, f: FormInforme): Reporte {
  const n = versiones(d, f.para, f.per, f.sede).length
  return {
    id: 'borrador', codigo: `INF-${d.anio}-${String(d.reportes.length + 1).padStart(4, '0')}`, para: f.para, per: f.per, sede: f.sede, fecha: d.hoy, corte: tope(d, f.per), por: DIRECCION, version: n + 1,
    ...(n && f.motivo ? { motivo: f.motivo.trim() } : {}), ...(cerradas(d, f.per, f.sede).faltan ? { preliminar: true } : {}),
    principal: principal(d, f.per, f.sede, f.para).filter((x) => !f.quita?.includes(x.id)).map(({ bien, texto }) => ({ bien, texto })), mensaje: f.mensaje.trim(),
    cifras: cifras(d, f.per, f.sede, f.para).filter((c) => c.v !== null).map((c): CifraGuardada => (pocos(c, f.para) ? { id: c.id, v: 0, num: -1, den: 0, meta: c.meta, estado: c.estado! } : { ...c, v: c.v!, estado: c.estado! })),
    mejoras: mejorasPara(d, f.per, f.sede, f.para).map((m) => ({ que: m.que, quien: nombreResponsable(m.quien), hasta: m.hasta, estado: estadoMejora(d, m) })),
  }
}
/** Un nombre de alumno en un texto que leerán otras familias. */
export function nombraAlumno(d: Datos, texto: string): string {
  const t = ` ${sinTildes(texto).replace(/[^a-zñ ]+/g, ' ').replace(/ +/g, ' ')} `
  const a = alumnosDelAnio(d).find((x) => {
    const [ns, ps] = [sinTildes(x.nombres), sinTildes(x.apellidos)]
    const [n, p] = [ns.split(' ')[0], ps.split(' ')[0]]
    return t.includes(` ${n} `) && [`${n} ${p}`, `${ns} ${p}`, `${ps} ${n}`].some((y) => t.includes(` ${y} `))
  })
  return a ? nombreCorto(a) : ''
}
/** Metas lejanas que todavía no tienen una acción. */
export const sinAccion = (d: Datos, per: number, sede: string, para: Publico) => cifras(d, per, sede, para).filter((c) => c.estado === 'lejos' && !mejorasPara(d, per, sede, para).some((m) => m.indicador === c.id)).map((c) => indicador(c.id))
export function enviarInforme(d: Datos, f: FormInforme): [Datos, Reporte] {
  const { hasta } = rango(d, f.per)
  if (d.hoy <= hasta) falla(`${esAnio(d, f.per) ? 'El año' : `El ${nombrePeriodo(d, f.per)}`} termina el ${fechaMedia(hasta)}. Antes puedes ver el borrador`)
  const { faltan } = cerradas(d, f.per, f.sede)
  if (faltan && f.para === 'familias') falla(`Falta cerrar las notas de ${faltan} ${faltan === 1 ? 'sección' : 'secciones'}. A las familias se les envía con las notas cerradas`)
  if (f.mensaje.trim().length < 30) falla('Escribe el mensaje de dirección')
  const nombrado = f.para === 'promotoria' ? '' : nombraAlumno(d, f.mensaje)
  if (nombrado) falla(`El mensaje nombra a ${nombrado}. Lo leerán muchas personas: quita el nombre`)
  const sin = sinAccion(d, f.per, f.sede, f.para)
  if (sin.length) falla(`Agrega una acción de mejora para: ${sin.map((x) => x.t.toLowerCase()).join(', ')}`)
  const antes = versiones(d, f.para, f.per, f.sede)
  if (antes.length && (f.motivo ?? '').trim().length < 10) falla('Escribe qué cambia en esta versión')
  const r: Reporte = { ...borrador(d, f), id: nuevoId('inf') }
  let x: Datos = { ...d, reportes: [r, ...d.reportes.map((y) => (antes.includes(y) ? { ...y, reemplazado: true } : y))] }
  if (f.para !== 'promotoria') {
    const t = `Informe del ${esAnio(d, f.per) ? `año ${d.anio}` : nombrePeriodo(d, f.per)}${r.version > 1 ? `, versión ${r.version}` : ''}`
    x = publicarComunicado(x, DIRECCION, { para: f.para === 'equipo' ? { tipo: 'docentes' } : f.sede === 'todas' ? { tipo: 'colegio' } : { tipo: 'sede', id: f.sede }, tipo: f.reunion ? 'reunion' : 'general', titulo: t, cuerpo: `${r.motivo ? `Qué cambia: ${r.motivo}\n\n` : ''}${r.mensaje}`, informe: r.id, ...(f.reunion ? { evento: f.reunion } : {}) })[0]
  }
  // El comunicado llega a los docentes; al resto del personal le llega un aviso
  if (f.para === 'equipo') for (const dni of ['99300001', '99300003', '99300004', '99300006']) x = avisar(x, dni, 'Informe del colegio', `${esAnio(d, f.per) ? `Año ${d.anio}` : nombrePeriodo(d, f.per)}: resultados y qué haremos`, { ruta: 'informes' })
  return [x, r]
}
/** Lo que ya no coincide con un informe enviado, por una rectificación o una falta justificada después. */
export function yaNoCoincide(d: Datos, r: Reporte): { id: IndicadorId; de: number; a: number }[] {
  if (r.reemplazado) return []
  return r.cifras.filter((c) => ['logro', 'inicio', 'aprobado', 'asistencia', 'tardanza', 'ausentismo'].includes(c.id)).flatMap((c) => { const v = valor(d, c.id, r.per, r.sede); return v !== null && v !== c.v ? [{ id: c.id, de: c.v, a: v }] : [] })
}
/** Informes que puede leer cada cuenta. */
export function informesPara(d: Datos, dni: string, rol: Rol): Reporte[] {
  if (rol === 'direccion') return d.reportes
  if (rol !== 'apoderado') return d.reportes.filter((r) => r.para === 'equipo')
  const sedes = new Set(hijosDe(d, dni).map((a) => seccionPor(d, a.seccion)!.sede))
  return d.reportes.filter((r) => r.para === 'familias' && (r.sede === 'todas' || sedes.has(r.sede)))
}
/** El último periodo cerrado que todavía no se informó a las familias. */
export const porInformar = (d: Datos): number | null => { const per = porDefecto(d); return d.hoy > rango(d, per).hasta && !cerradas(d, per).faltan && !d.reportes.some((r) => r.para === 'familias' && r.per === per) ? per : null }

// ---------- Censo Educativo ----------
/** Cada servicio (nivel) de cada local llena su propia cédula. */
export interface Cedula {
  seccion: Seccion[]; filas: { g: GradoId; h: number; m: number; secciones: number; neeH: number; neeM: number }[]
  equipos: { t: string; hay: number; sirven: number }[]; libros: number; materiales: { t: string; recibido: number; sobra: number; falta: number }[]
  docentes: number; porHoras: number; licencia: number; auxiliares: number; administrativos: number; pension?: number; empieza: string; termina: string
}
export function cedula(d: Datos, nivel: Nivel, sede: string): Cedula {
  const secs = todasSecciones(d).filter((s) => s.sede === sede && GRADO[s.grado].nivel === nivel)
  const al = alumnosDelAnio(d).filter((a) => a.ingreso <= d.hoy && seccionPor(d, a.seccion)!.sede === sede && gradoDe(d, a).nivel === nivel)
  const eq = equipo(d, sede)
  const doc = eq.filter((e) => e.rol === 'docente' && e.dni !== APOYO && seccionesDocente(d, e.dni).some((s) => s.sede === sede && GRADO[s.grado].nivel === nivel))
  const fuera = new Set(ausenciasEl(d, d.hoy).filter((x) => x.licencia && !x.horas).map((x) => x.dni))
  const pide = GRADOS.filter((g) => g.nivel === nivel && secs.some((s) => s.grado === g.id))
  return {
    equipos: equiposCenso(d, sede).map((x) => ({ t: x.t.varios, hay: x.hay, sirven: x.sirven })), libros: catalogo(d).reduce((n, l) => n + ejemplaresDe(d, l, sede), 0), materiales: materiales(d, sede, pide.map((g) => g.id)).map((x) => ({ t: x.t.titulo, recibido: x.recibido, sobra: x.sobra, falta: x.falta })),
    seccion: secs, docentes: doc.filter((e) => !fuera.has(e.dni)).length, porHoras: doc.filter((e) => !fuera.has(e.dni) && legajoDe(d, e.dni).contrato.tipo === 'parcial').length, licencia: doc.filter((e) => fuera.has(e.dni)).length,
    auxiliares: eq.filter((e) => e.dni === APOYO).length, administrativos: eq.filter((e) => !['docente', 'direccion'].includes(e.rol)).length,
    ...(publica(d) ? {} : { pension: tarifa(d, nivel, d.anio).pension }), empieza: INICIO_CLASES[d.anio], termina: FIN_CLASES[d.anio],
    filas: pide.map((g) => { const l = al.filter((a) => gradoDe(d, a).id === g.id); const h = l.filter((a) => a.sexo === 'M'); const m = l.filter((a) => a.sexo === 'F'); return { g: g.id, h: h.length, m: m.length, secciones: secs.filter((s) => s.grado === g.id).length, neeH: h.filter((a) => a.nee).length, neeM: m.filter((a) => a.nee).length } }),
  }
}
export const MOTIVOS_RETIRO = ['Situación económica', 'Violencia', 'Enfermedad', 'Trabajo infantil', 'Apoyo laboral agrícola', 'Otros']
const SITUACIONES = [
  { id: 'total', t: 'Matrícula total' }, { id: 'promovido', t: 'Promovidos' }, { id: 'recuperacion', t: 'En recuperación' }, { id: 'permanece', t: 'Permanecen en el grado' }, { id: 'traslado', t: 'Trasladados a otro colegio' }, { id: 'retiro', t: 'Retirados' },
] as const
/** Situación de cada estudiante al terminar el año, por grado y sexo. */
export function resultadoEjercicio(d: Datos, nivel: Nivel, sede: string) {
  const al = matriculadosDelAnio(d).filter((a) => a.ingreso <= d.hoy && seccionPor(d, a.seccion)!.sede === sede && gradoDe(d, a).nivel === nivel)
  const de = (a: Alumno) => (a.estado === 'trasladado' ? (a.salida === 'retiro' ? 'retiro' : 'traslado') : situacionDe(d, a).estado)
  const est = al.map((a) => ({ a, e: de(a) }))
  const grados = GRADOS.filter((g) => g.nivel === nivel && al.some((a) => gradoDe(d, a).id === g.id))
  return { grados, filas: SITUACIONES.map((s) => ({ t: s.t, celdas: grados.map((g) => { const l = est.filter((x) => gradoDe(d, x.a).id === g.id && (s.id === 'total' || x.e === s.id)); return { h: l.filter((x) => x.a.sexo === 'M').length, m: l.filter((x) => x.a.sexo === 'F').length } }) })) }
}
export const retirados = (d: Datos) => matriculadosDelAnio(d).filter((a) => a.salida === 'retiro')
export const ponerMotivo = (d: Datos, alumno: string, motivo: string): Datos => { if (!MOTIVOS_RETIRO.includes(motivo)) falla('Elige un motivo de la lista'); return { ...d, motivosRetiro: { ...d.motivosRetiro, [alumno]: motivo } } }
/** Las fechas de cada año las avisa la UGEL. Para la prueba se usan las de 2026. */
export const ABRE_CENSO = (d: Datos) => ({ matricula: `${d.anio}-07-20`, resultado: sumarDias(FIN_CLASES[d.anio], 3) })
export type ParteCenso = keyof ReturnType<typeof ABRE_CENSO>
export function enviarCenso(d: Datos, parte: ParteCenso, por: string): Datos {
  if (d.censos[parte]) falla('Ya se envió')
  if (d.hoy < ABRE_CENSO(d)[parte]) falla(`Se abre el ${fechaDoc(ABRE_CENSO(d)[parte])}`)
  if (parte === 'resultado') {
    if (cerradas(d, periodos(d).length).faltan) falla('Primero hay que cerrar las notas del año')
    const sin = retirados(d).filter((a) => !d.motivosRetiro[a.id])
    if (sin.length) falla(`Anota por qué se retiró ${sin.length === 1 ? 'un estudiante' : `cada uno de los ${sin.length} estudiantes`}`)
  }
  return { ...d, censos: { ...d.censos, [parte]: { fecha: d.hoy, por } } }
}
/** Cuando la prueba salta varios días, las cuentas de ejemplo cumplieron lo que vencía en ese tramo. */
export const saltarReportes = (d: Datos, hasta: string): Datos => ({ ...d, mejoras: d.mejoras.map((m) => (!m.hecha && m.hasta >= d.hoy && m.hasta < hasta && diasEntre(d.hoy, hasta) > 4 ? { ...m, hecha: { fecha: m.hasta, nota: 'Se hizo en los días que la prueba pasó de golpe.' } } : m)) })
