// Comunicados: a quién llegan, quién los leyó, respuestas con firma, reuniones, consultas y permiso de imagen.
import { azar, diasEntre, esHabil, fechaMedia, habilesHasta, semilla } from './base.ts'
import { GRADO, empleado } from './catalogo.ts'
import { avisar, falla, horaActual, nuevoId } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { alumnosDelAnio, alumnoPor, apoderadoPor, gradoDe, hijosDe, lista, memo, nombreCorto, seccionPor, seccionesDocente, todasSecciones } from './reglas.ts'
import type { Alumno, Audiencia, Comunicado, Datos, Rol } from './tipos.ts'

export const TIPOS: Record<Comunicado['tipo'], { t: string; d: string }> = {
  general: { t: 'Informativo', d: 'Solo para leer' }, importante: { t: 'Importante', d: 'La familia confirma con «Enterado»' }, reunion: { t: 'Reunión', d: 'Con fecha y confirmación de asistencia' },
  encuesta: { t: 'Consulta', d: 'La familia elige una opción' }, autorizacion: { t: 'Permiso', d: 'La familia autoriza con su firma' },
}

// ---------- A quién llega ----------
export function incluye(d: Datos, p: Audiencia, a: Alumno): boolean {
  if (p.tipo === 'colegio') return true
  if (p.tipo === 'docentes') return false
  if (p.tipo === 'nivel') return gradoDe(d, a).nivel === p.id
  if (p.tipo === 'seccion') return a.seccion === p.id
  if (p.tipo === 'alumnos') return p.ids.includes(a.id)
  const s = seccionPor(d, a.seccion)!
  return p.tipo === 'sede' ? s.sede === p.id : s.grado === p.id && (!p.sede || s.sede === p.sede)
}
export const alumnosEn = (d: Datos, p: Audiencia): Alumno[] => (p.tipo === 'seccion' ? lista(d, p.id) : p.tipo === 'alumnos' ? p.ids.map((x) => alumnoPor(d, x)!).filter(Boolean) : alumnosDelAnio(d).filter((a) => incluye(d, p, a)))
/** Una familia recibe una sola vez el comunicado, aunque tenga varios hijos. */
export const destinatarios = (d: Datos, c: Pick<Comunicado, 'para'>): string[] => memo(d, `dst${JSON.stringify(c.para)}`, () => (c.para.tipo === 'docentes' ? [] : [...new Set(alumnosEn(d, c.para).map((a) => a.apoderado))]))
export function audienciaTexto(d: Datos, c: Pick<Comunicado, 'para'>): string {
  const p = c.para
  if (p.tipo === 'colegio') return 'Todo el colegio'
  if (p.tipo === 'docentes') return 'Docentes'
  if (p.tipo === 'nivel') return `Familias de ${p.id}`
  if (p.tipo === 'sede') return `Familias de ${d.config.sedes.find((s) => s.id === p.id)?.nombre ?? 'una sede'}`
  if (p.tipo === 'grado') return `Familias de ${GRADO[p.id].nombre}`
  if (p.tipo === 'alumnos') return p.ids.length === 1 ? `Familia de ${nombreCorto(alumnoPor(d, p.ids[0])!)}` : `${p.ids.length} familias`
  const s = seccionPor(d, p.id)
  return s ? `Familias de ${s.nombre}` : 'Una sección'
}
const enviado = (d: Datos, c: Comunicado) => c.fecha <= d.hoy
export function meLlega(d: Datos, c: Comunicado, dni: string, rol: Rol): boolean {
  if (rol === 'secretaria' || rol === 'direccion') return true
  const p = c.para
  if (rol === 'topico' || rol === 'porteria' || rol === 'psicologia') return c.de === dni || (enviado(d, c) && ['docentes', 'colegio'].includes(p.tipo))
  if (rol === 'docente') return c.de === dni || (enviado(d, c) && (p.tipo === 'docentes' || p.tipo === 'colegio' || (p.tipo === 'seccion' && seccionesDocente(d, dni).some((x) => x.id === p.id))))
  if (!enviado(d, c)) return false
  // A un alumno le llega todo lo de su sección, menos lo que es entre el colegio y su familia
  if (rol === 'alumno') { const a = alumnoPor(d, dni); return !!a && p.tipo !== 'alumnos' && incluye(d, p, a) }
  return hijosDe(d, dni).some((a) => incluye(d, p, a))
}
/** Hijos a los que se refiere un comunicado. */
export const hijosEn = (d: Datos, c: Comunicado, dni: string) => hijosDe(d, dni).filter((a) => a.ingreso <= d.hoy && incluye(d, c.para, a))

// ---------- Lectura y respuesta ----------
const simulada = (d: Datos, dni: string) => dni !== ROSA.dni && !d.apoderados[dni]
/** Familias sin celular o sin internet: hay que darles el papel. */
export const sinApp = (d: Datos, dni: string) => simulada(d, dni) && azar(`sinapp${dni}`) < 0.05
export function leyo(d: Datos, c: Comunicado, dni: string): boolean {
  if (d.lecturas[`${c.id}|${dni}`]) return true
  if (!simulada(d, dni) || !enviado(d, c) || c.anulado || sinApp(d, dni)) return false
  const dias = Math.max(0, habilesHasta(c.corregido?.fecha ?? c.fecha, d.hoy))
  if (!dias && !c.id.startsWith('c')) return false
  const rec = d.recordatorios[`com:${c.id}`]
  return azar(`le${c.id}${dni}`) < (rec && rec < d.hoy ? 0.97 : Math.min(0.9, 0.45 + 0.16 * dias))
}
/** Qué respondió una familia: por alumno en los permisos, por familia en lo demás. */
export function respuestaDe(d: Datos, c: Comunicado, clave: string, dni: string): string | null {
  const r = d.respuestas[`${c.id}|${clave}`]
  if (r) return r
  if (c.tipo === 'general' || !simulada(d, dni) || !leyo(d, c, dni)) return null
  const x = azar(`re${c.id}${clave}`)
  if (c.tipo === 'encuesta') return x < 0.9 ? String(semilla(`op${c.id}${clave}`) % (c.opciones?.length ?? 1)) : null
  if (c.tipo === 'importante') return x < 0.92 ? 'enterado' : null
  return x < 0.88 ? 'si' : x < 0.95 ? 'no' : null
}
export const respuestaAlumno = (d: Datos, c: Comunicado, a: Alumno) => respuestaDe(d, c, a.id, a.apoderado)
export const vencio = (d: Datos, c: Comunicado) => !!c.limite && d.hoy > c.limite
/** Lo que la familia todavía debe contestar. */
export const porResponder = (d: Datos, c: Comunicado, dni: string): boolean => {
  if (c.tipo === 'general' || c.anulado || !enviado(d, c) || vencio(d, c) || (c.evento && c.evento.fecha < d.hoy)) return false
  return c.tipo === 'autorizacion' ? hijosEn(d, c, dni).some((a) => !respuestaDe(d, c, a.id, dni)) : !respuestaDe(d, c, dni, dni)
}
export const leer = (d: Datos, id: string, dni: string): Datos => (d.lecturas[`${id}|${dni}`] ? d : { ...d, lecturas: { ...d.lecturas, [`${id}|${dni}`]: d.hoy } })
/** Guarda la respuesta de una familia. Los permisos quedan con nombre, fecha y hora. */
export function responder(d: Datos, id: string, clave: string, r: string, dni: string, sin?: string[]): Datos {
  const c = d.comunicados.find((x) => x.id === id)!
  if (c.anulado) falla('Este comunicado se anuló')
  if (vencio(d, c)) falla(`El plazo terminó el ${fechaMedia(c.limite!)}. Acércate al colegio`)
  if (c.evento && c.evento.fecha < d.hoy) falla('La reunión ya pasó')
  const base: Datos = { ...leer(d, id, dni), respuestas: { ...d.respuestas, [`${id}|${clave}`]: r } }
  if (c.tipo !== 'autorizacion') return base
  const p = apoderadoPor(d, dni)!
  return { ...base, firmas: { ...d.firmas, [`${id}|${clave}`]: { fecha: d.hoy, hora: horaActual(), por: `${p.nombres} ${p.apellidos}`, dni, ...(r === 'si' && sin?.length ? { sin } : {}) } } }
}
/** Registra un permiso firmado en papel, para quien no usa la aplicación. */
export function firmaEnPapel(d: Datos, id: string, alumno: string, r: 'si' | 'no', quien: string): Datos {
  const a = alumnoPor(d, alumno)!
  const p = apoderadoPor(d, a.apoderado)!
  return { ...d, respuestas: { ...d.respuestas, [`${id}|${alumno}`]: r }, firmas: { ...d.firmas, [`${id}|${alumno}`]: { fecha: d.hoy, hora: horaActual(), por: `${p.nombres} ${p.apellidos}`, dni: p.dni, papel: quien } } }
}
export function estadisticas(d: Datos, c: Comunicado) {
  const l = destinatarios(d, c)
  const claves = c.tipo === 'autorizacion' ? alumnosEn(d, c.para).map((a) => ({ clave: a.id, dni: a.apoderado })) : l.map((dni) => ({ clave: dni, dni }))
  const conteo: Record<string, number> = {}
  let sin = 0
  if (c.tipo !== 'general') for (const x of claves) { const r = respuestaDe(d, c, x.clave, x.dni); if (r) conteo[r] = (conteo[r] ?? 0) + 1; else sin++ }
  return { n: l.length, leidos: l.filter((x) => leyo(d, c, x)).length, sinApp: l.filter((x) => sinApp(d, x) && !d.lecturas[`${c.id}|${x}`]).length, conteo, sin, total: claves.length }
}

// ---------- Enviar ----------
export interface FormComunicado {
  para: Audiencia; tipo: Comunicado['tipo']; titulo: string; cuerpo: string; fecha?: string; limite?: string; archivo?: string
  opciones?: string[]; evento?: { fecha: string; hora: string; lugar: string }; visita?: string; informe?: string
}
const cargoDe = (dni: string) => { const e = empleado(dni)!; return e.rol === 'direccion' ? 'Dirección' : e.rol === 'secretaria' ? 'Secretaría académica' : e.rol === 'topico' ? 'Tópico' : e.rol === 'psicologia' ? 'Psicología' : `${nombreCorto(e)}, ${e.cargo.toLowerCase()}` }
export function publicarComunicado(d: Datos, dni: string, f: FormComunicado): [Datos, number] {
  const fecha = f.fecha || d.hoy
  if (f.titulo.trim().length < 4) falla('Escribe el asunto')
  if (f.cuerpo.trim().length < 10) falla('Escribe el mensaje')
  if (fecha < d.hoy) falla('No se puede enviar en una fecha pasada')
  if (fecha > d.hoy && !esHabil(fecha)) falla('Se envía en días hábiles')
  const p = f.para
  if (p.tipo === 'alumnos' && !p.ids.length) falla('Elige al menos a un alumno')
  if (empleado(dni)!.rol === 'docente') {
    const mias = seccionesDocente(d, dni).map((s) => s.id)
    if (!(p.tipo === 'seccion' ? mias.includes(p.id) : p.tipo === 'alumnos' && p.ids.every((x) => mias.includes(alumnoPor(d, x)!.seccion)))) falla('Solo puedes escribir a las familias de tus secciones')
  }
  if (['autorizacion', 'encuesta'].includes(f.tipo) && (!f.limite || f.limite <= fecha)) falla('Indica hasta cuándo se responde')
  const opciones = f.tipo === 'encuesta' ? (f.opciones ?? []).map((x) => x.trim()).filter(Boolean) : undefined
  if (opciones && opciones.length < 2) falla('Escribe al menos dos opciones')
  if (f.tipo === 'reunion') {
    const e = f.evento
    if (!e?.fecha || e.fecha <= fecha) falla('La reunión debe ser después del envío')
    if (!e!.hora.trim() || e!.lugar.trim().length < 3) falla('Indica la hora y el lugar')
    if (habilesHasta(fecha, e!.fecha) < 2) falla('Avisa con al menos dos días hábiles')
  }
  const c: Comunicado = {
    id: nuevoId('n'), de: dni, cargo: cargoDe(dni), para: p, tipo: f.tipo, titulo: f.titulo.trim(), cuerpo: f.cuerpo.trim(), fecha, hora: fecha > d.hoy ? '7:00 a. m.' : horaActual(),
    ...(f.archivo ? { archivo: f.archivo } : {}), ...(['autorizacion', 'encuesta'].includes(f.tipo) ? { limite: f.limite } : {}), ...(opciones ? { opciones } : {}), ...(f.tipo === 'reunion' ? { evento: f.evento } : {}), ...(f.visita ? { visita: f.visita } : {}), ...(f.informe ? { informe: f.informe } : {}),
  }
  return [{ ...d, comunicados: [c, ...d.comunicados] }, p.tipo === 'docentes' ? [...new Set(todasSecciones(d).flatMap((s) => s.tutor))].length : destinatarios(d, c).length]
}
const mio = (d: Datos, id: string, dni: string) => {
  const c = d.comunicados.find((x) => x.id === id)!
  if (c.de !== dni && empleado(dni)?.rol !== 'direccion') falla('Solo puede cambiarlo quien lo envió')
  if (c.anulado) falla('Ya está anulado')
  return c
}
const poner = (d: Datos, id: string, x: Partial<Comunicado>): Datos => ({ ...d, comunicados: d.comunicados.map((c) => (c.id === id ? { ...c, ...x } : c)) })
/** Lo enviado no se borra: se corrige a la vista y todos lo vuelven a recibir. */
export function corregirComunicado(d: Datos, id: string, dni: string, f: { titulo: string; cuerpo: string; motivo: string }): Datos {
  const c = mio(d, id, dni)
  if (f.titulo.trim().length < 4 || f.cuerpo.trim().length < 10) falla('Completa el asunto y el mensaje')
  const x = { titulo: f.titulo.trim(), cuerpo: f.cuerpo.trim() }
  if (!enviado(d, c)) return poner(d, id, x)
  if (x.titulo === c.titulo && x.cuerpo === c.cuerpo) falla('No cambiaste nada')
  if (f.motivo.trim().length < 5) falla('Escribe qué corriges')
  return { ...poner(d, id, { ...x, corregido: { fecha: d.hoy, motivo: f.motivo.trim() } }), lecturas: Object.fromEntries(Object.entries(d.lecturas).filter(([k]) => !k.startsWith(`${id}|`))) }
}
export function anularComunicado(d: Datos, id: string, dni: string, motivo: string): Datos {
  const c = mio(d, id, dni)
  if (!enviado(d, c)) return { ...d, comunicados: d.comunicados.filter((x) => x.id !== id) }
  if (motivo.trim().length < 5) falla('Escribe por qué se anula')
  return { ...poner(d, id, { anulado: { fecha: d.hoy, motivo: motivo.trim() } }), lecturas: Object.fromEntries(Object.entries(d.lecturas).filter(([k]) => !k.startsWith(`${id}|`))) }
}
/** Insiste a quienes no leyeron o no respondieron. Una vez al día. */
export function recordarComunicado(d: Datos, id: string): [Datos, number] {
  const c = d.comunicados.find((x) => x.id === id)!
  if (d.recordatorios[`com:${id}`] === d.hoy) falla('Ya enviaste el recordatorio de hoy')
  const l = destinatarios(d, c).filter((x) => !leyo(d, c, x) || (c.tipo !== 'general' && (c.tipo === 'autorizacion' ? alumnosEn(d, c.para).some((a) => a.apoderado === x && !respuestaAlumno(d, c, a)) : !respuestaDe(d, c, x, x))))
  if (!l.length) falla('Todas las familias ya respondieron')
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios, [`com:${id}`]: d.hoy } }
  for (const x of l.filter((y) => !simulada(d, y))) r = avisar(r, x, `Pendiente: ${c.titulo}`, c.limite ? `Responde hasta el ${fechaMedia(c.limite)}` : c.cargo, { ruta: 'comunicados', canal: 'correo' })
  return [r, l.length]
}
/** Asistencia y acuerdos de una reunión. Los acuerdos los reciben todos, también quien faltó. */
export function registrarReunion(d: Datos, id: string, asistieron: string[], acuerdos: string): Datos {
  const c = d.comunicados.find((x) => x.id === id)!
  if (!c.evento || c.evento.fecha > d.hoy) falla('Se registra el día de la reunión')
  if (acuerdos.trim().length < 10) falla('Escribe los acuerdos')
  const r = poner(d, id, { acta: { fecha: d.hoy, asistieron, acuerdos: acuerdos.trim() } })
  return destinatarios(d, c).filter((x) => !simulada(d, x)).reduce((x, y) => avisar(x, y, `Acuerdos: ${c.titulo}`, asistieron.includes(y) ? 'Gracias por asistir' : 'No pudiste asistir: aquí está el resumen', { ruta: 'comunicados' }), r)
}
/** Quiénes se espera que hayan ido, para no marcar uno por uno. */
export const asistenciaPrevista = (d: Datos, c: Comunicado) => destinatarios(d, c).filter((x) => respuestaDe(d, c, x, x) === 'si' && (!simulada(d, x) || azar(`va${c.id}${x}`) < 0.9))
export const diasPara = (d: Datos, f: string) => diasEntre(d.hoy, f)

// ---------- Permiso de imagen ----------
/** Consentimiento para publicar fotos: previo, expreso e informado, por cada uso. Se puede retirar. */
export const USOS_IMAGEN = [{ id: 'web', t: 'Página web del colegio' }, { id: 'redes', t: 'Redes sociales del colegio' }, { id: 'impreso', t: 'Anuario y folletos' }] as const
export type UsoImagen = (typeof USOS_IMAGEN)[number]['id']
export function imagenDe(d: Datos, a: Alumno): Record<UsoImagen, boolean> | null {
  const g = d.imagen[a.id]
  if (g) return { web: g.usos.includes('web'), redes: g.usos.includes('redes'), impreso: g.usos.includes('impreso') }
  if (!simulada(d, a.apoderado) || azar(`im${a.id}`) < 0.08) return null
  return { web: azar(`iw${a.id}`) < 0.9, redes: azar(`ir${a.id}`) < 0.78, impreso: azar(`ii${a.id}`) < 0.95 }
}
export function permitirImagen(d: Datos, alumno: string, usos: UsoImagen[], dni: string): Datos {
  const p = apoderadoPor(d, dni)!
  return { ...d, imagen: { ...d.imagen, [alumno]: { usos, fecha: d.hoy, por: `${p.nombres} ${p.apellidos}` } } }
}
/** A quién no se puede mostrar en un uso. Sin respuesta cuenta como no. */
export const sinPermisoImagen = (d: Datos, l: Alumno[], uso: UsoImagen) => l.filter((a) => !imagenDe(d, a)?.[uso])
