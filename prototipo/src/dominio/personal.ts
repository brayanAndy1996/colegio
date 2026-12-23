// Personal del colegio: licencias y permisos, reemplazos, suplencias, legajo, contratos, marcación y asistencia mensual.
// En el colegio privado rige el régimen laboral de la actividad privada; en el público, la Ley de Reforma Magisterial y la UGEL.
import { INICIO_CLASES, azar, diasEntre, enumerar, esHabil, esLectivo, fechaDoc, fechaMedia, habilesHasta, hora12, iso, lectivosEntre, minutos, nombreMes, semilla, sumarDias, sumarHabiles, titulo, ultimoDia, validar } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, PERSONAL, areasAfines, empleado, esDePlanta, type Empleado } from './catalogo.ts'
import { DIRECCION, avisar, falla, nuevoId } from './acciones.ts'
import { HORAS_DIA } from './horario.ts'
import { alumnoPor, ausenciasEl, claveClase, falta, horarioDe, licencias, memo, nombreCorto, plantel, seccionPor, seccionesDocente, suplenciaDe, todasSecciones, type Clase } from './reglas.ts'
import type { Contrato, Datos, Legajo, Licencia, Persona28, Regularizacion, Suplencia, TipoLicencia } from './tipos.ts'

export const APOYO = '99300005'
export const publica = (d: Datos) => d.config.gestion === 'publica'
/** Primera letra en minúscula, sin tocar siglas como CITT. */
export const minus = (t: string) => (/^[A-ZÁÉÍÓÚ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1))
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }

// ---------- Licencias y permisos ----------
export interface Tipo {
  id: TipoLicencia; t: string; que: string
  /** Se paga. */ goce: boolean
  /** Es un derecho: el colegio puede pedir el documento, pero no negarlo. */ derecho: boolean
  /** Máximo de días. Sin valor, según el documento. */ max?: (d: Datos, extra: boolean) => number
  /** El máximo se cuenta en días hábiles. */ habiles?: boolean
  /** Con cuánta anticipación se pide, en días calendario. */ antes: number
  extra?: (d: Datos) => string
  sustento: string
  /** Días hábiles para presentarlo, después de volver o del hecho. */ plazo: number
  porHoras?: boolean; solo?: 'publica'
}
export const TIPOS: Tipo[] = [
  { id: 'medico', t: 'Descanso médico', que: 'Enfermedad o accidente. Puedes avisar el mismo día', goce: true, derecho: true, antes: 0, sustento: 'Certificado médico o CITT', plazo: 2 },
  { id: 'cita', t: 'Cita médica, por horas', que: 'Vuelves con la constancia de atención', goce: true, derecho: true, antes: 1, sustento: 'Constancia de atención', plazo: 1, porHoras: true },
  { id: 'duelo', t: 'Fallecimiento de un familiar', que: 'Avisa por cualquier medio; los documentos van al volver', goce: true, derecho: true, antes: 0, max: (d, x) => (publica(d) ? (x ? 15 : 8) : x ? 10 : 5), extra: (d) => (publica(d) ? 'El sepelio es en otra provincia' : 'Es en otra ciudad: se suma el viaje'), sustento: 'Acta de defunción y documento del vínculo', plazo: 2 },
  { id: 'grave', t: 'Familiar grave', que: 'Hijos, padres, cónyuge o conviviente en estado grave o terminal', goce: true, derecho: true, antes: 0, max: () => 7, sustento: 'Certificado médico del familiar y documento del vínculo', plazo: 2 },
  { id: 'maternidad', t: 'Maternidad', que: '49 días antes y 49 después del parto', goce: true, derecho: true, antes: 15, max: (_, x) => (x ? 128 : 98), extra: () => 'Parto múltiple o bebé con discapacidad', sustento: 'CITT con la fecha probable de parto', plazo: 0 },
  { id: 'paternidad', t: 'Paternidad', que: 'Días seguidos desde el nacimiento o el alta', goce: true, derecho: true, antes: 0, max: (_, x) => (x ? 20 : 10), extra: () => 'Parto múltiple o prematuro', sustento: 'Acta o certificado de nacimiento', plazo: 2 },
  { id: 'oncologico', t: 'Examen preventivo de cáncer', que: 'Hasta dos días hábiles al año', goce: true, derecho: true, antes: 5, max: () => 2, habiles: true, sustento: 'Constancia de atención', plazo: 3 },
  { id: 'citacion', t: 'Citación judicial o policial', que: 'El tiempo que dure la diligencia', goce: true, derecho: true, antes: 1, max: () => 3, sustento: 'Constancia de asistencia', plazo: 1 },
  { id: 'onomastico', t: 'Onomástico', que: 'El día de tu cumpleaños o el siguiente día hábil', goce: true, derecho: true, antes: 1, max: () => 1, sustento: '', plazo: 0, solo: 'publica' },
  { id: 'capacitacion', t: 'Capacitación', que: 'Cursos o talleres relacionados con tu trabajo', goce: true, derecho: false, antes: 3, max: () => 5, sustento: 'Constancia de participación', plazo: 5, porHoras: true },
  { id: 'personal', t: 'Motivo personal', que: 'Sin pago. Dirección decide según las clases', goce: false, derecho: false, antes: 1, max: () => 30, sustento: '', plazo: 0, porHoras: true },
]
export const tipoDe = (id: TipoLicencia) => TIPOS.find((x) => x.id === id)!
export const tiposPara = (d: Datos) => TIPOS.filter((x) => !x.solo || publica(d))
/** Días que cubre, incluidos los fines de semana. */
export const diasLic = (l: Pick<Licencia, 'desde' | 'hasta'>) => diasEntre(l.desde, l.hasta) + 1
export const textoHoras = (h: [number, number]) => `${HORAS_DIA[h[0]][0]} a ${HORAS_DIA[h[1]][1]}`
export const cuandoLic = (l: Pick<Licencia, 'desde' | 'hasta' | 'horas'>) => (l.desde === l.hasta ? `${fechaMedia(l.desde)}${l.horas ? `, ${textoHoras(l.horas)}` : ''}` : `${fechaMedia(l.desde)} al ${fechaMedia(l.hasta)} · ${diasLic(l)} días`)
const suyas = (d: Datos, dni: string) => licencias(d).filter((l) => l.dni === dni && !['rechazada', 'anulada'].includes(l.estado))
/** Días de descanso médico del año. Los primeros 20 los paga el colegio (o la UGEL); desde el 21, EsSalud. */
export const diasMedicos = (d: Datos, dni: string) => suyas(d, dni).filter((l) => l.tipo === 'medico').reduce((n, l) => n + diasLic(l), 0)
export const A_CARGO = 20
/** Última fecha para entregar el documento. */
export const limiteSustento = (l: Licencia) => sumarHabiles(l.tipo === 'medico' ? l.desde : l.hasta, tipoDe(l.tipo).plazo)
export const debeSustento = (d: Datos, l: Licencia) => !!tipoDe(l.tipo).sustento && !l.doc && falta(l) && l.desde <= d.hoy
/** Sin el documento a tiempo, los días no se pagan. */
export const sinSustento = (d: Datos, l: Licencia) => debeSustento(d, l) && limiteSustento(l) < d.hoy
export type FormLicencia = Pick<Licencia, 'tipo' | 'desde' | 'hasta' | 'horas' | 'motivo' | 'extra' | 'doc'>
export function pedirLicencia(d: Datos, dni: string, f: FormLicencia): Datos {
  const t = tipoDe(f.tipo)
  const hasta = f.horas ? f.desde : f.hasta
  if (hasta < f.desde) falla('Revisa las fechas')
  if (f.horas && f.horas[1] < f.horas[0]) falla('Revisa las horas')
  if (f.horas && !t.porHoras) falla('Esta licencia es por días')
  if (!esHabil(f.desde)) falla('Empieza en un día laborable')
  if (t.antes === 0) { if (f.desde < d.hoy && habilesHasta(f.desde, d.hoy) > 2) falla('Se avisa hasta dos días hábiles después del hecho') }
  else if (diasEntre(d.hoy, f.desde) < t.antes) falla(`Se pide con ${t.antes} ${t.antes === 1 ? 'día' : 'días'} de anticipación: desde el ${fechaMedia(sumarDias(d.hoy, t.antes))}`)
  const dias = t.habiles ? habilesHasta(sumarDias(f.desde, -1), hasta) : diasLic({ desde: f.desde, hasta })
  const max = t.max?.(d, !!f.extra)
  if (max && dias > max) falla(`Son hasta ${max} días ${t.habiles ? 'hábiles' : 'calendario'}`)
  if (t.id === 'oncologico' && suyas(d, dni).some((l) => l.tipo === 'oncologico')) falla('Ya usaste los días de este año')
  if (!t.derecho && f.motivo.trim().length < 5) falla('Explica el motivo')
  if (t.id === 'personal' && !f.horas && publica(d) && legajoDe(d, dni).contrato.tipo !== 'nombrado') falla('La licencia sin pago por motivo personal es solo para docentes nombrados')
  if (t.id === 'maternidad' && !f.doc) falla('Adjunta el CITT con la fecha probable de parto')
  if (suyas(d, dni).some((l) => l.desde <= hasta && l.hasta >= f.desde && (!l.horas || !f.horas || (l.horas[0] <= f.horas[1] && l.horas[1] >= f.horas[0])))) falla('Ya tienes una licencia o un permiso en esas fechas')
  const l: Licencia = { ...f, hasta, motivo: f.motivo.trim(), id: nuevoId('lc'), dni, pedida: d.hoy, estado: 'pedida', ...(f.doc ? { sustentada: d.hoy } : {}) }
  const urge = f.desde <= d.hoy
  return avisar({ ...d, licencias: [l, ...d.licencias] }, DIRECCION, urge ? `Hoy no viene ${quien(dni)}` : `${t.t}: ${quien(dni)}`, `${cuandoLic(l)}${urge ? '. Falta cubrir sus clases' : ''}`, { ruta: 'personal' })
}
const ponerLic = (d: Datos, id: string, x: Partial<Licencia>): Datos => ({ ...d, licencias: d.licencias.map((l) => (l.id === id ? { ...l, ...x } : l)) })
const lic = (d: Datos, id: string) => licencias(d).find((l) => l.id === id)!
/** En el público, las licencias por días las resuelve la UGEL; los permisos por horas, dirección con papeleta. */
export const vaALaUgel = (d: Datos, l: Pick<Licencia, 'horas'>) => publica(d) && !l.horas
export function aprobarLicencia(d: Datos, id: string): Datos {
  const l = lic(d, id)
  if (!['pedida', 'observada'].includes(l.estado)) falla('Ya se respondió')
  const u = vaALaUgel(d, l)
  if (u && l.tipo !== 'personal' && tipoDe(l.tipo).sustento && !l.doc && l.tipo !== 'medico' && l.tipo !== 'duelo' && l.tipo !== 'capacitacion' && l.desde <= d.hoy) falla(`Falta el documento: ${minus(tipoDe(l.tipo).sustento)}`)
  const r = ponerLic(d, id, u ? { estado: 'ugel', remitida: d.hoy, respuesta: undefined } : { estado: 'aprobada', respuesta: undefined })
  return avisar(r, l.dni, u ? 'Tu licencia fue a la UGEL' : `${tipoDe(l.tipo).t}: aprobado`, `${cuandoLic(l)}${u ? `. Responde en ${5} días hábiles` : ''}`, { ruta: 'mi-trabajo' })
}
export function observarLicencia(d: Datos, id: string, texto: string): Datos {
  if (texto.trim().length < 5) falla('Escribe qué falta')
  const l = lic(d, id)
  return avisar(ponerLic(d, id, { estado: 'observada', respuesta: texto.trim() }), l.dni, `Falta algo en tu pedido: ${tipoDe(l.tipo).t.toLowerCase()}`, texto.trim(), { ruta: 'mi-trabajo', canal: 'correo' })
}
export function rechazarLicencia(d: Datos, id: string, texto: string): Datos {
  const l = lic(d, id)
  if (tipoDe(l.tipo).derecho) falla('Es un derecho del trabajador: puedes pedir el documento, pero no negarlo')
  if (texto.trim().length < 5) falla('Escribe el motivo')
  return avisar(ponerLic(d, id, { estado: 'rechazada', respuesta: texto.trim() }), l.dni, `${tipoDe(l.tipo).t}: no aprobado`, texto.trim(), { ruta: 'mi-trabajo', canal: 'correo' })
}
export function sustentar(d: Datos, id: string, archivo: string): Datos {
  if (!archivo) falla('Adjunta el documento')
  const l = lic(d, id)
  return avisar(ponerLic(d, id, { doc: archivo, sustentada: d.hoy, ...(l.estado === 'observada' ? { estado: 'pedida' as const } : {}) }), DIRECCION, `Documento de ${quien(l.dni)}`, `${tipoDe(l.tipo).t} · ${archivo}`, { ruta: 'personal' })
}
export function anularLicencia(d: Datos, id: string): Datos {
  const l = lic(d, id)
  if (l.desde <= d.hoy) falla('Ya empezó: conversa con dirección')
  const limpia = Object.fromEntries(Object.entries(d.coberturas).filter(([k, c]) => !(c.titular === l.dni && k.slice(0, 10) >= l.desde && k.slice(0, 10) <= l.hasta)))
  return avisar({ ...ponerLic(d, id, { estado: 'anulada' }), coberturas: limpia }, DIRECCION, `${quien(l.dni)} anuló su pedido`, `${tipoDe(l.tipo).t} · ${cuandoLic(l)}`, { ruta: 'personal' })
}
export const porResponder = (d: Datos) => licencias(d).filter((l) => l.estado === 'pedida')

// ---------- Reemplazos del día ----------
export interface SinDocente { clave: string; c: Clase; largo: number; seccion: string; nombre: string; titular: string; area: string }
const esInicial = (d: Datos, s: string) => GRADO[seccionPor(d, s)!.grado].nivel === 'inicial'
/** Clases que pierde cada ausente en una fecha. En inicial, la jornada completa cuenta como una. */
export const clasesAusentes = (d: Datos, fecha: string, sede = 'todas'): SinDocente[] => memo(d, `ca${fecha}${sede}`, () => {
  if (!ausenciasEl(d, fecha).length) return []
  return todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede).flatMap((s) => {
    const l = horarioDe(d, s, fecha).filter((c) => c.titular)
    return (esInicial(d, s.id) ? l.slice(0, 1) : l).map((c) => ({ clave: claveClase(d, c, fecha), c, largo: esInicial(d, s.id) ? 7 : c.largo, seccion: s.id, nombre: s.nombre, titular: c.dniTitular!, area: esInicial(d, s.id) ? 'Toda la jornada' : c.area }))
  }).sort((x, y) => x.c.hora - y.c.hora)
})
export const porCubrir = (d: Datos, fecha = d.hoy, sede = 'todas') => clasesAusentes(d, fecha, sede).filter((x) => x.c.cubre === 'falta')
/** Fechas próximas con alguna ausencia, empezando por hoy. */
export const fechasConAusencias = (d: Datos, dias = 15) => { const r: string[] = []; for (let f = d.hoy; diasEntre(d.hoy, f) <= dias * 1.5 && r.length < 8; f = sumarDias(f, 1)) if (f === d.hoy || (esLectivo(f) && clasesAusentes(d, f).length)) r.push(f); return r }
/** Bloques ocupados de cada docente en una fecha: sus clases y los reemplazos que ya tiene. */
const ocupados = (d: Datos, fecha: string) => memo(d, `ocu${fecha}`, () => {
  const m = new Map<string, Set<number>>()
  const poner = (dni: string, h: number, largo: number) => { if (!m.has(dni)) m.set(dni, new Set()); for (let k = 0; k < largo; k++) m.get(dni)!.add(h + k) }
  for (const s of todasSecciones(d)) { const ini = esInicial(d, s.id); for (const c of horarioDe(d, s, fecha)) if (c.color !== 'gris' && c.dni) poner(c.dni, ini ? 0 : c.hora, ini ? 7 : c.largo) }
  // Quien pidió permiso por horas tampoco puede reemplazar en ellas
  for (const x of ausenciasEl(d, fecha)) poner(x.dni, x.horas?.[0] ?? 0, x.horas ? x.horas[1] - x.horas[0] + 1 : 7)
  return m
})
const semanaDe = (f: string) => { let l = f; while (new Date(`${l}T12:00:00Z`).getUTCDay() !== 1) l = sumarDias(l, -1); return l }
/** Reemplazos que ya tiene alguien en la semana de esa fecha. */
export const reemplazosSemana = (d: Datos, dni: string, fecha: string) => { const l = semanaDe(fecha); const v = sumarDias(l, 6); return Object.entries(d.coberturas).filter(([k, c]) => c.dni === dni && k.slice(0, 10) >= l && k.slice(0, 10) <= v).length }
export interface Candidato { e: Empleado; modo: 'dicta' | 'acompaña'; por: string; semana: number; lleno: boolean }
/** Quiénes están libres a esa hora en la misma sede. Primero, quienes pueden dictar la clase. */
export function candidatos(d: Datos, fecha: string, x: SinDocente): Candidato[] {
  const sede = seccionPor(d, x.seccion)!.sede
  const o = ocupados(d, fecha)
  const libre = (dni: string) => { const s = o.get(dni); if (!s) return true; for (let k = 0; k < x.largo; k++) if (s.has(x.c.hora + k)) return false; return true }
  const suyos = new Set(todasSecciones(d).filter((s) => s.id === x.seccion).flatMap((s) => [0, 1, 2, 3, 4].flatMap((n) => horarioDe(d, s, sumarDias(semanaDe(fecha), n)).map((c) => c.dniTitular ?? c.dni))))
  const l = plantel(d, sede).filter((e) => e.dni !== x.titular && libre(e.dni) && !d.suplencias.some((s) => s.titular === e.dni && s.desde <= fecha && fecha <= s.hasta)).map((e): Candidato => {
    const area = !!e.area && areasAfines(x.area).includes(e.area)
    const semana = reemplazosSemana(d, e.dni, fecha)
    return { e, modo: area ? 'dicta' : 'acompaña', por: area ? `Enseña ${e.area}` : suyos.has(e.dni) ? 'Conoce a la sección' : 'Libre a esa hora', semana, lleno: semana >= d.config.personal.reemplazos }
  })
  // El auxiliar y dirección acompañan cuando no hay docentes libres
  for (const dni of [APOYO, DIRECCION]) if (libre(dni) && (dni === DIRECCION || sede === d.config.sedes[0].id)) l.push({ e: empleado(dni)!, modo: 'acompaña', por: empleado(dni)!.cargo, semana: reemplazosSemana(d, dni, fecha), lleno: false })
  const peso = (c: Candidato) => (c.lleno ? 100 : 0) + (c.modo === 'dicta' ? 0 : c.e.dni === DIRECCION ? 30 : c.e.dni === APOYO ? 20 : c.por === 'Conoce a la sección' ? 5 : 10) + c.semana
  return l.sort((a, b) => peso(a) - peso(b) || a.e.apellidos.localeCompare(b.e.apellidos, 'es'))
}
export function cubrir(d: Datos, fecha: string, clave: string, dni: string, por: string, avisa = true): Datos {
  if (fecha < d.hoy) falla('Ese día ya pasó')
  const x = clasesAusentes(d, fecha).find((y) => y.clave === clave) ?? falla('Esa clase ya no necesita reemplazo')
  // Se libera la clase para poder cambiar a quien la cubría
  const sin: Datos = d.coberturas[clave] ? { ...d, coberturas: Object.fromEntries(Object.entries(d.coberturas).filter(([k]) => k !== clave)) } : d
  const c = candidatos(sin, fecha, x).find((y) => y.e.dni === dni) ?? falla(`${quien(dni)} no está libre a esa hora`)
  if (c.lleno) falla(`${quien(dni)} ya tiene ${c.semana} reemplazos esta semana`)
  const r: Datos = { ...sin, coberturas: { ...sin.coberturas, [clave]: { dni, titular: x.titular, modo: c.modo, por } } }
  return avisa ? avisar(r, dni, `Reemplazas a ${quien(x.titular)}`, `${fechaMedia(fecha)}, ${x.c.inicio} · ${x.nombre} · ${x.area}`, { ruta: 'horario' }) : r
}
export const quitarReemplazo = (d: Datos, clave: string): Datos => { const c = d.coberturas[clave]; const r = { ...d, coberturas: Object.fromEntries(Object.entries(d.coberturas).filter(([k]) => k !== clave)) }; return c ? avisar(r, c.dni, `Ya no reemplazas a ${quien(c.titular)}`, fechaMedia(clave.slice(0, 10)), { ruta: 'horario' }) : r }
/** Propone y guarda los reemplazos que falten entre dos fechas. */
export function cubrirTodo(d: Datos, desde: string, hasta: string, por: string, titular = '', sede = 'todas', avisa = true): [Datos, { hechos: number; quedan: number }] {
  let [r, hechos, quedan] = [d, 0, 0]
  const avisos: Record<string, string[]> = {}
  for (const f of lectivosEntre(desde < d.hoy ? d.hoy : desde, hasta)) for (const x of porCubrir(r, f, sede).filter((y) => !titular || y.titular === titular)) {
    const c = candidatos(r, f, x).find((y) => !y.lleno)
    if (!c) { quedan++; continue }
    r = cubrir(r, f, x.clave, c.e.dni, por, false); hechos++
    ;(avisos[c.e.dni] ??= []).push(`${fechaMedia(f)}, ${x.c.inicio}, ${x.nombre}`)
  }
  if (avisa) for (const [dni, l] of Object.entries(avisos)) r = avisar(r, dni, l.length === 1 ? 'Tienes un reemplazo' : `Tienes ${l.length} reemplazos`, enumerar(l), { ruta: 'horario' })
  return [r, { hechos, quedan }]
}
/** El titular deja preparado qué hará la sección. */
export function dejarActividad(d: Datos, clave: string, texto: string): Datos {
  if (texto.trim().length < 5) falla('Escribe qué hará la sección')
  const c = d.coberturas[clave]
  const r = { ...d, actividades: { ...d.actividades, [clave]: texto.trim() } }
  return c ? avisar(r, c.dni, `${quien(c.titular)} dejó la actividad`, texto.trim(), { ruta: 'horario' }) : r
}
/** Clases que un docente perderá en sus próximas ausencias. */
export const misClasesAusentes = (d: Datos, dni: string) => fechasConAusencias(d).flatMap((f) => clasesAusentes(d, f).filter((x) => x.titular === dni).map((x) => ({ ...x, fecha: f })))
export const misReemplazos = (d: Datos, dni: string) => fechasConAusencias(d).flatMap((f) => clasesAusentes(d, f).filter((x) => x.c.dni === dni && x.c.cubre !== 'falta').map((x) => ({ ...x, fecha: f })))

// ---------- Suplencias ----------
/** Desde cuántos días conviene contratar a un suplente en vez de repartir las clases. */
export const LARGA = 30
export const necesitaSuplente = (d: Datos, l: Licencia) => falta(l) && diasLic(l) >= LARGA && l.hasta >= d.hoy && !d.suplencias.some((s) => s.licencia === l.id) && seccionesDocente(d, l.dni).length > 0
/** Consulta preliminar por la Ley 29988. En la prueba, un DNI terminado en 666 tiene impedimento. */
export const impedido = (dni: string) => dni.endsWith('666')
const MAXIMO_PARCIAL = 20
export function contratarSuplente(d: Datos, licencia: string, f: Persona28, visto: { titulo: boolean; antecedentes: boolean; consulta: boolean }): Datos {
  const l = lic(d, licencia)
  const e = validar.texto(f.nombres, 'los nombres') || validar.texto(f.apellidos, 'los apellidos') || validar.dni(f.dni) || validar.celular(f.celular) || validar.correo(f.correo)
  if (e) falla(e)
  if (esDePlanta(f.dni) || empleado(f.dni) || alumnoPor(d, f.dni)) falla('Ya hay una persona registrada con ese DNI')
  if (!visto.consulta) falla('Consulta primero si tiene impedimento para trabajar en un colegio')
  if (impedido(f.dni)) falla('Tiene un impedimento registrado: la ley prohíbe contratarlo')
  if (!visto.titulo || !visto.antecedentes) falla('Confirma que revisaste su título y sus antecedentes')
  if (d.suplencias.some((s) => s.licencia === licencia)) falla('Esa licencia ya tiene suplente')
  const desde = l.desde > d.hoy ? l.desde : d.hoy
  const t = empleado(l.dni)!
  const horas = horasSemana(d, l.dni)
  const s: Suplencia = { ...f, nombres: titulo(f.nombres), apellidos: titulo(f.apellidos), titular: l.dni, licencia, desde, hasta: l.hasta, area: t.area, parcial: horas > 0 && horas < MAXIMO_PARCIAL && !publica(d), firmado: d.hoy }
  // Los reemplazos sueltos de esos días ya no hacen falta
  const coberturas = Object.fromEntries(Object.entries(d.coberturas).filter(([k, c]) => !(c.titular === l.dni && k.slice(0, 10) >= desde && k.slice(0, 10) <= l.hasta)))
  let r: Datos = { ...d, suplencias: [...d.suplencias, s], coberturas, legajos: { ...d.legajos, [f.dni]: { titulo: 'registrado', antecedentes: d.hoy, regiep: publica(d) ? undefined : d.hoy, contrato: { tipo: publica(d) ? 'contratado' : 'suplencia', desde, hasta: l.hasta } } } }
  r = avisar(r, l.dni, `${s.nombres} ${s.apellidos.split(' ')[0]} te reemplaza`, `Del ${fechaMedia(desde)} al ${fechaMedia(l.hasta)}. Tu puesto queda reservado`, { ruta: 'mi-trabajo' })
  for (const x of seccionesDocente(d, l.dni)) r = avisar(r, `sec:${x.id}`, `Reemplazo en ${x.nombre}`, `Desde el ${fechaMedia(desde)}, ${s.nombres} ${s.apellidos.split(' ')[0]} reemplaza a ${quien(l.dni)}`, { ruta: 'horario' })
  return r
}
/** El contrato a tiempo parcial se presenta al Ministerio de Trabajo dentro de 15 días. */
export const limiteParcial = (s: Suplencia) => sumarDias(s.firmado, 15)
export const presentarParcial = (d: Datos, dni: string): Datos => ({ ...d, suplencias: d.suplencias.map((s) => (s.dni === dni ? { ...s, presentado: d.hoy } : s)) })
export const horasSemana = (d: Datos, dni: string) => memo(d, `hs${dni}`, () => { const l = semanaDe(d.hoy); return todasSecciones(d).flatMap((s) => (esInicial(d, s.id) ? (s.tutor === dni ? [30] : []) : [0, 1, 2, 3, 4].flatMap((n) => horarioDe(d, s, sumarDias(l, n)).filter((c) => (c.dniTitular ?? c.dni) === dni && c.color !== 'gris').map((c) => c.largo)))).reduce((x, y) => x + y, 0) })

// ---------- Legajo y contratos ----------
/** Todo el personal del año, una sola vez cada persona. */
export const equipo = (d: Datos, sede = 'todas'): Empleado[] => memo(d, `eq${sede}`, () => {
  const l = [...d.config.sedes.filter((s) => sede === 'todas' || s.id === sede).flatMap((s) => plantel(d, s.id)).filter((e) => seccionesDocente(d, e.dni).length || suplenciaDe(d, e.dni)), ...(sede === 'todas' || sede === d.config.sedes[0].id ? [...PERSONAL.filter((e) => e.rol !== 'docente' || e.dni === APOYO), ...d.suplencias.filter((s) => s.desde <= d.hoy && d.hoy <= s.hasta).map((s) => empleado(s.dni)!)] : [])]
  return [...new Map(l.map((e) => [e.dni, e])).values()].sort((x, y) => `${x.apellidos}${x.nombres}`.localeCompare(`${y.apellidos}${y.nombres}`, 'es'))
})
const sedeDocente = (d: Datos, dni: string) => seccionesDocente(d, dni)[0]?.sede ?? d.config.sedes[0].id
/** Los de ejemplo tienen un legajo inventado, siempre el mismo. */
export function legajoDe(d: Datos, dni: string): Legajo {
  const n = semilla(`lg${dni}`)
  const inicio = d.config.sedes.length > 2 && sedeDocente(d, dni) === d.config.sedes[2].id
  const contrato: Contrato = publica(d)
    ? n % 10 < 6 ? { tipo: 'nombrado', desde: `${2008 + (n % 14)}-03-01` } : { tipo: 'contratado', desde: iso(d.anio, 3, 1), hasta: `${d.anio}-12-31` }
    : inicio ? { tipo: 'inicio', desde: '2025-03-01', hasta: `${d.anio === 2027 ? 2027 : 2028}-${d.anio === 2027 ? '12-31' : '02-29'}` } : { tipo: 'indeterminado', desde: `${2012 + (n % 14)}-0${2 + (n % 2)}-01` }
  const base: Legajo = { titulo: azar(`ti${dni}`) < 0.05 ? 'en trámite' : 'registrado', antecedentes: sumarHabiles(`${d.anio}-02-07`, 1 + (n % 14)), regiep: publica(d) ? undefined : sumarHabiles(INICIO_CLASES[d.anio], 1 + (n % 12)), contrato }
  return { ...base, ...d.legajos[dni] }
}
export const NOMBRE_CONTRATO: Record<Contrato['tipo'], string> = { indeterminado: 'A plazo indeterminado', parcial: 'A tiempo parcial', inicio: 'Por inicio de actividad', suplencia: 'De suplencia', nombrado: 'Nombrado', contratado: 'Contratado por la UGEL' }
/** En el privado, el personal se registra en el REGIEP dentro de los 15 días hábiles de empezar las clases. */
export const limiteRegiep = (d: Datos) => sumarHabiles(INICIO_CLASES[d.anio], 15)
export const contratoVence = (d: Datos, c: Contrato, dias = 45) => !!c.hasta && c.hasta >= d.hoy && diasEntre(d.hoy, c.hasta) <= dias
const esDocente = (dni: string) => empleado(dni)?.rol === 'docente' && dni !== APOYO
export function faltaLegajo(d: Datos, dni: string): string[] {
  const l = legajoDe(d, dni)
  return [
    l.porRevisar?.length ? 'Documento por revisar' : '', !l.antecedentes ? 'Faltan antecedentes' : '',
    esDocente(dni) && l.titulo !== 'registrado' ? (l.titulo === 'falta' ? 'Falta el título' : 'Título en trámite') : '',
    !publica(d) && !l.regiep ? 'Falta en el REGIEP' : '', contratoVence(d, l.contrato) && !d.legajos[dni]?.contrato ? `Contrato hasta el ${fechaMedia(l.contrato.hasta!)}` : '',
  ].filter(Boolean)
}
const ponerLegajo = (d: Datos, dni: string, x: Partial<Legajo>): Datos => ({ ...d, legajos: { ...d.legajos, [dni]: { ...d.legajos[dni], ...x } } })
export function enviarDocumento(d: Datos, dni: string, que: 'titulo' | 'antecedentes', archivo: string): Datos {
  if (!archivo) falla('Adjunta el archivo')
  const l = legajoDe(d, dni)
  return avisar(ponerLegajo(d, dni, { porRevisar: [...(l.porRevisar ?? []).filter((x) => x.que !== que), { que, archivo, fecha: d.hoy }] }), '99300001', `Documento de ${quien(dni)}`, que === 'titulo' ? 'Título profesional' : 'Antecedentes penales y judiciales', { ruta: 'personal' })
}
export function revisarDocumento(d: Datos, dni: string, que: 'titulo' | 'antecedentes', ok: boolean): Datos {
  const l = legajoDe(d, dni)
  const r = ponerLegajo(d, dni, { porRevisar: l.porRevisar?.filter((x) => x.que !== que), ...(ok ? (que === 'titulo' ? { titulo: 'registrado' as const } : { antecedentes: d.hoy }) : {}) })
  return avisar(r, dni, ok ? 'Documento conforme' : 'Envía otra vez el documento', que === 'titulo' ? 'Título profesional' : 'Antecedentes penales y judiciales', { ruta: 'mi-trabajo' })
}
export const registrarRegiep = (d: Datos, dni: string): Datos => ponerLegajo(d, dni, { regiep: d.hoy })
/** El contrato por inicio de actividad dura hasta tres años. */
export function renovarContrato(d: Datos, dni: string, hasta: string): Datos {
  const c = legajoDe(d, dni).contrato
  if (!c.hasta) falla('Es a plazo indeterminado: no vence')
  if (publica(d)) falla('En el colegio público, la UGEL renueva los contratos')
  if (hasta <= c.hasta!) falla('Elige una fecha posterior')
  if (c.tipo === 'inicio' && hasta > sumarDias(`${+c.desde.slice(0, 4) + 3}${c.desde.slice(4)}`, -1)) falla(`Por inicio de actividad son hasta tres años: el máximo es el ${fechaDoc(sumarDias(`${+c.desde.slice(0, 4) + 3}${c.desde.slice(4)}`, -1))}. Después corresponde plazo indeterminado`)
  return avisar(ponerLegajo(d, dni, { contrato: { ...c, hasta } }), dni, 'Contrato renovado', `Hasta el ${fechaMedia(hasta)}`, { ruta: 'mi-trabajo' })
}
export function pasarAIndeterminado(d: Datos, dni: string): Datos {
  const c = legajoDe(d, dni).contrato
  if (publica(d)) falla('En el colegio público, el nombramiento es por concurso')
  return avisar(ponerLegajo(d, dni, { contrato: { tipo: 'indeterminado', desde: c.desde } }), dni, 'Contrato a plazo indeterminado', 'Tu contrato ya no tiene fecha de término', { ruta: 'mi-trabajo' })
}
/** No seguirá el próximo año: la planificación lo toma en cuenta. */
export function noRenovar(d: Datos, dni: string): Datos {
  const c = legajoDe(d, dni).contrato
  const r = ponerLegajo(d, dni, { contrato: c })
  return avisar(d.anio === 2027 && !d.plan.bajas.includes(dni) ? { ...r, plan: { ...r.plan, bajas: [...r.plan.bajas, dni] } } : r, dni, 'Tu contrato termina', `El ${fechaMedia(c.hasta!)}. El colegio no lo renovará`, { ruta: 'mi-trabajo', canal: 'correo' })
}

// ---------- Marcación ----------
export const JORNADA = { entra: '7:30', sale: '14:45', refrigerio: 20 }
export interface MarcaDia { entrada?: string; salida?: string; regularizada?: { que: 'entrada' | 'salida'; hora: string }[] }
/** Marca de una persona en una fecha. Las cuentas sin registro de días pasados y los demás tienen horas inventadas. */
export function marcaPersonal(d: Datos, dni: string, f: string): MarcaDia | null {
  if (f > d.hoy || !esLectivo(f)) return null
  const aus = ausenciasEl(d, f).find((x) => x.dni === dni && !x.horas && x.licencia)
  const reg = d.regularizaciones.filter((r) => r.dni === dni && r.fecha === f && r.estado === 'aprobada').map((r) => ({ que: r.que, hora: r.hora }))
  const m = d.marcaciones[`${dni}|${f}`]
  if (m) return { ...m, ...(reg.length ? { regularizada: reg } : {}) }
  if (aus) return null
  const manual = CUENTAS_DOCENTE.includes(dni) || ['99300001', '99300003', '99300004', '99300006'].includes(dni)
  if (f === d.hoy && manual) return {}
  const k = `mp${dni}${f}`
  if (!manual && azar(`${k}f`) < 0.0015) return {}
  // A las cuentas de prueba no se les inventan tardanzas
  const tarde = !manual && azar(`${k}t`) < 0.035
  const min = tarde ? 456 + (semilla(`${k}m`) % 24) : 430 + (semilla(`${k}m`) % 20)
  return { entrada: hora12(`${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`), ...(f === d.hoy ? {} : { salida: hora12(`14:${45 + (semilla(`${k}s`) % 14)}`) }) }
}
/** Minutos de tardanza: dentro de la tolerancia no cuenta; si la pasa, se cuenta desde la hora de entrada. */
export const tardanza = (d: Datos, entrada?: string) => { const x = entrada ? minutos(entrada) - minutos(JORNADA.entra) : 0; return x > d.config.personal.tolerancia ? x : 0 }
export const entradaDe = (m: MarcaDia | null) => m?.regularizada?.find((x) => x.que === 'entrada')?.hora ?? m?.entrada
export const salidaDe = (m: MarcaDia | null) => m?.regularizada?.find((x) => x.que === 'salida')?.hora ?? m?.salida
export function marcar(d: Datos, dni: string, que: 'entrada' | 'salida', hora: string): Datos {
  if (!esHabil(d.hoy)) falla('Hoy no es un día laborable')
  if (ausenciasEl(d, d.hoy).some((x) => x.dni === dni && !x.horas && x.licencia)) falla('Hoy tienes licencia')
  const k = `${dni}|${d.hoy}`
  const m = d.marcaciones[k] ?? {}
  if (m[que]) falla('Ya marcaste. La marca no se cambia: si hay un error, pide regularizarla')
  if (que === 'salida' && !m.entrada) falla('Primero marca tu entrada')
  if (que === 'salida' && minutos(hora) <= minutos(m.entrada!)) falla('La salida debe ser después de la entrada')
  return { ...d, marcaciones: { ...d.marcaciones, [k]: { ...m, [que]: hora12(hora) } } }
}
/** Pide completar una marca que faltó. Lo registrado no se borra ni se cambia. */
export function pedirRegularizacion(d: Datos, dni: string, f: Pick<Regularizacion, 'fecha' | 'que' | 'hora' | 'motivo'>): Datos {
  if (f.fecha > d.hoy || !esLectivo(f.fecha)) falla('Elige un día de trabajo que ya pasó')
  if (d.partes[f.fecha.slice(0, 7)]) falla(`La asistencia de ${nombreMes(+f.fecha.slice(5, 7))} ya se envió y no se puede cambiar`)
  if (f.motivo.trim().length < 5) falla('Explica qué pasó')
  if (d.regularizaciones.some((r) => r.dni === dni && r.fecha === f.fecha && r.que === f.que && r.estado !== 'rechazada')) falla('Ya la pediste')
  const m = marcaPersonal(d, dni, f.fecha)
  if (m?.[f.que]) falla(`Ese día sí tiene ${f.que}: ${m[f.que]}. Una marca registrada no se cambia`)
  const r: Regularizacion = { ...f, hora: hora12(f.hora), motivo: f.motivo.trim(), id: nuevoId('rg'), dni, estado: 'pedida' }
  return avisar({ ...d, regularizaciones: [r, ...d.regularizaciones] }, DIRECCION, `${quien(dni)} pide regularizar su ${f.que}`, `${fechaMedia(f.fecha)}. ${r.motivo}`, { ruta: 'personal' })
}
export function resolverRegularizacion(d: Datos, id: string, ok: boolean, por: string): Datos {
  const r = d.regularizaciones.find((x) => x.id === id)!
  return avisar({ ...d, regularizaciones: d.regularizaciones.map((x) => (x.id === id ? { ...x, estado: ok ? 'aprobada' as const : 'rechazada' as const, por } : x)) }, r.dni, ok ? 'Marca regularizada' : 'No se regularizó tu marca', `${fechaMedia(r.fecha)}, ${r.que}`, { ruta: 'mi-trabajo' })
}
export const regularizacionesPedidas = (d: Datos) => d.regularizaciones.filter((r) => r.estado === 'pedida')

// ---------- Asistencia del mes ----------
export interface FilaMes { e: Empleado; dias: number; asistio: number; tardanzas: number; minutos: number; injustificadas: number; conGoce: number; sinGoce: number; horasSin: number; reemplazos: number }
export const finMes = (mes: string) => `${mes}-${String(ultimoDia(+mes.slice(0, 4), +mes.slice(5))).padStart(2, '0')}`
export const parteMensual = (d: Datos, mes: string, sede = 'todas'): FilaMes[] => parteEntre(d, `${mes}-01`, finMes(mes), sede)
/** Asistencia del personal entre dos fechas, hasta ayer. */
export const parteEntre = (d: Datos, desde: string, hasta: string, sede = 'todas'): FilaMes[] => memo(d, `pm${desde}${hasta}${sede}`, () => {
  const fin = hasta < d.hoy ? hasta : sumarDias(d.hoy, -1)
  const dias = lectivosEntre(desde, fin)
  const suyos = new Map<string, Licencia[]>()
  for (const l of licencias(d)) if (falta(l) && l.desde <= fin && l.hasta >= desde) suyos.set(l.dni, [...(suyos.get(l.dni) ?? []), l])
  return equipo(d, sede).map((e) => {
    const r: FilaMes = { e, dias: dias.length, asistio: 0, tardanzas: 0, minutos: 0, injustificadas: 0, conGoce: 0, sinGoce: 0, horasSin: 0, reemplazos: 0 }
    const mias = suyos.get(e.dni) ?? []
    for (const f of dias) {
      const l = mias.find((x) => x.desde <= f && f <= x.hasta)
      const paga = l && tipoDe(l.tipo).goce && !sinSustento(d, l)
      if (l && !l.horas) { if (paga) r.conGoce++; else r.sinGoce++; continue }
      if (l?.horas && !paga) r.horasSin += l.horas[1] - l.horas[0] + 1
      const en = entradaDe(marcaPersonal(d, e.dni, f))
      if (!en) { r.injustificadas++; continue }
      r.asistio++
      const t = tardanza(d, en)
      if (t) { r.tardanzas++; r.minutos += t }
    }
    r.reemplazos = Object.entries(d.coberturas).filter(([k, c]) => c.dni === e.dni && k.slice(0, 10) >= desde && k.slice(0, 10) <= hasta && k.slice(0, 10) < d.hoy).length
    return r
  })
})
/** Dentro de los tres primeros días hábiles del mes siguiente. */
export const limiteParte = (mes: string) => sumarHabiles(finMes(mes), 3)
export const mesesPersonal = (d: Datos) => Array.from({ length: 10 }, (_, i) => iso(d.anio, i + 3, 1).slice(0, 7)).filter((m) => `${m}-01` <= d.hoy)
/** Meses terminados cuya asistencia todavía no se envía. */
export const partesPendientes = (d: Datos) => mesesPersonal(d).filter((m) => finMes(m) < d.hoy && !d.partes[m])
export function enviarParte(d: Datos, mes: string, por: string): Datos {
  if (finMes(mes) >= d.hoy) falla('El mes todavía no termina')
  if (d.partes[mes]) falla('Ya se envió')
  const n = regularizacionesPedidas(d).filter((r) => r.fecha.startsWith(mes)).length
  const l = porResponder(d).filter((x) => x.desde.startsWith(mes)).length
  if (n || l) falla(`Antes responde ${enumerar([n ? `${n} ${n === 1 ? 'marca' : 'marcas'} por regularizar` : '', l ? `${l} ${l === 1 ? 'licencia' : 'licencias'}` : ''].filter(Boolean))}: después no se puede corregir`)
  return { ...d, partes: { ...d.partes, [mes]: { fecha: d.hoy, por } } }
}
export function csvParte(d: Datos, mes: string, sede = 'todas') {
  return [['DNI', 'Apellidos y nombres', 'Cargo', 'Días', 'Asistió', 'Tardanzas', 'Minutos', 'Faltas injustificadas', 'Licencias con goce', 'Días sin goce', 'Horas sin goce', 'Reemplazos'], ...parteMensual(d, mes, sede).map((x) => [x.e.dni, `${x.e.apellidos}, ${x.e.nombres}`, x.e.cargo, x.dias, x.asistio, x.tardanzas, x.minutos, x.injustificadas, x.conGoce, x.sinGoce, x.horasSin, x.reemplazos])]
    .map((f) => f.map((v) => { const t = String(v); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }).join(';')).join('\r\n')
}
/** Al saltar varios días, el trabajo de rutina quedó hecho: los meses se enviaron y lo de ejemplo se respondió. */
export function saltarPersonal(d0: Datos, hasta: string): Datos {
  // Las ausencias cortas de esos días se cubrieron; las largas necesitan un suplente
  const cortas = [...licencias(d0).filter((l) => falta(l) && diasLic(l) <= 10 && l.hasta >= d0.hoy).map((l) => l.desde), ...d0.visitas.filter((v) => v.estado === 'aprobada').map((v) => v.fecha)].filter((f) => f < hasta)
  let d = d0
  for (const f of new Set(cortas.flatMap((f) => lectivosEntre(f < d0.hoy ? d0.hoy : f, sumarDias(f, 10) < hasta ? sumarDias(f, 10) : sumarDias(hasta, -1))))) if (porCubrir(d, f).length) [d] = cubrirTodo(d, f, f, 'Patricia Salazar', '', 'todas', false)
  const partes = { ...d.partes }
  for (const m of Array.from({ length: 10 }, (_, i) => iso(d.anio, i + 3, 1).slice(0, 7))) if (!partes[m] && limiteParte(m) < hasta) partes[m] = { fecha: limiteParte(m), por: 'Nelly Cáceres' }
  // Los documentos de ejemplo que faltaban en mayo también se completaron
  const legajos = { ...d.legajos }
  if (legajos['99200007']?.antecedentes === '') legajos['99200007'] = { antecedentes: sumarHabiles(d.hoy, 2) }
  if (legajos[APOYO]?.regiep === '') legajos[APOYO] = { regiep: sumarHabiles(d.hoy, 2) }
  return {
    ...d, partes, legajos,
    licencias: d.licencias.map((l) => (/^lc\d$/.test(l.id) && ['pedida', 'observada'].includes(l.estado) ? { ...l, estado: 'aprobada' as const, doc: l.doc ?? 'constancia.pdf', sustentada: l.hasta } : /^lc\d$/.test(l.id) && !l.doc ? { ...l, doc: 'constancia.pdf', sustentada: l.hasta } : l)),
    regularizaciones: d.regularizaciones.map((r) => (/^rg\d$/.test(r.id) && r.estado === 'pedida' ? { ...r, estado: 'aprobada' as const, por: 'Patricia Salazar' } : r)),
    // Con el contrato parcial presentado a tiempo
    suplencias: d.suplencias.map((s) => (s.parcial && !s.presentado && limiteParcial(s) < hasta ? { ...s, presentado: sumarDias(s.firmado, 7) } : s)),
  }
}
export type EstadoLic = { t: string; c: 'warning' | 'danger' | 'accent' | 'success' | 'default' }
export const estadoLic = (d: Datos, l: Licencia): EstadoLic => sinSustento(d, l) ? { t: 'Sin sustento', c: 'danger' } : { pedida: { t: 'En revisión', c: 'warning' as const }, observada: { t: 'Falta algo', c: 'danger' as const }, ugel: { t: 'En la UGEL', c: 'accent' as const }, aprobada: { t: 'Aprobada', c: 'success' as const }, rechazada: { t: 'No aprobada', c: 'danger' as const }, anulada: { t: 'Anulada', c: 'default' as const } }[l.estado]
