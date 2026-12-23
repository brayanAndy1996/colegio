// Movilidad escolar: rutas, cupos, quién sube y quién baja, y avisos a la familia en cada paso.
// Lima y Callao: autorización de la ATU, credencial del conductor, SOAT, revisión técnica, cinturón en cada asiento y hasta 20 años de antigüedad.
import { diasEntre, esLectivo, fechaMedia, hora12, minutos, siguienteLectivo } from './base.ts'
import { DIRECCION, SECRETARIA, avisar, falla, nuevoId } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { docsMovil, estaRestringido, personasDe, planDe, puedeSolo } from './recojo.ts'
import { alumnoPor, asistio, dondeEstudia, marcaDe, nombreCorto } from './reglas.ts'
import type { Alumno, Datos, Movil, Paradero, PedidoMovil, Tramo, Viaje } from './tipos.ts'

const PORTERIA = '99300004'
const TOPICO = '99300003'
export type Sentido = 'ida' | 'vuelta'
export const MAX_ANIOS = 20
/** Minutos desde el último paradero de la ida hasta el colegio. */
const AL_COLEGIO = 14
export const TRAMOS: { id: Tramo; t: string }[] = [{ id: 'ambos', t: 'Ida y vuelta' }, { id: 'ida', t: 'Solo ida' }, { id: 'vuelta', t: 'Solo vuelta' }]
const propio = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.apoderados[a.apoderado]
const hace = (t: Tramo, s: Sentido) => t === 'ambos' || t === s
const poner = (d: Datos, id: string, x: Partial<Movil>): Datos => ({ ...d, moviles: d.moviles.map((m) => (m.id === id ? { ...m, ...x } : m)) })
const por = (d: Datos, id: string) => d.moviles.find((m) => m.id === id) ?? falla('Esa movilidad no está registrada')

// ---------- Ruta y cupos ----------
export const movilDe = (d: Datos, alumno: string) => d.moviles.find((m) => m.en[alumno])
export const inscritos = (d: Datos, m: Movil, s: Sentido) => Object.entries(m.en).filter(([, x]) => hace(x.tramo, s)).map(([id]) => alumnoPor(d, id)!).filter((a) => a?.estado === 'matriculado')
/** Un asiento con cinturón por alumno: no viaja nadie de más ni de pie. */
export const libres = (m: Movil, t: Tramo) => m.asientos - Math.max(...(['ida', 'vuelta'] as const).filter((s) => hace(t, s)).map((s) => Object.values(m.en).filter((x) => hace(x.tramo, s)).length))
export const impideCircular = (d: Datos, m: Movil) => { const x = docsMovil(d, m).find((y) => y.mal); return x ? `${x.t}: venció el ${fechaMedia(x.vence)}` : +d.hoy.slice(0, 4) - m.anio > MAX_ANIOS ? `Tiene más de ${MAX_ANIOS} años` : '' }
export function registrarMovil(d: Datos, f: { placa: string; anio: string; asientos: string; ruta: string; conductor: string; dni: string; auxiliar: string; celular: string; sede: string; paraderos: { nombre: string; ida: string; vuelta: string }[]; vence: Movil['vence'] }): Datos {
  const placa = f.placa.trim().toUpperCase()
  const [n, k] = [Number(f.anio), Number(f.asientos)]
  if (!/^[A-Z0-9]{3}-\d{3}$/.test(placa)) falla('La placa tiene este formato: ABC-123')
  if (d.moviles.some((m) => m.placa === placa)) falla('Esa placa ya está registrada')
  if (!(n >= 1980 && n <= +d.hoy.slice(0, 4) + 1)) falla('Revisa el año del vehículo')
  if (+d.hoy.slice(0, 4) - n > MAX_ANIOS) falla(`Tiene más de ${MAX_ANIOS} años: no puede dar el servicio`)
  if (!Number.isInteger(k) || k < 4 || k > 60) falla('Escribe cuántos asientos con cinturón tiene para alumnos')
  if ([f.conductor, f.auxiliar].some((x) => x.trim().split(/\s+/).length < 2)) falla('Escribe nombre y apellido del conductor y del acompañante')
  if (!/^\d{8}$/.test(f.dni)) falla('El DNI del conductor tiene 8 dígitos')
  if (!/^9\d{8}$/.test(f.celular)) falla('El celular tiene 9 dígitos y empieza con 9')
  if (Object.values(f.vence).some((x) => !x || x <= d.hoy)) falla('Los cuatro documentos deben estar vigentes')
  const l = f.paraderos.filter((p) => p.nombre.trim())
  if (!l.length || l.some((p) => !p.ida || !p.vuelta)) falla('Escribe al menos un paradero, con sus dos horas')
  if (l.some((p, i) => i > 0 && (minutos(p.ida) <= minutos(l[i - 1].ida) || minutos(p.vuelta) >= minutos(l[i - 1].vuelta)))) falla('De ida, cada paradero va después del anterior. De vuelta, al revés')
  const m: Movil = { id: nuevoId('mv'), sede: f.sede, placa, conductor: f.conductor.trim(), dni: f.dni, auxiliar: f.auxiliar.trim(), celular: f.celular, alumnos: [], vence: f.vence, ruta: f.ruta.trim() || l.map((p) => p.nombre.trim()).join(' – '), asientos: k, anio: n, paraderos: l.map((p, i) => ({ id: `p${i + 1}`, nombre: p.nombre.trim(), ida: hora12(p.ida), vuelta: hora12(p.vuelta) })), en: {} }
  return { ...d, moviles: [...d.moviles, m] }
}

// ---------- Inscripción de la familia ----------
export const quienResponde = (m: Movil) => m.auxiliarDni ?? SECRETARIA
export const pedidoDe = (d: Datos, alumno: string) => d.pedidosMovil.find((p) => p.alumno === alumno)
export function pedirMovil(d: Datos, dni: string, f: { alumno: string; movil: string; paradero: string; tramo: Tramo }): Datos {
  const a = alumnoPor(d, f.alumno)!
  if (a.apoderado !== dni) falla('Solo lo pide su apoderado')
  const m = por(d, f.movil)
  if (!m.paraderos.some((p) => p.id === f.paradero)) falla('Elige un paradero')
  if (impideCircular(d, m)) falla(`Esa movilidad no puede circular. ${impideCircular(d, m)}`)
  if (d.pedidosMovil.some((p) => p.alumno === f.alumno && p.estado === 'enviado')) falla('Ya tienes un pedido por responder')
  const ya = m.en[f.alumno]
  if (ya && ya.paradero === f.paradero && ya.tramo === f.tramo) falla('Ya viaja así')
  if (!ya && libres(m, f.tramo) < 1) falla('No quedan asientos para ese viaje')
  const p: PedidoMovil = { ...f, id: nuevoId('pm'), fecha: d.hoy, estado: 'enviado' }
  return avisar({ ...d, pedidosMovil: [p, ...d.pedidosMovil] }, quienResponde(m), `${ya ? 'Cambio' : 'Pedido'} de movilidad: ${nombreCorto(a)}`, `${m.paraderos.find((x) => x.id === f.paradero)!.nombre} · ${TRAMOS.find((x) => x.id === f.tramo)!.t}`, { ruta: m.auxiliarDni ? 'movilidad' : 'recojo' })
}
export const dejaRuta = (d: Datos, alumno: string): Datos => (movilDe(d, alumno) ? sacar(d, alumno) : d)
const sacar = (d: Datos, alumno: string): Datos => ({ ...d, moviles: d.moviles.map((m) => { if (!m.en[alumno]) return m; const en = { ...m.en }; delete en[alumno]; return { ...m, en, alumnos: m.alumnos.filter((x) => x !== alumno) } }) })
export function responderPedido(d: Datos, id: string, ok: boolean, respuesta = ''): Datos {
  const p = d.pedidosMovil.find((x) => x.id === id)!
  const a = alumnoPor(d, p.alumno)!
  if (!ok && respuesta.trim().length < 5) falla('Escribe por qué no se puede')
  let r: Datos = { ...d, pedidosMovil: d.pedidosMovil.map((x) => (x.id === id ? { ...x, estado: ok ? 'aceptado' : 'rechazado', respuesta: respuesta.trim() || undefined } : x)) }
  if (ok) {
    r = sacar(r, p.alumno)
    const m = por(r, p.movil)
    if (libres(m, p.tramo) < 1) falla('Ya no quedan asientos para ese viaje')
    r = poner(r, m.id, { en: { ...m.en, [p.alumno]: { paradero: p.paradero, tramo: p.tramo } }, alumnos: hace(p.tramo, 'vuelta') ? [...m.alumnos, p.alumno] : m.alumnos })
    // Desde ahora, su salida habitual es la que acordó con la movilidad
    if (r.recojos[p.alumno]) { const recojos = { ...r.recojos }; delete recojos[p.alumno]; r = { ...r, recojos } }
    if (hace(p.tramo, 'vuelta')) r = avisar(r, PORTERIA, `${nombreCorto(a)} sale en movilidad`, `${m.placa}, desde hoy`, { ruta: 'recojo' })
  }
  return avisar(r, a.apoderado, ok ? `${a.nombres} tiene su lugar en la movilidad` : 'La movilidad no pudo aceptar', ok ? 'Revisa el paradero y la hora' : respuesta.trim(), { ruta: 'movilidad', alumno: a.id })
}
export function dejarMovil(d: Datos, dni: string, alumno: string): Datos {
  const a = alumnoPor(d, alumno)!
  if (a.apoderado !== dni) falla('Solo lo decide su apoderado')
  const m = movilDe(d, alumno) ?? falla('No viaja en movilidad')
  if (aBordo(d, m, alumno)) falla(`${a.nombres} está en la movilidad ahora`)
  const r = avisar(sacar(d, alumno), quienResponde(m), `${nombreCorto(a)} deja la movilidad`, dondeEstudia(d, a), { ruta: m.auxiliarDni ? 'movilidad' : 'recojo' })
  return hace(m.en[alumno].tramo, 'vuelta') ? avisar(r, PORTERIA, `${nombreCorto(a)} ya no sale en movilidad`, 'Lo recoge su familia', { ruta: 'recojo' }) : r
}

// ---------- Hoy no va ----------
/** El viaje al que todavía se puede avisar: el de hoy si no empezó; si no, el del siguiente día de clases. */
export const proximo = (d: Datos, m: Movil, s: Sentido) => (esLectivo(d.hoy) && !viajeDe(d, m, s) ? d.hoy : siguienteLectivo(d.hoy))
export function motivoNoVa(d: Datos, a: Alumno, s: Sentido, f = d.hoy): string {
  const x = d.noVan[`${f}|${a.id}|${s}`]
  if (x) return x
  if (d.justificaciones.some((j) => j.alumno === a.id && (j.fechas ?? [j.fecha]).includes(f))) return 'Su familia avisó que falta'
  const k = a.ejemplo && !propio(d, a) && f === d.hoy ? marcaDe(d, a, f) : null
  return k && !asistio(k) ? 'Su familia avisó que falta' : ''
}
export function avisarNoVa(d: Datos, dni: string, alumno: string, s: Sentido, motivo: string): Datos {
  const a = alumnoPor(d, alumno)!
  const m = movilDe(d, alumno) ?? falla('No viaja en movilidad')
  if (a.apoderado !== dni) falla('Solo lo avisa su apoderado')
  if (motivo.trim().length < 4) falla('Escribe el motivo')
  const f = proximo(d, m, s)
  if (s === 'vuelta' && d.salieron[`${f}|${alumno}`]) falla(`${a.nombres} ya salió`)
  let r: Datos = { ...d, noVan: { ...d.noVan, [`${f}|${alumno}|${s}`]: motivo.trim() } }
  if (s === 'vuelta') r = { ...r, recojos: { ...r.recojos, [`${f}|${alumno}`]: { modo: 'persona', quien: a.apoderado } } }
  return avisar(r, quienResponde(m), `${nombreCorto(a)} no va: ${s === 'ida' ? 'ida' : 'vuelta'} del ${fechaMedia(f)}`, motivo.trim(), { ruta: m.auxiliarDni ? 'movilidad' : 'recojo' })
}
export function siVa(d: Datos, dni: string, alumno: string, s: Sentido): Datos {
  const m = movilDe(d, alumno)!
  if (alumnoPor(d, alumno)!.apoderado !== dni) falla('Solo lo avisa su apoderado')
  const k = `${proximo(d, m, s)}|${alumno}`
  const [noVan, recojos] = [{ ...d.noVan }, { ...d.recojos }]
  delete noVan[`${k}|${s}`]
  if (s === 'vuelta') delete recojos[k]
  return { ...d, noVan, recojos }
}

// ---------- El viaje ----------
export const viajeDe = (d: Datos, m: Movil, s: Sentido, f = d.hoy): Viaje | undefined => d.viajes[`${f}|${m.id}|${s}`]
/** Los paraderos en el orden en que se recorren. */
export const orden = (m: Movil, s: Sentido): Paradero[] => (s === 'ida' ? m.paraderos : [...m.paraderos].reverse())
const retraso = (v?: Viaje) => (v?.incidentes ?? []).reduce((n, x) => n + x.minutos, 0)
const mas = (h: string, n: number) => { const x = minutos(h) + n; return hora12(`${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`) }
export const horaEn = (s: Sentido, p: Paradero, v?: Viaje) => mas(p[s], retraso(v))
export const llegaAlas = (m: Movil, v?: Viaje) => mas(m.paraderos.at(-1)!.ida, AL_COLEGIO + retraso(v))
/** Dónde va el reloj de la ruta. */
export const relojDe = (m: Movil, s: Sentido, v: Viaje) => { const l = orden(m, s); return v.va < l.length ? horaEn(s, l[v.va], v) : s === 'ida' ? llegaAlas(m, v) : mas(l.at(-1)![s], 6 + retraso(v)) }
/** De ida, los inscritos. De vuelta, solo quienes portería registró al subir. */
export const pasajeros = (d: Datos, m: Movil, s: Sentido): Alumno[] => (s === 'ida' ? inscritos(d, m, 'ida') : inscritos(d, m, 'vuelta').filter((a) => { const x = d.salieron[`${d.hoy}|${a.id}`]; return (x?.modo === 'movilidad' && x.dni === m.dni) || !!viajeDe(d, m, 'vuelta')?.no[a.id] }))
export const enParadero = (d: Datos, m: Movil, s: Sentido, p: Paradero) => pasajeros(d, m, s).filter((a) => m.en[a.id].paradero === p.id)
export const aBordo = (d: Datos, m: Movil, alumno: string) => { const [i, v] = [viajeDe(d, m, 'ida'), viajeDe(d, m, 'vuelta')]; return (!!i?.subio[alumno] && !i.recibe) || (!!v && !v.llega && pasajeros(d, m, 'vuelta').some((a) => a.id === alumno) && !v.bajo[alumno]) }
export const REVISAR = ['Cinturón en cada asiento', 'Seguro para niños en las puertas', 'Botiquín y extintor', 'Letrero “Servicio de estudiantes”']
const cambiar = (d: Datos, m: Movil, s: Sentido, x: Partial<Viaje>): Datos => { const k = `${d.hoy}|${m.id}|${s}`; return { ...d, viajes: { ...d.viajes, [k]: { ...d.viajes[k], ...x } } } }
const enCurso = (d: Datos, m: Movil, s: Sentido) => { const v = viajeDe(d, m, s) ?? falla('La ruta no ha salido'); if (v.llega) falla('Este viaje ya terminó'); return v }
const aFamilia = (d: Datos, a: Alumno, t: string, detalle: string) => (propio(d, a) ? avisar(d, a.apoderado, t, detalle, { ruta: 'movilidad', alumno: a.id }) : d)
export function empezarViaje(d: Datos, id: string, s: Sentido, f: { dni: string; revisado: number }, quien: string): Datos {
  const m = por(d, id)
  if (!esLectivo(d.hoy)) falla('Hoy no hay clases')
  if (viajeDe(d, m, s)) falla('Ese viaje ya empezó')
  if (impideCircular(d, m)) falla(`No puede salir. ${impideCircular(d, m)}`)
  if (s === 'vuelta' && !pasajeros(d, m, 'vuelta').length) falla('Portería todavía no registra quiénes subieron')
  if (f.dni !== m.dni) falla('El DNI no es del conductor registrado')
  if (f.revisado < REVISAR.length) falla('Revisa el vehículo antes de salir')
  const v: Viaje = { empieza: mas(orden(m, s)[0][s], -8), por: quien, va: 0, subio: {}, no: {}, bajo: {}, incidentes: [] }
  let r: Datos = { ...d, viajes: { ...d.viajes, [`${d.hoy}|${m.id}|${s}`]: v } }
  for (const a of pasajeros(r, m, s)) if (!motivoNoVa(r, a, s)) { const p = m.paraderos.find((x) => x.id === m.en[a.id].paradero)!; r = aFamilia(r, a, s === 'ida' ? 'La movilidad ya salió' : `${a.nombres} va de regreso`, `Pasa por ${p.nombre} a las ${p[s]}`) }
  return r
}
/** De ida, en cada paradero: subió o no subió. */
export function marcarSube(d: Datos, id: string, alumno: string, sube: boolean): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, 'ida')
  const p = m.paraderos[v.va]
  if (!p || m.en[alumno]?.paradero !== p.id) falla('No es de este paradero')
  const [subio, no] = [{ ...v.subio }, { ...v.no }]
  delete subio[alumno]; delete no[alumno]
  ;(sube ? subio : no)[alumno] = relojDe(m, 'ida', v)
  return cambiar(d, m, 'ida', { subio, no })
}
/** De vuelta, se entrega a una persona autorizada. En secundaria puede bajar sin compañía. */
export function marcarBaja(d: Datos, id: string, alumno: string, dni: string): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, 'vuelta')
  const a = alumnoPor(d, alumno)!
  const p = orden(m, 'vuelta')[v.va]
  if (!p || !enParadero(d, m, 'vuelta', p).some((x) => x.id === alumno)) falla('No baja en este paradero')
  const hora = relojDe(m, 'vuelta', v)
  let con = 'Sin compañía'
  if (dni === 'solo') { if (!puedeSolo(d, a)) falla('Puede bajar sin compañía desde 1.° de secundaria') } else {
    const re = estaRestringido(d, alumno, dni)
    if (re) falla(`No se entrega a ${re.nombre}: hay una restricción. Avisa a dirección`)
    con = (personasDe(d, a).find((x) => x.dni === dni) ?? falla(`Esa persona no está autorizada para recoger a ${a.nombres}`)).nombre
  }
  const no = { ...v.no }
  delete no[alumno]
  return aFamilia(cambiar(d, m, 'vuelta', { bajo: { ...v.bajo, [alumno]: { hora, con } }, no }), a, `${a.nombres} bajó de la movilidad`, `${hora}, en ${p!.nombre}${dni === 'solo' ? '' : `, con ${con}`}`)
}
/** Nadie espera en el paradero: sigue a bordo y vuelve al colegio. No se queda solo. */
export function nadieEspera(d: Datos, id: string, alumno: string): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, 'vuelta')
  const a = alumnoPor(d, alumno)!
  const p = orden(m, 'vuelta')[v.va]
  if (!p || m.en[alumno]?.paradero !== p.id || v.bajo[alumno]) falla('No baja en este paradero')
  const r = cambiar(d, m, 'vuelta', { no: { ...v.no, [alumno]: relojDe(m, 'vuelta', v) } })
  return avisar(aFamilia(r, a, `Nadie esperaba a ${a.nombres}`, `Sigue en la movilidad y regresa al colegio. Llama al ${m.celular}`), DIRECCION, `Nadie esperaba a ${nombreCorto(a)}`, `En ${p!.nombre}. Regresa al colegio en la ${m.placa}`, { ruta: 'recojo' })
}
export const porMarcar = (d: Datos, m: Movil, s: Sentido) => { const v = viajeDe(d, m, s); const p = v && orden(m, s)[v.va]; return v && p ? enParadero(d, m, s, p).filter((a) => (s === 'ida' ? !v.subio[a.id] && !v.no[a.id] && !motivoNoVa(d, a, 'ida') : !v.bajo[a.id] && !v.no[a.id])) : [] }
export function seguirRuta(d: Datos, id: string, s: Sentido): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, s)
  const l = orden(m, s)
  if (v.va >= l.length) falla('Ya pasó por todos los paraderos')
  const faltan = porMarcar(d, m, s)
  if (faltan.length) falla(`Falta marcar a ${faltan.map((a) => a.nombres).join(', ')}`)
  let r = cambiar(d, m, s, { va: v.va + 1 })
  if (s === 'ida') for (const a of enParadero(d, m, 'ida', l[v.va])) r = v.subio[a.id] ? aFamilia(r, a, `${a.nombres} subió a la movilidad`, `${v.subio[a.id]}, en ${l[v.va].nombre}`) : v.no[a.id] ? aFamilia(r, a, `${a.nombres} no subió a la movilidad`, `Pasó a las ${v.no[a.id]}. Si no irá al colegio, justifica la falta.`) : r
  const sig = l[v.va + 1]
  if (sig) for (const a of enParadero(r, m, s, sig)) if (!motivoNoVa(r, a, s)) r = aFamilia(r, a, 'La movilidad está por llegar', `${horaEn(s, sig, viajeDe(r, m, s))}, en ${sig.nombre}`)
  return r
}
export const INCIDENTES = ['Tráfico o desvío', 'Falla del vehículo', 'Accidente', 'Otro'] as const
export function reportarIncidente(d: Datos, id: string, s: Sentido, f: { que: string; minutos: string }): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, s)
  const n = Number(f.minutos)
  if (!f.que) falla('Elige qué pasó')
  if (!Number.isInteger(n) || n < 0 || n > 180) falla('Escribe los minutos de retraso, de 0 a 180')
  if (!n && f.que !== 'Accidente') falla('Escribe cuántos minutos de retraso')
  let r = cambiar(d, m, s, { incidentes: [...v.incidentes, { hora: relojDe(m, s, v), que: f.que, minutos: n }] })
  const grave = f.que === 'Accidente'
  for (const a of pasajeros(d, m, s)) if (!v.bajo[a.id] && !v.no[a.id] && !motivoNoVa(d, a, s)) r = aFamilia(r, a, grave ? 'La movilidad tuvo un accidente' : `La movilidad va con ${n} minutos de retraso`, grave ? 'El colegio te llamará en unos minutos para contarte cómo está.' : f.que)
  if (grave || n >= 15) r = avisar(r, DIRECCION, `Movilidad ${m.placa}: ${f.que.toLowerCase()}`, grave ? `${pasajeros(d, m, s).filter((a) => aBordo(d, m, a.id)).length} alumnos a bordo. Llama al ${m.celular}` : `${n} minutos de retraso`, { ruta: 'recojo' })
  return grave ? avisar(r, TOPICO, `Accidente de la movilidad ${m.placa}`, 'Prepara la atención y coordina con el SAMU, 106', { ruta: 'topico' }) : r
}
/** Fin del viaje. Antes de cerrar se revisa asiento por asiento. */
export function terminarViaje(d: Datos, id: string, s: Sentido, revisado: boolean): Datos {
  const m = por(d, id)
  const v = enCurso(d, m, s)
  if (v.va < m.paraderos.length) falla('Faltan paraderos')
  if (!revisado) falla('Revisa asiento por asiento que no quede nadie')
  let r = cambiar(d, m, s, { llega: relojDe(m, s, v) })
  if (s === 'ida') return avisar(r, PORTERIA, `Llegó la movilidad ${m.placa}`, `Recibe a ${Object.keys(v.subio).length} alumnos`, { ruta: 'recojo' })
  const vuelven = Object.keys(v.no)
  if (!vuelven.length) return r
  const [salieron, recojos] = [{ ...r.salieron }, { ...r.recojos }]
  for (const x of vuelven) { delete salieron[`${d.hoy}|${x}`]; recojos[`${d.hoy}|${x}`] = { modo: 'persona', quien: alumnoPor(d, x)!.apoderado } }
  r = { ...r, salieron, recojos }
  return avisar(r, PORTERIA, `${vuelven.length === 1 ? 'Regresó un alumno' : `Regresaron ${vuelven.length} alumnos`} en la movilidad`, `${vuelven.map((x) => nombreCorto(alumnoPor(d, x)!)).join(', ')}: nadie esperaba en su paradero`, { ruta: 'recojo' })
}
/** Portería cuenta a quienes bajan: debe coincidir con quienes subieron. */
export function recibirRuta(d: Datos, id: string, n: string, quien: string): Datos {
  const m = por(d, id)
  const v = viajeDe(d, m, 'ida')
  if (!v?.llega) return falla('La movilidad todavía no llega')
  if (v.recibe) falla('Ya se recibió')
  const suben = Object.keys(v.subio)
  if (n === '' || Number(n) !== suben.length) falla(`Subieron ${suben.length}. Vuelve a contar y revisa el vehículo antes de que se vaya`)
  let r = cambiar(d, m, 'ida', { recibe: { hora: v.llega, por: quien, n: suben.length } })
  for (const x of suben) { const a = alumnoPor(d, x)!; r = aFamilia(r, a, `${a.nombres} llegó al colegio`, `A las ${v.llega}, en la movilidad`) }
  return r
}
export const porRecibir = (d: Datos, sede: string) => d.moviles.filter((m) => m.sede === sede && viajeDe(d, m, 'ida')?.llega && !viajeDe(d, m, 'ida')!.recibe)
/** Lo que el docente ve al tomar asistencia. */
export function llegoEn(d: Datos, alumno: string): { t: string; subio: boolean } | null {
  const m = movilDe(d, alumno)
  const v = m && viajeDe(d, m, 'ida')
  if (!m || !v || !hace(m.en[alumno].tramo, 'ida')) return null
  return v.subio[alumno] ? { t: v.llega ? `Llegó en movilidad, ${v.llega}` : 'Viene en la movilidad', subio: true } : v.no[alumno] ? { t: 'No subió a la movilidad', subio: false } : null
}
/** Subió a la movilidad y no está en clase: se busca de inmediato. */
export function perdidos(d: Datos, faltan: string[]): Datos {
  return faltan.filter((x) => llegoEn(d, x)?.subio).reduce((r, x) => {
    const a = alumnoPor(d, x)!
    const m = movilDe(d, x)!
    const t = `Subió a la ${m.placa} a las ${viajeDe(d, m, 'ida')!.subio[x]} y no está en clase`
    return avisar(avisar(r, DIRECCION, `Busca ahora a ${nombreCorto(a)}`, t, { ruta: 'recojo' }), PORTERIA, `Busca ahora a ${nombreCorto(a)}`, t, { ruta: 'recojo' })
  }, d)
}

// ---------- Lo que ve la familia ----------
export interface Paso { t: string; hora?: string; hecho: boolean; ahora?: boolean; mal?: boolean }
export function pasosDe(d: Datos, a: Alumno, s: Sentido): Paso[] {
  const m = movilDe(d, a.id)
  if (!m || !hace(m.en[a.id].tramo, s)) return []
  const v = viajeDe(d, m, s)
  const p = m.paraderos.find((x) => x.id === m.en[a.id].paradero)!
  const l = orden(m, s)
  const falta = v ? l.findIndex((x) => x.id === p.id) - v.va : 0
  const cerca: Paso = { t: !v ? 'La ruta todavía no sale' : falta > 0 ? `En camino: ${falta === 1 ? 'falta 1 paradero' : `faltan ${falta} paraderos`}` : 'La ruta salió', hora: v?.empieza, hecho: !!v, ahora: !!v && falta > 0 }
  if (s === 'ida') return [cerca,
    v?.no[a.id] ? { t: 'No subió', hora: v.no[a.id], hecho: true, mal: true } : { t: v?.subio[a.id] ? 'Subió' : 'Sube en su paradero', hora: v?.subio[a.id] ?? horaEn(s, p, v), hecho: !!v?.subio[a.id], ahora: !!v && falta === 0 && !v.subio[a.id] },
    ...(v?.no[a.id] ? [] : [{ t: v?.recibe ? 'Llegó y portería lo recibió' : 'Llega al colegio', hora: v?.recibe?.hora ?? llegaAlas(m, v), hecho: !!v?.recibe, ahora: !!v?.subio[a.id] && !v.recibe }])]
  const sale = d.salieron[`${d.hoy}|${a.id}`]
  return [{ t: sale ? 'Salió del colegio' : 'Sale del colegio', hora: sale?.hora, hecho: !!sale }, cerca,
    v?.no[a.id] ? { t: v.llega ? 'Regresó al colegio' : 'Nadie esperaba. Regresa al colegio', hora: v.llega ?? v.no[a.id], hecho: true, mal: true } : { t: v?.bajo[a.id] ? `Bajó con ${v.bajo[a.id].con}`.replace('con Sin compañía', 'sin compañía') : 'Baja en su paradero', hora: v?.bajo[a.id]?.hora ?? horaEn(s, p, v), hecho: !!v?.bajo[a.id], ahora: !!v && falta === 0 && !v.bajo[a.id] }]
}
export const saleEnMovil = (d: Datos, a: Alumno) => planDe(d, a).modo === 'movilidad'
/** Días hasta que vence el primer documento. */
export const vencePronto = (d: Datos, m: Movil) => Math.min(...Object.values(m.vence).map((x) => diasEntre(d.hoy, x)))
