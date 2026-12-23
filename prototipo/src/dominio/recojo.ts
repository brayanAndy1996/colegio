// Recojo: quién puede llevarse a cada alumno, el código del día, la entrega en portería, la movilidad y quien se queda esperando.
import { azar, diasEntre, esLectivo, fechaMedia, semilla, titulo } from './base.ts'
import { DIRECCION, SECRETARIA, avisar, falla, horaActual, nuevoId } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, alumnosDelAnio, apoderadoPor, asistio, dondeEstudia, gradoDe, marcaDe, memo, nombreCorto, seccionPor } from './reglas.ts'
import type { Alumno, Autorizado, Datos, ModoRecojo, Movil, Recojo, Restriccion, Retiro } from './tipos.ts'

export const PORTERIA = '99300004'
/** Minutos después de la salida en que se llama a la familia y luego a dirección. */
export const ESPERA = { llamar: 20, direccion: 45 }
/** En secundaria, una familia puede permitir que salga sin compañía. */
export const puedeSolo = (d: Datos, a: Alumno) => gradoDe(d, a).nivel === 'secundaria'
const clave = (d: Datos, alumno: string, f = d.hoy) => `${f}|${alumno}`
const propio = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.apoderados[a.apoderado]

// ---------- Personas ----------
export interface Persona { dni: string; nombre: string; parentesco: string; celular: string; unaVez?: boolean }
export const restriccionesDe = (d: Datos, alumno: string) => d.restricciones.filter((r) => r.alumno === alumno && r.estado !== 'levantada')
export const estaRestringido = (d: Datos, alumno: string, dni: string) => restriccionesDe(d, alumno).find((r) => r.dni === dni)
/** Quiénes pueden recoger a un alumno en una fecha. */
export function personasDe(d: Datos, a: Alumno, f = d.hoy): Persona[] {
  const p = apoderadoPor(d, a.apoderado)
  const l: Persona[] = p ? [{ dni: p.dni, nombre: `${p.nombres} ${p.apellidos}`, parentesco: p.parentesco, celular: p.celular }] : []
  for (const x of d.autorizados[a.apoderado] ?? []) if (x.solo ? x.solo.fecha === f && x.solo.alumno === a.id : x.estado === 'validado') l.push({ dni: x.dni, nombre: x.nombre, parentesco: x.parentesco, celular: x.celular, unaVez: !!x.solo })
  return l.filter((x) => !estaRestringido(d, a.id, x.dni))
}
/** Permite que alguien lo recoja solo hoy. En portería muestra su DNI. */
export function autorizarUnaVez(d: Datos, dni: string, alumno: string, f: { nombre: string; dni: string; celular: string; parentesco: string }): Datos {
  const a = alumnoPor(d, alumno)!
  if (a.apoderado !== dni) falla('Solo lo autoriza su apoderado')
  if (f.nombre.trim().split(/\s+/).length < 2) falla('Escribe nombres y apellidos')
  if (!/^\d{8}$/.test(f.dni)) falla('El DNI tiene 8 dígitos')
  if (estaRestringido(d, alumno, f.dni)) falla('Hay una orden que impide entregarle al alumno')
  if (d.salieron[clave(d, alumno)]) falla(`${a.nombres} ya salió`)
  const x: Autorizado = { id: nuevoId('a'), nombre: titulo(f.nombre), dni: f.dni, celular: f.celular, parentesco: f.parentesco, estado: 'validado', solo: { fecha: d.hoy, alumno } }
  const r: Datos = { ...d, autorizados: { ...d.autorizados, [dni]: [...(d.autorizados[dni] ?? []).filter((y) => !(y.solo && y.dni === f.dni)), x] }, recojos: { ...d.recojos, [clave(d, alumno)]: { modo: 'persona', quien: f.dni } } }
  return avisar(r, PORTERIA, `Hoy recoge ${x.nombre}`, `A ${nombreCorto(a)}. DNI ${x.dni}, solo por hoy`, { ruta: 'inicio' })
}

// ---------- Restricciones ----------
/** La madre y el padre tienen derecho a recogerlo: para impedirlo hace falta la orden de una autoridad. */
export function pedirRestriccion(d: Datos, dni: string, f: { alumno: string; nombre: string; dni: string; documento: string }): Datos {
  const a = alumnoPor(d, f.alumno)!
  if (a.apoderado !== dni) falla('Solo lo registra su apoderado')
  if (f.nombre.trim().split(/\s+/).length < 2) falla('Escribe nombres y apellidos')
  if (!/^\d{8}$/.test(f.dni)) falla('El DNI tiene 8 dígitos')
  if (f.dni === dni) falla('Es tu propio DNI')
  if (!f.documento) falla('Adjunta la resolución judicial o la medida de protección. Sin ella, el colegio no puede impedir que la madre o el padre lo recoja')
  if (estaRestringido(d, f.alumno, f.dni)) falla('Ya está registrada')
  const x: Restriccion = { id: nuevoId('rs'), alumno: f.alumno, nombre: titulo(f.nombre), dni: f.dni, documento: f.documento, fecha: d.hoy, estado: 'por validar', intentos: [] }
  return avisar({ ...d, restricciones: [x, ...d.restricciones] }, DIRECCION, 'Restricción de recojo por validar', nombreCorto(a), { ruta: 'recojo' })
}
export function validarRestriccion(d: Datos, id: string, ok: boolean, por: string): Datos {
  const x = d.restricciones.find((r) => r.id === id)!
  const a = alumnoPor(d, x.alumno)!
  const r: Datos = { ...d, restricciones: d.restricciones.map((y) => (y.id === id ? { ...y, estado: ok ? 'vigente' as const : 'levantada' as const, validada: { fecha: d.hoy, por } } : y)) }
  return avisar(ok ? avisar(r, PORTERIA, `No entregar a ${nombreCorto(a)}`, `A ${x.nombre}, DNI ${x.dni}`, { ruta: 'inicio' }) : r, a.apoderado, ok ? 'Restricción registrada' : 'Restricción sin efecto', ok ? `Portería no entregará a ${a.nombres} a ${x.nombre}` : 'Dirección revisó el documento. Acércate para conversarlo', { ruta: 'ficha', alumno: a.id, canal: 'correo' })
}
/** Alguien con restricción intentó recogerlo: se avisa a dirección y a la familia. */
export function reportarIntento(d: Datos, id: string, por: string): Datos {
  const x = d.restricciones.find((r) => r.id === id)!
  const a = alumnoPor(d, x.alumno)!
  let r: Datos = { ...d, restricciones: d.restricciones.map((y) => (y.id === id ? { ...y, intentos: [...y.intentos, `${fechaMedia(d.hoy)}, ${horaActual()} ${por}`] } : y)) }
  r = avisar(r, DIRECCION, `Portería necesita ayuda: ${nombreCorto(a)}`, `${x.nombre} vino a recoger y tiene una restricción`, { ruta: 'recojo' })
  return avisar(r, a.apoderado, `Intentaron recoger a ${a.nombres}`, `${x.nombre} vino al colegio. ${a.nombres} sigue con nosotros`, { ruta: 'ficha', alumno: a.id })
}

// ---------- Plan del día ----------
/** Cómo sale hoy: lo que la familia eligió para hoy, lo habitual o, si no eligió, con su apoderado. */
export function planDe(d: Datos, a: Alumno, f = d.hoy): Recojo & { soloHoy: boolean } {
  const hoy = d.recojos[clave(d, a.id, f)]
  if (hoy) return { ...hoy, soloHoy: true }
  const siempre = d.recojos[a.id]
  if (siempre) return { ...siempre, soloHoy: false }
  const m = d.moviles.find((x) => x.alumnos.includes(a.id))
  if (m) return { modo: 'movilidad', quien: m.id, soloHoy: false }
  return { modo: !propio(d, a) && puedeSolo(d, a) && azar(`sol${a.id}`) < 0.7 ? 'solo' : 'persona', quien: a.apoderado, soloHoy: false }
}
export function elegirRecojo(d: Datos, dni: string, alumno: string, x: Recojo, soloHoy: boolean): Datos {
  const a = alumnoPor(d, alumno)!
  if (a.apoderado !== dni) falla('Solo lo decide su apoderado')
  if (d.salieron[clave(d, alumno)] && soloHoy) falla(`${a.nombres} ya salió`)
  if (x.modo === 'solo' && !puedeSolo(d, a)) falla('Puede salir sin compañía desde 1.° de secundaria')
  if (x.modo === 'persona' && !personasDe(d, a).some((p) => p.dni === x.quien)) falla('Esa persona no está autorizada')
  if (x.modo === 'movilidad' && !d.moviles.some((m) => m.id === x.quien && m.alumnos.includes(alumno))) falla('Primero pide su lugar en la movilidad')
  const recojos = { ...d.recojos, [soloHoy ? clave(d, alumno) : alumno]: { modo: x.modo, quien: x.quien } }
  if (!soloHoy) delete recojos[clave(d, alumno)]
  return { ...d, recojos }
}
export const quienTexto = (d: Datos, a: Alumno, x: Recojo) => (x.modo === 'solo' ? 'Sale sin compañía' : x.modo === 'movilidad' ? `Movilidad ${d.moviles.find((m) => m.id === x.quien)?.placa ?? ''}` : personasDe(d, a).find((p) => p.dni === x.quien)?.nombre ?? 'Por elegir')
/** Código de seis dígitos del día. Cambia cada día y con cada persona. */
export const codigoDe = (d: Datos, a: Alumno, f = d.hoy) => { const p = planDe(d, a, f); return p.modo === 'persona' ? String(100000 + (semilla(`cr${f}${a.id}${p.quien}`) % 900000)) : '' }
export const leerCodigo = (d: Datos, codigo: string): Alumno | undefined => memo(d, 'codigos', () => new Map(alumnosDelAnio(d).map((a) => [codigoDe(d, a), a]))).get(codigo.replace(/\D/g, ''))

// ---------- Portería ----------
const sedeDe = (d: Datos, a: Alumno) => seccionPor(d, a.seccion)!.sede
export const salidaDesde = (d: Datos, sede: string) => d.puertas[`${d.hoy}|${sede}`]
/** Empieza la salida del día. Antes, un alumno solo sale con un retiro aprobado. */
export function empezarSalida(d: Datos, sede: string): Datos {
  if (!esLectivo(d.hoy)) falla('Hoy no hay clases')
  return salidaDesde(d, sede) ? d : { ...d, puertas: { ...d.puertas, [`${d.hoy}|${sede}`]: horaActual() } }
}
export interface EnPuerta { a: Alumno; plan: Recojo & { soloHoy: boolean }; salio: boolean; vino: boolean }
/** Las familias sin cuenta recogen solas y a tiempo, salvo unas pocas que portería atiende. */
const simulada = (d: Datos, a: Alumno) => !propio(d, a) && !d.recojos[a.id] && !d.recojos[clave(d, a.id)] && !d.moviles.some((m) => m.alumnos.includes(a.id)) && !restriccionesDe(d, a.id).length && !d.retiros.some((r) => r.alumno === a.id && r.fecha === d.hoy) && azar(`tr${d.hoy}${a.id}`) > 0.012
export const enPuerta = (d: Datos, sede: string) => memo(d, `ep${sede}`, () => {
  if (!esLectivo(d.hoy)) return { total: 0, salieron: 0, l: [] as EnPuerta[] }
  const todos = alumnosDelAnio(d).filter((a) => a.ingreso <= d.hoy && (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede))
  // Sin asistencia registrada todavía, se cuenta como presente
  const vinieron = todos.filter((a) => { const m = marcaDe(d, a, d.hoy); return !m || asistio(m) })
  const l = vinieron.filter((a) => !simulada(d, a)).map((a) => ({ a, plan: planDe(d, a), salio: !!d.salieron[clave(d, a.id)], vino: true }))
  // Antes de la salida, solo salieron quienes tienen registro
  const dentro = vinieron.filter((a) => !salidaDesde(d, sedeDe(d, a)) && !d.salieron[clave(d, a.id)]).length + l.filter((x) => !x.salio && salidaDesde(d, sedeDe(d, x.a))).length
  return { total: vinieron.length, salieron: vinieron.length - dentro, l }
})
export const estaDentro = (d: Datos, a: Alumno) => { const m = marcaDe(d, a, d.hoy); return esLectivo(d.hoy) && (!m || asistio(m)) && !d.salieron[clave(d, a.id)] }
const revisarSalida = (d: Datos, a: Alumno) => {
  if (!esLectivo(d.hoy)) falla('Hoy no hay clases')
  const s = d.salieron[clave(d, a.id)]
  if (s) falla(`${a.nombres} ya salió a las ${s.hora}, con ${s.quien}`)
  const m = marcaDe(d, a, d.hoy)
  if (m && !asistio(m)) falla(`${a.nombres} no vino hoy`)
  if (!salidaDesde(d, sedeDe(d, a)) && !d.retiros.some((r) => r.alumno === a.id && r.fecha === d.hoy && r.estado === 'aprobado')) falla('Todavía no es la salida. Para salir antes, secretaría debe aprobar el retiro')
}
const salir = (d: Datos, a: Alumno, x: { modo: ModoRecojo; quien: string; dni?: string }, por: string): Datos => {
  const hora = horaActual()
  // Si había un retiro aprobado, queda como salida antes de hora
  const rt = d.retiros.find((r) => r.alumno === a.id && r.fecha === d.hoy && r.estado === 'aprobado')
  let r: Datos = { ...d, salieron: { ...d.salieron, [clave(d, a.id)]: { hora, ...x, por, ...(rt ? { antes: rt.motivo } : {}) } } }
  if (rt) {
    r = { ...r, retiros: r.retiros.map((y) => (y.id === rt.id ? { ...y, estado: 'entregado' as const } : y)), salidas: [{ id: nuevoId('sa'), alumno: a.id, fecha: d.hoy, hora, motivo: rt.motivo, recoge: x.quien, por }, ...r.salidas] }
    r = avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} salió antes de hora`, `${hora}, con ${x.quien}`, { ruta: 'asistencia' })
  }
  return propio(d, a) ? avisar(r, a.apoderado, `${a.nombres} ya salió`, `A las ${hora}${x.modo === 'solo' ? ', sin compañía' : `, con ${x.quien}`}`, { ruta: 'ficha', alumno: a.id }) : r
}
/** Portería compara el DNI y entrega. */
export function entregar(d: Datos, alumno: string, dni: string, por: string): Datos {
  const a = alumnoPor(d, alumno)!
  revisarSalida(d, a)
  const re = estaRestringido(d, alumno, dni)
  if (re) falla(`No se entrega a ${re.nombre}: hay una restricción${re.estado === 'por validar' ? ' por validar' : ''}. Avisa a dirección`)
  const p = personasDe(d, a).find((x) => x.dni === dni)
  if (!p) falla(`Ese DNI no está autorizado para recoger a ${a.nombres}. Llama a su familia`)
  return salir(d, a, { modo: 'persona', quien: p!.nombre, dni }, por)
}
export function dejarSalir(d: Datos, alumno: string, por: string): Datos {
  const a = alumnoPor(d, alumno)!
  revisarSalida(d, a)
  if (planDe(d, a).modo !== 'solo') falla(`${a.nombres} no tiene permiso para salir sin compañía`)
  return salir(d, a, { modo: 'solo', quien: 'Sin compañía' }, por)
}

// ---------- Retiros antes de hora ----------
export function pedirRetiro(d: Datos, dni: string, f: { alumno: string; fecha: string; hora: string; motivo: string; quien: string }): Datos {
  const a = alumnoPor(d, f.alumno)!
  if (a.apoderado !== dni) falla('Solo lo pide su apoderado')
  if (f.fecha < d.hoy || !esLectivo(f.fecha)) falla('Elige un día de clases')
  if (f.motivo.trim().length < 5) falla('Escribe el motivo')
  if (!personasDe(d, a).some((p) => p.dni === f.quien)) falla('Elige quién viene')
  if (d.retiros.some((r) => r.alumno === f.alumno && r.fecha === f.fecha && ['pedido', 'aprobado'].includes(r.estado))) falla('Ya pediste un retiro para ese día')
  const x: Retiro = { ...f, motivo: f.motivo.trim(), id: nuevoId('rt'), origen: 'familia', estado: 'pedido' }
  return avisar({ ...d, retiros: [x, ...d.retiros] }, SECRETARIA, `Retiro antes de hora: ${nombreCorto(a)}`, `${fechaMedia(f.fecha)}, ${f.hora} ${x.motivo}`, { ruta: 'recojo' })
}
const ponerRetiro = (d: Datos, id: string, x: Partial<Retiro>): Datos => ({ ...d, retiros: d.retiros.map((r) => (r.id === id ? { ...r, ...x } : r)) })
export function resolverRetiro(d: Datos, id: string, ok: boolean, respuesta = ''): Datos {
  const x = d.retiros.find((r) => r.id === id)!
  const a = alumnoPor(d, x.alumno)!
  if (!ok && respuesta.trim().length < 5) falla('Escribe por qué no se puede')
  let r = ponerRetiro(d, id, { estado: ok ? 'aprobado' : 'rechazado', respuesta: respuesta.trim() || undefined })
  if (ok) r = { ...r, recojos: { ...r.recojos, [clave(d, a.id, x.fecha)]: { modo: 'persona', quien: x.quien } } }
  if (ok) r = avisar(avisar(r, PORTERIA, `Sale antes: ${nombreCorto(a)}`, `${fechaMedia(x.fecha)}, ${x.hora}`, { ruta: 'inicio' }), seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} sale antes de hora`, `${fechaMedia(x.fecha)}, ${x.hora} ${x.motivo}`, { ruta: 'asistencia' })
  return avisar(r, a.apoderado, ok ? 'Retiro aprobado' : 'No se aprobó el retiro', ok ? `${a.nombres} estará en recepción a las ${x.hora}` : respuesta.trim(), { ruta: 'ficha', alumno: a.id })
}
/** Tópico pidió que lo recojan: la familia dice quién viene. */
export function irPor(d: Datos, id: string, dni: string, quien: string): Datos {
  const x = d.retiros.find((r) => r.id === id)!
  const a = alumnoPor(d, x.alumno)!
  if (a.apoderado !== dni) falla('Solo lo decide su apoderado')
  const p = personasDe(d, a).find((y) => y.dni === quien) ?? falla('Elige quién va')
  const r: Datos = { ...ponerRetiro(d, id, { quien }), recojos: { ...d.recojos, [clave(d, a.id)]: { modo: 'persona', quien } } }
  return avisar(avisar(r, PORTERIA, `Vienen por ${nombreCorto(a)}`, `${p.nombre}, DNI ${p.dni}`, { ruta: 'inicio' }), '99300003', `Vienen por ${nombreCorto(a)}`, p.nombre, { ruta: 'topico' })
}
export const retirosDe = (d: Datos, f = d.hoy) => d.retiros.filter((r) => r.fecha === f && alumnoPor(d, r.alumno))

// ---------- Movilidad ----------
const DOCS_MOVIL = [['autorizacion', 'Autorización del vehículo'], ['credencial', 'Credencial del conductor'], ['soat', 'SOAT'], ['revision', 'Inspección técnica']] as const
export const docsMovil = (d: Datos, m: Movil) => DOCS_MOVIL.map(([id, t]) => ({ id, t, vence: m.vence[id], mal: m.vence[id] < d.hoy, pronto: m.vence[id] >= d.hoy && diasEntre(d.hoy, m.vence[id]) <= 15 }))
export const alumnosMovil = (d: Datos, m: Movil) => m.alumnos.map((x) => alumnoPor(d, x)!).filter((a) => a && planDe(d, a).modo === 'movilidad' && planDe(d, a).quien === m.id)
export function subirMovil(d: Datos, id: string, suben: string[], dniConductor: string, por: string): [Datos, number] {
  const m = d.moviles.find((x) => x.id === id)!
  const mal = docsMovil(d, m).find((x) => x.mal)
  if (mal) falla(`No puede salir. ${mal.t}: venció el ${fechaMedia(mal.vence)}. Avisa a las familias`)
  if (dniConductor !== m.dni) falla('El DNI no es del conductor registrado')
  if (!suben.length) falla('Marca quiénes suben')
  const l = alumnosMovil(d, m)
  let r = d
  for (const x of suben) { const a = l.find((y) => y.id === x) ?? falla('Un alumno marcado no va en esta movilidad'); revisarSalida(r, a); r = salir(r, a, { modo: 'movilidad', quien: `Movilidad ${m.placa}`, dni: m.dni }, por) }
  return [r, suben.length]
}
export function renovarMovil(d: Datos, id: string, doc: keyof Movil['vence'], vence: string): Datos {
  if (vence <= d.hoy) falla('La nueva fecha debe ser futura')
  return { ...d, moviles: d.moviles.map((m) => (m.id === id ? { ...m, vence: { ...m.vence, [doc]: vence } } : m)) }
}
/** Si la movilidad no puede salir, cada familia elige cómo recogerlo hoy. */
export function avisarMovil(d: Datos, id: string): [Datos, number] {
  const l = alumnosMovil(d, d.moviles.find((m) => m.id === id)!).filter((a) => estaDentro(d, a))
  return [l.reduce((r, a) => avisar({ ...r, recojos: { ...r.recojos, [clave(d, a.id)]: { modo: 'persona', quien: a.apoderado } } }, a.apoderado, `Hoy no sale la movilidad de ${a.nombres}`, 'Elige quién recoge hoy', { ruta: 'ficha', alumno: a.id }), d), l.length]
}

// ---------- Quien se queda esperando ----------
export const esperasDe = (d: Datos, alumno: string) => d.esperas[clave(d, alumno)] ?? []
export function llamarEspera(d: Datos, alumno: string, texto: string, por: string): Datos {
  if (texto.trim().length < 5) falla('Escribe qué respondieron')
  const a = alumnoPor(d, alumno)!
  revisarSalida(d, a)
  return { ...d, esperas: { ...d.esperas, [clave(d, alumno)]: [...esperasDe(d, alumno), { hora: horaActual(), texto: texto.trim(), por }] } }
}
/** Nadie vino ni contesta: dirección decide. El alumno no se queda solo ni sale con alguien no autorizado. */
export function escalarEspera(d: Datos, alumno: string, por: string): Datos {
  if (!esperasDe(d, alumno).length) falla('Primero llama a la familia y a sus personas autorizadas')
  const a = alumnoPor(d, alumno)!
  return avisar({ ...d, esperas: { ...d.esperas, [clave(d, alumno)]: [...esperasDe(d, alumno), { hora: horaActual(), texto: 'Se avisó a dirección', por }] } }, DIRECCION, `${nombreCorto(a)} sigue en el colegio`, `${dondeEstudia(d, a)}. Su familia no llega`, { ruta: 'recojo' })
}
