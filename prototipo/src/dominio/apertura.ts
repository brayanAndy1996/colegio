// Apertura del año 2028: cierre de matrícula, carpeta, local, nómina final, archivo de 2027 y primeras semanas.
import { INICIO_CLASES, azar, centavos, enumerar, fechaMedia, habilesHasta, miles, titulo } from './base.ts'
import { AREAS, CUENTAS_DOCENTE, GRADO, aulasDe, empleado, horasDe } from './catalogo.ts'
import { DIRECCION, SECRETARIA, avisar, editarBorrador, falla, irADia, pagarCuotas, ratificar } from './acciones.ts'
import { crearTrabajo, validar } from './horario.ts'
import { ROSA } from './poblacion.ts'
import {
  AUSENTES, NOTA_MINIMA, alumnoActual, alumnoPor, alumnosDelAnio, alumnosDelProximo, aPagar, apoderadoPor, areasDe, anualArea, cierraMatricula, cierreDe, conductaAnual, cuotas, decision, docenteId, dondeEstudia, esBaja, fechasCierre, hijosDe, lista,
  matriculaAbierta, memo, nombreCorto, notaAnual, periodos, porPagar, recuperacionDe, resumenAsistencia, saludDe, seccionPor, secciones2028, siguienteDe, situacionDe, todasSecciones, vencidas, versionHorario, SITUACION,
} from './reglas.ts'
import { porRecuperar } from './cierre.ts'
import { historial, textoHistorial } from './disciplina.ts'
import {
  aulasUsadas, clave2028, confirmarSecciones, contratar, cuadro2028, estadoHorario2028, guardarHorario2028, medirGrado, nomina2028, pasosPlan, plazasPorCubrir, prepararHorario2028, problema2028, problemasSecciones, proyeccion,
} from './plan.ts'
import { bancoSiguiente } from './textos.ts'
import { ajuste, ajustesDe } from './inclusion.ts'
import type { Alumno, Curso, Datos, NivelDx, Seccion } from './tipos.ts'

/** Las semanas de gestión empiezan el primer día hábil de marzo. */
export const ABRE_DESDE = '2028-03-01'
const publica = (d: Datos) => d.config.gestion === 'publica'

// ---------- 1. Cierre de 2027 ----------
export const seccionesSinCerrar = (d: Datos) => todasSecciones(d).filter((s) => !cierreDe(d, periodos(d).length - 1, s.id))
export const recuperacionPendiente = (d: Datos) => memo(d, 'recPend', () => alumnosDelAnio(d).filter((a) => { const x = situacionDe(d, a); return x.estado === 'recuperacion' && !x.tras }))
/** Resultados simulados para quienes todavía no los tienen. La mayoría aprueba. */
export function completarRecuperacion(d: Datos, por: string): [Datos, number] {
  if (d.hoy < recuperacionDe(d).evalua) falla(`La recuperación termina el ${fechaMedia(recuperacionDe(d).hasta)}`)
  const l = recuperacionPendiente(d)
  if (!l.length) falla('Todos los resultados están registrados')
  const recuperacion = { ...d.recuperacion }
  for (const a of l) {
    const aprueba = azar(`rc28${a.id}`) < 0.88
    recuperacion[a.id] = { fecha: d.hoy, por, notas: Object.fromEntries(porRecuperar(d, a).map((c, i) => [`${c.area}|${c.comp}`, typeof c.v === 'string' ? (aprueba ? 'A' : c.v) : aprueba || i % 2 ? 12 + (i % 3) : c.v])) }
  }
  return [{ ...d, recuperacion }, l.length]
}

// Información para el docente del año siguiente (Anexo 3 de la norma): se entrega a dirección antes de terminar el año
export const desdeInforme = (d: Datos) => fechasCierre(d, periodos(d).length - 1).abre
export const apoyosDe = (d: Datos, a: Alumno) => { const s = saludDe(d, a); const l = ajustesDe(d, a.id).map((x) => ajuste(x).t.toLowerCase()); return [l.length ? `Apoyos: ${enumerar(l)}` : a.nee ? 'Requiere apoyos educativos' : '', s.condiciones, s.alergias ? `Alergia: ${s.alergias}` : ''].filter(Boolean) }
/** Recomendación que propone el sistema con los datos del año. El docente la corrige. */
export function sugerencia(d: Datos, a: Alumno): string {
  const r = resumenAnio(d, a)
  const flojas = r.reforzar.slice(0, 2).map((x) => x.nombre)
  return [
    flojas.length ? `Reforzar ${enumerar(flojas)} desde las primeras semanas.` : 'Avanza bien: conviene darle retos y más responsabilidad.',
    r.asistencia.total && r.asistencia.pct < 90 ? 'Conversar con la familia sobre su asistencia.' : '', typeof r.conducta === 'number' && r.conducta < 14 ? 'Acordar las normas con la familia al empezar.' : '',
    apoyosDe(d, a).length ? 'Mantener los cuidados que ya tiene registrados.' : '',
  ].filter(Boolean).join(' ')
}
/** Lo que dejó su docente. Los tutores simulados siempre entregan. */
export const informeDe = (d: Datos, a: Alumno): string | null => d.informes[a.id]?.texto ?? (CUENTAS_DOCENTE.includes(seccionPor(d, a.seccion)!.tutor) || d.hoy < desdeInforme(d) ? null : sugerencia(d, a))
export const seccionesSinInforme = (d: Datos) => memo(d, 'sinInf', () => todasSecciones(d).filter((s) => CUENTAS_DOCENTE.includes(s.tutor) && lista(d, s.id).some((a) => !d.informes[a.id])))
export function entregarInforme(d: Datos, seccion: string, textos: Record<string, string>, por: string): Datos {
  if (d.anio !== 2027) falla('El año ya terminó')
  if (d.hoy < desdeInforme(d)) falla(`Se entrega desde el ${fechaMedia(desdeInforme(d))}, en la última semana de clases`)
  const l = lista(d, seccion)
  const vacio = l.find((a) => textos[a.id] !== undefined && textos[a.id].trim().length < 10)
  if (vacio) falla(`Escribe una recomendación para ${nombreCorto(vacio)}`)
  const r = { ...d, informes: { ...d.informes, ...Object.fromEntries(l.map((a) => [a.id, { texto: (textos[a.id] ?? d.informes[a.id]?.texto ?? sugerencia(d, a)).trim(), fecha: d.hoy, por }])) } }
  return avisar(r, DIRECCION, `Información de ${dondeEstudia(d, l[0])}`, `${por} entregó la de ${l.length} alumnos`, { ruta: 'apertura' })
}
export function recordarInformes(d: Datos): [Datos, string[]] {
  const t = [...new Set(seccionesSinInforme(d).map((s) => s.tutor))]
  if (!t.length) falla('Todos entregaron')
  let r = d
  for (const x of t) r = avisar(r, x, 'Falta tu información para el docente de 2028', 'Dirección la necesita para cerrar el año', { ruta: 'apertura' })
  return [r, t.map((x) => empleado(x)!.nombres)]
}

// ---------- 2. Matrícula ----------
export type EstadoMatricula = 'matriculado' | 'por pagar' | 'con deuda' | 'sin respuesta' | 'no sigue' | 'egresa'
/** Familias que maneja quien prueba; las demás se simulan. */
const propia = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.ratificaciones[a.id]
export const estadoMatricula = (d: Datos, a: Alumno): EstadoMatricula => memo(d, `em${a.id}`, () => {
  if (!siguienteDe(d, a)) return 'egresa'
  const debe = vencidas(d, a).length > 0
  if (propia(d, a)) {
    const r = d.ratificaciones[a.id]
    if (!r) return debe ? 'con deuda' : 'sin respuesta'
    if (!r.continua) return 'no sigue'
    if (publica(d)) return 'matriculado'
    const c = cuotas(d, a).find((x) => x.id === 'm28')
    return c && (c.pago || c.estado === 'cubierto') ? 'matriculado' : 'por pagar'
  }
  const dec = decision(d, a)
  if (dec === 'no' || (AUSENTES[a.id] && !d.retornos[a.id])) return 'no sigue'
  const m = matriculaAbierta(d, 2028)
  if (!m.abierta) return debe ? 'con deuda' : 'sin respuesta'
  // Quien no se matriculó a tiempo se decide al cerrar: unos llegan a último momento y otros no vuelven
  if (d.apertura.matricula) return !debe && azar(`mu${a.id}`) < 0.97 ? 'matriculado' : 'no sigue'
  if (debe) return 'con deuda'
  return azar(`ma${a.id}`) < Math.min(0.95, habilesHasta(m.desde!, d.hoy) * 0.04) ? 'matriculado' : dec === 'pendiente' ? 'sin respuesta' : 'por pagar'
})
export function resumenMatricula(d: Datos) {
  const r: Record<EstadoMatricula, number> = { matriculado: 0, 'por pagar': 0, 'con deuda': 0, 'sin respuesta': 0, 'no sigue': 0, egresa: 0 }
  for (const a of alumnosDelAnio(d)) r[estadoMatricula(d, a)]++
  return { ...r, nuevos: alumnosDelProximo(d).length }
}
/** Alumnos de familias con cuenta en la prueba que perderían su lugar. */
export const enRiesgo = (d: Datos) => alumnosDelAnio(d).filter((a) => propia(d, a) && ['por pagar', 'con deuda', 'sin respuesta'].includes(estadoMatricula(d, a)))
export function cerrarMatricula(d: Datos): Datos {
  const m = matriculaAbierta(d, 2028)
  if (!m.abierta) falla(m.motivo)
  if (d.hoy <= cierraMatricula(d)) falla(`Las familias tienen hasta el ${fechaMedia(cierraMatricula(d))} para matricularse`)
  let r: Datos = { ...d, apertura: { ...d.apertura, matricula: d.hoy } }
  for (const a of enRiesgo(d)) r = avisar(r, a.apoderado, 'Se cerró la matrícula 2028', `${a.nombres} no completó su matrícula y su vacante quedó libre. Acércate a secretaría.`, { ruta: 'matricula', alumno: a.id, canal: 'correo' })
  return avisar(r, SECRETARIA, 'Matrícula 2028 cerrada', `${miles(resumenMatricula(r).matriculado)} alumnos continúan`, { ruta: 'admision' })
}

// ---------- 3. Carpeta y local ----------
/** Lo que se entrega a cada familia antes de empezar. Los marcados como automáticos los arma el sistema. */
export const CARPETA = [
  { id: 'reglamento', t: 'Reglamento interno', auto: true }, { id: 'calendario', t: 'Calendario escolar', auto: true }, { id: 'normas', t: 'Normas de disciplina', auto: true },
  { id: 'guia', t: 'Guía para padres de familia', auto: false }, { id: 'cartillas', t: 'Cartillas de disciplina escolar', auto: false }, { id: 'formatos', t: 'Formatos para trámites', auto: false },
] as const
export const faltaCarpeta = (d: Datos) => CARPETA.filter((x) => !x.auto && !d.apertura.carpeta[x.id])
export const adjuntarCarpeta = (d: Datos, id: string, archivo: string): Datos => ({ ...d, apertura: { ...d.apertura, carpeta: { ...d.apertura.carpeta, [id]: archivo } } })
export function enviarCarpeta(d: Datos): Datos {
  const f = faltaCarpeta(d)
  if (f.length) falla(`Falta adjuntar: ${enumerar(f.map((x) => x.t.toLowerCase()))}`)
  if (d.apertura.enviada) falla('La carpeta ya se envió')
  return avisar({ ...d, apertura: { ...d.apertura, enviada: d.hoy } }, 'familias', 'Carpeta del año 2028', 'Reglamento, calendario, normas de disciplina y formatos. Confirma que la recibiste.', { ruta: 'inicio', canal: 'correo' })
}
export const recibirCarpeta = (d: Datos, dni: string): Datos => ({ ...d, carpetas: { ...d.carpetas, [dni]: d.hoy } })
export const LOCAL = [
  { id: 'aulas', t: 'Aulas limpias, ordenadas y con mobiliario' }, { id: 'botiquin', t: 'Botiquín de primeros auxilios completo' },
  { id: 'senales', t: 'Señales en escaleras y pasillos' }, { id: 'mensajes', t: 'Mensajes de buen trato a la vista' },
] as const
export const localListo = (d: Datos, sede: string) => LOCAL.every((x) => d.apertura.local[`${sede}|${x.id}`])
export function marcarLocal(d: Datos, sede: string, id: string, por: string): Datos {
  const local = { ...d.apertura.local }
  const k = `${sede}|${id}`
  if (local[k]) delete local[k]
  else local[k] = { fecha: d.hoy, por }
  return { ...d, apertura: { ...d.apertura, local } }
}

// ---------- 4. Avance ----------
export type PasoApertura = 'cierre' | 'plan' | 'matricula' | 'carpeta' | 'local'
export function pasosApertura(d: Datos): { id: PasoApertura; t: string; listo: boolean; detalle: string }[] {
  const abiertas = seccionesSinCerrar(d).length
  const rec = recuperacionPendiente(d).length
  const inf = seccionesSinInforme(d)
  const plan = pasosPlan(d).filter((x) => !x.listo)
  const m = resumenMatricula(d)
  const faltan = m['por pagar'] + m['con deuda'] + m['sin respuesta']
  const doc = faltaCarpeta(d).length
  const sedes = d.config.sedes.filter((s) => !localListo(d, s.id)).length
  return [
    { id: 'cierre', t: 'Cierre de 2027', listo: !abiertas && !rec && !inf.length, detalle: abiertas ? `${abiertas} ${abiertas === 1 ? 'sección' : 'secciones'} sin cerrar` : rec ? `${rec} resultados de recuperación por registrar` : inf.length ? `Falta la información de ${enumerar(inf.map((s) => s.nombre))} para sus docentes de 2028` : 'Notas, recuperación e información de cada alumno' },
    { id: 'plan', t: 'Plan 2028', listo: !plan.length, detalle: plan.length ? `Falta: ${plan[0].t.toLowerCase()}` : 'Secciones, docentes, horario y costos listos' },
    { id: 'matricula', t: 'Matrícula', listo: !!d.apertura.matricula, detalle: d.apertura.matricula ? `Cerrada el ${fechaMedia(d.apertura.matricula)}: ${miles(m.matriculado)} continúan` : `${miles(m.matriculado)} matriculados · ${faltan} por resolver` },
    { id: 'carpeta', t: 'Carpeta para las familias', listo: !!d.apertura.enviada, detalle: d.apertura.enviada ? `Enviada el ${fechaMedia(d.apertura.enviada)}` : doc ? `Faltan ${doc} documentos` : 'Lista para enviar' },
    { id: 'local', t: 'Preparar el local', listo: !sedes, detalle: sedes ? `Falta en ${sedes} ${sedes === 1 ? 'sede' : 'sedes'}` : 'Listo en todas las sedes' },
  ]
}

// ---------- 5. Abrir el año ----------
/** Nómina con quienes sí se matricularon. */
export function nominaFinal(d: Datos): Record<string, string> {
  const r: Record<string, string> = {}
  for (const [s, l] of nomina2028(d)) for (const e of l) if (e.nuevo || estadoMatricula(d, e.a) === 'matriculado') r[e.a.id] = s
  return r
}
/** Alumnos nuevos simulados que faltan para llegar a lo previsto, sin tocar las 2 vacantes de inclusión por aula. */
function nuevosSimulados(d: Datos, nomina: Record<string, string>): Record<string, number> {
  const hay: Record<string, number> = {}
  for (const s of Object.values(nomina)) hay[s] = (hay[s] ?? 0) + 1
  const r: Record<string, number> = {}
  for (const sede of d.config.sedes) for (const f of proyeccion(d, sede.id)) {
    const secs = secciones2028(d).filter((s) => s.sede === sede.id && s.grado === f.grado)
    for (let k = 0; k < f.esperados - f.inscritos; k++) {
      const s = secs.map((x) => ({ x, n: (hay[x.id] ?? 0) + (r[x.id] ?? 0) })).filter((y) => y.n < y.x.aforo - 2).sort((p, q) => p.n - q.n)[0]
      if (!s) break
      r[s.x.id] = (r[s.x.id] ?? 0) + 1
    }
  }
  return r
}
/** Alumnos nuevos con los que abriría 2028: los inscritos y los que la prueba simula. */
export const nuevosPrevistos = (d: Datos) => { const n = nominaFinal(d); return { inscritos: alumnosDelProximo(d).length, simulados: Object.values(nuevosSimulados(d, n)).reduce((x, y) => x + y, 0) } }
/** Abre 2028. Todo lo de 2027 queda guardado tal como está y se puede consultar. */
export function abrirAnio(d: Datos, por: string): Datos {
  if (d.anio === 2028) falla('El año 2028 ya está abierto')
  if (d.hoy < ABRE_DESDE) falla(`El año se abre desde el ${fechaMedia(ABRE_DESDE)}, cuando empiezan las semanas de gestión`)
  const p = pasosApertura(d).find((x) => !x.listo)
  if (p) falla(`Falta completar: ${p.t.toLowerCase()}. ${p.detalle}`)
  const nomina = nominaFinal(d)
  const curso: Curso = { abierto: d.hoy, por, secciones: [], docentes: {}, celdas: {}, equipo: {}, limites: {}, nomina, ingresan: nuevosSimulados(d, nomina), saldos: {}, condicionales: {} }
  for (const sede of d.config.sedes) {
    const q = problema2028(d, sede.id)
    curso.secciones.push(...q.secciones)
    curso.celdas[sede.id] = versionHorario(d, clave2028(sede.id), '2099-01-01')?.celdas ?? {}
    curso.limites[sede.id] = { losa: q.reglas.losa, maxHoras: q.reglas.maxHoras }
    curso.equipo[sede.id] = cuadro2028(d, sede.id).equipo.map((x) => x.dni)
    for (const s of q.secciones) for (const a of AREAS[GRADO[s.grado].nivel]) curso.docentes[`${s.id}|${a.nombre}`] = q.docente(s, a.nombre)
  }
  const pagos: Datos['pagos'] = {}
  for (const a of alumnosDelAnio(d)) if (nomina[a.id]) {
    // Un acuerdo de pago puede seguir en 2028; lo demás ya se pagó para poder matricularse
    const debe = centavos(porPagar(cuotas(d, a)).filter((c) => c.id !== 'm28').reduce((n, c) => n + aPagar(c), 0))
    if (debe) curso.saldos[a.id] = debe
    if (d.pagos[`${a.id}|m28`]) pagos[`${a.id}|mat`] = d.pagos[`${a.id}|m28`]
    if (situacionDe(d, a).condicional) curso.condicionales[a.id] = d.condicionales[a.id]?.motivo ?? `Conducta de 2027: ${conductaAnual(d, a)}`
  }
  for (const a of alumnosDelProximo(d)) for (const [k, v] of Object.entries(d.pagos)) if (k.startsWith(`${a.id}|`)) pagos[k] = v
  const cambios: Datos['cambios'] = {}
  for (const [id, c] of Object.entries(d.cambios)) if (nomina[id] && (c.nee !== undefined || c.docsPendientes)) cambios[id] = { ...(c.nee !== undefined ? { nee: c.nee } : {}), ...(c.docsPendientes ? { docsPendientes: c.docsPendientes } : {}) }
  const { previo: _, ...antes } = d
  const base: Datos = {
    ...d, anio: 2028, curso, previo: { ...antes, avisos: [], borradores: {} }, pagos, cambios,
    corr: { ...d.corr, tra: 1, rec: 1, rat: 1, inc: 1, bec: 1, acu: 1, dev: 1, res: 1, vis: 1, acc: 1, rd: 1, psi: 1 },
    alumnos: d.alumnos.filter((a) => nomina[a.id]), postulaciones: d.postulaciones.filter((p) => p.anio === 2028), ratificaciones: {},
    asistencia: {}, tomas: {}, justificaciones: [], notas: {}, registros: {}, cierres: {}, comentarios: {}, recibidas: {}, rectificaciones: [], siagieNotas: {}, recuperacion: {}, horarios: [], borradores: {}, tareas: [], entregas: {},
    anulados: {}, becas: d.becas.filter((b) => nomina[b.alumno] && b.estado === 'aprobada' && (!b.hasta || b.hasta >= '2028')), acuerdos: [], depositos: [], devoluciones: d.devoluciones.filter((x) => x.estado === 'por pagar'), gestiones: [], recordatorios: {},
    comunicados: [{ id: 'n28', de: '99300002', cargo: 'Dirección', para: { tipo: 'colegio' }, tipo: 'importante', titulo: 'Empieza el año 2028', cuerpo: `Las clases empiezan el ${fechaMedia(INICIO_CLASES[2028])}, a las 8:00 a. m. En la app ya está la sección, el horario y la carpeta de cada estudiante. ¡Los esperamos!`, fecha: d.hoy, hora: '9:00 a. m.' }],
    lecturas: {}, respuestas: {}, firmas: {}, visitas: [], hilos: [], saltos: [], atenciones: [], medicinas: [], dosis: [], accidentes: d.accidentes.filter((x) => !x.cerrado && nomina[x.alumno]), contagios: [], campanas: [], recojos: Object.fromEntries(Object.entries(d.recojos).filter(([k]) => nomina[k])), restricciones: d.restricciones.filter((x) => nomina[x.alumno] && x.estado !== 'levantada'), retiros: [], salieron: {}, esperas: {}, puertas: {}, avisos: d.avisos.slice(0, 30), tramites: d.tramites.filter((t) => ['recibido', 'en proceso'].includes(t.estado) && nomina[t.alumno]), incidencias: d.incidencias.filter((i) => i.estado !== 'cerrada'), meritos: [], condicionales: {}, seguimientos: [], retornos: {}, salidas: [], siagieAsistencia: {},
    ordenTemas: {}, sesiones: {}, temasPedidos: {}, conversaciones: [], casosPsico: d.casosPsico.filter((c) => nomina[c.alumno] && !c.cierra).map((c) => ({ ...c, citas: c.citas.filter((x) => x.estado !== 'acordada') })), pedagogicos: d.pedagogicos.filter((x) => nomina[x.alumno]), planes: d.planes.filter((x) => nomina[x.alumno]), saei: null,
    observaciones: [], colegiados: [], mejoras: d.mejoras.filter((x) => !x.hecha), reportes: [], motivosRetiro: {}, censos: {}, metas: Object.fromEntries(Object.entries(d.metas).map(([k, m]) => [k, { v: m!.v, cambios: [] }])), licencias: [], coberturas: {}, actividades: {}, suplencias: [], regularizaciones: [], partes: {}, marcaciones: {}, reservas: [], prestamos: d.prestamos.filter((p) => p.estado === 'perdido' && nomina[p.alumno]), colaLibros: [], recomendados: [], devueltos: {}, textosPrestados: {}, pedidosTexto: [], banco: bancoSiguiente(d), donados: {}, devolucionTextos: {}, restaurados: {}, bajaTextos: {}, siagieTextos: {}, textosUgel: {}, menus: {}, almuerzos: {}, prorrogas: [], supervisiones: [], quejasComida: d.quejasComida.filter((x) => !x.atendida), entregasPae: {}, consumoPae: {}, viajes: {}, noVan: {}, pedidosMovil: [], moviles: d.moviles.map((m) => ({ ...m, alumnos: m.alumnos.filter((x) => nomina[x]), en: Object.fromEntries(Object.entries(m.en).filter(([x]) => nomina[x])) })), nominas: {}, carpetas: d.carpetas, diagnostico: {}, informes: {}, revision: {},
  }
  let r: Datos = base
  const avisados = new Set<string>()
  for (const a of [...hijosDe(r, ROSA.dni), ...r.alumnos.map((x) => alumnoActual(r, x.id)!).filter(Boolean)]) if (!avisados.has(a.id)) { avisados.add(a.id); r = avisar(r, a.apoderado, `${a.nombres} empieza ${dondeEstudia(r, a)}`, `Con ${nombreCorto(empleado(seccionPor(r, a.seccion)!.tutor)!)}, en ${seccionPor(r, a.seccion)!.aula}. Clases desde el ${fechaMedia(INICIO_CLASES[2028])}.`, { ruta: 'inicio', alumno: a.id, canal: 'correo' }) }
  for (const dni of CUENTAS_DOCENTE) if (curso.secciones.some((s) => s.tutor === dni)) r = avisar(r, dni, 'Tu sección de 2028', 'Conoce a tus alumnos antes del primer día.', { ruta: 'apertura' })
  r = avisar(r, SECRETARIA, 'Año 2028 abierto', 'Registra en SIAGIE a los alumnos nuevos para que dirección apruebe las nóminas', { ruta: 'apertura' })
  return avisar(r, DIRECCION, 'Nóminas 2028 por aprobar en SIAGIE', `${todasSecciones(r).length} secciones`, { ruta: 'apertura' })
}

// ---------- 6. Salto directo ----------
const NOMBRES = [['Marisol', 'Ayala Ríos'], ['Gerson', 'Pinedo Lara'], ['Yolanda', 'Cusi Mamani'], ['Arturo', 'Beltrán Soto'], ['Nadia', 'Farfán León'], ['Wilson', 'Ticona Vera']]
/** Completa solo los pasos que falten y deja la prueba en el primer día de clases de 2028. Avanza por partes para no congelar la pantalla. */
export function completarHasta2028(d: Datos): Datos {
  const t = pasosHasta2028(d)
  for (;;) { const x = t.next(); if (x.done) return x.value }
}
export function* pasosHasta2028(d: Datos): Generator<string, Datos> {
  if (d.anio === 2028) return irADia(d, INICIO_CLASES[2028])
  yield 'Cerrando el año 2027'
  let r = irADia(d, '2028-02-28')
  const per = periodos(r).length - 1
  if (seccionesSinCerrar(r).length) r = { ...r, cierres: { ...r.cierres, ...Object.fromEntries(seccionesSinCerrar(r).map((s) => [`${per}|${s.id}`, { fecha: fechasCierre(r, per).libretas, por: 'Patricia Salazar' }])) } }
  if (recuperacionPendiente(r).length) [r] = completarRecuperacion(r, 'Patricia Salazar')
  for (const s of seccionesSinInforme(r)) r = { ...entregarInforme({ ...r, hoy: '2027-12-17' }, s.id, {}, nombreCorto(empleado(s.tutor)!)), hoy: '2028-02-28' }
  // Lo que la prueba trae desde mayo de 2027 y nadie atendió. Lo que registró quien prueba queda como está
  const deEjemplo = (codigo: string, ultimo: number) => Number(codigo.slice(-4)) <= ultimo
  r = {
    ...r,
    incidencias: r.incidencias.map((i) => (i.estado !== 'cerrada' && deEjemplo(i.codigo, 15) ? { ...i, estado: 'cerrada' as const, cerrada: '2027-06-30', seguimiento: [...i.seguimiento, { fecha: '2027-06-30', quien: 'Patricia Salazar', texto: 'Se cumplieron las medidas y no hubo hechos nuevos.' }] } : i)),
    reclamos: r.reclamos.map((x) => (x.estado === 'pendiente' && deEjemplo(x.codigo, 15) ? { ...x, estado: 'respondido' as const, respondido: x.limite, respuesta: 'Se revisó el caso y se comunicó la solución por correo.' } : x)),
    tramites: r.tramites.map((x) => (['recibido', 'en proceso', 'por firmar'].includes(x.estado) && deEjemplo(x.codigo, 414) ? { ...x, estado: 'entregado' as const } : x)),
    accidentes: r.accidentes.map((x) => (!x.cerrado && deEjemplo(x.codigo, 3) ? { ...x, informe: 'informe-medico.pdf', medida: { texto: 'Se reparó el piso de la losa.', por: 'Patricia Salazar', fecha: '2027-06-10' }, cerrado: '2027-06-10' } : x)),
  }
  // Plan
  yield 'Definiendo las secciones de 2028'
  const informado = r.plan.informado
  // Con los costos informados las familias ya respondieron, y con eso se definen las secciones
  r = { ...r, plan: { ...r.plan, informado: undefined, costosInformados: r.plan.costosInformados ?? '2027-11-10' } }
  if (!r.plan.confirmado) {
    // Solo abre una sección más donde no caben quienes ya estudian en el colegio; si no hay aula, sube el aforo
    for (let k = 0; problemasSecciones(r).length && k < 40; k++) for (const s of r.config.sedes) {
      const falta = (x: { siguen: number; inscritos: number; cupos: number }) => x.siguen + x.inscritos - x.cupos
      const f = proyeccion(r, s.id).filter((x) => x.error).sort((x, y) => falta(y) - falta(x))[0]
      if (f) yield 'Definiendo las secciones de 2028'
      if (f) r = medirGrado(r, s.id, f.grado, falta(f) > 4 && aulasUsadas(r, s.id) < aulasDe(s.id) ? { n: f.n + 1 } : { aforo: Math.min(35, f.aforo + 1) })
    }
    yield 'Definiendo las secciones de 2028'
    r = confirmarSecciones(r)
  }
  for (let k = 0; plazasPorCubrir(r).length && k < 40; k++) {
    const p = plazasPorCubrir(r)[0]
    const [n, a] = NOMBRES[k % NOMBRES.length]
    r = contratar(r, { dni: String(99280000 + k), nombres: n, apellidos: titulo(a), celular: `9000028${String(k).padStart(2, '0')}`, correo: `docente${k}@colegio.example`, area: p.areas[0], sede: p.sede.id }, true)
  }
  for (const s of r.config.sedes) if (estadoHorario2028(r, s.id) !== 'listo') {
    yield `Armando el horario de ${s.nombre}`
    r = prepararHorario2028(r, s.id)
    const k = clave2028(s.id)
    // Si un horario queda muy ajustado se intenta más tiempo y, al final, con una sección más a la vez en la losa
    const fisica = secciones2028(r).filter((x) => x.sede === s.id && GRADO[x.grado].nivel !== 'inicial').reduce((n, x) => n + (horasDe(x.grado)['Educación Física'] ?? 0), 0)
    const llena = fisica > r.borradores[k].reglas.losa * 30 ? 1 : 0
    for (const [vueltas, mas] of [[400000, llena], [800000, llena], [400000, 1], [800000, 2]]) {
      const b = r.borradores[k]
      const p = problema2028(r, s.id, { ...b, reglas: { ...b.reglas, losa: b.reglas.losa + mas } })
      const t = crearTrabajo(p, vueltas)
      while (!t.avanzar(60000).listo) yield `Armando el horario de ${s.nombre}`
      const celdas = t.resultado()
      r = editarBorrador(r, k, { celdas, reglas: p.reglas })
      if (!validar(p, celdas).problemas.length) break
      r = editarBorrador(r, k, { reglas: b.reglas })
    }
    r = guardarHorario2028(r, s.id, DIRECCION)
  }
  r = { ...r, plan: { ...r.plan, reglamento: r.plan.reglamento || 'reglamento-2028.pdf', informado: informado ?? '2027-11-15', matricula: r.plan.matricula > '2028-01-14' ? '2028-01-10' : r.plan.matricula } }
  if (!matriculaAbierta(r, 2028).abierta) r = { ...r, plan: { ...r.plan, informado: '2027-11-15' } }
  // Las familias con cuenta se ponen al día, confirman y pagan
  yield 'Matriculando a los alumnos'
  const mios = [...hijosDe(r, ROSA.dni), ...r.alumnos.map((x) => alumnoActual(r, x.id)!).filter((a) => a && a.ingreso < '2028')]
  for (const a of mios.filter((x) => siguienteDe(r, x) && r.ratificaciones[x.id]?.continua !== false)) {
    // Cada cuota se paga el día que vence, sin interés; nunca antes de la fecha en que se pidió el salto
    const cuando = (f: string) => [d.hoy, f].sort()[1]
    const el = (f: string, g: (x: Datos) => [Datos, unknown]) => { r = { ...g({ ...r, hoy: cuando(f) })[0], hoy: '2028-02-28' } }
    const paga = () => { if (!publica(r)) for (const c of porPagar(cuotas(r, a))) el(c.vence, (x) => pagarCuotas(x, a.id, [c.id], 'Yape', { deposito: true })) }
    paga()
    if (!r.ratificaciones[a.id]) el(matriculaAbierta(r, 2028).desde!, (x) => ratificar(x, a.apoderado, { [a.id]: true }, apoderadoPor(x, a.apoderado)!))
    paga()
  }
  yield 'Matriculando a los alumnos'
  if (!r.apertura.matricula) r = cerrarMatricula(r)
  yield 'Matriculando a los alumnos'
  for (const x of faltaCarpeta(r)) r = adjuntarCarpeta(r, x.id, `${x.id}-2028.pdf`)
  if (!r.apertura.enviada) r = enviarCarpeta(r)
  for (const s of r.config.sedes) for (const x of LOCAL) if (!r.apertura.local[`${s.id}|${x.id}`]) r = marcarLocal(r, s.id, x.id, 'Nelly Cáceres')
  yield 'Abriendo el año 2028'
  return irADia(abrirAnio(irADia(r, ABRE_DESDE), 'Patricia Salazar'), INICIO_CLASES[2028])
}

// ---------- 7. Primeras semanas ----------
export const nominasPorAprobar = (d: Datos, sede = 'todas') => (d.anio === 2028 ? todasSecciones(d).filter((s) => (sede === 'todas' || s.sede === sede) && !d.nominas[s.id]) : [])
/** Las aprueba el director, cuando todos los alumnos de la sección están en SIAGIE. */
export function aprobarNominas(d: Datos, secs: Seccion[]): Datos {
  const sin = secs.flatMap((s) => lista(d, s.id)).filter((a) => a.siagie.estado === 'pendiente')
  if (sin.length) falla(`Primero registra en SIAGIE a ${enumerar(sin.slice(0, 3).map(nombreCorto))}`)
  return { ...d, nominas: { ...d.nominas, ...Object.fromEntries(secs.map((s) => [s.id, d.hoy])) } }
}
/** Resumen de un alumno en un año: lo que un docente le cuenta al siguiente. */
export function resumenAnio(p: Datos, a: Alumno) {
  const per = periodos(p)
  const areas = areasDe(p, a).map((x) => ({ nombre: x.nombre, nota: anualArea(p, a, x), bajas: x.competencias.filter((_, i) => { const v = notaAnual(p, a, x.nombre, i); return v !== null && esBaja(v) }) }))
  const nums = areas.map((x) => x.nota).filter((x): x is number => typeof x === 'number')
  const s = situacionDe(p, a)
  const fin = per.at(-1)!.hasta
  return {
    donde: dondeEstudia(p, a), tutor: nombreCorto(empleado(seccionPor(p, a.seccion)!.tutor)!), areas, promedio: nums.length ? Math.round((nums.reduce((x, y) => x + y, 0) / nums.length) * 10) / 10 : null,
    reforzar: areas.filter((x) => (typeof x.nota === 'number' && x.nota < NOTA_MINIMA + 2) || x.nota === 'C' || x.bajas.length), situacion: `${SITUACION[s.estado].t}${s.tras ? ', después de la recuperación' : ''}`, cargo: s.cargo,
    conducta: conductaAnual(p, a), faltas: textoHistorial(historial(p, a.id)), asistencia: resumenAsistencia(p, a, INICIO_CLASES[p.anio], p.hoy < fin ? p.hoy : fin),
  }
}
/** Lo que se sabe de un alumno al empezar el año. Resume su 2027 para quien lo recibe. */
export function trayectoria(d: Datos, id: string) {
  const a = alumnoActual(d, id)!
  const p = d.previo
  const antes = p && alumnoActual(p, id)
  return { a, apoyos: apoyosDe(d, a), condicional: d.curso?.condicionales[id], antes: p && antes ? { ...resumenAnio(p, antes), recomienda: informeDe(p, antes) } : null }
}
/** Hasta cuándo revisa cada tutor esa información: la primera semana de clases. */
export const FIN_REVISION = '2028-03-17'
export const revisada = (d: Datos, s: Seccion) => !!d.revision[s.id] || (d.hoy > FIN_REVISION && !CUENTAS_DOCENTE.includes(s.tutor))
export function marcarRevision(d: Datos, seccion: string): Datos {
  return { ...d, revision: { ...d.revision, [seccion]: d.hoy } }
}
export const AREAS_DX = ['Matemática', 'Comunicación']
export const DX: Record<NivelDx, string> = { inicio: 'En inicio', proceso: 'En proceso', logrado: 'Logrado' }
/** Cada colegio aprueba su cronograma del diagnóstico; este se da tres semanas. */
export const FIN_DX = '2028-03-31'
/** Se aplica en inicial de 5 años, primaria y secundaria. */
export const tieneDx = (s: Seccion) => GRADO[s.grado].nivel !== 'inicial' || s.grado === 'I5'
/** Resultado del diagnóstico. En las secciones de docentes simulados aparece al terminar el plazo. */
export function dxDe(d: Datos, a: Alumno, area: string): NivelDx | null {
  const g = d.diagnostico[`${a.id}|${area}`]
  if (g) return g
  const s = seccionPor(d, a.seccion)!
  if (!a.ejemplo || d.anio !== 2028 || d.hoy <= FIN_DX || CUENTAS_DOCENTE.includes(docenteId(d, s, area))) return null
  const x = azar(`dx${a.id}${area}`)
  return x < 0.24 ? 'inicio' : x < 0.68 ? 'proceso' : 'logrado'
}
export function guardarDx(d: Datos, seccion: string, area: string, r: Record<string, NivelDx>): Datos {
  if (d.hoy < INICIO_CLASES[2028]) falla('El diagnóstico se toma con las clases empezadas')
  if (!Object.keys(r).length) falla('Marca al menos a un estudiante')
  return { ...d, diagnostico: { ...d.diagnostico, ...Object.fromEntries(Object.entries(r).filter(([id]) => alumnoPor(d, id)?.seccion === seccion).map(([id, v]) => [`${id}|${area}`, v])) } }
}
/** Secciones y áreas que un docente evalúa al empezar. */
export const dxDocente = (d: Datos, dni: string) => (d.anio === 2028 ? todasSecciones(d).filter(tieneDx).flatMap((s) => AREAS_DX.filter((x) => docenteId(d, s, x) === dni).map((area) => { const l = lista(d, s.id); return { s, area, total: l.length, hechos: l.filter((a) => dxDe(d, a, area)).length } })) : [])
export function resumenDx(d: Datos, sede = 'todas') {
  const secs = todasSecciones(d).filter((s) => tieneDx(s) && (sede === 'todas' || s.sede === sede))
  return AREAS_DX.map((area) => {
    const n: Record<NivelDx, number> = { inicio: 0, proceso: 0, logrado: 0 }
    let sin = 0
    for (const s of secs) for (const a of lista(d, s.id)) { const x = dxDe(d, a, area); if (x) n[x]++; else sin++ }
    return { area, ...n, sin, total: n.inicio + n.proceso + n.logrado }
  })
}
