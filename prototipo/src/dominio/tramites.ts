// Trámites: constancias, certificados, cambios en la ficha, exoneraciones, evaluaciones fuera de fecha, datos personales y traslados.
// Reglas: RM 010-2026-MINEDU (matrícula, ficha, constancia, exoneración y traslado), RVM 094-2020-MINEDU (evaluaciones y orden de mérito) y DS 016-2024-JUS (datos personales).
import { pedagogicoDe, planDe } from './inclusion.ts'
import { casos, conversacionesDe, verCaso } from './tutoria.ts'
import { FIN_CLASES, INICIO_CLASES, azar, centavos, diasEntre, fechaMedia, semilla, sinTildes, sumarDias, sumarHabiles, titulo, validar } from './base.ts'
import { AREAS, CUENTAS_DOCENTE, GRADOS, NIVEL_NOMBRE, empleado } from './catalogo.ts'
import { DIRECCION, SECRETARIA, anotarCobro, avisar, cajaPara, cambiarAlumno, falla, horaActual, nuevoId, salir } from './acciones.ts'
import { MATEO, SOFIA } from './poblacion.ts'
import { alumnoActual, alumnoPor, alumnosDelAnio, anualArea, apoderadoPor, areasDe, cierreDe, deudaCertificado, docenteId, dondeEstudia, gradoDe, matriculadosDelAnio, memo, nombreCorto, nombreLista, periodoActual, periodos, seccionPor, situacionDe } from './reglas.ts'
import type { Alumno, Datos, Emitido, Exoneracion, Nivel, Prorroga, Tramite } from './tipos.ts'

export type TipoTramite = 'constancia-matricula' | 'constancia-estudios' | 'certificado' | 'merito' | 'ficha' | 'exoneracion' | 'evaluaciones' | 'datos' | 'traslado' | 'cita'
export type Flujo = 'documento' | 'ficha' | 'decision' | 'traslado' | 'cita'
export interface DefTramite { id: TipoTramite; t: string; d: string; plazo: number; calendario?: boolean; flujo: Flujo }
export const TRAMITES: DefTramite[] = [
  { id: 'constancia-matricula', t: 'Constancia de matrícula', d: 'En 1 día hábil', plazo: 1, flujo: 'documento' },
  { id: 'constancia-estudios', t: 'Constancia de estudios', d: 'En 2 días hábiles', plazo: 2, flujo: 'documento' },
  { id: 'certificado', t: 'Certificado de estudios', d: 'Hasta 7 días', plazo: 7, calendario: true, flujo: 'documento' },
  { id: 'merito', t: 'Constancia de orden de mérito', d: 'Solo secundaria', plazo: 3, flujo: 'documento' },
  { id: 'cita', t: 'Cita con la tutora o tutor', d: 'Eliges fecha y hora', plazo: 1, flujo: 'cita' },
  { id: 'ficha', t: 'Cambiar datos de la ficha', d: 'Nombre, fecha o contacto', plazo: 10, flujo: 'ficha' },
  { id: 'exoneracion', t: 'Exoneración de un área', d: 'Religión o Educación Física', plazo: 5, flujo: 'decision' },
  { id: 'evaluaciones', t: 'Adelantar o postergar evaluaciones', d: 'Por salud, viaje o mudanza', plazo: 3, flujo: 'decision' },
  { id: 'datos', t: 'Datos personales', d: 'Verlos, borrarlos u oponerse', plazo: 20, flujo: 'decision' },
  { id: 'traslado', t: 'Traslado a otro colegio', d: 'Lo formaliza el colegio nuevo', plazo: 1, flujo: 'traslado' },
]
export const def = (id: string) => TRAMITES.find((x) => x.id === id)!
export const nombreTramite = (id: string) => def(id)?.t ?? id
export const abierto = (t: Tramite) => ['recibido', 'observado', 'en proceso', 'por firmar'].includes(t.estado)
export const ESTADO: Record<Tramite['estado'], { t: string; c: 'default' | 'accent' | 'success' | 'warning' | 'danger' }> = {
  recibido: { t: 'Recibido', c: 'default' }, observado: { t: 'Falta algo', c: 'danger' }, 'en proceso': { t: 'En proceso', c: 'warning' }, 'por firmar': { t: 'Por firmar', c: 'accent' },
  listo: { t: 'Listo', c: 'success' }, entregado: { t: 'Entregado', c: 'success' }, rechazado: { t: 'No aprobado', c: 'danger' }, retirado: { t: 'Lo retiraste', c: 'default' },
}
/** Lo que el colegio privado cobra por emitir. Debe figurar en su reglamento interno. En el público es gratis. */
export const TARIFA_CERTIFICADO = 20
export const costoDe = (d: Datos, tipo: string) => (tipo === 'certificado' && d.config.gestion === 'privada' ? TARIFA_CERTIFICADO : 0)
/** Los plazos legales de los derechos sobre datos: 20 días hábiles para el acceso y 10 para lo demás. */
const limiteDe = (d: Datos, tipo: TipoTramite, datos: Record<string, string> = {}) => { const x = def(tipo); return x.calendario ? sumarDias(d.hoy, x.plazo) : sumarHabiles(d.hoy, tipo === 'datos' && datos.derecho !== 'acceso' ? 10 : x.plazo) }
/** Por atender por secretaría y por dirección. */
export const deSecretaria = (t: Tramite) => (['documento', 'ficha'].includes(def(t.tipo).flujo) && t.estado === 'recibido') || (t.tipo === 'traslado' && ['recibido', 'en proceso'].includes(t.estado))
export const deDireccion = (t: Tramite) => t.estado === 'por firmar' || (def(t.tipo).flujo === 'decision' && t.estado === 'recibido')
export const vencido = (d: Datos, t: Tramite) => abierto(t) && t.estado !== 'observado' && !(t.tipo === 'traslado' && t.estado === 'en proceso') && t.limite < d.hoy

// ---------- Quienes ya no estudian aquí ----------
/** Los datos del último año en que estuvo: el actual o el archivado. */
export const suAnio = (d: Datos, id: string): Datos => (alumnoActual(d, id) || !d.previo ? d : d.previo)
export const yaSalio = (d: Datos, id: string) => alumnoActual(d, id)?.estado !== 'matriculado'
/** Hijos que se trasladaron, terminaron o no continuaron. */
export const exalumnosDe = (d: Datos, dni: string): Alumno[] => [...matriculadosDelAnio(d).filter((a) => a.apoderado === dni && a.estado === 'trasladado'), ...(d.previo ? matriculadosDelAnio(d.previo).filter((a) => a.apoderado === dni && !alumnoActual(d, a.id)) : [])]
/** Lo que puede pedir quien ya se fue. */
export const DE_EXALUMNO: TipoTramite[] = ['certificado', 'merito', 'datos']

const buscar = (d: Datos, codigo: string) => d.tramites.find((x) => x.codigo === codigo) ?? falla('Ese trámite no existe')
const paso = (d: Datos, quien: string, texto: string) => ({ fecha: d.hoy, hora: horaActual(), quien, texto })
const poner = (d: Datos, codigo: string, c: Partial<Tramite>, quien?: string, texto?: string): Datos => ({ ...d, tramites: d.tramites.map((x) => (x.codigo === codigo ? { ...x, ...c, pasos: texto ? [...(x.pasos ?? []), paso(d, quien!, texto)] : x.pasos } : x)) })
const alSolicitante = (d: Datos, t: Tramite, tit: string, det: string) => avisar(d, t.solicita, tit, det, { ruta: 'tramites', alumno: t.alumno })
const persona = (d: Datos, dni: string) => { const e = empleado(dni); const p = e ?? apoderadoPor(d, dni) ?? alumnoPor(d, dni); return p ? nombreCorto(p) : dni }

// ---------- Trayectoria para el certificado ----------
export interface GradoCursado { grado: (typeof GRADOS)[number]; anio: number; notas: Record<string, string | number>; situacion: string; retenido: boolean }
const LETRA = (id: string, area: string, anio: number) => { const x = azar(`ct${id}${area}${anio}`) + ({ [MATEO]: 0.08, [SOFIA]: 0.25 }[id] ?? 0); return x < 0.12 ? 'B' : x < 0.82 ? 'A' : 'AD' }
/** Grados que ya terminó, con su nota final. Hasta 2026 se calificaba con letras. */
export function cursados(d: Datos, a: Alumno): GradoCursado[] {
  const i = GRADOS.findIndex((g) => g.id === gradoDe(d, a).id)
  const cerrado = !!cierreDe(d, periodos(d).length - 1, a.seccion) && situacionDe(d, a).estado !== 'pendiente'
  const real = (x: Datos, y: Alumno, g: (typeof GRADOS)[number], anio: number): GradoCursado => ({ grado: g, anio, notas: Object.fromEntries(areasDe(x, y).map((ar) => { const n = anualArea(x, y, ar); return [ar.nombre, n !== null && n !== 'NE' ? n : x.exoneraciones.some((e) => e.alumno === y.id && e.area === ar.nombre && e.anio === anio) ? 'Exonerado' : '—'] })), situacion: ({ promovido: 'Promovido', recuperacion: 'Requiere recuperación', permanece: 'Permanece', pendiente: 'En curso' } as const)[situacionDe(x, y).estado], retenido: deudaCertificado(d, a, anio).length > 0 })
  return GRADOS.slice(0, cerrado ? i + 1 : i).map((g, k) => {
    const anio = d.anio - (i - k)
    if (anio === d.anio) return real(d, a, g, anio)
    const antes = anio === 2027 && d.previo ? alumnoPor(d.previo, a.id) : undefined
    if (antes && antes.estado === 'matriculado') return real(d.previo!, antes, gradoDe(d.previo!, antes), anio)
    return { grado: g, anio, notas: Object.fromEntries(AREAS[g.nivel].map((ar) => [ar.nombre, LETRA(a.id, ar.nombre, anio)])), situacion: 'Promovido', retenido: false }
  })
}
/** Niveles de los que se puede pedir certificado: los que tienen al menos un grado terminado. */
export const nivelesCertificado = (d: Datos, a: Alumno): Nivel[] => [...new Set(cursados(d, a).map((x) => x.grado.nivel))]

// ---------- Orden de mérito ----------
export interface Puesto { a: Alumno; puesto: number; v: number }
/** Tabla de la norma para pasar de 0 a 20 a la escala del orden de mérito, que va de 2.5 a 10. */
export const aMerito = (n: number) => (3 * n) / 8 + 2.5
const truncar = (n: number, k: number) => Math.floor(n * k + 1e-9) / k
/** Año cuyas actas ya cerraron: el archivado o el actual, si terminó. */
const actas = (d: Datos, id: string) => (d.previo ? d.previo : cierreDe(d, periodos(d).length - 1, alumnoPor(d, id)?.seccion ?? '') ? d : null)
export function ordenDe(d: Datos, alumno: string): { l: Puesto[]; mio: Puesto; anio: number; grado: string; parte: string } | null {
  const x = alumnoActual(d, alumno) || !d.previo ? actas(d, alumno) : d.previo
  const a = x && alumnoPor(x, alumno)
  if (!x || !a || a.estado !== 'matriculado' || gradoDe(x, a).nivel !== 'secundaria') return null
  const g = gradoDe(x, a)
  // Todos los que terminaron el grado en el colegio, de cualquier sede. Con empate comparten la porción
  const l = memo(x, `om${g.id}`, () => alumnosDelAnio(x).filter((y) => gradoDe(x, y).id === g.id && cierreDe(x, periodos(x).length - 1, y.seccion)).map((y) => { const n = areasDe(x, y).map((ar) => anualArea(x, y, ar)).filter((v): v is number => typeof v === 'number'); return { a: y, v: n.length ? truncar(n.reduce((s, v) => s + truncar(aMerito(v), 100), 0) / n.length, 1000) : 0 } }).sort((p, q) => q.v - p.v || nombreLista(p.a).localeCompare(nombreLista(q.a))).map((y, i) => ({ ...y, puesto: i + 1 })))
  const mio = l.find((y) => y.a.id === alumno)
  if (!mio) return null
  const en = (p: number) => mio.v >= l[Math.max(0, Math.ceil(l.length * p) - 1)].v
  return { l, mio, anio: x.anio, grado: g.nombre, parte: en(0.1) ? 'Décimo superior' : en(0.2) ? 'Quinto superior' : en(1 / 3) ? 'Tercio superior' : en(0.5) ? 'Medio superior' : '' }
}

// ---------- Solicitud ----------
export interface FormTramite { tipo: TipoTramite; alumno: string; motivo: string; datos?: Record<string, string>; archivo?: string; cita?: Tramite['cita'] }
export const CAMPOS_FICHA = [{ id: 'nombres', t: 'Nombres' }, { id: 'apellidos', t: 'Apellidos' }, { id: 'nacimiento', t: 'Fecha de nacimiento' }, { id: 'direccion', t: 'Dirección' }, { id: 'celular', t: 'Celular' }, { id: 'correo', t: 'Correo' }] as const
export type CampoFicha = (typeof CAMPOS_FICHA)[number]['id']
const DE_ALUMNO = ['nombres', 'apellidos', 'nacimiento']
export const valorFicha = (d: Datos, a: Alumno, c: CampoFicha): string => (DE_ALUMNO.includes(c) ? a[c as 'nombres'] : apoderadoPor(d, a.apoderado)![c as 'direccion'])
export const AREAS_EXONERA = ['Educación Religiosa', 'Educación Física']
export const CAUSAS = ['Enfermedad o tratamiento largo', 'Accidente', 'Mudanza dentro del país', 'Mudanza al extranjero', 'Viaje en delegación oficial', 'Otro caso']
export const DERECHOS = [{ id: 'acceso', t: 'Ver qué datos tienen', d: 'Respuesta en 20 días hábiles' }, { id: 'cancelacion', t: 'Borrar un dato', d: 'En 10 días hábiles' }, { id: 'oposicion', t: 'Oponerme a un uso', d: 'En 10 días hábiles' }]
/** La exoneración se pide al matricular. Educación Física también durante el año, si aparece un impedimento de salud. */
export const anioExonera = (d: Datos, area: string) => (area === 'Educación Física' || d.hoy < INICIO_CLASES[d.anio] ? d.anio : d.anio + 1)
function revisar(d: Datos, a: Alumno, f: FormTramite) {
  const x = f.datos ?? {}
  const z = suAnio(d, a.id)
  const g = gradoDe(z, a)
  if (yaSalio(d, a.id) && !DE_EXALUMNO.includes(f.tipo)) falla(`${a.nombres} ya no estudia aquí`)
  if (d.tramites.some((t) => t.alumno === a.id && t.tipo === f.tipo && abierto(t) && f.tipo !== 'cita')) falla('Ya tienes ese trámite en curso')
  if (def(f.tipo).flujo === 'documento' && f.motivo.trim().length < 4) falla('Cuéntanos para qué lo necesitas')
  if (f.tipo === 'certificado') {
    if (!nivelesCertificado(z, a).length) falla('Todavía no termina ningún grado')
    if (!nivelesCertificado(z, a).includes(x.nivel as Nivel)) falla('Elige el nivel')
  }
  if (f.tipo === 'merito') {
    if (g.nivel !== 'secundaria' && !ordenDe(d, a.id)) falla('El orden de mérito es solo de secundaria')
    if (!ordenDe(d, a.id)) falla(`Sale cuando se cierren las actas de ${d.anio}, en diciembre`)
  }
  if (f.tipo === 'ficha') {
    const c = CAMPOS_FICHA.filter((k) => (x[k.id] ?? '').trim() && x[k.id].trim() !== valorFicha(d, a, k.id))
    if (!c.length) falla('Cambia al menos un dato')
    for (const k of c) {
      const v = x[k.id].trim()
      const e = k.id === 'nombres' || k.id === 'apellidos' ? validar.texto(v, k.t.toLowerCase()) : k.id === 'celular' ? validar.celular(v) : k.id === 'correo' ? validar.correo(v) : k.id === 'nacimiento' ? (v >= d.hoy || v < '1995-01-01' ? 'Revisa la fecha de nacimiento' : '') : v.length < 6 ? 'Escribe la dirección completa' : ''
      if (e) falla(e)
    }
    if (c.some((k) => DE_ALUMNO.includes(k.id)) && !f.archivo) falla('Adjunta el DNI o la partida que sustenta el cambio')
  }
  if (f.tipo === 'exoneracion') {
    if (!AREAS_EXONERA.includes(x.area)) falla('Elige el área')
    if (g.nivel === 'inicial') falla('En inicial no hay esas áreas')
    const anio = anioExonera(d, x.area)
    if (d.exoneraciones.some((e) => e.alumno === a.id && e.area === x.area && e.anio === anio)) falla(`Ya tiene esa exoneración en ${anio}`)
    if (x.area === 'Educación Física') {
      if (!['total', 'temporal', 'parcial'].includes(x.tipo)) falla('Indica si el impedimento es de todo el año, temporal o parcial')
      if (f.motivo.trim().length < 10) falla('Explica qué le impide hacer actividad física')
      if (!f.archivo) falla('Adjunta el documento médico')
      if (x.tipo === 'temporal' && (!x.hasta || x.hasta <= d.hoy)) falla('Indica hasta cuándo')
    }
  }
  if (f.tipo === 'evaluaciones') {
    if (!['adelantar', 'postergar'].includes(x.modo)) falla('Elige si se adelantan o se postergan')
    if (!CAUSAS.includes(x.causa)) falla('Elige el motivo')
    if (!x.desde || !x.hasta || x.hasta < x.desde) falla('Revisa las fechas')
    if (x.desde < d.hoy) falla('Pídelo desde hoy en adelante')
    if (x.hasta > FIN_CLASES[d.anio]) falla(`Las clases terminan el ${fechaMedia(FIN_CLASES[d.anio])}`)
    if (diasEntre(x.desde, x.hasta) > 60) falla('Para más de 60 días, conversa antes con dirección')
    if (!f.archivo) falla('Adjunta el documento que lo sustenta')
    const per = periodoActual(d)
    if (x.causa === 'Mudanza al extranjero' && (per < 1 || !cierreDe(d, per - 1, a.seccion))) falla('Solo se puede si ya tiene notas del periodo anterior')
  }
  if (f.tipo === 'datos') {
    if (!DERECHOS.some((k) => k.id === x.derecho)) falla('Elige qué necesitas')
    if (x.derecho !== 'acceso' && f.motivo.trim().length < 10) falla('Explica qué dato es y por qué')
  }
  if (f.tipo === 'traslado' && f.motivo.trim().length < 4) falla('Indica el colegio de destino')
  if (f.tipo === 'cita' && f.motivo.trim().length < 4) falla('Cuéntanos el motivo')
}
/** `por`: quien lo registra en ventanilla, si la familia no usó la aplicación. */
export function pedir(d: Datos, dni: string, f: FormTramite, por?: string): [Datos, string] {
  const a = alumnoPor(d, f.alumno) ?? falla('Elige al alumno')
  revisar(d, a, f)
  const codigo = `TR-${d.anio}-${String(d.corr.tra).padStart(4, '0')}`
  const costo = costoDe(d, f.tipo)
  const datos = f.tipo === 'ficha' ? Object.fromEntries(CAMPOS_FICHA.filter((k) => (f.datos![k.id] ?? '').trim() && f.datos![k.id].trim() !== valorFicha(d, a, k.id)).map((k) => [k.id, k.id === 'nombres' || k.id === 'apellidos' ? titulo(f.datos![k.id]) : f.datos![k.id].trim()])) : f.datos
  const t: Tramite = { codigo, tipo: f.tipo, alumno: a.id, solicita: por ? a.apoderado : dni, motivo: f.motivo.trim(), fecha: d.hoy, limite: limiteDe(d, f.tipo, datos), estado: 'recibido', ...(f.cita ? { cita: f.cita } : {}), ...(datos && Object.keys(datos).length ? { datos } : {}), ...(f.archivo ? { archivo: f.archivo } : {}), ...(costo ? { costo } : {}), ...(por ? { ventanilla: true } : {}), pasos: [paso(d, por ?? persona(d, dni), por ? 'Lo registró en ventanilla' : 'Lo pidió')] }
  const r: Datos = { ...d, corr: { ...d.corr, tra: d.corr.tra + 1 }, tramites: [t, ...d.tramites] }
  const para = f.tipo === 'cita' ? seccionPor(d, a.seccion)!.tutor : def(f.tipo).flujo === 'decision' ? DIRECCION : SECRETARIA
  return [por && para === SECRETARIA ? r : avisar(r, para, nombreTramite(f.tipo), `${nombreCorto(a)} · ${codigo}`, { ruta: 'tramites' }), codigo]
}
/** La familia paga el certificado desde la aplicación o en caja. */
export function pagarTramite(d: Datos, codigo: string, medio: string, enCaja = false): [Datos, string] {
  const t = buscar(d, codigo)
  if (!t.costo || t.pago) falla('No hay nada por pagar')
  const boleta = `B001-${String(d.corr.bol).padStart(6, '0')}`
  const caja = enCaja || medio === 'Efectivo' ? cajaPara(d, medio, [t.costo!]) : undefined
  const r = anotarCobro({ ...d, corr: { ...d.corr, bol: d.corr.bol + 1 } }, { quien: nombreCorto(alumnoPor(d, t.alumno)!), alumno: t.alumno, detalle: nombreTramite(t.tipo), medio, comprobante: boleta, monto: centavos(t.costo!), ...(caja ? { caja: caja.id } : {}) })
  return [poner(r, codigo, { pago: { fecha: d.hoy, medio, boleta } }, enCaja ? 'Caja' : persona(d, t.solicita), `Pagó con ${medio}. Boleta ${boleta}`), boleta]
}
/** Falta un documento o no se entiende: la familia corrige y el plazo empieza de nuevo. */
export function observar(d: Datos, codigo: string, texto: string, quien: string): Datos {
  const t = buscar(d, codigo)
  if (!['recibido', 'por firmar'].includes(t.estado)) falla('Ya no se puede observar')
  if (texto.trim().length < 8) falla('Escribe qué falta')
  return alSolicitante(poner(d, codigo, { estado: 'observado', respuesta: texto.trim() }, quien, `Pidió corregir: ${texto.trim()}`), t, `Falta algo: ${nombreTramite(t.tipo).toLowerCase()}`, texto.trim())
}
export function subsanar(d: Datos, codigo: string, dni: string, f: { texto: string; archivo: string }): Datos {
  const t = buscar(d, codigo)
  if (t.solicita !== dni) falla('Solo lo corrige quien lo pidió')
  if (t.estado !== 'observado') falla('No hay nada por corregir')
  if (!f.archivo && f.texto.trim().length < 5) falla('Adjunta lo que falta o escribe la respuesta')
  return avisar(poner(d, codigo, { estado: 'recibido', respuesta: undefined, limite: limiteDe(d, t.tipo as TipoTramite, t.datos), ...(f.archivo ? { archivo: f.archivo } : {}) }, persona(d, dni), `Envió lo que faltaba${f.archivo ? `: ${f.archivo}` : ''}${f.texto.trim() ? `. ${f.texto.trim()}` : ''}`), def(t.tipo).flujo === 'decision' ? DIRECCION : SECRETARIA, `Corregido: ${nombreTramite(t.tipo).toLowerCase()}`, codigo, { ruta: 'tramites' })
}
export function desistir(d: Datos, codigo: string, dni: string): Datos {
  const t = buscar(d, codigo)
  if (t.solicita !== dni) falla('Solo lo retira quien lo pidió')
  if (!abierto(t)) falla('Ya se atendió')
  if (t.pago) falla('Ya está pagado: pide la devolución en secretaría')
  return poner(d, codigo, { estado: 'retirado' }, persona(d, dni), 'Retiró el pedido')
}

// ---------- Documentos: secretaría prepara y dirección firma ----------
export function preparar(d: Datos, codigo: string, quien: string): Datos {
  const t = buscar(d, codigo)
  const a = alumnoPor(d, t.alumno)!
  if (def(t.tipo).flujo !== 'documento' || t.estado !== 'recibido') falla('Este trámite no está por preparar')
  if (t.costo && !t.pago) falla(`Falta el pago de S/ ${t.costo}.00`)
  if (t.tipo === 'certificado') {
    const l = cursados(suAnio(d, a.id), a).filter((x) => x.grado.nivel === t.datos!.nivel)
    if (l.every((x) => x.retenido)) falla(`Debe pensiones de ${l.at(-1)!.anio}. Se emite cuando pague o tenga un acuerdo al día`)
  }
  return avisar(poner(d, codigo, { estado: 'por firmar' }, quien, 'Lo preparó y lo envió a dirección'), DIRECCION, `Por firmar: ${nombreTramite(t.tipo).toLowerCase()}`, `${nombreCorto(a)} · ${codigo}`, { ruta: 'tramites' })
}
const SIMBOLOS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Ocho caracteres, sin letras que se confundan con números. */
export const codigoVerificacion = (codigo: string) => Array.from({ length: 8 }, (_, i) => SIMBOLOS[semilla(`${codigo}|vf${i}`) % SIMBOLOS.length]).join('')
const emitir = (d: Datos, t: Tramite, firma: string): Datos => {
  const a = alumnoPor(d, t.alumno)!
  const o = t.tipo === 'merito' ? ordenDe(d, a.id) : null
  const e: Emitido = { codigo: codigoVerificacion(t.codigo), tramite: t.codigo, tipo: t.tipo, alumno: a.id, nombre: `${a.nombres} ${a.apellidos}`, donde: `${dondeEstudia(suAnio(d, a.id), a)}${yaSalio(d, a.id) ? `, hasta ${suAnio(d, a.id).anio}` : ''}`, fecha: d.hoy, firma, ...(t.tipo === 'certificado' ? { extra: NIVEL_NOMBRE[t.datos!.nivel as Nivel] } : o ? { extra: `Puesto ${o.mio.puesto} de ${o.l.length}${o.parte ? `. ${o.parte}` : ''}` } : {}) }
  // Del certificado vale siempre el último
  const emitidos = d.emitidos.map((x) => (t.tipo === 'certificado' && x.tipo === t.tipo && x.alumno === a.id && x.extra === e.extra && !x.anulado ? { ...x, anulado: 'Lo reemplaza uno más nuevo' } : x))
  return { ...d, emitidos: [e, ...emitidos] }
}
export function firmar(d: Datos, codigos: string[], quien: string): [Datos, number] {
  if (!codigos.length) falla('Elige qué firmar')
  let r = d
  for (const c of codigos) {
    const t = buscar(r, c)
    if (t.estado !== 'por firmar') falla('Uno de los documentos ya no está por firmar')
    r = alSolicitante(poner(emitir(r, t, quien), c, { estado: 'listo' }, quien, 'Firmó el documento'), t, `${nombreTramite(t.tipo)}: lista para descargar`.replace('Certificado de estudios: lista', 'Certificado de estudios: listo'), c)
  }
  return [r, codigos.length]
}
export const emitidoDe = (d: Datos, tramite: string) => d.emitidos.find((x) => x.tramite === tramite)
export const abrir = (d: Datos, codigo: string): Datos => (buscar(d, codigo).estado === 'listo' ? poner(d, codigo, { estado: 'entregado' }) : d)
export function anularDocumento(d: Datos, codigo: string, motivo: string, quien: string): Datos {
  const e = d.emitidos.find((x) => x.codigo === codigo) ?? falla('Ese documento no existe')
  if (e.anulado) falla('Ya está anulado')
  if (motivo.trim().length < 8) falla('Explica por qué se anula')
  const t = buscar(d, e.tramite)
  return alSolicitante({ ...poner(d, e.tramite, {}, quien, `Anuló el documento: ${motivo.trim()}`), emitidos: d.emitidos.map((x) => (x.codigo === codigo ? { ...x, anulado: motivo.trim() } : x)) }, t, `Se anuló un documento de ${alumnoPor(d, e.alumno)!.nombres}`, `${nombreTramite(e.tipo)}. ${motivo.trim()}`)
}
/** Consulta abierta: con el código y el DNI del estudiante. No dice nada si uno de los dos no coincide. */
export function verificar(d: Datos, codigo: string, dni: string): Emitido | null {
  const c = codigo.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return [...d.emitidos, ...(d.previo?.emitidos ?? [])].find((x) => x.codigo === c && x.alumno === dni) ?? null
}

// ---------- Ficha única ----------
/** Secretaría compara con el documento, cambia la ficha y la actualiza en SIAGIE. */
export function aplicarFicha(d: Datos, codigo: string, quien: string): [Datos, number] {
  const t = buscar(d, codigo)
  if (t.tipo !== 'ficha' || t.estado !== 'recibido') falla('Este cambio no está por atender')
  const a = alumnoPor(d, t.alumno)!
  const x = t.datos!
  const [del, contacto] = [Object.entries(x).filter(([k]) => DE_ALUMNO.includes(k)), Object.entries(x).filter(([k]) => !DE_ALUMNO.includes(k))]
  let r = d
  if (del.length) r = cambiarAlumno(r, a.id, Object.fromEntries(del))
  if (contacto.length) r = { ...r, apoderados: { ...r.apoderados, [a.apoderado]: { ...apoderadoPor(r, a.apoderado)!, ...Object.fromEntries(contacto) } } }
  // Lo que ya se firmó con el nombre anterior deja de valer
  const viejos = r.emitidos.filter((e) => e.alumno === a.id && !e.anulado && del.some(([k]) => k !== 'nacimiento'))
  if (viejos.length) r = { ...r, emitidos: r.emitidos.map((e) => (viejos.includes(e) ? { ...e, anulado: 'Cambió el nombre en la ficha' } : e)) }
  r = poner(r, codigo, { estado: 'listo', respuesta: 'La ficha y SIAGIE ya tienen el dato nuevo.' }, quien, 'Cambió la ficha y la actualizó en SIAGIE')
  if (del.length) r = avisar(r, seccionPor(r, a.seccion)!.tutor, 'Cambió un dato de un estudiante', `${nombreCorto(alumnoPor(r, a.id)!)}, ${dondeEstudia(r, a)}`, { ruta: 'alumnos' })
  return [alSolicitante(r, t, 'Ficha actualizada', viejos.length ? `Pide otra vez ${viejos.length === 1 ? 'el documento que ya tenías' : 'los documentos que ya tenías'}: llevan el nombre anterior.` : 'Puedes descargar la ficha nueva.'), viejos.length]
}

// ---------- Decisiones de dirección ----------
/** Sus docentes con cuenta. A los demás los maneja la simulación. */
const docentesDe = (d: Datos, a: Alumno) => { const s = seccionPor(d, a.seccion)!; return [...new Set([s.tutor, ...areasDe(d, a).map((ar) => docenteId(d, s, ar.nombre))])].filter((x) => CUENTAS_DOCENTE.includes(x)) }
export function decidir(d: Datos, codigo: string, ok: boolean, texto: string, quien: string): Datos {
  const t = buscar(d, codigo)
  const a = alumnoPor(d, t.alumno)!
  const x = t.datos ?? {}
  if (def(t.tipo).flujo !== 'decision' || t.estado !== 'recibido') falla('Este trámite no está por decidir')
  if (texto.trim().length < 10) falla(!ok ? 'Explica por qué no se aprueba' : t.tipo === 'exoneracion' ? 'Escribe qué hará el estudiante en esa hora' : t.tipo === 'evaluaciones' ? 'Escribe cómo y cuándo se le evaluará' : 'Escribe la respuesta')
  if (!ok) return alSolicitante(poner(d, codigo, { estado: 'rechazado', respuesta: texto.trim() }, quien, `No aprobó el pedido: ${texto.trim()}`), t, `No se aprobó: ${nombreTramite(t.tipo).toLowerCase()}`, texto.trim())
  if (t.tipo === 'datos') return alSolicitante(poner(d, codigo, { estado: 'listo', respuesta: texto.trim() }, quien, 'Respondió el pedido'), t, 'Respuesta sobre tus datos personales', texto.trim())
  const resolucion = `RD ${String(d.corr.rd).padStart(3, '0')}-${d.anio}`
  let r: Datos = { ...poner(d, codigo, { estado: 'listo', respuesta: texto.trim(), resolucion }, quien, `Aprobó el pedido con la ${resolucion}`), corr: { ...d.corr, rd: d.corr.rd + 1 } }
  if (t.tipo === 'exoneracion') {
    const anio = anioExonera(d, x.area)
    const e: Exoneracion = { id: nuevoId('ex'), alumno: a.id, area: x.area, anio, tipo: (x.area === 'Educación Física' ? x.tipo : 'total') as Exoneracion['tipo'], desde: anio === d.anio ? d.hoy : `${anio}-01-01`, ...(x.tipo === 'temporal' ? { hasta: x.hasta } : {}), actividad: texto.trim(), resolucion }
    r = { ...r, exoneraciones: [e, ...r.exoneraciones] }
    r = avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)}: exoneración de ${x.area}`, `${e.tipo === 'parcial' ? 'Se evalúa sin esfuerzo físico' : e.hasta ? `Hasta el ${fechaMedia(e.hasta)}` : `Todo ${anio}`}. ${texto.trim()}`, { ruta: 'alumnos' })
  } else {
    const p: Prorroga = { id: nuevoId('pg'), alumno: a.id, modo: x.modo as Prorroga['modo'], desde: x.desde, hasta: x.hasta, causa: x.causa, resolucion }
    r = { ...r, prorrogas: [p, ...r.prorrogas] }
    for (const dni of docentesDe(d, a)) r = avisar(r, dni, `${x.modo === 'adelantar' ? 'Adelanta' : 'Posterga'} las evaluaciones de ${nombreCorto(a)}`, `Del ${fechaMedia(x.desde)} al ${fechaMedia(x.hasta)}. ${texto.trim()}`, { ruta: 'alumnos' })
  }
  return alSolicitante(r, t, `Aprobado: ${nombreTramite(t.tipo).toLowerCase()}`, texto.trim())
}
export const especiales = (d: Datos, alumno: string) => ({ exo: d.exoneraciones.filter((x) => x.alumno === alumno && x.anio >= d.anio), pro: d.prorrogas.filter((x) => x.alumno === alumno && x.hasta >= d.hoy) })
/** Lo que el colegio guarda de un estudiante y quién puede verlo. */
export function datosGuardados(d: Datos, a: Alumno): { t: string; que: string; ve: string }[] {
  const n = (x: number, s: string, p: string) => `${x} ${x === 1 ? s : p}`
  const psico = casos(d).filter((c) => c.alumno === a.id && verCaso(d, c, 'apoderado', a.apoderado)).length
  const as = Object.keys(d.asistencia).filter((k) => k.endsWith(`|${a.id}`)).length
  return [
    { t: 'Identidad y matrícula', que: 'Nombre, DNI, nacimiento, dirección, celular y correo de su familia', ve: 'Secretaría y dirección. El docente ve nombre y contacto' },
    { t: 'Notas y asistencia', que: `Notas de ${d.anio} y años anteriores${as ? `, ${n(as, 'día registrado', 'días registrados')} a mano` : ''}`, ve: 'Sus docentes, secretaría y dirección' },
    { t: 'Salud', que: `Ficha de salud y ${n(d.atenciones.filter((x) => x.alumno === a.id).length, 'atención', 'atenciones')} en tópico`, ve: 'Tópico. El docente solo ve qué hacer si pasa algo' },
    { t: 'Tutoría', que: n(conversacionesDe(d, a.id).filter((x) => x.estado === 'hecha').length, 'conversación', 'conversaciones'), ve: 'Su tutor y psicología. A la familia y a dirección, solo los acuerdos' },
    ...(psico ? [{ t: 'Psicología', que: n(psico, 'caso', 'casos'), ve: 'Solo psicología ve las notas. Su tutor recibe recomendaciones' }] : []),
    ...(planDe(d, a.id) || pedagogicoDe(d, a.id) ? [{ t: 'Apoyos educativos', que: [pedagogicoDe(d, a.id) && 'Informe pedagógico', planDe(d, a.id) && 'plan personalizado'].filter(Boolean).join(' y '), ve: 'Su tutor, psicología y dirección. Los demás docentes ven solo cómo apoyar' }] : []),
    { t: 'Convivencia', que: n(d.incidencias.filter((x) => x.alumnos.includes(a.id)).length, 'registro', 'registros'), ve: 'Dirección y tutoría' },
    ...(d.config.gestion === 'privada' ? [{ t: 'Pagos', que: 'Cuotas, comprobantes y acuerdos', ve: 'Secretaría y dirección. El docente no' }] : []),
    { t: 'Imágenes', que: 'Tu decisión sobre publicar fotos', ve: 'Quien publica comunicados' },
    { t: 'Trámites', que: n(d.tramites.filter((x) => x.alumno === a.id).length, 'pedido', 'pedidos'), ve: 'Secretaría y dirección' },
  ]
}

// ---------- Traslado ----------
/** Secretaría entrega ficha y certificado. El estudiante sigue matriculado hasta que el colegio nuevo formalice. */
export function alistarSalida(d: Datos, codigo: string, quien: string): Datos {
  const t = buscar(d, codigo)
  if (t.tipo !== 'traslado' || t.estado !== 'recibido') falla('Este traslado no está por alistar')
  return alSolicitante(poner(d, codigo, { estado: 'en proceso' }, quien, 'Entregó la ficha única y las libretas. Espera la resolución del colegio nuevo'), t, 'Tus documentos para el traslado están listos', `Cuando ${t.motivo} emita la resolución, súbela aquí. Mientras tanto sigue matriculado y puede asistir.`)
}
export function subirResolucion(d: Datos, codigo: string, f: { numero: string; fecha: string; archivo: string }, quien: string): Datos {
  const t = buscar(d, codigo)
  if (t.tipo !== 'traslado' || !['recibido', 'en proceso'].includes(t.estado)) falla('Este traslado ya se atendió')
  if (f.numero.trim().length < 3) falla('Escribe el número de la resolución o del documento')
  if (!f.fecha || f.fecha > d.hoy) falla('Revisa la fecha del documento')
  if (!f.archivo) falla('Adjunta el documento')
  return avisar(poner(d, codigo, { archivo: f.archivo, datos: { ...t.datos, numero: f.numero.trim(), emitida: f.fecha } }, quien, `Subió la resolución ${f.numero.trim()}`), SECRETARIA, `Llegó la resolución de traslado de ${nombreCorto(alumnoPor(d, t.alumno)!)}`, f.numero.trim(), { ruta: 'tramites' })
}
/** Con la resolución del colegio nuevo se registra la salida y recién entonces queda libre la vacante. */
export function cerrarTraslado(d: Datos, codigo: string, quien: string): Datos {
  const t = buscar(d, codigo)
  if (t.tipo !== 'traslado' || !['recibido', 'en proceso'].includes(t.estado)) falla('Este traslado ya se atendió')
  if (!t.datos?.numero) falla('Falta la resolución del colegio nuevo')
  return alSolicitante(salir(poner(d, codigo, { estado: 'listo', respuesta: `Salida registrada con la resolución ${t.datos!.numero}.` }, quien, 'Registró la salida'), t.alumno), t, 'Traslado terminado', 'La ficha única sigue disponible aquí y puedes pedir su certificado cuando lo necesites.')
}
/** Pedidos de traslado hacia aquí: el documento que formaliza la llegada. */
export const llegoDeOtro = (a: Alumno) => a.matricula.tipo === 'traslado'

// ---------- Citas ----------
export function responderCita(d: Datos, codigo: string, ok: boolean, quien: string): Datos {
  const t = buscar(d, codigo)
  if (t.tipo !== 'cita' || t.estado !== 'recibido') falla('Esta cita ya se respondió')
  const texto = 'No es posible en ese horario. Pide otra fecha.'
  return alSolicitante(poner(d, codigo, { estado: ok ? 'listo' : 'rechazado', ...(ok ? {} : { respuesta: texto }) }, quien, ok ? 'Confirmó la cita' : 'Pidió otra fecha'), t, ok ? 'Cita confirmada' : 'La cita necesita otra fecha', ok ? `${fechaMedia(t.cita!.fecha)}, ${t.cita!.hora}` : texto)
}
export const buscarTramite = (d: Datos, q: string) => { const x = sinTildes(q.trim()); return d.tramites.filter((t) => sinTildes(`${t.codigo} ${nombreTramite(t.tipo)} ${(() => { const a = alumnoPor(d, t.alumno); return a ? `${a.nombres} ${a.apellidos} ${a.id}` : '' })()}`).includes(x)) }
