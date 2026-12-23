// Acciones: reciben los datos, aplican la regla y devuelven los datos nuevos.
// Ninguna modifica lo recibido. Si algo no se puede hacer, lanzan un Error con el motivo.
import { FIN_CLASES, INICIO_CLASES, centavos, diaSemana, diasEntre, enumerar, esLectivo, fechaMedia, relativa, soles, sumarDias, sumarHabiles, titulo, validar as formato } from './base.ts'
import { AREAS, CONDUCTA, CUENTAS_DOCENTE, GRADO, LIBRE_BASE, empleado } from './catalogo.ts'
import { REGLAS_BASE, conHorario, revisarCuadro, validar } from './horario.ts'
import { ROSA } from './poblacion.ts'
import {
  NE, aPagar, alumnoPor, apoderadoPor, certificadoRetenido, cierreDe, cuotas, depositosDe, destinatarios, dniOcupado, documentosPara, dondeEstudia, entregaDe, esBaja, escalaDe, hayVacante, lista, marcaDe, matriculaAbierta, nombrePeriodo, periodos, registroDe,
  hijosDe, interesAl, liquidacionDe, nombreCorto, pausaCobro, perfilesDe, porPagar, problemaDe, puedeEvaluarse, revisarGrado, seccionPor, secciones2028, tarifa, vacantesSeccion, versionHorario,
} from './reglas.ts'
import type {
  Alumno, Anio, Apoderado, Atencion, Audiencia, BorradorHorario, Caja, Cobro, Comunicado, Cuota, Datos, Devolucion, NotaCredito, EstadoDoc, Justificacion, Marca, NotaReg, Postulacion, Reclamo, Tarea, Tramite, VersionHorario,
} from './tipos.ts'

export function horaActual() {
  const d = new Date()
  const h = d.getHours()
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`
}
let serie = 0
const nuevoId = (p: string) => `${p}${Date.now().toString(36)}${(serie++).toString(36)}`
const falla = (m: string): never => { throw new Error(m) }
const cod = (p: string, anio: number | string, n: number) => `${p}-${anio}-${String(n).padStart(4, '0')}`

export function avisar(d: Datos, para: string, t: string, detalle: string, extra: { ruta?: string; alumno?: string; canal?: 'app' | 'correo' } = {}): Datos {
  return { ...d, avisos: [{ id: nuevoId('av'), para, titulo: t, detalle, fecha: d.hoy, hora: horaActual(), leido: false, canal: 'app' as const, ...extra }, ...d.avisos].slice(0, 400) }
}
const SECRETARIA = '99300001'
const DIRECCION = '99300002'

// ---------- Admisión y matrícula ----------
export interface FormPostulacion {
  anio: 2027 | 2028
  alumno: Postulacion['alumno']
  apoderado: Apoderado
  grado: Postulacion['grado']
  sede: string
  procedencia: string
  nee: boolean
  hermano?: string
  archivos: Record<string, string>
}
export function postular(d: Datos, f: FormPostulacion, canal: Postulacion['canal']): [Datos, string] {
  const rev = revisarGrado(f.alumno.nacimiento, f.grado, f.anio)
  if (rev.error) falla(rev.error)
  const ocupado = dniOcupado(d, f.alumno.dni)
  if (ocupado) falla(ocupado)
  if (f.alumno.dni === f.apoderado.dni) falla('El alumno y el apoderado no pueden tener el mismo DNI')
  const codigo = cod('ADM', f.anio, d.corr.adm)
  const p: Postulacion = {
    codigo, anio: f.anio, creada: d.hoy, canal, grado: f.grado, sede: f.sede, nee: f.nee, hermano: f.hermano, etapa: 'recibida',
    procedencia: titulo(f.procedencia) || undefined,
    alumno: { ...f.alumno, nombres: titulo(f.alumno.nombres), apellidos: titulo(f.alumno.apellidos) },
    apoderado: { ...f.apoderado, nombres: titulo(f.apoderado.nombres), apellidos: titulo(f.apoderado.apellidos) },
    docs: documentosPara(f.grado, f.apoderado.parentesco, f.nee).map((x) => (f.archivos[x.id] ? { ...x, estado: 'entregado', archivo: f.archivos[x.id] } : x)),
    historial: [{ fecha: d.hoy, quien: canal === 'web' ? 'Familia' : 'Secretaría', texto: canal === 'web' ? 'Envió la postulación desde la web' : 'Se registró la postulación en secretaría' }],
  }
  let r: Datos = { ...d, corr: { ...d.corr, adm: d.corr.adm + 1 }, postulaciones: [p, ...d.postulaciones] }
  r = avisar(r, p.apoderado.dni, `Postulación recibida: ${codigo}`, `Recibimos la postulación de ${nombreCorto(p.alumno)} a ${GRADO[p.grado].nombre}. Con el código y tu DNI puedes ver el avance.`, { canal: 'correo', ruta: 'seguimiento' })
  if (canal === 'web') r = avisar(r, SECRETARIA, 'Nueva postulación', `${nombreCorto(p.alumno)} · ${GRADO[p.grado].nombre} · ${codigo}`, { ruta: 'admision' })
  return [r, codigo]
}

const post = (d: Datos, codigo: string) => d.postulaciones.find((p) => p.codigo === codigo) ?? falla('No encontramos esa postulación')
function cambiarPost(d: Datos, codigo: string, cambio: Partial<Postulacion>, quien?: string, texto?: string): Datos {
  return {
    ...d,
    postulaciones: d.postulaciones.map((p) => (p.codigo === codigo ? { ...p, ...cambio, historial: texto ? [...p.historial, { fecha: d.hoy, quien: quien ?? 'Sistema', texto }] : p.historial } : p)),
  }
}
export function documento(d: Datos, codigo: string, id: string, estado: EstadoDoc, quien: string, extra: { archivo?: string; obs?: string } = {}): Datos {
  const p = post(d, codigo)
  const doc = p.docs.find((x) => x.id === id) ?? falla('Documento desconocido')
  let r = cambiarPost(d, codigo, { docs: p.docs.map((x) => (x.id === id ? { ...x, estado, archivo: extra.archivo ?? x.archivo, obs: extra.obs } : x)) },
    quien, estado === 'observado' ? `Observó "${doc.nombre}": ${extra.obs}` : estado === 'entregado' ? `Entregó "${doc.nombre}"` : undefined)
  if (estado === 'observado') r = avisar(r, p.apoderado.dni, 'Documento observado', `${doc.nombre}: ${extra.obs}. Puedes volver a subirlo.`, { ruta: 'seguimiento', canal: 'correo' })
  if (estado === 'entregado') r = avisar(r, SECRETARIA, 'Documento entregado', `${nombreCorto(p.alumno)} · ${doc.nombre}`, { ruta: 'admision' })
  return r
}
export function citar(d: Datos, codigo: string, fecha: string, hora: string, quien: string): Datos {
  const p = post(d, codigo)
  if (!['recibida', 'citada', 'espera'].includes(p.etapa)) falla('La postulación ya pasó esta etapa')
  if (p.docs.some((x) => x.estado === 'entregado')) falla('Revisa primero los documentos entregados')
  if (fecha <= d.hoy) falla('Elige una fecha desde mañana')
  const tipo = puedeEvaluarse(p.grado, p.alumno.nacimiento, p.anio) ? 'ubicacion' : 'reunion'
  const que = tipo === 'ubicacion' ? 'Prueba de ubicación' : 'Reunión informativa con la familia'
  const r = cambiarPost(d, codigo, { etapa: 'citada', cita: { tipo, fecha, hora } }, quien, `${que}: ${fechaMedia(fecha)}, ${hora}`)
  return avisar(r, p.apoderado.dni, que, `${nombreCorto(p.alumno)}: ${fechaMedia(fecha)}, ${hora}.`, { ruta: 'seguimiento', canal: 'correo' })
}
export function admitir(d: Datos, codigo: string, quien: string): Datos {
  const p = post(d, codigo)
  if (!['recibida', 'citada', 'espera'].includes(p.etapa)) falla('La postulación ya pasó esta etapa')
  if (p.docs.some((x) => x.estado === 'entregado')) falla('Hay documentos por revisar')
  if (p.etapa === 'citada' && p.cita!.fecha > d.hoy) falla(`La cita es el ${fechaMedia(p.cita!.fecha)}`)
  if (!hayVacante(d, p)) falla('No quedan vacantes en ese grado y sede. Puedes pasarla a lista de espera.')
  const publica = d.config.gestion === 'publica'
  const nueva = !d.claves[p.apoderado.dni] && !perfilesDe(d, p.apoderado.dni).length
  const clave = d.claves[p.apoderado.dni] ?? `AMN-${String(1000 + (d.corr.adm * 37 + d.postulaciones.length * 91) % 9000)}`
  let r = cambiarPost(d, codigo, { etapa: publica ? 'pagada' : 'admitida' }, quien, publica ? 'Admitido. Vacante separada' : 'Admitido. Vacante separada; falta el pago')
  r = { ...r, apoderados: { ...r.apoderados, [p.apoderado.dni]: apoderadoPor(r, p.apoderado.dni) ?? p.apoderado }, claves: nueva ? { ...r.claves, [p.apoderado.dni]: clave } : r.claves }
  return avisar(r, p.apoderado.dni, `${p.alumno.nombres} fue ${p.alumno.sexo === 'F' ? 'admitida' : 'admitido'}`,
    `${nueva ? `Ya tienes una cuenta. Usuario: ${p.apoderado.dni}. Contraseña temporal: ${clave}. ` : ''}${matriculaAbierta(d, p.anio).motivo || (publica ? 'Secretaría completará la matrícula, que es gratuita.' : 'Entra a la app y paga la matrícula para completar el proceso.')}`, { ruta: 'seguimiento', canal: 'correo' })
}
export function cerrarPost(d: Datos, codigo: string, etapa: 'espera' | 'no-admitida' | 'desistida', motivo: string, quien: string): Datos {
  const p = post(d, codigo)
  if (['matriculada', 'pagada'].includes(p.etapa)) falla('La postulación ya está pagada o matriculada')
  if (etapa === 'no-admitida' && !puedeEvaluarse(p.grado, p.alumno.nacimiento, p.anio) && /prueba|nivel/i.test(motivo)) falla('En inicial y 1.° de primaria no se puede rechazar por una evaluación')
  const r = cambiarPost(d, codigo, { etapa, motivo }, quien, `${etapa === 'espera' ? 'Pasó a lista de espera' : etapa === 'desistida' ? 'La familia desistió' : 'No admitido'}: ${motivo}`)
  return avisar(r, p.apoderado.dni, etapa === 'espera' ? 'Estás en lista de espera' : 'Tu postulación se cerró', `${nombreCorto(p.alumno)} · ${motivo}`, { ruta: 'seguimiento', canal: 'correo' })
}
export function pagarAdmision(d: Datos, codigo: string, medio: string, enCaja = false): [Datos, string[]] {
  const p = post(d, codigo)
  if (p.etapa !== 'admitida') falla('Esta postulación no tiene un pago pendiente')
  const m = matriculaAbierta(d, p.anio)
  if (!m.abierta) falla(m.motivo)
  const t = tarifa(d, GRADO[p.grado].nivel, p.anio)
  const boletas = [0, 1].map((k) => `B001-${String(d.corr.bol + k).padStart(6, '0')}`)
  const caja = enCaja || medio === 'Efectivo' ? cajaPara(d, medio, [t.ingreso, t.matricula]) : undefined
  const quienPaga = nombreCorto(p.alumno)
  let r = [['Cuota de ingreso', t.ingreso], [`Matrícula ${p.anio}`, t.matricula]].reduce((x, [detalle, monto], k) =>
    anotarCobro(x, { quien: quienPaga, alumno: p.alumno.dni, cuota: k ? 'mat' : 'ing', detalle: String(detalle), medio, comprobante: boletas[k], monto: Number(monto), caja: caja?.id }), { ...d, corr: { ...d.corr, bol: d.corr.bol + 2 } } as Datos)
  r = cambiarPost(r, codigo,
    { etapa: 'pagada', pago: { medio, fecha: d.hoy, boletas, total: t.ingreso + t.matricula } }, enCaja ? 'Caja' : 'Familia', `Pagó cuota de ingreso y matrícula con ${medio}`)
  r = avisar(r, SECRETARIA, 'Matrícula por registrar', `${nombreCorto(p.alumno)} · ${GRADO[p.grado].nombre} ya pagó`, { ruta: 'admision' })
  return [r, boletas]
}
export function matricular(d: Datos, codigo: string, seccion: string, primerDia: string, quien: string): Datos {
  const p = post(d, codigo)
  if (p.etapa !== 'pagada') falla('Falta el pago de la matrícula')
  const abre = matriculaAbierta(d, p.anio)
  if (!abre.abierta) falla(abre.motivo)
  const s = (p.anio > d.anio ? secciones2028(d).find((x) => x.id === seccion) : seccionPor(d, seccion)) ?? falla('Elige una sección')
  if (s.grado !== p.grado || s.sede !== p.sede) falla('La sección no corresponde al grado o la sede')
  if (p.anio === d.anio && vacantesSeccion(d, s) <= 0) falla(`${s.nombre} ya está completa`)
  const matCod = cod('MAT', p.anio, d.corr.mat)
  const traslado = p.anio === d.anio && !!p.procedencia && primerDia > INICIO_CLASES[d.anio]
  const pendientes = p.docs.filter((x) => x.estado === 'falta' || x.estado === 'observado').map((x) => x.nombre)
  const al: Alumno = {
    id: p.alumno.dni, nombres: p.alumno.nombres, apellidos: p.alumno.apellidos, sexo: p.alumno.sexo, nacimiento: p.alumno.nacimiento, apoderado: p.apoderado.dni,
    seccion, ingreso: primerDia, estado: 'matriculado', nee: p.nee || undefined, docsPendientes: pendientes.length ? pendientes : undefined,
    matricula: { codigo: matCod, fecha: d.hoy, tipo: traslado ? 'traslado' : 'ingresante', procedencia: p.procedencia },
    siagie: { estado: 'pendiente', limite: sumarDias(d.hoy, 3) },
  }
  const pagos = { ...d.pagos }
  if (p.pago) {
    const { ingreso } = tarifa(d, GRADO[p.grado].nivel, p.anio)
    pagos[`${al.id}|ing`] = { fecha: p.pago.fecha, medio: p.pago.medio, boleta: p.pago.boletas[0], monto: ingreso }
    pagos[`${al.id}|mat`] = { fecha: p.pago.fecha, medio: p.pago.medio, boleta: p.pago.boletas[1], monto: p.pago.total - ingreso }
  }
  let r = cambiarPost(d, codigo, { etapa: 'matriculada', seccion }, quien, `Matrícula ${matCod} registrada en ${s.nombre}`)
  r = { ...r, alumnos: [...r.alumnos, al], pagos, corr: { ...r.corr, mat: r.corr.mat + 1 } }
  r = avisar(r, p.apoderado.dni, `Matrícula completa: ${al.nombres}`, `Código ${matCod}. ${dondeEstudia(r, al)}, desde el ${fechaMedia(primerDia)}. Ya puedes ver su horario, asistencia y pagos.`, { ruta: 'inicio', alumno: al.id })
  if (p.anio === d.anio) r = avisar(r, s.tutor, `Nuevo alumno en ${s.nombre}`, `${nombreCorto(al)} empieza el ${fechaMedia(primerDia)}.${p.nee ? ' Requiere apoyos educativos.' : ''}`, { ruta: 'alumnos' })
  return r
}
export const enSiagie = (d: Datos, id: string): Datos => cambiarAlumno(d, id, { siagie: { estado: 'registrado' } })
export function cambiarAlumno(d: Datos, id: string, c: Partial<Alumno>): Datos {
  return { ...d, cambios: { ...d.cambios, [id]: { ...d.cambios[id], ...c } } }
}
export function regularizarDoc(d: Datos, id: string, doc: string): Datos {
  const a = alumnoPor(d, id)!
  const quedan = (a.docsPendientes ?? []).filter((x) => x !== doc)
  return cambiarAlumno(d, id, { docsPendientes: quedan.length ? quedan : undefined })
}
export function ratificar(d: Datos, dni: string, decision: Record<string, boolean>, contacto: Partial<Apoderado>): [Datos, string] {
  for (const id of Object.keys(decision)) if (decision[id] && cuotas(d, alumnoPor(d, id)!).some((c) => c.estado === 'vencido')) falla(`${alumnoPor(d, id)!.nombres} tiene pensiones vencidas. Regulariza el pago para reservar 2028.`)
  const codigo = cod('RAT', 2028, d.corr.rat)
  const rat = { ...d.ratificaciones }
  for (const id of Object.keys(decision)) rat[id] = { continua: decision[id], fecha: d.hoy, codigo }
  return [{ ...d, corr: { ...d.corr, rat: d.corr.rat + 1 }, ratificaciones: rat, apoderados: { ...d.apoderados, [dni]: { ...apoderadoPor(d, dni)!, ...contacto } } }, codigo]
}

// ---------- Asistencia ----------
export function tomarAsistencia(d: Datos, seccion: string, marcas: Record<string, Marca>, dni: string): [Datos, number] {
  const alumnos = lista(d, seccion).filter((a) => a.ingreso <= d.hoy)
  if (alumnos.some((a) => !marcas[a.id])) falla('Falta marcar a algunos alumnos')
  const asistencia = { ...d.asistencia }
  let r: Datos = { ...d, tomas: { ...d.tomas, [`${d.hoy}|${seccion}`]: { por: dni, hora: horaActual() } } }
  let avisos = 0
  for (const a of alumnos) {
    const antes = d.asistencia[`${d.hoy}|${a.id}`] ?? marcaDe(d, a, d.hoy)
    const m = marcas[a.id]
    asistencia[`${d.hoy}|${a.id}`] = m
    if (m.e !== antes?.e && (m.e === 'falta' || m.e === 'tardanza')) {
      avisos++
      r = avisar(r, a.apoderado, m.e === 'falta' ? `${a.nombres} no asistió hoy` : `${a.nombres} llegó tarde`, m.e === 'falta' ? 'Si hay un motivo, justifica la falta desde la app.' : `Ingresó a las ${m.h}.`, { ruta: 'asistencia', alumno: a.id })
    }
  }
  return [{ ...r, asistencia }, avisos]
}
/** Días hábiles que tiene la familia para justificar una falta o tardanza. */
export const PLAZO_JUSTIFICAR = 5
export const fechasDe = (j: Justificacion) => j.fechas ?? [j.fecha]
/** Justifica una o varias fechas; si son futuras, es un aviso de ausencia. */
export function justificar(d: Datos, alumno: string, fechas: string | string[], motivo: string, archivo?: string): Datos {
  const a = alumnoPor(d, alumno)!
  const f = (Array.isArray(fechas) ? [...fechas] : [fechas]).sort()
  if (!f.length) falla('Elige al menos un día')
  if (motivo.trim().length < 5) falla('Cuéntanos brevemente el motivo')
  const tarde = f.find((x) => x < d.hoy && sumarHabiles(x, PLAZO_JUSTIFICAR) < d.hoy)
  if (tarde) falla(`El plazo para justificar el ${fechaMedia(tarde)} ya venció. Conversa con tutoría.`)
  if (f.some((x) => !esLectivo(x))) falla('Elige días de clase')
  if (d.justificaciones.some((j) => j.alumno === alumno && j.estado === 'enviada' && fechasDe(j).some((x) => f.includes(x)))) falla('Ya enviaste una justificación para ese día')
  if (f.length >= 3 && !archivo) falla('Para tres días o más, adjunta un documento')
  const j: Justificacion = { id: nuevoId('ju'), alumno, fecha: f[0], ...(f.length > 1 ? { fechas: f } : {}), motivo: motivo.trim(), archivo, estado: 'enviada', enviada: d.hoy }
  const que = f[0] > d.hoy ? 'ausencia' : marcaDe(d, a, f[0])?.e === 'tardanza' ? 'tardanza' : 'falta'
  return avisar({ ...d, justificaciones: [j, ...d.justificaciones] }, seccionPor(d, a.seccion)!.tutor, 'Justificación por revisar', `${nombreCorto(a)} · ${que} del ${fechaMedia(f[0])}${f.length > 1 ? ` y ${f.length - 1} más` : ''}`, { ruta: 'asistencia' })
}
export function resolverJustificacion(d: Datos, id: string, aceptar: boolean): Datos {
  const j = d.justificaciones.find((x) => x.id === id)!
  const a = alumnoPor(d, j.alumno)!
  const asistencia = { ...d.asistencia }
  if (aceptar) for (const f of fechasDe(j)) { const m = marcaDe(d, a, f); asistencia[`${f}|${a.id}`] = m?.e === 'tardanza' ? { ...m, j: true } : { e: 'justificada' } }
  const que = fechasDe(j)[0] > d.hoy ? 'Ausencia' : marcaDe(d, a, j.fecha)?.e === 'tardanza' ? 'Tardanza' : 'Falta'
  const r: Datos = { ...d, asistencia, justificaciones: d.justificaciones.map((x) => (x.id === id ? { ...x, estado: aceptar ? 'aceptada' : 'rechazada' } : x)) }
  return avisar(r, a.apoderado, aceptar ? `${que} justificada` : 'Justificación no aceptada', `${a.nombres} · ${fechaMedia(j.fecha)}${fechasDe(j).length > 1 ? ` y ${fechasDe(j).length - 1} más` : ''}`, { ruta: 'asistencia', alumno: a.id })
}

// ---------- Notas ----------
export function notaValida(d: Datos, s: Parameters<typeof escalaDe>[1], area: string, a: Alumno, n: Pick<NotaReg, 'v'>) {
  if (n.v === NE) return
  const literal = area !== CONDUCTA.nombre && escalaDe(d, s) === 'literal'
  if (literal ? !['AD', 'A', 'B', 'C'].includes(String(n.v)) : typeof n.v !== 'number' || !Number.isInteger(n.v) || n.v < 0 || n.v > 20) falla(`La nota de ${nombreCorto(a)} no es válida`)
}
/** Una nota baja necesita recomendación (o descripción, si es conducta) y un alumno no evaluado, un motivo. */
export const faltaTexto = (n: NotaReg) => (esBaja(n.v) && (n.rec ?? '').trim().length < 10) || (n.v === NE && !(n.rec ?? '').trim())
/** Guarda las notas de una competencia. Al publicar exige recomendación si está por debajo del mínimo. */
export function guardarNotas(d: Datos, seccion: string, per: number, area: string, comp: number, notas: Record<string, NotaReg>, publicar: boolean): Datos {
  const s = seccionPor(d, seccion)!
  if (cierreDe(d, per, seccion)) falla(`El ${nombrePeriodo(d, per)} de ${s.nombre} está cerrado. Pide una rectificación.`)
  if (registroDe(d, per, s, area).estado === 'entregado') falla('Ya entregaste este registro. Dirección te lo puede devolver.')
  if (d.hoy < periodos(d)[per].desde) falla('Ese periodo aún no empieza')
  let r: Datos = { ...d, notas: { ...d.notas } }
  for (const [id, n] of Object.entries(notas)) {
    const a = alumnoPor(d, id)!
    notaValida(d, s, area, a, n)
    if (publicar && faltaTexto(n)) falla(n.v === NE ? `Indica por qué ${nombreCorto(a)} no fue ${a.sexo === 'F' ? 'evaluada' : 'evaluado'}` : area === CONDUCTA.nombre ? `Falta describir la conducta de ${nombreCorto(a)} (nota por debajo del mínimo)` : `Falta la recomendación para ${nombreCorto(a)} (nota por debajo del mínimo)`)
    r.notas[`${id}|${per}|${area}|${comp}`] = { v: n.v, rec: n.rec?.trim() || undefined, pub: publicar }
    if (publicar) r = avisar(r, a.apoderado, `Nueva nota de ${a.nombres}`, `${area}: ${n.v === NE ? 'no evaluado' : n.v}`, { ruta: 'notas', alumno: id })
  }
  return r
}

// ---------- Horarios ----------
/** Empieza a preparar un cambio a partir del horario que rige. */
export const prepararHorario = (d: Datos, sede: string): Datos => {
  const v = versionHorario(d, sede, '2099-01-01')
  return { ...d, borradores: { ...d.borradores, [sede]: { docentes: { ...v?.docentes }, libre: structuredClone(v?.libre ?? LIBRE_BASE), noDisponible: {}, reglas: { ...REGLAS_BASE, ...(v?.limites ?? d.curso?.limites[sede]), conservar: true }, fijas: [] } } }
}
export const editarBorrador = (d: Datos, sede: string, x: Partial<BorradorHorario>): Datos => ({ ...d, borradores: { ...d.borradores, [sede]: { ...d.borradores[sede], ...x } } })
export const descartarHorario = (d: Datos, sede: string): Datos => { const borradores = { ...d.borradores }; delete borradores[sede]; return { ...d, borradores } }
/** Próximos lunes con clases, desde los que puede empezar a regir un horario. */
export function lunesDisponibles(hoy: string, anio: Anio = 2027): string[] {
  const r: string[] = []
  for (let f = sumarDias(hoy, 1); f <= sumarDias(FIN_CLASES[anio], -7) && r.length < 3; f = sumarDias(f, 1)) if (diaSemana(f) === 1 && [0, 1, 2, 3, 4].some((n) => esLectivo(sumarDias(f, n)))) r.push(f)
  return r
}
export function publicarHorario(d: Datos, sede: string, desde: string, dni: string): [Datos, { secciones: number; docentes: number }] {
  const b = d.borradores[sede] ?? falla('No hay un horario en preparación')
  if (!b.celdas) falla('Primero genera el horario')
  if (!lunesDisponibles(d.hoy, d.anio).includes(desde)) falla('Elige desde qué lunes empieza')
  const p = problemaDe(d, sede, b)
  const v = validar(p, b.celdas!)
  v.problemas.push(...revisarCuadro(p))
  if (v.problemas.length) falla(`No se puede publicar: ${v.problemas[0]}`)
  const antes = problemaDe(d, sede)
  const cambio = conHorario(p.secciones).filter((s) => p.actual![s.id] !== b.celdas![s.id] || AREAS[GRADO[s.grado].nivel].some((x) => p.docente(s, x.nombre) !== antes.docente(s, x.nombre)))
  if (!cambio.length) falla('El horario es igual al actual')
  const e = empleado(dni)!
  const version: VersionHorario = { id: nuevoId('h'), sede, desde, publicado: d.hoy, por: nombreCorto(e), celdas: b.celdas!, docentes: b.docentes, libre: b.libre, limites: { losa: b.reglas.losa, maxHoras: b.reglas.maxHoras }, cambios: v.cambios }
  // Reemplaza a otro cambio publicado que aún no empezaba
  let r: Datos = descartarHorario({ ...d, horarios: [...d.horarios.filter((x) => x.sede !== sede || x.desde <= d.hoy), version] }, sede)
  for (const s of cambio) r = avisar(r, `sec:${s.id}`, `Nuevo horario desde el ${fechaMedia(desde)}`, `${s.nombre}: revisa los cambios en Horario.`, { ruta: 'horario' })
  const docentes = new Set(cambio.flatMap((s) => [...AREAS[GRADO[s.grado].nivel].map((x) => x.nombre), 'Tutoría'].flatMap((x) => [p.docente(s, x), antes.docente(s, x)])))
  for (const x of docentes) if (CUENTAS_DOCENTE.includes(x)) r = avisar(r, x, `Tu horario cambia desde el ${fechaMedia(desde)}`, 'Revísalo en Mi horario.', { ruta: 'horario' })
  return [r, { secciones: cambio.length, docentes: docentes.size }]
}

// ---------- Tareas ----------
export function crearTarea(d: Datos, t: Omit<Tarea, 'id' | 'creada'>): Datos {
  if (t.titulo.trim().length < 4) falla('Escribe un título para la tarea')
  if (t.detalle.trim().length < 10) falla('Escribe las indicaciones')
  if (t.vence <= d.hoy) falla('La entrega debe ser desde mañana')
  let r: Datos = { ...d, tareas: [{ ...t, id: nuevoId('n'), creada: d.hoy }, ...d.tareas] }
  for (const a of lista(d, t.seccion)) r = avisar(r, a.apoderado, `Tarea nueva para ${a.nombres}`, `${t.area}: ${t.titulo} · ${fechaMedia(t.vence)}`, { ruta: 'tareas', alumno: a.id })
  return r
}
export function entregarTarea(d: Datos, tarea: string, alumno: string, archivo: string, comentario: string): Datos {
  const t = d.tareas.find((x) => x.id === tarea)!
  if (!archivo && comentario.trim().length < 3) falla('Sube un archivo o escribe tu respuesta')
  const r = { ...d, entregas: { ...d.entregas, [`${tarea}|${alumno}`]: { fecha: d.hoy, archivo: archivo || undefined, comentario: comentario.trim() || undefined, tarde: t.vence < d.hoy || undefined } } }
  return avisar(r, t.docente, 'Tarea entregada', `${nombreCorto(alumnoPor(d, alumno)!)} · ${t.titulo}`, { ruta: 'tareas' })
}
export function calificarTarea(d: Datos, tarea: string, alumno: string, nota: number | string, retro: string): Datos {
  const t = d.tareas.find((x) => x.id === tarea)!
  const a = alumnoPor(d, alumno)!
  const e = entregaDe(d, t, a) ?? falla('El alumno aún no entrega')
  if (typeof nota === 'number' && (!Number.isInteger(nota) || nota < 0 || nota > 20)) falla('La nota va de 0 a 20')
  const r = { ...d, entregas: { ...d.entregas, [`${tarea}|${alumno}`]: { ...e, nota, retro: retro.trim() || undefined } } }
  return avisar(r, a.apoderado, `Tarea revisada: ${nota}`, `${a.nombres} · ${t.titulo}`, { ruta: 'tareas', alumno })
}

// ---------- Pagos ----------
/** Desde este monto, un concepto no se puede cobrar en efectivo (Ley 28194). */
export const TOPE_EFECTIVO = 2000
export const cajaAbierta = (d: Datos): Caja | undefined => d.cajas.find((c) => !c.cierra)
/** Efectivo que debería haber en la caja. */
export const efectivoEn = (d: Datos, c: Caja) => centavos(d.cobros.filter((x) => x.caja === c.id && x.medio === 'Efectivo').reduce((n, x) => n + x.monto, c.inicial))
/** Caja en la que entra o sale dinero. El efectivo exige que esté abierta hoy. */
function cajaPara(d: Datos, medio: string, montos: number[]): Caja {
  const c = cajaAbierta(d)
  if (!c) return falla('Primero abre la caja del día')
  if (c.fecha < d.hoy) return falla(`Primero cierra la caja del ${fechaMedia(c.fecha)}`)
  if (medio === 'Efectivo' && montos.some((m) => m >= TOPE_EFECTIVO)) return falla(`Desde ${soles(TOPE_EFECTIVO)} no se cobra en efectivo: usa tarjeta, Yape o depósito`)
  return c
}
export const anotarCobro = (d: Datos, c: Omit<Cobro, 'id' | 'fecha' | 'hora'>): Datos => ({ ...d, cobros: [{ ...c, id: nuevoId('cb'), fecha: d.hoy, hora: horaActual() }, ...d.cobros] })
export { cajaPara }

/** Se paga en orden de vencimiento: para adelantar un mes hay que incluir los anteriores. */
export function revisarPago(d: Datos, a: Alumno, ids: string[], sinDeposito = false): Cuota[] {
  if (!ids.length) falla('Elige qué pagar')
  const cs = cuotas(d, a)
  const elegidas = ids.map((id) => {
    const c = cs.find((x) => x.id === id) ?? falla('Esa cuota ya no existe')
    if (c.pago) falla(`${c.concepto} ya está pagada`)
    if (c.estado === 'cubierto') falla(`${c.concepto} está cubierta por la beca`)
    if (c.estado === 'acuerdo') falla(`${c.concepto} se paga dentro del acuerdo`)
    return c
  })
  const antes = porPagar(cs).slice(0, ids.length).find((c) => !ids.includes(c.id))
  if (antes) falla(`Primero paga ${antes.concepto.toLowerCase()}`)
  if (!sinDeposito && depositosDe(d, a.id).some((x) => x.estado === 'por confirmar' && x.cuotas.some((c) => ids.includes(c)))) falla('Hay un depósito por confirmar para esa cuota')
  return elegidas
}
/** `al`: día en que se depositó, para no cobrar interés por lo que tarda la confirmación. */
export interface OpcionesPago { caja?: boolean; ruc?: string; razon?: string; op?: string; al?: string; deposito?: boolean }
export function pagarCuotas(d: Datos, alumno: string, ids: string[], medio: string, o: OpcionesPago = {}): [Datos, string[]] {
  const a = alumnoPor(d, alumno)!
  const cs = revisarPago(d, a, ids, o.deposito)
  const factura = o.ruc !== undefined
  if (factura) { const e = formato.ruc(o.ruc!); if (e) falla(e); if ((o.razon ?? '').trim().length < 3) falla('Escribe la razón social') }
  const caja = o.caja || medio === 'Efectivo' ? cajaPara(d, medio, cs.map(aPagar)) : undefined
  let r: Datos = { ...d, pagos: { ...d.pagos } }
  const comprobantes = cs.map((c, k) => {
    const boleta = factura ? `F001-${String(d.corr.fac + k).padStart(6, '0')}` : `B001-${String(d.corr.bol + k).padStart(6, '0')}`
    const interes = o.al ? interesAl(d, c, o.al) : c.interes
    r.pagos[`${alumno}|${c.id}`] = { fecha: d.hoy, medio, boleta, monto: c.monto, ...(interes ? { interes } : {}), ...(o.op ? { op: o.op } : {}), ...(factura ? { ruc: o.ruc, razon: o.razon!.trim() } : {}) }
    r = anotarCobro(r, { quien: nombreCorto(a), alumno, cuota: c.id, detalle: c.concepto, medio, comprobante: boleta, monto: centavos(c.monto + interes), caja: caja?.id })
    return boleta
  })
  r = { ...r, corr: { ...r.corr, [factura ? 'fac' : 'bol']: d.corr[factura ? 'fac' : 'bol'] + ids.length } }
  r = avisar(r, a.apoderado, 'Pago recibido', `${a.nombres} · ${factura ? 'factura' : 'boleta'} ${comprobantes.join(', ')}`, { ruta: 'pagos', alumno, canal: 'correo' })
  const quedan = cuotas(r, a)
  if (cs.some((c) => c.id.startsWith('ACU')) && !quedan.some((c) => c.id.startsWith('ACU') && !c.pago)) r = avisar(r, a.apoderado, 'Acuerdo cumplido', `Terminaste de pagar el acuerdo de ${a.nombres}.`, { ruta: 'pagos', alumno })
  if (ids.includes('m28')) r = avisar(r, SECRETARIA, 'Matrícula 2028 pagada', `${nombreCorto(a)} ya tiene su lugar`, { ruta: 'alumnos' })
  return [r, comprobantes]
}
/** Recuerda la deuda solo al apoderado, una vez al día. No escribe a quien espera una respuesta del colegio. */
export function recordar(d: Datos, casos: { a: Alumno; monto: number; cuotas: string[] }[], por = 'Secretaría'): Datos {
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios } }
  for (const c of casos) {
    if (r.recordatorios[c.a.id] === d.hoy || pausaCobro(d, c.a)) continue
    r.recordatorios[c.a.id] = d.hoy
    r = { ...r, gestiones: [{ id: nuevoId('ge'), alumno: c.a.id, tipo: 'recordatorio', fecha: d.hoy, texto: `Por la app: ${enumerar(c.cuotas)}, ${soles(c.monto)}`, por }, ...r.gestiones] }
    r = avisar(r, c.a.apoderado, 'Recordatorio de pago', `${c.a.nombres}: ${enumerar(c.cuotas)} por ${soles(c.monto)}. Si ya pagaste, ignora este mensaje. También puedes pedir un acuerdo de pago.`, { ruta: 'pagos', alumno: c.a.id })
  }
  return r
}
/** Avisa a las familias con cuenta propia que un pago vence en 3 días o que ya venció. */
function avisosDePago(antes: Datos, d: Datos): Datos {
  let r = d
  const mios = [...hijosDe(d, ROSA.dni), ...d.alumnos.map((x) => alumnoPor(d, x.id)).filter((x) => x?.estado === 'matriculado')] as Alumno[]
  for (const a of mios) {
    const cs = porPagar(cuotas(d, a))
    const ya = new Set(cuotas(antes, a).filter((c) => c.estado === 'vencido').map((c) => c.id))
    const nuevas = cs.filter((c) => c.estado === 'vencido' && !ya.has(c.id))
    const cerca = cs.find((c) => c.vence >= d.hoy && diasEntre(d.hoy, c.vence) <= 3 && diasEntre(antes.hoy, c.vence) > 3)
    if (nuevas.length) r = avisar(r, a.apoderado, nuevas.length > 1 ? 'Tienes pagos vencidos' : 'Venció un pago', `${a.nombres}: ${enumerar(nuevas.map((c) => c.concepto.toLowerCase()))}`, { ruta: 'pagos', alumno: a.id })
    else if (cerca) r = avisar(r, a.apoderado, 'Tu pago vence pronto', `${a.nombres}: ${cerca.concepto.toLowerCase()}, ${soles(cerca.monto)}, vence el ${fechaMedia(cerca.vence)}`, { ruta: 'pagos', alumno: a.id })
  }
  return r
}
/** Anula un comprobante. La cuota vuelve a quedar por pagar, salvo que la cubra una beca. */
export function emitirNota(d: Datos, a: Alumno, c: Cuota, motivo: string, por: string): Datos {
  const numero = `${c.pago!.boleta[0]}C01-${String(d.corr.nc).padStart(6, '0')}`
  const x: NotaCredito = { numero, boleta: c.pago!.boleta, alumno: a.id, concepto: c.concepto, monto: aPagar(c), motivo, fecha: d.hoy, por }
  const pagos = { ...d.pagos }
  delete pagos[`${a.id}|${c.id}`]
  return { ...d, pagos, anulados: { ...d.anulados, [`${a.id}|${c.id}`]: numero }, notasCredito: [x, ...d.notasCredito], corr: { ...d.corr, nc: d.corr.nc + 1 } }
}
/** Registra lo que el colegio debe devolver a una familia. */
export function crearDevolucion(d: Datos, a: Alumno, concepto: string, filas: [string, number][], limite: string): Datos {
  const monto = centavos(filas.reduce((n, [, x]) => n + x, 0))
  const x: Devolucion = { id: cod('DEV', d.anio, d.corr.dev), alumno: a.id, para: a.apoderado, concepto, filas, monto, fecha: d.hoy, limite, estado: monto > 0 ? 'por pagar' : 'sin saldo' }
  const r = { ...d, corr: { ...d.corr, dev: d.corr.dev + 1 }, devoluciones: [x, ...d.devoluciones] }
  return avisar(r, a.apoderado, concepto, monto > 0 ? `Te devolveremos ${soles(monto)} hasta el ${fechaMedia(limite)}.` : monto < 0 ? `Queda un saldo por pagar de ${soles(-monto)}. No impide el traslado.` : 'No queda saldo.', { ruta: 'pagos', alumno: a.id, canal: 'correo' })
}
/** Cierra las cuentas de quien se traslada: compensa la deuda y deja la devolución por pagar. */
export function salir(d: Datos, id: string, salida: Alumno['salida'] = 'traslado'): Datos {
  const a = alumnoPor(d, id)!
  const l = liquidacionDe(d, a)
  let r = cambiarAlumno(d, id, { estado: 'trasladado', baja: d.hoy, salida })
  if (d.config.gestion === 'publica' || !l.filas.length) return r
  if (l.neto >= 0 && l.debe.length) {
    const pagos = { ...r.pagos }
    l.debe.forEach((c, k) => { pagos[`${id}|${c.id}`] = { fecha: d.hoy, medio: 'Compensación', boleta: `B001-${String(d.corr.bol + k).padStart(6, '0')}`, monto: c.monto, ...(c.interes ? { interes: c.interes } : {}) } })
    r = { ...r, pagos, corr: { ...r.corr, bol: r.corr.bol + l.debe.length } }
  }
  for (const c of l.adelantadas) r = emitirNota(r, a, c, 'Traslado a otro colegio', 'Secretaría')
  return crearDevolucion(r, a, salida === 'traslado' ? 'Liquidación por traslado' : 'Liquidación por retiro', l.filas, sumarDias(d.hoy, 30))
}

// ---------- Comunicados ----------
export function publicarComunicado(d: Datos, dni: string, f: { para: Audiencia; tipo: Comunicado['tipo']; titulo: string; cuerpo: string; limite?: string }): [Datos, number] {
  if (f.titulo.trim().length < 4) falla('Escribe el asunto')
  if (f.cuerpo.trim().length < 10) falla('Escribe el mensaje')
  if (f.tipo === 'autorizacion' && (!f.limite || f.limite <= d.hoy)) falla('Indica hasta cuándo se recibe la autorización')
  const e = empleado(dni)!
  const c: Comunicado = { id: nuevoId('n'), de: dni, cargo: e.rol === 'direccion' ? 'Dirección' : e.rol === 'secretaria' ? 'Secretaría académica' : `${nombreCorto(e)}, ${e.cargo.toLowerCase()}`, fecha: d.hoy, hora: horaActual(), ...f, titulo: f.titulo.trim(), cuerpo: f.cuerpo.trim() }
  return [{ ...d, comunicados: [c, ...d.comunicados] }, f.para.tipo === 'docentes' ? 9 : destinatarios(d, c).length]
}
export const leer = (d: Datos, id: string, dni: string): Datos => (d.lecturas[`${id}|${dni}`] ? d : { ...d, lecturas: { ...d.lecturas, [`${id}|${dni}`]: d.hoy } })
export const responder = (d: Datos, id: string, alumno: string, r: 'si' | 'no'): Datos => ({ ...d, respuestas: { ...d.respuestas, [`${id}|${alumno}`]: r } })

// ---------- Trámites y reclamos ----------
export const TRAMITES = [
  { id: 'constancia-matricula', t: 'Constancia de matrícula', d: 'Lista en 1 día hábil', plazo: 1 },
  { id: 'constancia-estudios', t: 'Constancia de estudios', d: 'Lista en 2 días hábiles', plazo: 2 },
  { id: 'certificado', t: 'Certificado de estudios', d: 'Listo en 5 días hábiles', plazo: 5 },
  { id: 'cita', t: 'Cita con la tutora o tutor', d: 'Eliges fecha y hora', plazo: 1 },
  { id: 'traslado', t: 'Traslado a otro colegio', d: 'Inicia el proceso de salida', plazo: 2 },
] as const
export const nombreTramite = (id: string) => TRAMITES.find((x) => x.id === id)?.t ?? id

export function solicitarTramite(d: Datos, dni: string, alumno: string, tipo: string, motivo: string, cita?: Tramite['cita']): [Datos, string] {
  const def = TRAMITES.find((x) => x.id === tipo)!
  if (motivo.trim().length < 4) falla(tipo === 'traslado' ? 'Indica el colegio de destino' : 'Cuéntanos el motivo')
  const a = alumnoPor(d, alumno)!
  const codigo = cod('TR', d.anio, d.corr.tra)
  const x: Tramite = { codigo, tipo, alumno, solicita: dni, motivo: motivo.trim(), fecha: d.hoy, limite: sumarHabiles(d.hoy, def.plazo), estado: 'recibido', cita }
  const r = { ...d, corr: { ...d.corr, tra: d.corr.tra + 1 }, tramites: [x, ...d.tramites] }
  return [avisar(r, tipo === 'cita' ? seccionPor(d, a.seccion)!.tutor : SECRETARIA, `${def.t}`, `${nombreCorto(a)} · ${codigo}`, { ruta: 'tramites' }), codigo]
}
export function moverTramite(d: Datos, codigo: string, estado: Tramite['estado'], respuesta?: string): Datos {
  const t = d.tramites.find((x) => x.codigo === codigo)!
  const a = alumnoPor(d, t.alumno)!
  if (t.tipo === 'certificado' && estado === 'listo' && certificadoRetenido(d, a)) falla(`${a.nombres} tiene pensiones vencidas y el colegio avisó que retiene el certificado de los periodos no pagados. Se emite cuando pague o tenga un acuerdo al día.`)
  let r: Datos = { ...d, tramites: d.tramites.map((x) => (x.codigo === codigo ? { ...x, estado, respuesta: respuesta ?? x.respuesta } : x)) }
  if (t.tipo === 'traslado' && estado === 'listo') r = salir(r, t.alumno)
  const txt = { recibido: 'recibido', 'en proceso': 'en proceso', listo: t.tipo === 'cita' ? 'confirmada' : 'listo', entregado: 'entregado', rechazado: 'no atendido' }[estado]
  return estado === 'entregado' ? r : avisar(r, t.solicita, `${nombreTramite(t.tipo)}: ${txt}`, `${codigo}${respuesta ? ` · ${respuesta}` : ''}`, { ruta: 'tramites', alumno: t.alumno })
}
export function reclamar(d: Datos, f: Pick<Reclamo, 'tipo' | 'dni' | 'nombre' | 'alumno' | 'detalle' | 'pedido' | 'monto'>): [Datos, string] {
  if (f.detalle.trim().length < 10) falla('Describe qué pasó')
  if (f.pedido.trim().length < 4) falla('Indica qué pides')
  const codigo = cod('LR', d.anio, d.corr.rec)
  const x: Reclamo = { ...f, codigo, fecha: d.hoy, limite: sumarHabiles(d.hoy, 15), estado: 'pendiente' }
  return [avisar({ ...d, corr: { ...d.corr, rec: d.corr.rec + 1 }, reclamos: [x, ...d.reclamos] }, DIRECCION, `Nuevo ${f.tipo} en el Libro`, codigo, { ruta: 'cobranza' }), codigo]
}
export function responderReclamo(d: Datos, codigo: string, respuesta: string): Datos {
  if (respuesta.trim().length < 15) falla('Escribe una respuesta completa')
  const x = d.reclamos.find((r) => r.codigo === codigo)!
  return avisar({ ...d, reclamos: d.reclamos.map((r) => (r.codigo === codigo ? { ...r, estado: 'respondido', respuesta: respuesta.trim(), respondido: d.hoy } : r)) }, x.dni, `Respuesta a tu ${x.tipo}`, `${codigo}: ${respuesta.trim()}`, { ruta: 'tramites', canal: 'correo' })
}

// ---------- Tópico y personal ----------
export function registrarAtencion(d: Datos, f: Omit<Atencion, 'id' | 'fecha' | 'hora'>): Datos {
  if (!f.alumno) falla('Elige al alumno')
  if (f.accion.trim().length < 5) falla('Escribe qué se hizo')
  const a = alumnoPor(d, f.alumno)!
  const r = { ...d, atenciones: [{ ...f, id: nuevoId('at'), fecha: d.hoy, hora: horaActual() }, ...d.atenciones] }
  return f.familia ? avisar(r, a.apoderado, `${a.nombres} fue ${a.sexo === 'F' ? 'atendida' : 'atendido'} en tópico`, `${f.motivo}. ${f.accion}`, { ruta: 'ficha', alumno: a.id }) : r
}
export function resolverPermiso(d: Datos, id: string, estado: 'aprobado' | 'rechazado'): Datos {
  const p = d.permisos.find((x) => x.id === id)!
  return avisar({ ...d, permisos: d.permisos.map((x) => (x.id === id ? { ...x, estado } : x)) }, p.dni, `Permiso ${estado}`, `${p.tipo} · ${fechaMedia(p.fecha)}`, { ruta: 'personal' })
}
export function recargar(d: Datos, alumno: string, monto: number, medio: string): Datos {
  return { ...anotarCobro(d, { quien: nombreCorto(alumnoPor(d, alumno)!), alumno, detalle: 'Recarga del kiosko', medio, comprobante: '', monto }), saldos: { ...d.saldos, [alumno]: (d.saldos[alumno] ?? 0) + monto }, movimientos: [{ id: nuevoId('k'), alumno, detalle: `Recarga con ${medio}`, fecha: d.hoy, hora: horaActual(), monto }, ...d.movimientos] }
}
export function consumir(d: Datos, alumno: string, detalle: string, monto: number): Datos {
  const saldo = d.saldos[alumno] ?? 0
  if (saldo < monto) falla('Saldo insuficiente')
  const hoy = d.movimientos.filter((m) => m.alumno === alumno && m.fecha === d.hoy && m.monto < 0).reduce((n, m) => n - m.monto, 0)
  if (d.limites[alumno] && hoy + monto > 15) falla('Supera el límite diario de S/ 15.00 que puso la familia')
  return { ...d, saldos: { ...d.saldos, [alumno]: saldo - monto }, movimientos: [{ id: nuevoId('k'), alumno, detalle, fecha: d.hoy, hora: horaActual(), monto: -monto }, ...d.movimientos] }
}

// ---------- Paso del tiempo ----------
/** Adelanta la fecha de la prueba, nunca hacia atrás. */
export function irADia(d: Datos, fecha: string): Datos {
  if (fecha <= d.hoy) return d
  if (d.anio === 2027 && fecha >= INICIO_CLASES[2028]) falla('Antes hay que abrir el año 2028: entra como Patricia y ve a Apertura 2028')
  // Al saltar varios días, secretaría ya cerró la caja que quedó abierta
  const c = cajaAbierta(d)
  const cajas = c && diasEntre(c.fecha, fecha) > 4 ? d.cajas.map((x) => (x.id === c.id ? { ...x, cierra: '4:30 p. m.', esperado: efectivoEn(d, c), contado: efectivoEn(d, c) } : x)) : d.cajas
  return avisosDePago(d, { ...d, cajas, hoy: fecha })
}
/** Pasa al siguiente día hábil: en las semanas de gestión no hay clases, pero el colegio trabaja. */
export const pasarDia = (d: Datos): Datos => irADia(d, sumarHabiles(d.hoy, 1))
export { DIRECCION, SECRETARIA, cod, falla, nuevoId, relativa }
