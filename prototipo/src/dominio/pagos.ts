// Pagos y cobranza: caja, depósitos, becas, acuerdos, notas de crédito, devoluciones y seguimiento de la deuda.
import { centavos, diasEntre, enumerar, esHabil, fechaMedia, iso, partes, soles, sumarDias, sumarHabiles, sumarMeses, ultimoDia } from './base.ts'
import { DIRECCION, SECRETARIA, anotarCobro, avisar, cajaAbierta, cajaPara, cod, crearDevolucion, efectivoEn, emitirNota, falla, horaActual, nuevoId, pagarCuotas, revisarPago } from './acciones.ts'
import { acuerdosDe, alumnoPor, aPagar, apoderadoPor, becasDe, cubre, cuotas, interesAl, nombreCorto, vencidas } from './reglas.ts'
import type { Acuerdo, Alumno, Beca, Caja, Cobro, Cuota, Datos, Deposito, TipoBeca, TipoGestion } from './tipos.ts'

/** Deja solo lo de alumnos de las sedes y niveles que hoy tiene el colegio. */
export const visibles = <T extends { alumno: string }>(d: Datos, l: T[]) => l.filter((x) => alumnoPor(d, x.alumno))

// ---------- Caja ----------
export const FONDO = 200
export function abrirCaja(d: Datos, inicial: number, por: string): Datos {
  const c = cajaAbierta(d)
  if (c) falla(c.fecha === d.hoy ? 'La caja ya está abierta' : `Primero cierra la caja del ${fechaMedia(c.fecha)}`)
  if (!(inicial >= 0)) falla('Indica con cuánto empieza la caja')
  return { ...d, cajas: [{ id: nuevoId('cj'), fecha: d.hoy, por, abre: horaActual(), inicial }, ...d.cajas] }
}
export function resumenCaja(d: Datos, c: Caja) {
  const cobros = d.cobros.filter((x) => x.caja === c.id)
  const medios: Record<string, number> = {}
  for (const x of cobros) medios[x.medio] = centavos((medios[x.medio] ?? 0) + x.monto)
  return { cobros, medios, total: centavos(cobros.reduce((n, x) => n + x.monto, 0)), esperado: efectivoEn(d, c) }
}
/** Compara el efectivo contado con el que debería haber. Una diferencia se explica. */
export function cerrarCaja(d: Datos, contado: number, motivo: string, por: string): Datos {
  const c = cajaAbierta(d) ?? falla('No hay una caja abierta')
  if (!(contado >= 0)) falla('Cuenta el efectivo')
  const { esperado } = resumenCaja(d, c)
  const dif = centavos(contado - esperado)
  if (dif && motivo.trim().length < 5) falla(`${dif > 0 ? 'Sobran' : 'Faltan'} ${soles(Math.abs(dif))}: explica por qué`)
  const r: Datos = { ...d, cajas: d.cajas.map((x) => (x.id === c.id ? { ...x, cierra: horaActual(), esperado, contado, motivo: dif ? motivo.trim() : undefined } : x)) }
  return dif ? avisar(r, DIRECCION, `Caja con ${dif > 0 ? 'sobrante' : 'faltante'} de ${soles(Math.abs(dif))}`, `${por} · ${fechaMedia(c.fecha)}: ${motivo.trim()}`, { ruta: 'cobranza' }) : r
}

// ---------- Depósitos y transferencias ----------
export const BANCOS = ['BCP', 'BBVA', 'Interbank', 'Scotiabank', 'Banco de la Nación']
export const totalAl = (d: Datos, cs: Cuota[], fecha: string) => centavos(cs.reduce((n, c) => n + c.monto + interesAl(d, c, fecha), 0))
export function enviarDeposito(d: Datos, alumno: string, ids: string[], f: { banco: string; op: string; fecha: string; archivo: string }): Datos {
  const a = alumnoPor(d, alumno)!
  const cs = revisarPago(d, a, ids)
  if (!/^\d{6,12}$/.test(f.op)) falla('El número de operación tiene de 6 a 12 dígitos')
  if (d.depositos.some((x) => x.op === f.op && x.estado !== 'observado')) falla('Ese número de operación ya se registró')
  if (!f.fecha || f.fecha > d.hoy || diasEntre(f.fecha, d.hoy) > 30) falla('Revisa la fecha del depósito')
  if (!f.archivo) falla('Adjunta la foto del voucher')
  const x: Deposito = { id: nuevoId('dp'), alumno, cuotas: ids, conceptos: cs.map((c) => c.concepto), monto: totalAl(d, cs, f.fecha), ...f, enviado: d.hoy, estado: 'por confirmar' }
  return avisar({ ...d, depositos: [x, ...d.depositos] }, SECRETARIA, 'Depósito por confirmar', `${nombreCorto(a)} · ${soles(x.monto)} · ${f.banco} ${f.op}`, { ruta: 'cobranza' })
}
/** El banco informa los abonos al día siguiente. */
export const extracto = (d: Datos, x: Deposito): 'figura' | 'mañana' | 'no figura' => (x.noFigura ? 'no figura' : x.fecha < d.hoy ? 'figura' : 'mañana')
export function resolverDeposito(d: Datos, id: string, ok: boolean, respuesta: string): [Datos, string] {
  const x = d.depositos.find((y) => y.id === id)!
  const a = alumnoPor(d, x.alumno)!
  const cambiar = (r: Datos, c: Partial<Deposito>): Datos => ({ ...r, depositos: r.depositos.map((y) => (y.id === id ? { ...y, ...c } : y)) })
  if (!ok) {
    if (respuesta.trim().length < 8) falla('Explica qué debe corregir la familia')
    return [avisar(cambiar(d, { estado: 'observado', respuesta: respuesta.trim() }), a.apoderado, 'No pudimos confirmar tu depósito', `${x.banco} ${x.op}: ${respuesta.trim()}`, { ruta: 'pagos', alumno: a.id, canal: 'correo' }), '']
  }
  const e = extracto(d, x)
  if (e !== 'figura') falla(e === 'mañana' ? 'Todavía no está en el extracto: el banco lo informa al día siguiente' : 'No está en el extracto del banco')
  const [r, b] = pagarCuotas(d, x.alumno, x.cuotas, `Depósito ${x.banco}`, { op: x.op, al: x.fecha, deposito: true })
  return [cambiar(r, { estado: 'confirmado' }), b.join(', ')]
}

// ---------- Notas de crédito y devoluciones ----------
export const MOTIVOS_ANULAR = ['Se cobró a otro alumno', 'Se cobró dos veces', 'La familia pidió anularlo el mismo día']
export function anularCobro(d: Datos, alumno: string, cuota: string, motivo: string, por: string): [Datos, string] {
  const a = alumnoPor(d, alumno)!
  const c = cuotas(d, a).find((x) => x.id === cuota)
  if (!c?.pago || c.pago.medio === 'Compensación') return falla('Ese pago no se puede anular')
  if (!motivo) falla('Elige el motivo')
  const total = aPagar(c)
  const hoy = c.pago.medio === 'Efectivo' && c.pago.fecha === d.hoy
  const caja = hoy ? cajaPara(d, 'Devolución', []) : undefined
  let r = emitirNota(d, a, c, motivo, por)
  const numero = r.notasCredito[0].numero
  if (caja) r = avisar(anotarCobro(r, { quien: nombreCorto(a), alumno, detalle: `Anulación: ${c.concepto.toLowerCase()}`, medio: 'Efectivo', comprobante: numero, monto: -total, caja: caja.id }), a.apoderado, 'Pago anulado', `${c.concepto} · nota de crédito ${numero}. Te devolvimos ${soles(total)} en caja.`, { ruta: 'pagos', alumno, canal: 'correo' })
  else r = crearDevolucion(r, a, 'Devolución por pago anulado', [[`${c.concepto}, ${c.pago.boleta}`, total]], sumarHabiles(d.hoy, 5))
  return [r, numero]
}
export function pagarDevolucion(d: Datos, id: string, medio: 'Efectivo' | 'Transferencia'): Datos {
  const x = d.devoluciones.find((y) => y.id === id)!
  if (x.estado !== 'por pagar') falla('Esa devolución ya se atendió')
  let r: Datos = { ...d, devoluciones: d.devoluciones.map((y) => (y.id === id ? { ...y, estado: 'pagada', medio, pagada: d.hoy } : y)) }
  const a = alumnoPor(d, x.alumno)!
  if (medio === 'Efectivo') {
    const c = cajaPara(d, medio, [x.monto])
    if (resumenCaja(d, c).esperado < x.monto) falla(`En caja hay ${soles(resumenCaja(d, c).esperado)}: devuélvelo por transferencia`)
    r = anotarCobro(r, { quien: nombreCorto(a), alumno: a.id, detalle: x.concepto, medio, comprobante: x.id, monto: -x.monto, caja: c.id })
  }
  return avisar(r, x.para, 'Devolución pagada', `${soles(x.monto)} ${medio === 'Efectivo' ? 'en caja' : 'por transferencia'} · ${x.id}`, { ruta: 'pagos', alumno: a.id, canal: 'correo' })
}

// ---------- Becas ----------
export const TIPO_BECA: Record<TipoBeca, { t: string; d: string }> = {
  orfandad: { t: 'Beca por orfandad', d: 'Por ley: falleció o quedó inhabilitado quien paga los estudios' },
  economica: { t: 'Beca por situación económica', d: 'La decide el colegio' },
  hermanos: { t: 'Descuento por hermanos', d: 'Lo decide el colegio' },
  convenio: { t: 'Descuento por convenio', d: 'Empresa o institución aliada' },
}
const vigente = (d: Datos, b: Beca) => b.estado === 'aprobada' && (!b.hasta || b.hasta >= d.hoy)
export const becaVigente = (d: Datos, alumno: string) => becasDe(d, alumno).find((b) => vigente(d, b))
export const becaEnCurso = (d: Datos, alumno: string) => becasDe(d, alumno).find((b) => ['pendiente', 'observada'].includes(b.estado))
export function pedirBeca(d: Datos, f: { alumno: string; tipo: TipoBeca; motivo: string; hecho?: string; sustento: string; jurada: boolean }, dni: string): [Datos, string] {
  const a = alumnoPor(d, f.alumno)!
  if (becaEnCurso(d, a.id)) falla(`Ya hay una solicitud en revisión para ${a.nombres}`)
  if (becaVigente(d, a.id)?.pct === 100) falla(`${a.nombres} ya tiene una beca completa`)
  if (f.motivo.trim().length < 10) falla('Cuéntanos la situación')
  if (!f.sustento) falla(f.tipo === 'orfandad' ? 'Adjunta el acta de defunción o el documento que lo acredita' : 'Adjunta el sustento')
  if (f.tipo === 'orfandad') {
    if (!f.hecho || f.hecho > d.hoy) falla('Indica la fecha en que ocurrió')
    if (!f.jurada) falla('Falta la declaración jurada')
  }
  const id = cod('BEC', d.anio, d.corr.bec)
  const x: Beca = {
    id, alumno: a.id, tipo: f.tipo, pct: f.tipo === 'orfandad' ? 100 : 50, desde: f.tipo === 'orfandad' ? f.hecho! : iso(partes(d.hoy).a, partes(d.hoy).m, 1), estado: 'pendiente',
    motivo: f.motivo.trim(), sustento: f.sustento, jurada: f.jurada, pide: dni, fecha: d.hoy, limite: sumarHabiles(d.hoy, 10),
  }
  return [avisar({ ...d, corr: { ...d.corr, bec: d.corr.bec + 1 }, becas: [x, ...d.becas] }, DIRECCION, `Solicitud: ${TIPO_BECA[f.tipo].t.toLowerCase()}`, `${nombreCorto(a)} · ${id}`, { ruta: 'cobranza' }), id]
}
/** Aplica una beca. Si alcanza cuotas ya pagadas, las anula y deja la devolución por pagar. */
function aplicarBeca(d: Datos, b: Beca): Datos {
  const a = alumnoPor(d, b.alumno)!
  const resolucion = `RD-${d.anio}-${String(d.corr.res).padStart(3, '0')}`
  const alcanza = cuotas(d, a).filter((c) => c.pago && cubre({ ...b, estado: 'aprobada' }, c.id, c.vence))
  const pagadas = b.tipo === 'orfandad' ? alcanza : []
  const nueva: Beca = { ...b, estado: 'aprobada', resolucion, resuelta: d.hoy }
  let r: Datos = { ...d, corr: { ...d.corr, res: d.corr.res + 1 }, becas: d.becas.some((x) => x.id === b.id) ? d.becas.map((x) => (x.id === b.id ? nueva : x)) : [nueva, ...d.becas] }
  // Lo pagado antes de un beneficio que da el colegio se queda como está
  if (b.tipo !== 'orfandad') r = { ...r, pagos: { ...r.pagos, ...Object.fromEntries(alcanza.map((c) => [`${a.id}|${c.id}`, c.pago!])) } }
  // Con una beca completa, un acuerdo de pago por esas mismas cuotas deja de tener sentido
  if (b.pct === 100) r = { ...r, acuerdos: r.acuerdos.map((x) => (x.alumno === a.id && ['pendiente', 'aprobado'].includes(x.estado) && x.cuotas.every((c) => { const q = cuotas(d, a).find((y) => y.id === c); return q && cubre(nueva, c, q.vence) }) ? { ...x, estado: 'anulado', respuesta: `Reemplazado por la beca ${b.id}` } : x)) }
  r = avisar(r, a.apoderado, `${TIPO_BECA[b.tipo].t}: aprobada`, `${a.nombres}: ${b.pct}% desde ${b.tipo === 'orfandad' ? `el ${fechaMedia(b.desde)}` : fechaMedia(b.desde)}. Resolución ${resolucion}.`, { ruta: 'pagos', alumno: a.id, canal: 'correo' })
  if (!pagadas.length) return r
  for (const c of pagadas) r = emitirNota(r, a, c, `Beca por orfandad ${resolucion}`, 'Dirección')
  return crearDevolucion(r, a, 'Devolución por beca', pagadas.map((c) => [`${c.concepto}, ${c.pago!.boleta}`, aPagar(c)] as [string, number]), sumarHabiles(d.hoy, 15))
}
export function resolverBeca(d: Datos, id: string, que: 'aprobar' | 'observar' | 'rechazar', f: { pct?: number; desde?: string; respuesta?: string }): Datos {
  const b = d.becas.find((x) => x.id === id)!
  const a = alumnoPor(d, b.alumno)!
  if (que === 'aprobar') {
    if (b.tipo === 'orfandad') return aplicarBeca(d, { ...b, pct: 100 })
    const pct = f.pct ?? b.pct
    if (!(pct >= 5 && pct <= 100)) falla('El beneficio va de 5% a 100%')
    return aplicarBeca(d, { ...b, pct, desde: f.desde ?? b.desde, hasta: `${d.anio}-12-31`, respuesta: f.respuesta })
  }
  const texto = (f.respuesta ?? '').trim()
  if (texto.length < 10) falla(que === 'observar' ? 'Indica qué documento falta' : 'Explica el motivo')
  if (que === 'rechazar' && b.tipo === 'orfandad') falla('Con el sustento y la declaración jurada, la ley da derecho a esta beca. Si falta un documento, pídelo.')
  const r: Datos = { ...d, becas: d.becas.map((x) => (x.id === id ? { ...x, estado: que === 'observar' ? 'observada' : 'rechazada', respuesta: texto, resuelta: d.hoy } : x)) }
  return avisar(r, a.apoderado, que === 'observar' ? 'Falta un documento para la beca' : 'Respuesta a tu solicitud de beca', `${id}: ${texto}`, { ruta: 'pagos', alumno: a.id, canal: 'correo' })
}
export function completarBeca(d: Datos, id: string, sustento: string): Datos {
  if (!sustento) falla('Adjunta el documento')
  const b = d.becas.find((x) => x.id === id)!
  return avisar({ ...d, becas: d.becas.map((x) => (x.id === id ? { ...x, estado: 'pendiente', sustento: `${x.sustento}, ${sustento}`, respuesta: undefined, limite: sumarHabiles(d.hoy, 10) } : x)) }, DIRECCION, 'Documento de beca recibido', `${nombreCorto(alumnoPor(d, b.alumno)!)} · ${id}`, { ruta: 'cobranza' })
}
export function otorgarBeca(d: Datos, f: { alumno: string; tipo: TipoBeca; pct: number; desde: string; motivo: string }, dni: string): [Datos, string] {
  if (f.tipo === 'orfandad') falla('Esta beca necesita la solicitud y los documentos de la familia')
  if (becaVigente(d, f.alumno)) falla('Ya tiene un beneficio vigente: termínalo antes de dar otro')
  if (becaEnCurso(d, f.alumno)) falla('Hay una solicitud de la familia por responder')
  if (!(f.pct >= 5 && f.pct <= 100)) falla('El beneficio va de 5% a 100%')
  if (f.motivo.trim().length < 5) falla('Escribe el motivo')
  const id = cod('BEC', d.anio, d.corr.bec)
  return [aplicarBeca({ ...d, corr: { ...d.corr, bec: d.corr.bec + 1 } }, { id, alumno: f.alumno, tipo: f.tipo, pct: f.pct, desde: f.desde, hasta: `${d.anio}-12-31`, estado: 'aprobada', motivo: f.motivo.trim(), sustento: '', pide: dni, fecha: d.hoy, limite: d.hoy }), id]
}
/** Termina un beneficio al cierre del mes. */
export function terminarBeca(d: Datos, id: string, motivo: string): Datos {
  const b = d.becas.find((x) => x.id === id)!
  if (b.tipo === 'orfandad') falla('La beca por orfandad sigue hasta terminar los estudios. Solo se suspende un año escolar por bajo rendimiento o mala conducta.')
  if (motivo.trim().length < 5) falla('Escribe el motivo')
  const { a, m } = partes(d.hoy)
  const hasta = iso(a, m, ultimoDia(a, m))
  return avisar({ ...d, becas: d.becas.map((x) => (x.id === id ? { ...x, hasta, respuesta: motivo.trim() } : x)) }, alumnoPor(d, b.alumno)!.apoderado, 'Tu beneficio termina', `${TIPO_BECA[b.tipo].t}: hasta el ${fechaMedia(hasta)}. ${motivo.trim()}`, { ruta: 'pagos', alumno: b.alumno, canal: 'correo' })
}

// ---------- Acuerdos de pago ----------
const habil = (f: string) => (esHabil(f) ? f : sumarHabiles(f, 1))
export function cronograma(total: number, n: number, primera: string) {
  const parte = Math.floor((total / n) * 100) / 100
  return Array.from({ length: n }, (_, k) => ({ monto: k < n - 1 ? parte : centavos(total - parte * (n - 1)), vence: habil(sumarMeses(primera, k)) }))
}
export function simularAcuerdo(d: Datos, alumno: string, n: number, primera: string) {
  const cs = vencidas(d, alumnoPor(d, alumno)!).filter((c) => !c.id.startsWith('ACU'))
  const capital = centavos(cs.reduce((x, c) => x + c.monto, 0))
  const interes = centavos(cs.reduce((x, c) => x + c.interes, 0))
  return { cuotas: cs.map((c) => c.id), conceptos: cs.map((c) => c.concepto), capital, interes, total: centavos(capital + interes), partes: cs.length ? cronograma(centavos(capital + interes), n, primera) : [] }
}
export function pedirAcuerdo(d: Datos, alumno: string, f: { n: number; primera: string; motivo: string }, dni: string): [Datos, string] {
  const a = alumnoPor(d, alumno)!
  const s = simularAcuerdo(d, alumno, f.n, f.primera)
  if (acuerdosDe(d, alumno).some((x) => x.estado === 'pendiente')) falla('Ya hay un acuerdo por aprobar')
  if (acuerdosDe(d, alumno).some((x) => x.estado === 'aprobado' && estadoAcuerdo(d, x) !== 'cumplido')) falla('Primero termina el acuerdo que ya tienes')
  if (!s.cuotas.length) falla('No hay pensiones vencidas')
  if (f.n < 2 || f.n > d.config.cobranza.partes) falla(`El acuerdo puede tener de 2 a ${d.config.cobranza.partes} cuotas`)
  if (f.primera <= d.hoy || diasEntre(d.hoy, f.primera) > 15) falla('La primera cuota se paga dentro de los próximos 15 días')
  if (s.partes.at(-1)!.vence > `${d.anio + 1}-02-28`) falla(`El acuerdo debe terminar antes del año escolar ${d.anio + 1}: elige menos cuotas`)
  if (f.motivo.trim().length < 10) falla('Cuéntanos por qué lo necesitas')
  const id = cod('ACU', d.anio, d.corr.acu)
  const x: Acuerdo = { id, alumno, cuotas: s.cuotas, conceptos: s.conceptos, capital: s.capital, interes: s.interes, partes: s.partes, motivo: f.motivo.trim(), pide: dni, fecha: d.hoy, estado: 'pendiente' }
  return [avisar({ ...d, corr: { ...d.corr, acu: d.corr.acu + 1 }, acuerdos: [x, ...d.acuerdos] }, DIRECCION, 'Acuerdo de pago por aprobar', `${nombreCorto(a)} · ${soles(s.total)} en ${f.n} cuotas`, { ruta: 'cobranza' }), id]
}
export function resolverAcuerdo(d: Datos, id: string, ok: boolean, respuesta: string): Datos {
  const x = d.acuerdos.find((y) => y.id === id)!
  const a = alumnoPor(d, x.alumno)!
  if (!ok && respuesta.trim().length < 10) falla('Explica el motivo')
  // Los montos y las fechas se recalculan al aprobar: pudo pagar algo o pasar más tiempo
  const s = simularAcuerdo(d, x.alumno, x.partes.length, x.partes[0].vence > d.hoy ? x.partes[0].vence : sumarHabiles(d.hoy, 1))
  if (ok && !s.cuotas.length) falla('Ya no debe pensiones')
  const nuevo: Acuerdo = ok ? { ...x, ...s, estado: 'aprobado', resuelto: d.hoy } : { ...x, estado: 'rechazado', respuesta: respuesta.trim(), resuelto: d.hoy }
  return avisar({ ...d, acuerdos: d.acuerdos.map((y) => (y.id === id ? nuevo : y)) }, a.apoderado, ok ? 'Acuerdo de pago aprobado' : 'Tu acuerdo de pago no se aprobó', ok ? `${a.nombres}: ${s.partes.length} cuotas. La primera vence el ${fechaMedia(nuevo.partes[0].vence)}.` : respuesta.trim(), { ruta: 'pagos', alumno: a.id, canal: 'correo' })
}
export type EstadoAcuerdo = 'pendiente' | 'rechazado' | 'anulado' | 'al día' | 'atrasado' | 'cumplido'
export function estadoAcuerdo(d: Datos, x: Acuerdo): EstadoAcuerdo {
  if (x.estado !== 'aprobado') return x.estado
  const partes = cuotas(d, alumnoPor(d, x.alumno)!).filter((c) => c.id.startsWith(`${x.id}-`))
  return partes.every((c) => c.pago) ? 'cumplido' : partes.some((c) => c.estado === 'vencido') ? 'atrasado' : 'al día'
}

// ---------- Seguimiento de la deuda ----------
export const GESTIONES: Record<TipoGestion, { t: string; hecho: string }> = {
  recordatorio: { t: 'Recordatorio por la app', hecho: 'Recordatorio' },
  llamada: { t: 'Llamada', hecho: 'Llamada' },
  carta: { t: 'Carta de cobranza', hecho: 'Carta de cobranza' },
  reunion: { t: 'Reunión con dirección', hecho: 'Reunión' },
}
/** Paso que corresponde según el atraso. Es una decisión del colegio, no una norma. */
export const sugerida = (dias: number): TipoGestion => (dias <= 15 ? 'recordatorio' : dias <= 45 ? 'llamada' : dias <= 75 ? 'carta' : 'reunion')
export const gestionesDe = (d: Datos, alumno: string) => d.gestiones.filter((x) => x.alumno === alumno)
export function gestionar(d: Datos, alumno: string, tipo: TipoGestion, texto: string, por: string): Datos {
  const a = alumnoPor(d, alumno)!
  const pausa = tipo === 'carta' ? d.depositos.some((x) => x.alumno === alumno && x.estado === 'por confirmar') : false
  if (pausa) falla('Primero revisa su depósito por confirmar')
  if (tipo !== 'carta' && texto.trim().length < 5) falla('Escribe qué se conversó')
  if (d.gestiones.some((x) => x.alumno === alumno && x.tipo === tipo && x.fecha === d.hoy)) falla(`Hoy ya se registró: ${GESTIONES[tipo].hecho.toLowerCase()}`)
  const cs = vencidas(d, a)
  const detalle = tipo === 'carta' ? `Enviada al correo de ${apoderadoPor(d, a.apoderado)!.nombres}` : texto.trim()
  const r: Datos = { ...d, gestiones: [{ id: nuevoId('ge'), alumno, tipo, fecha: d.hoy, texto: detalle, por }, ...d.gestiones] }
  if (tipo === 'carta') return avisar(r, a.apoderado, 'Carta de cobranza', `${a.nombres}: ${enumerar(cs.map((c) => c.concepto.toLowerCase()))}, ${soles(centavos(cs.reduce((n, c) => n + aPagar(c), 0)))}. Puedes pagar o pedir un acuerdo.`, { ruta: 'pagos', alumno, canal: 'correo' })
  return tipo === 'reunion' ? avisar(r, a.apoderado, 'Reunión con dirección', texto.trim(), { ruta: 'pagos', alumno }) : r
}

/** Lo que espera una decisión. */
export const pendientes = (d: Datos) => ({
  depositos: visibles(d, d.depositos).filter((x) => x.estado === 'por confirmar'),
  becas: visibles(d, d.becas).filter((x) => x.estado === 'pendiente'),
  acuerdos: visibles(d, d.acuerdos).filter((x) => x.estado === 'pendiente'),
  devoluciones: visibles(d, d.devoluciones).filter((x) => x.estado === 'por pagar'),
})
export const cobrosDeHoy = (d: Datos): Cobro[] => d.cobros.filter((c) => c.fecha === d.hoy)
/** Recaudación por mes, de marzo al mes en curso. */
export function porMes(d: Datos, alumnos: Alumno[], hasta: number) {
  return Array.from({ length: hasta - 2 }, (_, i) => {
    const id = `p${String(i + 3).padStart(2, '0')}`
    let [esperado, cobrado] = [0, 0]
    for (const a of alumnos) { const c = cuotas(d, a).find((x) => x.id === id); if (c) { esperado += c.monto; if (c.pago) cobrado += c.monto } }
    return { mes: i + 3, esperado, cobrado, pct: esperado ? Math.round((cobrado / esperado) * 100) : 0 }
  })
}
export const primerDiaDepositos = (hoy: string) => sumarDias(hoy, -30)
