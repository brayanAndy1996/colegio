// Acciones: reciben los datos, aplican la regla y devuelven los datos nuevos.
// Ninguna modifica lo recibido. Si algo no se puede hacer, lanzan un Error con el motivo.
import { diaSemana, esLectivo, fechaMedia, relativa, sumarDias, sumarHabiles, titulo } from './base.ts'
import { AREAS, CONDUCTA, CUENTAS_DOCENTE, GRADO, LIBRE_BASE, empleado } from './catalogo.ts'
import { REGLAS_BASE, conHorario, revisarCuadro, validar } from './horario.ts'
import {
  NE, alumnoPor, apoderadoPor, cierreDe, cuotas, destinatarios, dniOcupado, documentosPara, dondeEstudia, entregaDe, esBaja, escalaDe, hayVacante, lista, marcaDe, matriculaAbierta, nombrePeriodo, periodos, registroDe,
  nombreCorto, perfilesDe, problemaDe, puedeEvaluarse, revisarGrado, seccionPor, secciones2028, tarifa, vacantesSeccion, versionHorario,
} from './reglas.ts'
import type {
  Alumno, Apoderado, Atencion, Audiencia, BorradorHorario, Comunicado, Datos, EstadoDoc, Incidencia, Marca, NotaReg, Postulacion, Reclamo, Tarea, Tramite, VersionHorario,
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
export function pagarAdmision(d: Datos, codigo: string, medio: string): [Datos, string[]] {
  const p = post(d, codigo)
  if (p.etapa !== 'admitida') falla('Esta postulación no tiene un pago pendiente')
  const m = matriculaAbierta(d, p.anio)
  if (!m.abierta) falla(m.motivo)
  const t = tarifa(d, GRADO[p.grado].nivel, p.anio)
  const boletas = [0, 1].map((k) => `B001-${String(d.corr.bol + k).padStart(6, '0')}`)
  let r = cambiarPost({ ...d, corr: { ...d.corr, bol: d.corr.bol + 2 } }, codigo,
    { etapa: 'pagada', pago: { medio, fecha: d.hoy, boletas, total: t.ingreso + t.matricula } }, 'Familia', `Pagó cuota de ingreso y matrícula con ${medio}`)
  r = avisar(r, SECRETARIA, 'Matrícula por registrar', `${nombreCorto(p.alumno)} · ${GRADO[p.grado].nombre} ya pagó`, { ruta: 'admision' })
  return [r, boletas]
}
export function matricular(d: Datos, codigo: string, seccion: string, primerDia: string, quien: string): Datos {
  const p = post(d, codigo)
  if (p.etapa !== 'pagada') falla('Falta el pago de la matrícula')
  const abre = matriculaAbierta(d, p.anio)
  if (!abre.abierta) falla(abre.motivo)
  const s = (p.anio === 2028 ? secciones2028(d).find((x) => x.id === seccion) : seccionPor(d, seccion)) ?? falla('Elige una sección')
  if (s.grado !== p.grado || s.sede !== p.sede) falla('La sección no corresponde al grado o la sede')
  if (p.anio === 2027 && vacantesSeccion(d, s) <= 0) falla(`${s.nombre} ya está completa`)
  const matCod = cod('MAT', p.anio, d.corr.mat)
  const traslado = p.anio === 2027 && !!p.procedencia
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
  if (p.anio === 2027) r = avisar(r, s.tutor, `Nuevo alumno en ${s.nombre}`, `${nombreCorto(al)} empieza el ${fechaMedia(primerDia)}.${p.nee ? ' Requiere apoyos educativos.' : ''}`, { ruta: 'alumnos' })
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
export function justificar(d: Datos, alumno: string, fecha: string, motivo: string, archivo?: string): Datos {
  if (motivo.trim().length < 5) falla('Cuéntanos brevemente el motivo')
  const a = alumnoPor(d, alumno)!
  const r = { ...d, justificaciones: [{ id: nuevoId('ju'), alumno, fecha, motivo: motivo.trim(), archivo, estado: 'enviada' as const }, ...d.justificaciones] }
  return avisar(r, seccionPor(d, a.seccion)!.tutor, 'Justificación por revisar', `${nombreCorto(a)} · falta del ${fechaMedia(fecha)}`, { ruta: 'asistencia' })
}
export function resolverJustificacion(d: Datos, id: string, aceptar: boolean): Datos {
  const j = d.justificaciones.find((x) => x.id === id)!
  const a = alumnoPor(d, j.alumno)!
  const r: Datos = {
    ...d,
    justificaciones: d.justificaciones.map((x) => (x.id === id ? { ...x, estado: aceptar ? 'aceptada' : 'rechazada' } : x)),
    asistencia: aceptar ? { ...d.asistencia, [`${j.fecha}|${j.alumno}`]: { e: 'justificada' } } : d.asistencia,
  }
  return avisar(r, a.apoderado, aceptar ? 'Falta justificada' : 'Justificación no aceptada', `${a.nombres} · ${fechaMedia(j.fecha)}`, { ruta: 'asistencia', alumno: a.id })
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
  return { ...d, borradores: { ...d.borradores, [sede]: { docentes: { ...v?.docentes }, libre: structuredClone(v?.libre ?? LIBRE_BASE), noDisponible: {}, reglas: { ...REGLAS_BASE, conservar: true }, fijas: [] } } }
}
export const editarBorrador = (d: Datos, sede: string, x: Partial<BorradorHorario>): Datos => ({ ...d, borradores: { ...d.borradores, [sede]: { ...d.borradores[sede], ...x } } })
export const descartarHorario = (d: Datos, sede: string): Datos => { const borradores = { ...d.borradores }; delete borradores[sede]; return { ...d, borradores } }
/** Próximos lunes con clases, desde los que puede empezar a regir un horario. */
export function lunesDisponibles(hoy: string): string[] {
  const r: string[] = []
  for (let f = sumarDias(hoy, 1); f <= '2027-12-10' && r.length < 3; f = sumarDias(f, 1)) if (diaSemana(f) === 1 && [0, 1, 2, 3, 4].some((n) => esLectivo(sumarDias(f, n)))) r.push(f)
  return r
}
export function publicarHorario(d: Datos, sede: string, desde: string, dni: string): [Datos, { secciones: number; docentes: number }] {
  const b = d.borradores[sede] ?? falla('No hay un horario en preparación')
  if (!b.celdas) falla('Primero genera el horario')
  if (!lunesDisponibles(d.hoy).includes(desde)) falla('Elige desde qué lunes empieza')
  const p = problemaDe(d, sede, b)
  const v = validar(p, b.celdas!)
  v.problemas.push(...revisarCuadro(p))
  if (v.problemas.length) falla(`No se puede publicar: ${v.problemas[0]}`)
  const antes = problemaDe(d, sede)
  const cambio = conHorario(p.secciones).filter((s) => p.actual![s.id] !== b.celdas![s.id] || AREAS[GRADO[s.grado].nivel].some((x) => p.docente(s, x.nombre) !== antes.docente(s, x.nombre)))
  if (!cambio.length) falla('El horario es igual al actual')
  const e = empleado(dni)!
  const version: VersionHorario = { id: nuevoId('h'), sede, desde, publicado: d.hoy, por: nombreCorto(e), celdas: b.celdas!, docentes: b.docentes, libre: b.libre, cambios: v.cambios }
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
export function pagarCuotas(d: Datos, alumno: string, ids: string[], medio: string): [Datos, string[]] {
  const a = alumnoPor(d, alumno)!
  const cs = cuotas(d, a)
  const primera = cs.find((c) => !c.pago)
  if (primera && !ids.includes(primera.id)) falla(`Primero paga ${primera.concepto.toLowerCase()}`)
  const pagos = { ...d.pagos }
  const boletas = ids.map((id, k) => {
    const c = cs.find((x) => x.id === id)!
    if (c.pago) falla(`${c.concepto} ya está pagada`)
    const boleta = `B001-${String(d.corr.bol + k).padStart(6, '0')}`
    pagos[`${alumno}|${id}`] = { fecha: d.hoy, medio, boleta, monto: c.monto }
    return boleta
  })
  return [avisar({ ...d, pagos, corr: { ...d.corr, bol: d.corr.bol + ids.length } }, a.apoderado, 'Pago recibido', `${a.nombres} · boleta ${boletas.join(', ')}`, { ruta: 'pagos', alumno, canal: 'correo' }), boletas]
}
export function recordar(d: Datos, casos: { a: Alumno; monto: number; cuotas: string[] }[]): Datos {
  let r: Datos = { ...d, recordatorios: { ...d.recordatorios } }
  for (const c of casos) {
    if (r.recordatorios[c.a.id] === d.hoy) continue
    r.recordatorios[c.a.id] = d.hoy
    r = avisar(r, c.a.apoderado, 'Recordatorio de pago', `${c.a.nombres}: pensión de ${c.cuotas.join(' y ')} por S/ ${c.monto}. Si ya pagaste, ignora este mensaje.`, { ruta: 'pagos', alumno: c.a.id })
  }
  return r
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
  const codigo = cod('TR', 2027, d.corr.tra)
  const x: Tramite = { codigo, tipo, alumno, solicita: dni, motivo: motivo.trim(), fecha: d.hoy, limite: sumarHabiles(d.hoy, def.plazo), estado: 'recibido', cita }
  const r = { ...d, corr: { ...d.corr, tra: d.corr.tra + 1 }, tramites: [x, ...d.tramites] }
  return [avisar(r, tipo === 'cita' ? seccionPor(d, a.seccion)!.tutor : SECRETARIA, `${def.t}`, `${nombreCorto(a)} · ${codigo}`, { ruta: 'tramites' }), codigo]
}
export function moverTramite(d: Datos, codigo: string, estado: Tramite['estado'], respuesta?: string): Datos {
  const t = d.tramites.find((x) => x.codigo === codigo)!
  let r: Datos = { ...d, tramites: d.tramites.map((x) => (x.codigo === codigo ? { ...x, estado, respuesta: respuesta ?? x.respuesta } : x)) }
  if (t.tipo === 'traslado' && estado === 'listo') r = cambiarAlumno(r, t.alumno, { estado: 'trasladado' })
  const txt = { recibido: 'recibido', 'en proceso': 'en proceso', listo: t.tipo === 'cita' ? 'confirmada' : 'listo', entregado: 'entregado', rechazado: 'no atendido' }[estado]
  return estado === 'entregado' ? r : avisar(r, t.solicita, `${nombreTramite(t.tipo)}: ${txt}`, `${codigo}${respuesta ? ` · ${respuesta}` : ''}`, { ruta: 'tramites', alumno: t.alumno })
}
export function reclamar(d: Datos, f: Pick<Reclamo, 'tipo' | 'dni' | 'nombre' | 'alumno' | 'detalle' | 'pedido' | 'monto'>): [Datos, string] {
  if (f.detalle.trim().length < 10) falla('Describe qué pasó')
  if (f.pedido.trim().length < 4) falla('Indica qué pides')
  const codigo = cod('LR', 2027, d.corr.rec)
  const x: Reclamo = { ...f, codigo, fecha: d.hoy, limite: sumarHabiles(d.hoy, 15), estado: 'pendiente' }
  return [avisar({ ...d, corr: { ...d.corr, rec: d.corr.rec + 1 }, reclamos: [x, ...d.reclamos] }, DIRECCION, `Nuevo ${f.tipo} en el Libro`, codigo, { ruta: 'cobranza' }), codigo]
}
export function responderReclamo(d: Datos, codigo: string, respuesta: string): Datos {
  if (respuesta.trim().length < 15) falla('Escribe una respuesta completa')
  const x = d.reclamos.find((r) => r.codigo === codigo)!
  return avisar({ ...d, reclamos: d.reclamos.map((r) => (r.codigo === codigo ? { ...r, estado: 'respondido', respuesta: respuesta.trim(), respondido: d.hoy } : r)) }, x.dni, `Respuesta a tu ${x.tipo}`, `${codigo}: ${respuesta.trim()}`, { ruta: 'tramites', canal: 'correo' })
}

// ---------- Convivencia, tópico y personal ----------
export function registrarIncidencia(d: Datos, f: Omit<Incidencia, 'id' | 'fecha' | 'estado' | 'seguimiento'>): Datos {
  if (!f.alumnos.length) falla('Elige al menos un alumno')
  if (f.descripcion.trim().length < 15) falla('Describe los hechos con más detalle')
  let r: Datos = { ...d, incidencias: [{ ...f, id: nuevoId('i'), fecha: d.hoy, estado: 'abierta', seguimiento: [] }, ...d.incidencias] }
  if (f.familia) for (const id of f.alumnos) { const a = alumnoPor(d, id)!; r = avisar(r, a.apoderado, `Citación de tutoría`, `Hubo una situación con ${a.nombres}. La tutoría se comunicará contigo.`, { alumno: id }) }
  return avisar(r, DIRECCION, f.tipo === 'violencia' ? 'Caso de violencia por reportar en el SíseVe' : 'Nueva incidencia', seccionPor(d, f.seccion)?.nombre ?? '', { ruta: 'convivencia' })
}
export function seguirIncidencia(d: Datos, id: string, quien: string, texto: string, estado: Incidencia['estado']): Datos {
  const i = d.incidencias.find((x) => x.id === id)!
  if (texto.trim().length < 5) falla('Escribe qué se hizo')
  if (estado === 'cerrada' && i.tipo === 'violencia' && !i.siseve) falla('Antes de cerrar, registra el reporte en el SíseVe')
  return { ...d, incidencias: d.incidencias.map((x) => (x.id === id ? { ...x, estado, seguimiento: [...x.seguimiento, { fecha: d.hoy, quien, texto: texto.trim() }] } : x)) }
}
export const reportarSiseve = (d: Datos, id: string, quien: string): Datos => ({ ...d, incidencias: d.incidencias.map((x) => (x.id === id ? { ...x, siseve: d.hoy, estado: 'en seguimiento', seguimiento: [...x.seguimiento, { fecha: d.hoy, quien, texto: 'Reportado en el SíseVe.' }] } : x)) })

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
  return { ...d, saldos: { ...d.saldos, [alumno]: (d.saldos[alumno] ?? 0) + monto }, movimientos: [{ id: nuevoId('k'), alumno, detalle: `Recarga con ${medio}`, fecha: d.hoy, hora: horaActual(), monto }, ...d.movimientos] }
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
export const irADia = (d: Datos, fecha: string): Datos => ({ ...d, hoy: fecha > d.hoy ? fecha : d.hoy })
/** Pasa al siguiente día hábil: en las semanas de gestión no hay clases, pero el colegio trabaja. */
export const pasarDia = (d: Datos): Datos => ({ ...d, hoy: sumarHabiles(d.hoy, 1) })
export { falla, nuevoId, relativa }
