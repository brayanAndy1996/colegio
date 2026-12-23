// Banco del Libro (RM 0401-2008-ED, que la UGEL 06 da por vigente en 2026): los textos se prestan cada año y se devuelven al terminar.
// En el colegio público los entrega el Minedu a todos. En el privado cada familia elige y puede usar los del banco: no se le puede exigir un texto nuevo.
import { FIN_CLASES, INICIO_CLASES, azar, fechaMedia, semilla, sumarDias, sumarHabiles } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, GRADOS } from './catalogo.ts'
import { DIRECCION, SECRETARIA, avisar, falla, nuevoId } from './acciones.ts'
import { publica } from './personal.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, gradoDe, lista, matriculadosDelAnio, memo, nombreCorto, seccionPor, todasSecciones } from './reglas.ts'
import type { Alumno, Condicion, Datos, GradoId, PedidoTexto, TextoPrestado } from './tipos.ts'

export const CONDICION: Record<Condicion, { t: string; que: string }> = {
  A: { t: 'Nuevo', que: 'Completo, limpio y sin deterioro' }, B: { t: 'Bueno', que: 'Completo; algunas marcas se pueden borrar' }, C: { t: 'Por restaurar', que: 'Marcas que no salen o daños que se arreglan' }, D: { t: 'No sirve', que: 'Hay que reponerlo' },
}
export const CONDICIONES: Condicion[] = ['A', 'B', 'C', 'D']
/** `cuaderno`: se escribe en él y se queda con el alumno. */
export interface TextoGrado { id: string; grado: GradoId; area: string; titulo: string; tipo: 'texto' | 'cuaderno'; dotacion: number }
/** Años de uso mínimos antes de dar de baja un texto. */
export const USO_MINIMO = 3
const AREA: Record<string, string> = { COM: 'Comunicación', MAT: 'Matemática', ING: 'Inglés' }
const n = (g: GradoId) => +g[1]
/** Los textos de cada grado. En el público, la dotación que el Minedu informó para 2025 y 2026. En el privado, los que eligieron las familias. */
export function textosDe(d: Datos, g: GradoId): TextoGrado[] {
  if (g[0] === 'I') return []
  const t = (a: 'COM' | 'MAT' | 'ING', tipo: TextoGrado['tipo'], dotacion: number): TextoGrado => ({ id: `${g}-${a}`, grado: g, area: AREA[a], titulo: `${tipo === 'cuaderno' ? 'Cuadernillo' : 'Texto'} de ${AREA[a]} ${n(g)}`, tipo, dotacion })
  if (!publica(d)) return [t('COM', 'texto', 2026), t('MAT', 'texto', 2026), ...(g[0] === 'S' ? [t('ING', 'texto', 2026)] : [])]
  if (g === 'P1' || g === 'P2') return [t('COM', 'cuaderno', d.anio), t('MAT', 'cuaderno', d.anio)]
  return [t('COM', 'texto', 2026), t('MAT', 'texto', g[0] === 'P' ? 2025 : 2026)]
}
export const textoPor = (d: Datos, id: string) => textosDe(d, id.split('-')[0] as GradoId).find((t) => t.id === id)!
const clave = (a: string, t: string) => `${a}|${t}`
const conCuenta = (a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni
const sedeDe = (d: Datos, a: Alumno) => seccionPor(d, a.seccion)!.sede
const alumnosDe = (d: Datos, sede: string, g: GradoId) => memo(d, `txal${sede}${g}`, () => matriculadosDelAnio(d).filter((a) => seccionPor(d, a.seccion)!.sede === sede && gradoDe(d, a).id === g && a.ingreso <= d.hoy))

// ---------- Existencias ----------
/** Diferencia entre lo que llegó y lo que hacía falta. Solo público. */
const DIFERENCIA: Record<string, number> = { 'central|S2-COM': -3, 'central|P5-COM': 5, 'norte|P3-MAT': -2, 'sur|S1-MAT': 4 }
export const necesita = (d: Datos, sede: string, t: TextoGrado) => alumnosDe(d, sede, t.grado).filter((a) => a.estado === 'matriculado').length + 1 // y uno para el docente
/** Ejemplares del colegio al empezar el año, sin los que se dieron de baja. */
export function existencias(d: Datos, sede: string, t: TextoGrado): number {
  const k = `${sede}|${t.id}`
  const mas = (d.donados[k] ?? 0) - (d.bajaTextos[k]?.n ?? 0)
  const b = d.banco[k]
  if (b) return b.A + b.B + b.C + mas
  const base = alumnosDe(d, sede, t.grado).filter((a) => a.ingreso <= INICIO_CLASES[d.anio]).length
  return (publica(d) ? base + 1 + (d.anio === 2027 ? DIFERENCIA[k] ?? 1 : 0) + (llego(d, sede) ? Math.max(0, -(DIFERENCIA[k] ?? 0)) : 0) : Math.max(4, Math.round(base * 0.35))) + mas
}
/** Lo que falta y lo que sobra se reporta a la UGEL. Lo que falta llega a los quince días hábiles. */
export const diferencias = (d: Datos, sede: string) => (publica(d) && d.anio === 2027 ? GRADOS.flatMap((g) => textosDe(d, g.id)).flatMap((t) => { const x = DIFERENCIA[`${sede}|${t.id}`] ?? 0; return x < 0 || x > 2 ? [{ t, n: x }] : [] }) : []).filter((x) => d.config.niveles[GRADO[x.t.grado].nivel])
export const llega = (d: Datos, sede: string) => (d.textosUgel[sede] ? sumarHabiles(d.textosUgel[sede], 15) : '')
const llego = (d: Datos, sede: string) => !!llega(d, sede) && d.hoy >= llega(d, sede)
export function reportarUgel(d: Datos, sede: string): Datos {
  if (!diferencias(d, sede).length) falla('No hay faltantes ni sobrantes')
  if (d.textosUgel[sede]) falla('Ya se reportó')
  return { ...d, textosUgel: { ...d.textosUgel, [sede]: d.hoy } }
}

// ---------- Quién tiene qué ----------
/** Condición con la que se entrega: los de primer año de uso salen nuevos. */
const alEntregar = (d: Datos, t: TextoGrado, id: string): Condicion => { if (publica(d) && t.dotacion >= d.anio) return 'A'; const x = azar(`cd${id}${t.id}${d.anio}`); return x < 0.2 ? 'A' : x < 0.8 ? 'B' : 'C' }
/** Los docentes sin cuenta reciben los textos en diciembre y casi todos vuelven. */
function alDevolver(c: Condicion, id: string, t: TextoGrado): Condicion | 'perdido' {
  const x = azar(`dv${id}${t.id}`)
  if (x < 0.03) return 'perdido'
  if (x < 0.07) return 'D'
  return x < 0.3 ? 'C' : c === 'A' && x > 0.93 ? 'A' : c === 'C' ? 'C' : 'B'
}
export const fechaDevolucion = (d: Datos) => ({ abre: sumarDias(FIN_CLASES[d.anio], -11), cierra: FIN_CLASES[d.anio] })
/** Hasta cuándo puede demorar la entrega de marzo. */
const FIN_ENTREGA = (d: Datos) => sumarHabiles(INICIO_CLASES[d.anio], 10)
export const codigoTexto = (sede: string, t: TextoGrado, i: number) => `${sede.slice(0, 1).toUpperCase()}${t.id.replace('-', '')}-${String(i).padStart(3, '0')}`
const esperaEntrega = (d: Datos, a: Alumno) => publica(d) && d.anio === 2028 && CUENTAS_DOCENTE.includes(seccionPor(d, a.seccion)!.tutor) && d.hoy <= FIN_ENTREGA(d)
/** El texto que tiene un alumno, o por qué no lo tiene. */
export function textoDe(d: Datos, a: Alumno, t: TextoGrado): TextoPrestado | null {
  const g = d.textosPrestados[clave(a.id, t.id)]
  if (g) return g
  if (publica(d)) {
    if (a.ingreso > d.hoy || esperaEntrega(d, a)) return null
    if (d.anio === 2028 && d.hoy < sumarHabiles(INICIO_CLASES[2028], 3)) return null
    const i = alumnosDe(d, sedeDe(d, a), t.grado).indexOf(a) + 1
    if (i < 1 || i > existencias(d, sedeDe(d, a), t) - 1) return null
    const s = seccionPor(d, a.seccion)!
    return cerrar(d, a, t, { codigo: codigoTexto(s.sede, t, i), condicion: alEntregar(d, t, a.id), fecha: sumarHabiles(a.ingreso > INICIO_CLASES[d.anio] ? a.ingreso : INICIO_CLASES[d.anio], 1 + (semilla(s.id) % 5)), por: s.tutor })
  }
  // En el privado, cerca de una de cada cinco familias usa el banco
  if (conCuenta(a) || azar(`bx${a.id}${t.id}`) >= 0.2) return null
  return cerrar(d, a, t, { codigo: codigoTexto(sedeDe(d, a), t, 1 + (semilla(`${a.id}${t.id}`) % 90)), condicion: alEntregar(d, t, a.id), fecha: sumarHabiles(INICIO_CLASES[d.anio], 1 + (semilla(a.id) % 8)), por: SECRETARIA })
}
/** Las secciones de los docentes sin cuenta terminan de devolver con el año. */
const cerrar = (d: Datos, a: Alumno, t: TextoGrado, x: TextoPrestado): TextoPrestado => {
  if (t.tipo === 'cuaderno' || conCuenta(a) && !publica(d)) return x
  if (a.estado === 'trasladado') return a.baja && d.hoy > sumarHabiles(a.baja, 3) && !conCuenta(a) ? { ...x, final: 'B', devuelto: a.baja } : x
  return d.hoy > FIN_CLASES[d.anio] && !CUENTAS_DOCENTE.includes(seccionPor(d, a.seccion)!.tutor) ? { ...x, final: alDevolver(x.condicion, a.id, t), devuelto: sumarDias(FIN_CLASES[d.anio], -(semilla(a.seccion) % 5)) } : x
}
export type EstadoTexto = 'sin entregar' | 'por confirmar' | 'en uso' | 'reportado' | 'devuelto' | 'perdido'
export function estadoTexto(d: Datos, a: Alumno, x: TextoPrestado | null): EstadoTexto {
  if (!x) return 'sin entregar'
  if (x.final) return x.final === 'perdido' ? 'perdido' : 'devuelto'
  if (x.reporte && !x.reporte.antes) return 'reportado'
  return conCuenta(a) && !x.visto && x.fecha >= sumarDias(d.hoy, -90) ? 'por confirmar' : 'en uso'
}
export const textosAlumno = (d: Datos, a: Alumno) => textosDe(d, gradoDe(d, a).id).map((t) => { const x = textoDe(d, a, t); return { t, x, e: estadoTexto(d, a, x) } })
/** Ejemplares que quedan en el banco para entregar hoy. */
export const enBanco = (d: Datos, sede: string, t: TextoGrado) => memo(d, `bco${sede}${t.id}`, () => Math.max(0, existencias(d, sede, t) - alumnosDe(d, sede, t.grado).filter((a) => { const x = textoDe(d, a, t); return x && (!x.final || x.final === 'perdido' || x.final === 'D') }).length - (publica(d) ? 1 : 0) - Object.entries(d.textosPrestados).filter(([k, x]) => k.endsWith(`|${t.id}`) && x.reporte?.antes && alumnoPor(d, k.split('|')[0]) && sedeDe(d, alumnoPor(d, k.split('|')[0])!) === sede && !x.reporte.llega).length))

// ---------- Durante el año ----------
const texto = (d: Datos, alumno: string, id: string) => { const a = alumnoPor(d, alumno)!; const t = textoPor(d, id); const x = textoDe(d, a, t); return x ? { a, t, x } : falla(`${a.nombres} no tiene ese texto`) }
const poner = (d: Datos, alumno: string, id: string, x: TextoPrestado): Datos => ({ ...d, textosPrestados: { ...d.textosPrestados, [clave(alumno, id)]: x } })
export const confirmar = (d: Datos, alumno: string, id: string): Datos => { const { x } = texto(d, alumno, id); return poner(d, alumno, id, { ...x, visto: d.hoy }) }
/** Reporte de pérdida: lo firma la familia y lo cierra dirección. */
export function reportar(d: Datos, alumno: string, id: string, f: { que: 'pérdida' | 'deterioro'; texto: string }, firma: string): Datos {
  const { a, t, x } = texto(d, alumno, id)
  if (t.tipo === 'cuaderno') falla('El cuadernillo es del alumno: no se devuelve')
  if (x.final) falla('Ese texto ya se devolvió')
  if (x.reporte && !x.reporte.antes) falla('Ya hay un reporte en trámite')
  if (f.texto.trim().length < 10) falla('Cuenta qué pasó')
  const r = poner(d, alumno, id, { ...x, visto: x.visto ?? d.hoy, reporte: { fecha: d.hoy, que: f.que, texto: f.texto.trim(), firma } })
  return avisar(r, DIRECCION, `Reporte de ${f.que} de un texto`, `${nombreCorto(a)}, ${seccionPor(d, a.seccion)!.nombre}: ${t.titulo}`, { ruta: 'biblioteca' })
}
export const reportes = (d: Datos) => Object.entries(d.textosPrestados).filter(([, x]) => x.reporte && !x.reporte.antes && !x.final).map(([k, x]) => { const [al, t] = k.split('|'); return { a: alumnoPor(d, al)!, t: textoPor(d, t), x } }).filter((y) => y.a && y.t)
/** Si hay uno en el banco se entrega al momento. Si no, el público lo pide a la UGEL y el privado espera uno donado o usado que traiga la familia. */
export function firmarReporte(d: Datos, alumno: string, id: string): [Datos, 'banco' | 'ugel' | 'familia'] {
  const { a, t, x } = texto(d, alumno, id)
  if (!x.reporte || x.reporte.antes) falla('No hay un reporte por firmar')
  if (x.reporte!.direccion) falla('Ya está firmado')
  const sede = sedeDe(d, a)
  const hay = enBanco(d, sede, t) > 0
  if (hay) return [entregarOtro(d, a, t, x, 'B'), 'banco']
  const llegaEl = publica(d) ? sumarHabiles(d.hoy, 10) : undefined
  const r = poner(d, alumno, id, { ...x, reporte: { ...x.reporte!, direccion: d.hoy, ...(llegaEl ? { llega: llegaEl } : {}) } })
  return [avisar(r, a.apoderado, `Reporte recibido: ${t.titulo}`, llegaEl ? `Pedimos la reposición a la UGEL. ${a.nombres} trabajará con un compañero mientras llega.` : 'No queda ninguno en el banco. Puedes traer uno usado: no tiene que ser nuevo.', { ruta: 'biblioteca', alumno: a.id }), publica(d) ? 'ugel' : 'familia']
}
function entregarOtro(d: Datos, a: Alumno, t: TextoGrado, x: TextoPrestado, condicion: Condicion): Datos {
  const codigo = codigoTexto(sedeDe(d, a), t, 200 + Object.keys(d.textosPrestados).length)
  return avisar(poner(d, a.id, t.id, { codigo, condicion, fecha: d.hoy, por: SECRETARIA, reporte: { ...x.reporte!, direccion: x.reporte!.direccion ?? d.hoy, antes: x.codigo } }), a.apoderado, `Nuevo ejemplar: ${t.titulo}`, `Código ${codigo}, condición ${condicion}. Revisa que esté completo.`, { ruta: 'biblioteca', alumno: a.id })
}
export function entregarReposicion(d: Datos, alumno: string, id: string, condicion: Condicion): Datos {
  const { a, t, x } = texto(d, alumno, id)
  if (!x.reporte?.direccion || x.reporte.antes) falla('Primero dirección firma el reporte')
  if (x.reporte!.llega && d.hoy < x.reporte!.llega) falla(`La UGEL lo envía hacia el ${fechaMedia(x.reporte!.llega)}`)
  return entregarOtro(d, a, t, x, condicion)
}

// ---------- Pedir y ofrecer textos (privado) ----------
export function pedirTexto(d: Datos, alumno: string, id: string): Datos {
  const [a, t] = [alumnoPor(d, alumno)!, textoPor(d, id)]
  if (textoDe(d, a, t)) falla(`${a.nombres} ya tiene uno del banco`)
  if (d.pedidosTexto.some((p) => p.alumno === alumno && p.texto === id && p.estado === 'enviado')) falla('Ya lo pediste')
  if (enBanco(d, sedeDe(d, a), t) < 1) falla('No queda ninguno en el banco')
  return avisar({ ...d, pedidosTexto: [{ id: nuevoId('pt'), alumno, texto: id, tipo: 'pide', fecha: d.hoy, estado: 'enviado' }, ...d.pedidosTexto] }, SECRETARIA, 'Piden un texto del banco', `${nombreCorto(a)}: ${t.titulo}`, { ruta: 'biblioteca' })
}
export function ofrecerTexto(d: Datos, alumno: string, id: string, condicion: Condicion): Datos {
  const [a, t] = [alumnoPor(d, alumno)!, textoPor(d, id)]
  if (condicion === 'D') falla('En ese estado ya no sirve a otro alumno')
  if (t.grado === gradoDe(d, a).id && d.hoy < fechaDevolucion(d).abre) falla(`${a.nombres} todavía lo usa: ofrécelo desde el ${fechaMedia(fechaDevolucion(d).abre)}`)
  if (textoDe(d, a, t)) falla('Ese texto ya es del banco')
  if (d.pedidosTexto.some((p) => p.alumno === alumno && p.texto === id && p.tipo === 'ofrece' && p.estado !== 'rechazado')) falla('Ya lo ofreciste')
  return avisar({ ...d, pedidosTexto: [{ id: nuevoId('pt'), alumno, texto: id, tipo: 'ofrece', fecha: d.hoy, condicion, estado: 'enviado' }, ...d.pedidosTexto] }, SECRETARIA, 'Ofrecen un texto para el banco', `${nombreCorto(a)}: ${t.titulo}`, { ruta: 'biblioteca' })
}
/** Los que ya no usa y pueden servir a otra familia: los del grado anterior. */
export const paraDar = (d: Datos, a: Alumno) => { const g = GRADOS[GRADOS.findIndex((x) => x.id === gradoDe(d, a).id) - 1]; return publica(d) || !g ? [] : textosDe(d, g.id).filter((t) => !d.pedidosTexto.some((p) => p.alumno === a.id && p.texto === t.id && p.estado !== 'rechazado')) }
export const pedidos = (d: Datos): PedidoTexto[] => d.pedidosTexto.filter((p) => p.estado === 'enviado' && alumnoPor(d, p.alumno))
export function atenderPedido(d: Datos, id: string, ok: boolean, x: { condicion?: Condicion; respuesta?: string } = {}): Datos {
  const p = d.pedidosTexto.find((y) => y.id === id)!
  const [a, t] = [alumnoPor(d, p.alumno)!, textoPor(d, p.texto)]
  if (p.estado !== 'enviado') falla('Ya se atendió')
  if (!ok && (x.respuesta ?? '').trim().length < 5) falla('Escribe el motivo')
  const sede = sedeDe(d, a)
  let r: Datos = { ...d, pedidosTexto: d.pedidosTexto.map((y) => (y.id === id ? { ...y, estado: ok ? 'aceptado' : 'rechazado', ...(x.respuesta ? { respuesta: x.respuesta.trim() } : {}) } : y)) }
  if (!ok) return avisar(r, a.apoderado, p.tipo === 'pide' ? `No pudimos prestar ${t.titulo}` : `No recibimos ${t.titulo}`, x.respuesta!.trim(), { ruta: 'biblioteca', alumno: a.id })
  if (p.tipo === 'ofrece') { const k = `${sede}|${t.id}`; r = { ...r, donados: { ...r.donados, [k]: (r.donados[k] ?? 0) + 1 } }; return avisar(r, a.apoderado, 'Gracias por tu texto', `${t.titulo} ya está en el banco para otra familia.`, { ruta: 'biblioteca', alumno: a.id }) }
  if (enBanco(d, sede, t) < 1) falla('No queda ninguno en el banco')
  const codigo = codigoTexto(sede, t, 100 + Object.keys(d.textosPrestados).length)
  return avisar(poner(r, a.id, t.id, { codigo, condicion: x.condicion ?? 'B', fecha: d.hoy, por: SECRETARIA }), a.apoderado, `${t.titulo} listo para recoger`, `Código ${codigo}. Se devuelve en diciembre, sin escribir en él.`, { ruta: 'biblioteca', alumno: a.id })
}

// ---------- Entrega y devolución por sección ----------
/** Público, marzo de 2028: el tutor reparte los textos de su sección. */
export const porEntregar = (d: Datos, dni: string) => (publica(d) && d.anio === 2028 ? todasSecciones(d).filter((s) => s.tutor === dni && lista(d, s.id).some((a) => esperaEntrega(d, a) && textosDe(d, s.grado).some((t) => !textoDe(d, a, t)))) : [])
export function entregarSeccion(d: Datos, seccion: string, dni: string): [Datos, number] {
  const s = seccionPor(d, seccion)!
  if (s.tutor !== dni) falla('Los entrega quien tiene la tutoría')
  if (d.hoy < INICIO_CLASES[2028]) falla('Se entregan cuando empiezan las clases')
  let [r, k] = [d, 0]
  for (const a of lista(d, seccion)) for (const t of textosDe(d, s.grado)) if (!textoDe(d, a, t)) {
    const i = alumnosDe(d, s.sede, s.grado).indexOf(a) + 1
    r = poner(r, a.id, t.id, { codigo: codigoTexto(s.sede, t, i), condicion: alEntregar(d, t, a.id), fecha: d.hoy, por: dni }); k++
    if (conCuenta(a)) r = avisar(r, a.apoderado, `${a.nombres} recibió ${t.titulo}`, 'Revisa el estado y confírmalo.', { ruta: 'biblioteca', alumno: a.id })
  }
  return [r, k]
}
/** Textos que todavía tiene cada alumno de una sección. */
export const porDevolver = (d: Datos, seccion: string) => { const s = seccionPor(d, seccion)!; return lista(d, seccion).flatMap((a) => textosDe(d, s.grado).filter((t) => t.tipo === 'texto').flatMap((t) => { const x = textoDe(d, a, t); return x && !x.final ? [{ a, t, x }] : [] })) }
export const seccionesPorDevolver = (d: Datos, dni: string) => (d.hoy >= fechaDevolucion(d).abre ? todasSecciones(d).filter((s) => s.tutor === dni && !d.devolucionTextos[s.id] && porDevolver(d, s.id).length) : [])
export function devolverSeccion(d: Datos, seccion: string, marcas: Record<string, Condicion | 'perdido'>, dni: string): Datos {
  const s = seccionPor(d, seccion)!
  const { abre } = fechaDevolucion(d)
  if (s.tutor !== dni) falla('Los recibe quien tiene la tutoría')
  if (d.hoy < abre) falla(`Los textos se devuelven desde el ${fechaMedia(abre)}`)
  const l = porDevolver(d, seccion)
  const faltan = l.filter((y) => !marcas[clave(y.a.id, y.t.id)]).length
  if (faltan) falla(`Falta revisar ${faltan} ${faltan === 1 ? 'texto' : 'textos'}`)
  let r: Datos = d
  for (const { a, t, x } of l) {
    const final = marcas[clave(a.id, t.id)]
    r = poner(r, a.id, t.id, { ...x, final, devuelto: d.hoy })
    if (final === 'perdido' && conCuenta(a)) r = avisar(r, a.apoderado, `Falta devolver ${t.titulo}`, 'Si se perdió, repórtalo. No se retiene la libreta ni ningún documento por esto.', { ruta: 'biblioteca', alumno: a.id })
  }
  const perdidos = l.filter((y) => marcas[clave(y.a.id, y.t.id)] === 'perdido').length
  return avisar({ ...r, devolucionTextos: { ...r.devolucionTextos, [seccion]: { fecha: d.hoy, por: dni } } }, DIRECCION, `${s.nombre}: textos devueltos`, `${l.length - perdidos} de ${l.length}${perdidos ? `, faltan ${perdidos}` : ''}`, { ruta: 'biblioteca' })
}
export const claveTexto = clave
/** Alumnos que se fueron y todavía tienen textos del colegio. No se les retiene ningún documento por eso. */
export const textosDeSalidas = (d: Datos) => matriculadosDelAnio(d).filter((a) => a.estado === 'trasladado').flatMap((a) => textosAlumno(d, a).filter((y) => y.x && !y.x.final && y.t.tipo === 'texto').map((y) => ({ a, t: y.t, x: y.x! })))
export function recibirDeSalida(d: Datos, alumno: string, id: string, final: Condicion | 'perdido'): Datos {
  const { x } = texto(d, alumno, id)
  return poner(d, alumno, id, { ...x, final, devuelto: d.hoy })
}

// ---------- Ficha resumen, restauración y baja ----------
export interface FilaFicha { t: TextoGrado; total: number; A: number; B: number; C: number; D: number; perdidos: number; enUso: number; banco: number }
/** Estado del banco, como lo pide el anexo 4 C: cuántos hay en cada condición y cuántos se perdieron. */
export const ficha = (d: Datos, sede: string): FilaFicha[] => memo(d, `ficha${sede}`, () => GRADOS.filter((g) => d.config.niveles[g.nivel]).flatMap((g) => textosDe(d, g.id)).filter((t) => t.tipo === 'texto').map((t) => {
  const f: FilaFicha = { t, total: existencias(d, sede, t), A: 0, B: 0, C: 0, D: 0, perdidos: 0, enUso: 0, banco: enBanco(d, sede, t) }
  for (const a of alumnosDe(d, sede, t.grado)) { const x = textoDe(d, a, t); if (!x) continue; if (!x.final) f.enUso++; else if (x.final === 'perdido') f.perdidos++; else f[x.final]++ }
  const r = Math.min(f.C, d.restaurados[`${sede}|${t.id}`] ?? 0)
  f.C -= r; f.B += r
  return f
}))
export function restaurar(d: Datos, sede: string, id: string, k: number): Datos {
  const f = ficha(d, sede).find((x) => x.t.id === id)!
  if (k < 1 || k > f.C) falla(`Hay ${f.C} por restaurar`)
  const c = `${sede}|${id}`
  return { ...d, restaurados: { ...d.restaurados, [c]: (d.restaurados[c] ?? 0) + k } }
}
/** Se puede dar de baja al terminar el tercer año de uso. */
export const puedeBaja = (d: Datos, t: TextoGrado) => (d.hoy > FIN_CLASES[d.anio] ? d.anio : d.anio - 1) - t.dotacion + 1 >= USO_MINIMO
export function bajaTexto(d: Datos, sede: string, id: string): Datos {
  const t = textoPor(d, id)
  if (!puedeBaja(d, t)) falla(`Se usa al menos ${USO_MINIMO} años: este se puede dar de baja al terminar ${t.dotacion + USO_MINIMO - 1}`)
  const f = ficha(d, sede).find((x) => x.t.id === id)!
  if (!f.D) falla('No hay ejemplares inservibles')
  if (d.bajaTextos[`${sede}|${id}`]) falla('Ya se dio de baja')
  return { ...d, bajaTextos: { ...d.bajaTextos, [`${sede}|${id}`]: { fecha: d.hoy, n: f.D } } }
}
/** Con qué textos empieza 2028: los que volvieron, los restaurados y lo que repone la UGEL o donan las familias. */
export function bancoSiguiente(d: Datos): Datos['banco'] {
  const r: Datos['banco'] = {}
  for (const s of d.config.sedes) for (const f of ficha(d, s.id)) {
    const util = f.A + f.B + f.C + f.enUso + f.banco
    r[`${s.id}|${f.t.id}`] = { A: publica(d) ? Math.max(0, Math.round(f.total * 1.06) - util) : 0, B: f.A + f.B + f.C + f.enUso + f.banco, C: 0, D: 0 }
  }
  return r
}

// ---------- SIAGIE (público) ----------
/** En 2026 el plazo venció el 18 de junio. El de cada año lo avisa la UGEL. */
export const LIMITE_SIAGIE = (d: Datos) => `${d.anio}-06-18`
export const enSiagieTextos = (d: Datos, seccion: string) => d.siagieTextos[seccion] ?? (d.anio === 2027 && !CUENTAS_DOCENTE.includes(seccionPor(d, seccion)!.tutor) && azar(`sgt${seccion}`) < 0.88 ? '2027-04-23' : d.hoy > LIMITE_SIAGIE(d) && azar(`sgt${seccion}`) < 0.88 ? LIMITE_SIAGIE(d) : undefined)
export const porSiagie = (d: Datos, sede = 'todas') => (publica(d) ? todasSecciones(d).filter((s) => GRADO[s.grado].nivel !== 'inicial' && (sede === 'todas' || s.sede === sede) && !enSiagieTextos(d, s.id)) : [])
export function registrarSiagieTextos(d: Datos, secs: string[]): Datos {
  const sin = secs.filter((s) => lista(d, s).some((a) => esperaEntrega(d, a) && textosDe(d, seccionPor(d, s)!.grado).some((t) => !textoDe(d, a, t))))
  if (sin.length) falla(`Falta entregar los textos de ${seccionPor(d, sin[0])!.nombre}`)
  return { ...d, siagieTextos: { ...d.siagieTextos, ...Object.fromEntries(secs.map((s) => [s, d.hoy])) } }
}
/** Resumen para el Censo: recibidos, sobrantes y faltantes por texto. */
export const materiales = (d: Datos, sede: string, grados: GradoId[]) => (publica(d) ? grados.flatMap((g) => textosDe(d, g)).map((t) => { const [hay, pide] = [existencias(d, sede, t), necesita(d, sede, t)]; return { t, recibido: hay, sobra: Math.max(0, hay - pide), falta: Math.max(0, pide - hay) } }) : [])
