// Reglas y consultas: todo lo que se calcula a partir de los datos guardados.
import {
  INICIO_CLASES, PERIODOS, azar, centavos, diaSemana, diasEntre, elegir, esLectivo, fechaCorta, fechaMedia, habilesHasta, iso, lectivosEntre, mesEscolar, minutos, nombreMes, partes, semilla, sinTildes, sumarDias, sumarHabiles, ultimoDia,
} from './base.ts'
import { NIVELES, AREAS, CONDUCTA, CUENTAS_DOCENTE, GRADO, GRADOS, LIBRE_BASE, areaPor, armarSecciones, docenteBase, empleado, medidaBase, plantelDe, registrarPersonal, secciones, siguienteGrado, type Area, type Empleado, type Medida } from './catalogo.ts'
import { HORAS_DIA, JORNADA_INICIAL, RECREO, REGLAS_BASE, TALLERES_INICIAL, bloquesDe, horarioBase, lugar, type Celdas, type Problema } from './horario.ts'
import { EJEMPLO, NUEVOS, ingresantes, MATEO, ROSA, SOFIA, VALENTINA, saludEjemplo } from './poblacion.ts'
import type {
  Alumno, Anio, Apoderado, Aviso, Beca, BorradorHorario, Cierre, Contagio, Cuota, Datos, DocPost, Escala, GradoId, Licencia, Marca, Nivel, NotaReg, PagoHecho, Postulacion, Registro, Rol, Salud, Seccion, Situacion, TipoLicencia, Tono, VersionHorario, Visita,
} from './tipos.ts'

const cache = new WeakMap<object, Map<string, unknown>>()

// ---------- Horario vigente ----------
/** Versión del horario de una sede que rige en una fecha; null si sigue el del inicio del año. */
export const versionHorario = (d: Datos, sede: string, fecha = d.hoy): VersionHorario | null =>
  d.horarios.filter((v) => v.sede === sede && v.desde <= fecha).sort((x, y) => x.desde.localeCompare(y.desde)).at(-1) ?? null
/** Cambio de horario ya publicado que todavía no empieza. */
export const proximoHorario = (d: Datos, sede: string) => d.horarios.find((v) => v.sede === sede && v.desde > d.hoy) ?? null
export const celdasVigentes = (d: Datos, sede: string, fecha = d.hoy): Celdas => versionHorario(d, sede, fecha)?.celdas ?? celdasIniciales(d, sede)
/** DNI del docente de un área en una sección. */
export const docenteId = (d: Datos, s: Seccion, area: string, fecha = d.hoy): string => {
  const dni = (d.horarios.length && versionHorario(d, s.sede, fecha)?.docentes[`${s.id}|${area}`]) || docenteInicial(d, s, area)
  return suplenciaDe(d, dni, fecha)?.dni ?? dni
}
/** Secciones en las que un docente dicta clases o es tutor. Primero, su tutoría. */
export const seccionesDocente = (d: Datos, dni: string): Seccion[] => memo(d, `sd${dni}`, () =>
  todasSecciones(d).filter((s) => s.tutor === dni || AREAS[GRADO[s.grado].nivel].some((x) => docenteId(d, s, x.nombre) === dni)).sort((x, y) => Number(y.tutor === dni) - Number(x.tutor === dni)))

// ---------- Quién falta y quién lo cubre ----------
/** Suplente con contrato que tiene a su cargo todo el trabajo de un docente con licencia larga. */
export const suplenciaDe = (d: Datos, titular: string, fecha = d.hoy) => (d.suplencias.length ? d.suplencias.find((x) => x.titular === titular && x.desde <= fecha && fecha <= x.hasta) : undefined)
/** Hechos que no esperan un permiso: la persona falta aunque el trámite siga abierto. */
export const URGENTES: TipoLicencia[] = ['medico', 'duelo', 'grave', 'maternidad', 'paternidad']
/** Días hábiles que tarda la UGEL en emitir la resolución. */
export const PLAZO_UGEL = 5
/** La UGEL responde sola en su plazo; el hecho urgente vale desde el primer día. */
export const licenciaAlDia = (d: Datos, l: Licencia): Licencia => (l.estado === 'ugel' && l.remitida && habilesHasta(l.remitida, d.hoy) >= PLAZO_UGEL ? { ...l, estado: 'aprobada', resolucion: `RD-${d.anio}-${String(1200 + (semilla(`rd${l.id}`) % 800)).padStart(4, '0')}` } : l)
export const falta = (l: Licencia) => l.estado === 'aprobada' || (URGENTES.includes(l.tipo) && ['pedida', 'observada', 'ugel'].includes(l.estado))
/** De vez en cuando, un docente sin cuenta avisa en la mañana que está enfermo. */
const avisoDelDia = (d: Datos, f: string): Licencia | null => {
  if (f <= '2027-05-18' || !esLectivo(f) || azar(`avd${f}`) > 0.3) return null
  const l = [...new Set(todasSecciones(d).filter((s) => s.sede === 'central' && GRADO[s.grado].nivel !== 'inicial').flatMap((s) => AREAS[GRADO[s.grado].nivel].map((x) => docenteId(d, s, x.nombre, f))))].filter((x) => !CUENTAS_DOCENTE.includes(x))
  const dni = l[semilla(`avq${f}`) % Math.max(1, l.length)]
  return dni && !d.licencias.some((y) => y.dni === dni) ? { id: `av${f}`, dni, tipo: 'medico', desde: f, hasta: f, motivo: 'Avisó temprano que está enfermo', pedida: f, estado: 'aprobada', doc: 'certificado-medico.pdf', sustentada: f } : null
}
/** Todas las licencias y permisos, con lo que ya respondió la UGEL. */
export const licencias = (d: Datos) => memo(d, 'lics', () => { const x = avisoDelDia(d, d.hoy); return [...(x ? [x] : []), ...d.licencias.map((l) => licenciaAlDia(d, l))] })
export interface Ausencia { dni: string; horas?: [number, number]; licencia?: Licencia; visita?: Visita }
/** Bloques de clase que caen entre dos horas. */
const bloquesEntre = (a: string, b: string): [number, number] => { const l = HORAS_DIA.map((h, i) => ({ i, a: minutos(h[0]), b: minutos(h[1]) })).filter((h) => h.a < minutos(b) && h.b > minutos(a)); return [l[0]?.i ?? 0, l.at(-1)?.i ?? 6] }
/** Quiénes no estarán en el colegio en una fecha: por licencia, permiso o visita de estudio. */
export const ausenciasEl = (d: Datos, fecha: string): Ausencia[] => memo(d, `aus${fecha}`, () => !esLectivo(fecha) ? [] : [
  ...licencias(d).filter((l) => l.desde <= fecha && fecha <= l.hasta && falta(l)).map((l) => ({ dni: l.dni, horas: l.horas, licencia: l })),
  ...d.visitas.filter((v) => ['aprobada', 'en curso', 'realizada'].includes(v.estado) && v.fecha <= fecha && fecha <= v.vuelve).flatMap((v) => [v.responsable, ...v.acompanan].map((dni) => ({ dni, horas: v.vuelve > v.fecha ? undefined : bloquesEntre(v.sale, v.regresa), visita: v }))),
])
/** No está para tomar asistencia a primera hora, y nadie de la prueba lleva su cuenta. */
export const ausenteTemprano = (d: Datos, dni: string, fecha = d.hoy) => ausenciasEl(d, fecha).some((x) => x.dni === dni && (!x.horas || x.horas[0] === 0))
/** Clave de una clase para su reemplazo. En inicial, la jornada completa es una sola. */
export const claveClase = (d: Datos, c: Pick<Clase, 'seccion' | 'hora'>, fecha: string) => `${fecha}|${c.seccion}|${GRADO[seccionPor(d, c.seccion)!.grado].nivel === 'inicial' ? 0 : c.hora}`
/** Pone en la clase a quien reemplaza, o avisa que nadie la cubre. */
function conReemplazo(d: Datos, c: Clase, fecha: string): Clase {
  if (c.color === 'gris') return c
  const l = ausenciasEl(d, fecha)
  if (!l.length) return c
  const enHoras = (h?: [number, number]) => !h || GRADO[seccionPor(d, c.seccion)!.grado].nivel === 'inicial' || (c.hora <= h[1] && c.hora + c.largo - 1 >= h[0])
  const v = l.find((x) => x.visita?.secciones.includes(c.seccion) && enHoras(x.horas))
  if (v) return { ...c, visita: v.visita!.destino, dni: v.visita!.responsable, docente: nombreDe(v.visita!.responsable) }
  if (!l.some((x) => x.dni === c.dni && enHoras(x.horas))) return c
  const k = claveClase(d, c, fecha)
  const r = d.coberturas[k]
  const base = { ...c, titular: c.docente, dniTitular: c.dni, actividad: d.actividades[k] }
  return r ? { ...base, dni: r.dni, docente: nombreDe(r.dni), cubre: r.modo } : { ...base, dni: '', docente: 'Reemplazo por confirmar', cubre: 'falta' }
}

export interface Clase { inicio: string; fin: string; area: string; corto: string; docente: string; dni: string; aula: string; color: Tono; seccion: string; dia: number; hora: number; largo: number; titular?: string; dniTitular?: string; cubre?: 'dicta' | 'acompaña' | 'falta'; actividad?: string; visita?: string }
const nombreDe = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
/** Clases de una sección, de lunes (0) a viernes (4), con el recreo incluido. */
export function clasesDe(s: Seccion, celdas: Celdas, docente: (s: Seccion, area: string) => string, dia: number): Clase[] {
  const nivel = GRADO[s.grado].nivel
  if (nivel === 'inicial') {
    const [un, ta] = [AREAS.inicial[dia % 5], TALLERES_INICIAL[dia]]
    return JORNADA_INICIAL.map((x, hora) => ({
      inicio: x.inicio, fin: x.fin, area: x.t === 'Unidad didáctica' ? un.nombre : x.t === 'Taller' ? `Taller: ${ta.toLowerCase()}` : x.t, corto: x.t === 'Unidad didáctica' ? un.corto : x.t === 'Taller' ? ta.split(' ')[0] : x.t === 'Hora del cuento' ? 'Cuento' : x.t === 'Juego al aire libre' ? 'Patio' : x.t.split(' ')[0],
      docente: x.c === 'gris' ? '' : nombreDe(s.tutor), dni: s.tutor, aula: x.t === 'Juego al aire libre' ? 'Patio' : s.aula, color: x.c, seccion: s.id, dia, hora, largo: 1,
    }))
  }
  const r = bloquesDe(celdas[s.id] ?? '', nivel).filter((b) => b.dia === dia).map((b): Clase => {
    const ar = AREAS[nivel].find((x) => x.nombre === b.area) ?? areaPor(nivel, 'Tu')!
    const dni = docente(s, b.area)
    return { inicio: HORAS_DIA[b.hora][0], fin: HORAS_DIA[b.hora + b.largo - 1][1], area: b.area, corto: ar.corto, docente: nombreDe(dni), dni, aula: b.area === 'Educación Física' ? 'Losa deportiva' : s.aula, color: ar.color, seccion: s.id, dia, hora: b.hora, largo: b.largo }
  })
  const k = r.findIndex((b) => b.hora >= RECREO.tras)
  return [...r.slice(0, k), { inicio: RECREO.inicio, fin: RECREO.fin, area: 'Recreo', corto: '', docente: '', dni: '', aula: '', color: 'gris', seccion: s.id, dia, hora: -1, largo: 0 }, ...r.slice(k)]
}
/** Clases de una sección en una fecha. Los fines de semana no hay. */
export const horarioDe = (d: Datos, s: Seccion, fecha: string): Clase[] => memo(d, `hor${s.id}${fecha}`, () => {
  const n = diaSemana(fecha)
  return n < 1 || n > 5 ? [] : clasesDe(s, celdasVigentes(d, s.sede, fecha), (x, area) => docenteId(d, x, area, fecha), n - 1).map((c) => conReemplazo(d, c, fecha))
})
/** Clases de un docente en una fecha, en orden. */
export const clasesDocente = (d: Datos, dni: string, fecha: string): Clase[] =>
  todasSecciones(d).flatMap((s) => horarioDe(d, s, fecha).filter((c) => c.dni === dni && c.color !== 'gris')).sort((x, y) => x.hora - y.hora)
/** Problema que resuelve el generador para una sede, con lo que dirección va decidiendo en el borrador. */
export function problemaDe(d: Datos, sede: string, b?: BorradorHorario): Problema {
  const v = versionHorario(d, sede, '2099-01-01')
  const docentes = { ...v?.docentes, ...b?.docentes }
  return {
    secciones: todasSecciones(d).filter((s) => s.sede === sede), docente: (s, area) => docentes[`${s.id}|${area}`] ?? docenteInicial(d, s, area),
    libre: b?.libre ?? v?.libre ?? LIBRE_BASE, noDisponible: b?.noDisponible ?? {}, reglas: b?.reglas ?? { ...REGLAS_BASE, ...(v?.limites ?? d.curso?.limites[sede]) }, fijas: b?.fijas ?? [], actual: v?.celdas ?? celdasIniciales(d, sede),
  }
}
export { lugar }

// ---------- Personas ----------
/** Recuerda un cálculo mientras los datos no cambien. */
export function memo<T>(d: Datos, clave: string, f: () => T): T {
  let m = cache.get(d)
  if (!m) cache.set(d, (m = new Map()))
  if (!m.has(clave)) m.set(clave, f())
  return m.get(clave) as T
}

/** Con qué horario y docentes empezó el año en curso. */
const celdasIniciales = (d: Datos, sede: string): Celdas => (d.curso ? d.curso.celdas[sede] ?? {} : horarioBase(sede))
const docenteInicial = (d: Datos, s: Seccion, area: string) => (d.curso ? d.curso.docentes[`${s.id}|${area}`] ?? s.tutor : docenteBase(s, area))
export const plantel = (d: Datos, sede: string): Empleado[] => (d.curso ? (todasSecciones(d), (d.curso.equipo[sede] ?? []).map((x) => empleado(x)!).filter(Boolean)) : plantelDe(sede))
/** Secciones del año en curso. */
export const todasSecciones = (d: Datos): Seccion[] => memo(d, 'sec', () => {
  for (const x of d.suplencias) registrarPersonal({ ...x, rol: 'docente', cargo: `Suplente de ${nombreDe(x.titular)}` })
  // Mientras dura la suplencia, la tutoría también la lleva el suplente
  const con = (l: Seccion[]) => (d.suplencias.length ? l.map((s) => { const x = suplenciaDe(d, s.tutor); return x ? { ...s, tutor: x.dni } : s }) : l)
  if (!d.curso) return con(secciones(d.config))
  for (const x of d.plan.contratados) registrarPersonal({ ...x, rol: 'docente', cargo: x.area === 'Inicial' ? 'Docente de inicial' : x.area === 'Aula' ? 'Docente de aula, primaria' : `Docente de ${x.area}`, area: ['Inicial', 'Aula'].includes(x.area) ? undefined : x.area })
  return con(d.curso.secciones.filter((s) => d.config.sedes.some((x) => x.id === s.sede) && d.config.niveles[GRADO[s.grado].nivel]))
})
/** Niveles y sedes que se pueden mostrar: en 2028, solo los que se abrieron. */
export const nivelesAbiertos = (d: Datos): Nivel[] => NIVELES.filter((n) => !d.curso || d.curso.secciones.some((s) => GRADO[s.grado].nivel === n))
export const sedesAbiertas = (d: Datos) => new Set((d.curso?.secciones ?? []).map((s) => s.sede))
/** Medida de un grado en 2028: la del plan o, si no cambió, la de este año. */
export const medida2028 = (d: Datos, sede: string, g: GradoId): Medida => d.plan.secciones[`${sede}|${g}`] ?? medidaBase(sede, g)
/** Secciones previstas para 2028, sin docentes asignados. */
export const secciones2028 = (d: Datos): Seccion[] => memo(d, 'sec28', () => d.curso ? [] : d.config.sedes.flatMap((s) => armarSecciones(s.id, (g) => medida2028(d, s.id, g))).filter((s) => d.config.niveles[GRADO[s.grado].nivel]))
export const seccionPor = (d: Datos, id: string): Seccion | undefined => memo(d, 'secmap', () => new Map([...secciones2028(d), ...todasSecciones(d)].map((s) => [s.id, s]))).get(id)

/** Alumnos con matrícula registrada, del año en curso y del siguiente. */
const registrados = (d: Datos) => memo(d, 'reg', () => {
  const ok = new Set([...todasSecciones(d), ...secciones2028(d)].map((s) => s.id))
  const c = d.curso
  // En 2028 cada uno está donde lo puso la nómina; quien egresó o se fue queda en el archivo de 2027
  const base = c
    ? [...[...EJEMPLO.alumnos, ...d.alumnos].flatMap((a, n): Alumno[] => {
        const seccion = c.nomina[a.id]
        if (!seccion) return a.ingreso > c.abierto ? [a] : []
        const nuevo = a.ingreso >= '2028'
        return [{ ...a, seccion, ingreso: nuevo ? a.ingreso : INICIO_CLASES[2028], matricula: nuevo ? a.matricula : { codigo: `MAT-2028-${String(n + 1).padStart(4, '0')}`, fecha: iso(2028, 1, 10 + (n % 20)), tipo: 'continuador' } }]
      }), ...ingresantes(c.ingresan)]
    : [...EJEMPLO.alumnos, ...d.alumnos]
  return base.map((a) => (d.cambios[a.id] ? { ...a, ...d.cambios[a.id] } : a)).filter((a) => ok.has(a.seccion))
})
export const alumnosDelAnio = (d: Datos) => memo(d, 'alAnio', () => registrados(d).filter((a) => a.estado === 'matriculado' && a.ingreso < `${d.anio + 1}-01-01`))
/** Todos los que se matricularon este año, también quienes ya se fueron. */
export const matriculadosDelAnio = (d: Datos) => memo(d, 'alTodos', () => registrados(d).filter((a) => a.ingreso < `${d.anio + 1}-01-01`))
/** Ya matriculados para el año siguiente. */
export const alumnosDelProximo = (d: Datos) => memo(d, 'alProx', () => registrados(d).filter((a) => a.ingreso >= `${d.anio + 1}-01-01`))
export const alumnoActual = (d: Datos, id: string): Alumno | undefined => memo(d, 'alid', () => new Map(registrados(d).map((a) => [a.id, a]))).get(id)
/** Un alumno de este año o, si ya salió, como quedó en el archivo. */
export const alumnoPor = (d: Datos, id: string): Alumno | undefined => alumnoActual(d, id) ?? (d.previo && alumnoActual(d.previo, id))
export const lista = (d: Datos, seccion: string) => memo(d, `lista${seccion}`, () =>
  alumnosDelAnio(d).filter((a) => a.seccion === seccion).sort((x, y) => `${x.apellidos} ${x.nombres}`.localeCompare(`${y.apellidos} ${y.nombres}`, 'es')))
export const apoderadoPor = (d: Datos, dni: string): Apoderado | undefined => d.apoderados[dni] ?? EJEMPLO.apoderados[dni] ?? NUEVOS.apoderados[dni]
export const hijosDe = (d: Datos, dni: string) => registrados(d).filter((a) => a.apoderado === dni && a.estado === 'matriculado')
export const gradoDe = (d: Datos, a: Alumno) => GRADO[seccionPor(d, a.seccion)!.grado]
export const nombreCorto = (a: { nombres: string; apellidos: string }) => `${a.nombres} ${a.apellidos.split(' ')[0]}`
export const nombreLista = (a: { nombres: string; apellidos: string }) => `${a.apellidos}, ${a.nombres}`
export const iniciales = (a: { nombres: string; apellidos: string }) => `${a.nombres[0] ?? ''}${a.apellidos[0] ?? ''}`.toUpperCase()
export const dondeEstudia = (d: Datos, a: Alumno) => {
  const s = seccionPor(d, a.seccion)!
  return GRADO[s.grado].nivel === 'inicial' ? s.nombre : `${GRADO[s.grado].nombre} ${s.letra}`
}
export const saludDe = (d: Datos, a: Alumno): Salud => d.salud[a.id] ?? (a.ejemplo ? saludEjemplo(a) : { sangre: '', alergias: '', condiciones: '', seguro: '', emergencia: '' })

export function buscarAlumnos(alumnos: Alumno[], q: string) {
  const p = sinTildes(q).split(/\s+/).filter(Boolean)
  return p.length ? alumnos.filter((a) => { const t = sinTildes(`${a.nombres} ${a.apellidos} ${a.id}`); return p.every((x) => t.includes(x)) }) : alumnos
}

// ---------- Ingreso al sistema ----------
export const CLAVE_PRUEBA = 'colegio2027'
export function perfilesDe(d: Datos, dni: string): Rol[] {
  const r: Rol[] = []
  const emp = empleado(dni)
  if (emp) r.push(emp.rol)
  if (hijosDe(d, dni).length || (d.previo && hijosDe(d.previo, dni).length) || d.devoluciones.some((x) => x.para === dni) || d.postulaciones.some((p) => p.apoderado.dni === dni && d.claves[dni])) r.push('apoderado')
  const al = alumnoActual(d, dni)
  if (al && al.estado === 'matriculado' && GRADO[seccionPor(d, al.seccion)!.grado].nivel === 'secundaria') r.push('alumno')
  return r
}
export function ingresar(d: Datos, dni: string, clave: string): { error?: string; roles?: Rol[] } {
  if (!/^\d{8}$/.test(dni)) return { error: 'El DNI tiene 8 dígitos' }
  const roles = perfilesDe(d, dni)
  if (!roles.length) return { error: alumnoPor(d, dni) ? 'Los alumnos tienen cuenta propia desde 1.° de secundaria. Entra con la cuenta de la familia.' : 'No encontramos una cuenta con ese DNI' }
  if (clave !== (d.claves[dni] ?? CLAVE_PRUEBA)) return { error: 'La contraseña no es correcta' }
  return { roles }
}

// ---------- Admisión ----------
/** Edad cumplida al 31 de marzo del año escolar. */
export function edadAl31Marzo(nacimiento: string, anio: number) {
  const n = partes(nacimiento)
  return anio - n.a - (n.m > 3 ? 1 : 0)
}
/** Desde qué grado se puede tomar una prueba de ubicación: nunca en inicial ni en 1.° de primaria. */
export const puedeEvaluarse = (grado: GradoId, nacimiento: string, anio: number) => GRADO[grado].edad > 6 && edadAl31Marzo(nacimiento, anio) >= 7
/** Hasta los 6 años el grado lo decide la edad; después, el último grado aprobado. */
export function gradoSugerido(nacimiento: string, anio: number): GradoId | null {
  const e = edadAl31Marzo(nacimiento, anio)
  return GRADOS.find((x) => x.edad === e)?.id ?? null
}
export function revisarGrado(nacimiento: string, grado: GradoId, anio: number): { error?: string; aviso?: string } {
  const e = edadAl31Marzo(nacimiento, anio)
  const gr = GRADO[grado]
  if (e < 3) return { error: `Al 31 de marzo de ${anio} no ${anio > 2027 ? 'habrá' : 'había'} cumplido 3 años. Se ingresa desde los 3 años cumplidos.` }
  if (gr.edad <= 6 && e !== gr.edad) {
    const s = gradoSugerido(nacimiento, anio)
    if (!(grado === 'P1' && e === 7)) return { error: `Con ${e} años cumplidos al 31 de marzo de ${anio} le corresponde ${s ? GRADO[s].nombre : 'otro grado'}.` }
  }
  if (gr.edad > 6 && e < gr.edad - 1) return { error: `Con ${e} años no corresponde ${gr.nombre}. Revisa la fecha de nacimiento o el grado.` }
  if (gr.edad > 6 && e !== gr.edad) return { aviso: `La edad habitual de ${gr.nombre} es ${gr.edad} años y al 31 de marzo son ${e}. Se confirma con el certificado de estudios.` }
  return {}
}
export function documentosPara(grado: GradoId, parentesco: string, nee: boolean): DocPost[] {
  const r: [string, string][] = [['dni-alumno', 'DNI o partida de nacimiento del estudiante'], ['dni-apoderado', 'DNI del apoderado']]
  if (!['Madre', 'Padre'].includes(parentesco)) r.push(['representacion', 'Documento que acredita la representación'])
  if (GRADO[grado].edad > 6) r.push(['estudios', 'Certificado de estudios o constancia de logros'])
  if (nee) r.push(['nee', 'Certificado de discapacidad o informe psicopedagógico'])
  return r.map(([id, nombre]) => ({ id, nombre, estado: 'falta' }))
}
export function dniOcupado(d: Datos, dni: string): string {
  const a = alumnoActual(d, dni)
  if (a) return `${nombreCorto(a)} ya está ${a.sexo === 'F' ? 'matriculada' : 'matriculado'} con ese DNI`
  const p = d.postulaciones.find((x) => x.alumno.dni === dni && !['no-admitida', 'desistida', 'matriculada'].includes(x.etapa))
  return p ? `Ya hay una postulación en curso con ese DNI (${p.codigo})` : ''
}

const RESERVAN = ['admitida', 'pagada']
export const vacantesSeccion = (d: Datos, s: Seccion) => s.aforo - lista(d, s.id).length
/** Vacantes por grado y sede. Para 2028 descuenta a quienes pasan de grado y reserva 2 por aula para inclusión. */
export function vacantes(d: Datos, anio: Anio, sede: string, grado: GradoId) {
  const secs = (anio === d.anio ? todasSecciones(d) : secciones2028(d)).filter((s) => s.sede === sede && s.grado === grado)
  const aforo = secs.reduce((n, s) => n + s.aforo, 0)
  const posts = d.postulaciones.filter((p) => p.anio === anio && p.sede === sede && p.grado === grado && RESERVAN.includes(p.etapa))
  if (anio === d.anio) {
    const ocupadas = secs.reduce((n, s) => n + lista(d, s.id).length, 0)
    return { aforo, ocupadas, separadas: posts.length, inclusion: 0, libres: Math.max(0, aforo - ocupadas - posts.length) }
  }
  const pasan = pasanA(d, sede, grado).filter((a) => decision(d, a) !== 'no').length
  const nuevos = alumnosDelProximo(d).filter((a) => { const s = seccionPor(d, a.seccion)!; return s.sede === sede && s.grado === grado })
  const quedan = Math.max(0, aforo - pasan - nuevos.length - posts.length)
  const inclusion = Math.min(quedan, Math.max(0, secs.length * 2 - nuevos.filter((a) => a.nee).length - posts.filter((p) => p.nee).length))
  return { aforo, ocupadas: pasan + nuevos.length, separadas: posts.length, inclusion, libres: quedan - inclusion }
}
/** Alumnos de este año a quienes les toca ese grado en 2028: los del grado anterior y quienes repiten. */
export const pasanA = (d: Datos, sede: string, grado: GradoId): Alumno[] => memo(d, 'pasan', () => {
  const m = new Map<string, Alumno[]>()
  for (const a of alumnosDelAnio(d)) {
    const g = siguienteDe(d, a)
    if (!g) continue
    const k = `${seccionPor(d, a.seccion)!.sede}|${g.id}`
    if (!m.has(k)) m.set(k, [])
    m.get(k)!.push(a)
  }
  return m
}).get(`${sede}|${grado}`) ?? []
export type Decision = 'si' | 'no' | 'pendiente' | 'deuda'
/**
 * Qué respondió la familia sobre 2028. Las familias simuladas contestan de a pocos desde que se informan los costos
 * (en el colegio público, desde que se calculan las vacantes).
 */
export const decision = (d: Datos, a: Alumno): Decision => memo(d, `dec${a.id}`, () => {
  const r = d.ratificaciones[a.id]
  if (r) return r.continua ? 'si' : 'no'
  const publica = d.config.gestion === 'publica'
  const desde = publica ? FECHAS_2028.vacantesPublicas : d.plan.costosInformados
  if (!desde || d.hoy <= desde || !a.ejemplo || a.apoderado === ROSA.dni) return 'pendiente'
  const recordado = d.recordatorios['rat2028']
  const p = recordado && d.hoy > recordado ? 0.985 : Math.min(0.92, habilesHasta(desde, d.hoy) * 0.11)
  if (azar(`rt${a.id}`) >= p) return 'pendiente'
  if (azar(`rn${a.id}`) < 0.05) return 'no'
  return !publica && deuda(d, a) > 0 ? 'deuda' : 'si'
})
/** Fechas de 2028. El inicio de clases es provisional: la norma del año escolar 2028 aún no existe. */
export const FECHAS_2028 = { inicio: '2028-03-13', costos: '2027-11-17', vacantesPublicas: '2027-11-22', matriculaPublica: '2028-01-10' }
/** La matrícula 2028 abre 30 días después de entregar la información completa (Ley 32562, art. 14.1). */
export function matriculaAbierta(d: Datos, anio: number): { abierta: boolean; desde?: string; motivo: string } {
  if (anio === d.anio) return { abierta: true, motivo: '' }
  const desde = d.config.gestion === 'publica' ? FECHAS_2028.matriculaPublica : d.plan.informado ? [d.plan.matricula, sumarDias(d.plan.informado, 30)].sort()[1] : undefined
  if (!desde) return { abierta: false, motivo: 'La matrícula 2028 se abre 30 días después de que el colegio entregue la información del año.' }
  return { abierta: d.hoy >= desde, desde, motivo: d.hoy >= desde ? '' : `La matrícula 2028 abre el ${fechaMedia(desde)}${desde > '2028' ? ' de 2028' : ''}.` }
}
/** Último día para pagar la matrícula 2028: 45 días después de abrirla y siempre antes de que empiece el año. */
export const cierraMatricula = (d: Datos) => [sumarDias(matriculaAbierta(d, 2028).desde ?? FECHAS_2028.matriculaPublica, 45), '2028-03-07'].sort()[0]
/** Costos por nivel y año. Los de 2028 salen del plan. */
export const tarifa = (d: Datos, n: Nivel, anio: number) =>
  anio >= 2028 ? { pension: d.plan.costos.pension[n], matricula: d.plan.costos.matricula[n], ingreso: d.plan.costos.ingreso } : { pension: d.config.pension[n], matricula: d.config.pension[n], ingreso: d.config.cuotaIngreso }
/** Un postulante con necesidades de inclusión también puede usar las vacantes reservadas. */
export const hayVacante = (d: Datos, p: Pick<Postulacion, 'anio' | 'sede' | 'grado' | 'nee'>) => {
  const v = vacantes(d, p.anio, p.sede, p.grado)
  return v.libres + (p.nee ? v.inclusion : 0) > 0
}
export function costosAdmision(d: Datos, grado: GradoId, anio: number) {
  if (d.config.gestion === 'publica') return null
  const t = tarifa(d, GRADO[grado].nivel, anio)
  return { ...t, total: t.ingreso + t.matricula, anio, informados: anio === d.anio || !!d.plan.costosInformados }
}
export const ETAPA: Record<Postulacion['etapa'], { t: string; c: 'default' | 'accent' | 'success' | 'warning' | 'danger' }> = {
  recibida: { t: 'En revisión', c: 'accent' },
  citada: { t: 'Cita programada', c: 'accent' },
  espera: { t: 'Lista de espera', c: 'warning' },
  admitida: { t: 'Admitido', c: 'success' },
  pagada: { t: 'Lista para matricular', c: 'success' },
  matriculada: { t: 'Matriculado', c: 'success' },
  'no-admitida': { t: 'No admitido', c: 'danger' },
  desistida: { t: 'Desistió', c: 'default' },
}

// ---------- Asistencia ----------
const RIESGO = (id: string) => azar(`ri${id}`) < 0.06
const FIJAS: Record<string, Record<string, Marca>> = {
  [MATEO]: { '2027-04-13': { e: 'tardanza', h: '8:09' }, '2027-05-06': { e: 'tardanza', h: '8:12' } },
  [VALENTINA]: { '2027-04-20': { e: 'falta' }, '2027-05-04': { e: 'falta' }, '2027-05-11': { e: 'justificada' } },
  [SOFIA]: { '2027-05-12': { e: 'tardanza', h: '7:58' } },
}
/** Alumnos de ejemplo que dejaron de venir. */
export const AUSENTES: Record<string, string> = Object.fromEntries(([['norte-S2-A', 4, '2027-04-28'], ['central-P6-B', 9, '2027-05-11'], ['sur-S4-A', 6, '2027-05-12']] as const).flatMap(([s, k, f]) => { const a = EJEMPLO.alumnos.filter((x) => x.seccion === s)[k]; return a ? [[a.id, f]] : [] }))
function marcaEjemplo(a: Alumno, f: string): Marca {
  if (FIJAS[a.id]) return FIJAS[a.id][f] ?? { e: 'presente' }
  const x = azar(`${a.id}${f}`) / (RIESGO(a.id) ? 3.2 : 1)
  if (x < 0.028) return { e: 'falta' }
  if (x < 0.04) return { e: 'justificada' }
  if (x < 0.058) return { e: 'tardanza', h: `8:${String(3 + (semilla(`${f}${a.id}`) % 25)).padStart(2, '0')}` }
  return { e: 'presente' }
}
/** La asistencia de hoy espera a un docente de la prueba: la toma quien tiene la tutoría. */
export const asistenciaPendiente = (d: Datos, seccion: string) => esLectivo(d.hoy) && CUENTAS_DOCENTE.includes(seccionPor(d, seccion)?.tutor ?? '') && !d.tomas[`${d.hoy}|${seccion}`] && !ausenteTemprano(d, seccionPor(d, seccion)!.tutor)

/** Quien se fue a casa por una enfermedad contagiosa vuelve con su alta. A las familias sin cuenta se les da a los diez días. */
export const finAislamiento = (d: Datos, c: Contagio) => c.alta?.fecha ?? (alumnoPor(d, c.alumno)?.ejemplo && alumnoPor(d, c.alumno)?.apoderado !== ROSA.dni ? sumarDias(c.fecha, 10) : '')
export const aislado = (d: Datos, alumno: string, f: string) => d.contagios.some((c) => c.alumno === alumno && c.estado !== 'descartado' && f > c.fecha && (!finAislamiento(d, c) || f < finAislamiento(d, c)))
export function marcaDe(d: Datos, a: Alumno, f: string): Marca | null {
  if (f < a.ingreso || f > d.hoy || !esLectivo(f)) return null
  const g = d.asistencia[`${f}|${a.id}`]
  if (g) return g
  if (aislado(d, a.id, f)) return { e: 'justificada' }
  if (f === d.hoy && asistenciaPendiente(d, a.seccion)) return null
  if (d.anio === 2027 && AUSENTES[a.id] && f >= AUSENTES[a.id] && !(d.retornos[a.id] && f >= d.retornos[a.id])) return { e: 'falta' }
  return a.ejemplo ? marcaEjemplo(a, f) : { e: 'presente' }
}
export const asistio = (m: Marca | null) => m?.e === 'presente' || m?.e === 'tardanza'
export function resumenAsistencia(d: Datos, a: Alumno, desde: string, hasta: string) {
  const r = { presente: 0, tardanza: 0, falta: 0, justificada: 0, total: 0, pct: 0 }
  for (const f of lectivosEntre(desde, hasta)) {
    const m = marcaDe(d, a, f)
    if (m) { r[m.e]++; r.total++ }
  }
  r.pct = r.total ? Math.round(((r.presente + r.tardanza) / r.total) * 100) : 0
  return r
}
/** Días de clase seguidos sin faltar, contados hacia atrás. */
export function racha(d: Datos, a: Alumno) {
  let n = 0
  for (let f = d.hoy; f >= a.ingreso; f = sumarDias(f, -1)) {
    if (!esLectivo(f)) continue
    const m = marcaDe(d, a, f)
    if (m && !asistio(m)) break
    if (m) n++
  }
  return n
}
export function asistenciaGrupo(d: Datos, alumnos: Alumno[], f: string) {
  let [van, total, sin] = [0, 0, 0]
  for (const a of alumnos) {
    const m = marcaDe(d, a, f)
    if (!m) { if (a.ingreso <= f) sin++; continue }
    total++
    if (asistio(m)) van++
  }
  return { van, total, sin, pct: total ? Math.round((van / total) * 1000) / 10 : 0 }
}

// ---------- Notas ----------
export const periodos = (d: Datos) => PERIODOS[d.anio][d.config.periodo]
export function periodoActual(d: Datos) {
  const ps = periodos(d)
  const i = ps.findIndex((p) => d.hoy <= p.hasta)
  return i < 0 ? ps.length - 1 : i
}
/** Último periodo que ya terminó (0 si todavía no termina ninguno). */
export const ultimoPeriodo = (d: Datos) => Math.max(0, periodos(d).filter((p) => d.hoy > p.hasta).length - 1)
export const nombrePeriodo = (d: Datos, per: number) => `${periodos(d)[per].n} ${d.config.periodo}`

// ---------- Cierre de periodo ----------
/** Las libretas anteriores a esta fecha ya estaban entregadas cuando empieza la prueba. */
const INICIO_PRUEBA = '2027-05-17'
/**
 * Fechas del cierre. Se abre el lunes de la última semana; docentes y dirección tienen unos días hábiles después.
 * Si nadie cierra en la prueba, pasados 10 días hábiles el periodo se da por cerrado para que el año siga.
 */
export const fechasCierre = (d: Datos, per: number) => memo(d, `fc${per}`, () => {
  const { hasta } = periodos(d)[per]
  const { entrega, libretas } = d.config.cierre
  return { abre: sumarDias(hasta, 1 - diaSemana(hasta)), fin: hasta, entrega: sumarHabiles(hasta, entrega), libretas: sumarHabiles(hasta, libretas), olvido: sumarHabiles(hasta, libretas + 10) }
})
/** Periodo cuyo cierre está en marcha, si hay alguno. */
export function periodoEnCierre(d: Datos): number | null {
  const i = periodos(d).findIndex((_, per) => { const f = fechasCierre(d, per); return f.libretas >= INICIO_PRUEBA && d.hoy >= f.abre && d.hoy <= f.olvido })
  return i < 0 ? null : i
}
export function cierreDe(d: Datos, per: number, seccion: string): Cierre | null {
  const g = d.cierres[`${per}|${seccion}`]
  if (g) return g
  const f = fechasCierre(d, per)
  return f.libretas < INICIO_PRUEBA || d.hoy > f.olvido ? { fecha: f.libretas, por: 'Patricia Salazar' } : null
}
/** Último periodo cerrado de una sección, o -1. */
export const ultimoCerrado = (d: Datos, seccion: string) => periodos(d).reduce((r, _, per) => (cierreDe(d, per, seccion) ? per : r), -1)
export const areasCierre = (s: Seccion): Area[] => [...AREAS[GRADO[s.grado].nivel], CONDUCTA]
/** Cuenta de prueba a cargo de ese registro; null si lo lleva un docente simulado. */
export const cargoDe = (d: Datos, s: Seccion, area: string): string | null =>
  memo(d, 'cargos', () => new Map(todasSecciones(d).flatMap((x) => areasCierre(x).map((ar) => [`${x.id}|${ar.nombre}`, ar === CONDUCTA ? x.tutor : docenteId(d, x, ar.nombre)] as const)).filter(([, dni]) => CUENTAS_DOCENTE.includes(dni)))).get(`${s.id}|${area}`) ?? null
export const quienRegistra = (d: Datos, s: Seccion, area: string, fecha = d.hoy) => nombreCorto(empleado(area === CONDUCTA.nombre ? s.tutor : docenteId(d, s, area, fecha))!)

/** Registros que las cuentas de prueba ya entregaron al empezar el cierre. */
const YA_ENTREGADOS = new Set(['central-P5-A|Matemática', 'central-I5-A|Personal Social'])
export const registroDe = (d: Datos, per: number, s: Seccion, area: string): Registro => memo(d, `rg${per}|${s.id}|${area}`, () => {
  const k = `${per}|${s.id}|${area}`
  const g = d.registros[k]
  const f = fechasCierre(d, per)
  if (cierreDe(d, per, s.id)) return g?.estado === 'entregado' ? g : { estado: 'entregado', fecha: f.entrega, por: quienRegistra(d, s, area, f.entrega) }
  const demo = cargoDe(d, s, area)
  // Un docente simulado corrige lo observado al día siguiente
  if (g) return g.estado === 'observado' && !demo && d.hoy > g.fecha! ? { estado: 'entregado', fecha: sumarHabiles(g.fecha!, 1), por: quienRegistra(d, s, area) } : g
  if (d.hoy < f.abre) return { estado: 'abierto' }
  const listo = (fecha: string): Registro => (d.hoy >= fecha ? { estado: 'entregado', fecha, por: quienRegistra(d, s, area) } : { estado: 'abierto' })
  if (demo) return YA_ENTREGADOS.has(`${s.id}|${area}`) ? listo(f.abre) : { estado: 'abierto' }
  const x = azar(`rg${k}`)
  // Unos pocos se atrasan: entregan al día siguiente del recordatorio o cuatro días tarde
  const recordado = d.recordatorios[`reg|${k}`]
  if (x > 0.975) return listo(recordado ? sumarHabiles(recordado, 1) : sumarHabiles(f.entrega, 4))
  return listo(sumarHabiles(f.abre, Math.floor((x / 0.976) * (habilesHasta(f.abre, f.entrega) + 1))))
})

// ---------- Notas de ejemplo ----------
export const NOTA_MINIMA = 11
export const NE = 'NE'
const LETRAS = ['C', 'B', 'A', 'AD']
export const esBaja = (v: number | string) => (typeof v === 'number' ? v < NOTA_MINIMA : v === 'C')
export const claveNota = (a: string, per: number, area: string, comp: number) => `${a}|${per}|${area}|${comp}`
const RECOMENDACION: Record<string, string[]> = {
  'Matemática': ['Resolver en casa dos problemas al día y explicar en voz alta cada paso.', 'Repasar las tablas y las fracciones con objetos de la casa.'],
  'Comunicación': ['Leer 15 minutos al día y contar con sus palabras lo que entendió.', 'Escribir un párrafo cada tarde y revisar juntos las tildes y los puntos.'],
  'Inglés': ['Escuchar una canción en inglés y anotar cinco palabras nuevas por semana.', 'Practicar diálogos cortos de saludo y rutina con un familiar.'],
  Conducta: ['Interrumpió varias clases y usó el celular sin permiso. Se conversó con la familia y firmó un compromiso.', 'Llegó tarde después del recreo en varias ocasiones y discutió con sus compañeros. Tiene seguimiento de tutoría.'],
}
const recomendacion = (a: Alumno, area: string, comp: number) => elegir(RECOMENDACION[area] ?? [`Revisar el cuaderno de ${area} cada semana y completar las actividades pendientes.`, `Pedir apoyo al docente de ${area} en la hora de asesoría.`], `rc${a.id}${area}${comp}`)

/** Lo que a las cuentas de prueba les falta completar para entregar: posición en la lista por sección, área y competencia. */
const HUECOS: Record<string, { nota?: number[]; rec?: number[] }> = {
  'central-P4-A|Matemática|3': { nota: [4, 11, 19] },
  'central-P4-A|Matemática|2': { rec: [7] },
  'central-P4-A|Conducta|0': { nota: [6, 20] },
  'central-S2-B|Matemática|3': { nota: [2, 15] },
  'central-I5-A|Comunicación|2': { nota: [3, 9] },
}
const huecoDe = (d: Datos, a: Alumno, area: string, comp: number): 'nota' | 'rec' | null => {
  const h = HUECOS[`${a.seccion}|${area}|${comp}`]
  if (!h) return null
  const i = memo(d, `hu${a.seccion}`, () => new Map(lista(d, a.seccion).filter((x) => x.ejemplo && x.apoderado !== ROSA.dni).map((x, k) => [x.id, k]))).get(a.id) ?? -1
  return h.nota?.includes(i) ? 'nota' : h.rec?.includes(i) ? 'rec' : null
}
function notaEjemplo(d: Datos, a: Alumno, per: number, area: string, comp: number): NotaReg {
  const base = { [MATEO]: 15.6, [SOFIA]: 17.2, [VALENTINA]: 15.4 }[a.id] ?? 10.6 + azar(`ba${a.id}`) * 7
  const nivel = base + per * 0.45 + (azar(`aa${a.id}${area}`) - 0.5) * 3.6 + (azar(`nn${d.anio === 2027 ? '' : d.anio}${a.id}${per}${area}${comp}`) - 0.5) * 2.4 + ({ 'Inglés': -0.9, 'Arte y Cultura': 1.3, Conducta: a.apoderado !== ROSA.dni && azar(`cx${a.id}`) < 0.012 ? -5 : 2.4 }[area] ?? 0)
  const n = Math.max(7, Math.min(20, Math.round(nivel)))
  const v = gradoDe(d, a).escala === 'literal' && area !== CONDUCTA.nombre ? LETRAS[n < 10 ? 0 : n < 13 ? 1 : n < 18 ? 2 : 3] : n
  return { v, pub: true, rec: esBaja(v) ? recomendacion(a, area, comp) : undefined }
}
/** Exoneración de Religión o Educación Física. La parcial se sigue evaluando, sin esfuerzo físico. */
export const exoneracionDe = (d: Datos, a: Alumno, area: string, per: number) => { const p = periodos(d)[per]; return d.exoneraciones.find((x) => x.alumno === a.id && x.area === area && x.anio === d.anio && x.desde <= p.hasta && (!x.hasta || x.hasta >= p.hasta)) }
const exonerada = (d: Datos, a: Alumno, area: string, per: number) => { const x = d.exoneraciones.length ? exoneracionDe(d, a, area, per) : undefined; return !!x && x.tipo !== 'parcial' }
export function notaDe(d: Datos, a: Alumno, per: number, area: string, comp: number): NotaReg | null {
  if (periodos(d)[per]?.desde <= d.hoy && exonerada(d, a, area, per)) return { v: NE, pub: true, rec: 'Tiene exoneración de esta área.' }
  const g = d.notas[claveNota(a.id, per, area, comp)]
  if (g) return g
  const p = periodos(d)[per]
  if (!p || d.hoy < p.desde || a.ingreso > p.hasta) return null
  const s = seccionPor(d, a.seccion)!
  const demo = cargoDe(d, s, area)
  const cerrado = !!cierreDe(d, per, s.id)
  const entregado = cerrado || registroDe(d, per, s, area).estado !== 'abierto'
  if (!a.ejemplo) {
    // Un alumno nuevo: lo califican los docentes simulados; el de la cuenta de prueba lo registra quien prueba
    if (!entregado || (demo && !cerrado)) return null
    return lectivosEntre(a.ingreso > p.desde ? a.ingreso : p.desde, p.hasta).length >= 15 ? notaEjemplo(d, a, per, area, comp) : { v: NE, pub: true, rec: `Ingresó el ${fechaMedia(a.ingreso)}` }
  }
  if (entregado) return demo && !cerrado && huecoDe(d, a, area, comp) === 'nota' ? null : notaEjemplo(d, a, per, area, comp)
  if (d.hoy >= fechasCierre(d, per).abre) {
    if (!demo) return azar(`pc${per}${a.seccion}${area}${comp}`) < 0.7 ? notaEjemplo(d, a, per, area, comp) : null
    const h = huecoDe(d, a, area, comp)
    if (h === 'nota') return null
    if (h === 'rec') return { v: gradoDe(d, a).escala === 'literal' ? 'C' : 9, pub: false }
    return { ...notaEjemplo(d, a, per, area, comp), pub: comp < 2 && area !== CONDUCTA.nombre }
  }
  // Al empezar 2028 todavía no hay notas: las primeras salen después de tres semanas
  if (d.anio > 2027 && lectivosEntre(p.desde, d.hoy).length <= 15) return null
  return comp === 0 && azar(`pa${a.seccion}${area}`) < 0.4 && !demo && area !== 'Matemática' && area !== CONDUCTA.nombre ? notaEjemplo(d, a, per, area, comp) : null
}
/** Nota del área: promedio redondeado de sus competencias evaluadas; con letras, el nivel que más se repite. */
export const combinar = (vs: (number | string)[]): number | string | null => {
  const con = vs.filter((v) => v !== NE)
  if (!con.length) return vs.length ? NE : null
  if (typeof con[0] === 'number') return Math.round((con as number[]).reduce((x, y) => x + y, 0) / con.length)
  return LETRAS.map((l) => ({ l, n: con.filter((v) => v === l).length })).sort((x, y) => y.n - x.n || LETRAS.indexOf(x.l) - LETRAS.indexOf(y.l))[0].l
}
export const notaArea = (d: Datos, a: Alumno, per: number, ar: Area, soloPublicadas = true) =>
  combinar(ar.competencias.map((_, i) => notaDe(d, a, per, ar.nombre, i)).filter((n): n is NotaReg => !!n && (n.pub || !soloPublicadas)).map((n) => n.v))
export const areasDe = (d: Datos, a: Alumno) => AREAS[gradoDe(d, a).nivel]
export function promedio(d: Datos, a: Alumno, per: number): number | null {
  const ns = areasDe(d, a).map((x) => notaArea(d, a, per, x)).filter((n): n is number => typeof n === 'number')
  return ns.length ? Math.round((ns.reduce((x, y) => x + y, 0) / ns.length) * 10) / 10 : null
}
export function areasEnRiesgo(d: Datos, a: Alumno, per: number) {
  return areasDe(d, a).filter((x) => { const n = notaArea(d, a, per, x); return n !== null && esBaja(n) })
}
export const notaConducta = (d: Datos, a: Alumno, per: number) => { const n = notaDe(d, a, per, CONDUCTA.nombre, 0); return n?.pub ? n.v : null }
/** Comentario del tutor en la libreta. */
export function comentarioDe(d: Datos, a: Alumno, per: number): string {
  const g = d.comentarios[`${a.id}|${per}`]
  if (g !== undefined || !cierreDe(d, per, a.seccion)) return g ?? ''
  const mal = areasEnRiesgo(d, a, per).length
  return elegir(mal > 2
    ? ['Necesita apoyo diario en casa. Sugerimos una reunión para acordar un plan.', 'Con más constancia en las tareas puede mejorar. Quedamos atentos a coordinar con la familia.']
    : mal ? [`Participa en clase. Conviene reforzar ${areasEnRiesgo(d, a, per)[0].nombre} con práctica en casa.`]
      : ['Trabaja con orden y ayuda a sus compañeros. Sigue así.', 'Muestra interés y cumple con sus tareas. Buen periodo.', 'Participa con buenas ideas. Puede leer más por su cuenta.'], `co${a.id}${per}`)
}
/** Versión de la libreta: sube cada vez que se rectifica una nota después del cierre. */
export const versionLibreta = (d: Datos, a: Alumno, per: number) => 1 + d.rectificaciones.filter((x) => x.alumno === a.id && x.per === per && x.estado === 'aprobada').length
export const libretaRevisada = (d: Datos, a: Alumno, per: number) => {
  if (d.recibidas[`${per}|${a.id}`]) return true
  const c = cierreDe(d, per, a.seccion)
  return !!c && !!a.ejemplo && a.apoderado !== ROSA.dni && azar(`lr${per}${a.id}`) < Math.min(0.9, 0.22 * Math.max(0, habilesHasta(c.fecha, d.hoy)))
}

// ---------- Cierre del año ----------
/** Letra equivalente a una nota de 0 a 20. Criterio provisional del colegio: la norma 2027 aún no lo define. */
export const nivelDe = (v: number | string) => (typeof v === 'string' ? v : v < 11 ? 'C' : v < 14 ? 'B' : v < 18 ? 'A' : 'AD')
/** La nota anual de una competencia es la del último periodo en que se evaluó, no un promedio. */
export function notaAnual(d: Datos, a: Alumno, area: string, comp: number): number | string | null {
  for (let per = periodos(d).length - 1; per >= 0; per--) {
    const n = notaDe(d, a, per, area, comp)
    if (n?.pub && n.v !== NE) return n.v
  }
  return null
}
export const anualArea = (d: Datos, a: Alumno, ar: Area) => combinar(ar.competencias.map((_, i) => notaAnual(d, a, ar.nombre, i)).filter((v) => v !== null))
/** La conducta anual sí se promedia. Por debajo de 11 lleva a matrícula condicional. */
export function conductaAnual(d: Datos, a: Alumno): number | null {
  const vs = periodos(d).map((_, i) => notaConducta(d, a, i)).filter((v): v is number => typeof v === 'number')
  return vs.length ? Math.round(vs.reduce((x, y) => x + y, 0) / vs.length) : null
}
const FIN_DE_CICLO: GradoId[] = ['P2', 'P4', 'P6', 'S2', 'S5']
/** Niveles de las competencias de un área; null si no se evaluó en todo el año. */
export interface NivelesArea { nombre: string; niveles: (string | null)[] }
export interface Resultado { estado: Situacion; areas: string[]; recuperar: { area: string; comp: number }[]; cargo?: string }
/**
 * Condiciones de promoción, recuperación y permanencia (RVM 094-2020 y 048-2024).
 * `tras` indica que ya terminó la recuperación: entonces solo queda promovido o permanece.
 */
export function evaluarSituacion(grado: GradoId, areas: NivelesArea[], tras = false): Resultado {
  const promovido: Resultado = { estado: 'promovido', areas: [], recuperar: [] }
  if (GRADO[grado].nivel === 'inicial' || grado === 'P1') return promovido
  const sec = grado[0] === 'S'
  const fin = FIN_DE_CICLO.includes(grado)
  const minimo = sec ? 3 : 4
  const parte = (x: NivelesArea, f: (n: string) => boolean) => { const l = x.niveles.filter((n) => n !== null); return l.length ? l.filter(f).length / l.length : 0 }
  const enC = (n: string | null) => n === 'C'
  const alto = (n: string | null) => n === 'A' || n === 'AD'
  const cumple = (l: NivelesArea[]) => (fin ? l.filter((x) => parte(x, alto) >= 0.5).length >= minimo && !l.some((x) => x.niveles.some(enC)) : l.every((x) => parte(x, enC) <= 0.5))
  if (cumple(areas)) return promovido
  if (tras) {
    // En secundaria se puede pasar con un área en C, que se subsana hasta diciembre del año siguiente
    const cargo = sec ? areas.find((x) => parte(x, enC) === 1 && cumple(areas.filter((y) => y !== x))) : undefined
    return cargo ? { ...promovido, cargo: cargo.nombre } : { estado: 'permanece', areas: areas.filter((x) => x.niveles.some(enC)).map((x) => x.nombre), recuperar: [] }
  }
  const caidas = areas.filter((x) => (sec && fin ? parte(x, enC) >= 0.5 : parte(x, enC) > 0.5))
  if (caidas.length >= 4) return { estado: 'permanece', areas: caidas.map((x) => x.nombre), recuperar: [] }
  // Qué recuperar: lo que está en C y, en fin de ciclo, lo que falte para llegar al mínimo de áreas en A
  const sim = areas.map((x) => ({ ...x, niveles: [...x.niveles] }))
  const recuperar: Resultado['recuperar'] = []
  const subir = (x: NivelesArea, comp: number) => { x.niveles[comp] = 'A'; recuperar.push({ area: x.nombre, comp }) }
  for (const x of sim) if (fin || parte(x, enC) > 0.5) x.niveles.forEach((n, i) => { if (enC(n)) subir(x, i) })
  while (!cumple(sim)) {
    const x = sim.filter((y) => parte(y, alto) < 0.5).sort((y, z) => parte(z, alto) - parte(y, alto))[0]
    if (!x) break
    subir(x, x.niveles.findIndex((n) => n === 'B'))
  }
  return { estado: 'recuperacion', areas: [...new Set(recuperar.map((x) => x.area))], recuperar }
}
/** Recuperación al terminar cada año. La de 2028 repite el esquema, a falta de norma. */
export const recuperacionDe = (d: Datos) => (d.anio === 2027 ? { desde: '2028-01-03', hasta: '2028-02-11', evalua: '2028-02-14' } : { desde: '2029-01-02', hasta: '2029-02-09', evalua: '2029-02-12' })
export interface SituacionFinal extends Resultado { tras: boolean; condicional: boolean }
export const situacionDe = (d: Datos, a: Alumno): SituacionFinal => memo(d, `sf${a.id}`, () => {
  const nada: SituacionFinal = { estado: 'pendiente', areas: [], recuperar: [], tras: false, condicional: !!d.condicionales[a.id] }
  if (partes(a.ingreso).a > d.anio || !cierreDe(d, periodos(d).length - 1, a.seccion)) return nada
  const rec = d.recuperacion[a.id]
  const areas = areasDe(d, a).map((ar) => ({ nombre: ar.nombre, niveles: ar.competencias.map((_, i) => rec?.notas[`${ar.nombre}|${i}`] ?? notaAnual(d, a, ar.nombre, i)).map((v) => (v === null ? null : nivelDe(v))) }))
  const c = conductaAnual(d, a)
  return { ...evaluarSituacion(gradoDe(d, a).id, areas, !!rec), tras: !!rec, condicional: !!d.condicionales[a.id] || (c !== null && c < NOTA_MINIMA) }
})
export const SITUACION: Record<Situacion, { t: string; c: 'default' | 'success' | 'warning' | 'danger' }> = {
  pendiente: { t: 'Año en curso', c: 'default' },
  promovido: { t: 'Promovido', c: 'success' },
  recuperacion: { t: 'Requiere recuperación', c: 'warning' },
  permanece: { t: 'Permanece en el grado', c: 'danger' },
}
/** Fechas útiles para adelantar la prueba. */
export interface Hito { t: string; f: string; completa?: boolean }
export function hitos(d: Datos): Hito[] {
  const n = periodos(d).length - 1
  const r: Hito[] = []
  periodos(d).forEach((_, per) => {
    const f = fechasCierre(d, per)
    r.push({ t: `Cierre del ${nombrePeriodo(d, per)}`, f: f.abre }, { t: 'Límite para entregar notas', f: f.entrega }, { t: 'Entrega de libretas', f: f.libretas })
    if (per === n && d.anio === 2027) r.push({ t: 'Fin de la recuperación', f: recuperacionDe(d).evalua })
  })
  const privada = d.config.gestion === 'privada'
  const abre = d.anio === 2027 ? matriculaAbierta(d, 2028).desde : undefined
  const extra = (d.anio === 2027
    ? [...(privada ? [{ t: 'Vencida la pensión de mayo', f: '2027-06-01' }] : []), { t: 'Planificación 2028', f: '2027-10-18' }, ...(abre ? [{ t: 'Abre la matrícula 2028', f: abre }] : []), { t: 'Apertura 2028', f: '2028-03-01' }, { t: 'Primer día de clases 2028', f: INICIO_CLASES[2028], completa: true }]
    : [{ t: 'Primer día de clases', f: INICIO_CLASES[2028] }, { t: 'Resultados del diagnóstico', f: '2028-04-03' }, ...(privada ? [{ t: 'Vencida la pensión de abril', f: '2028-05-02' }] : [])] as Hito[]).filter((x) => x.f > d.hoy)
  const futuros = r.filter((x) => x.f > d.hoy)
  const anio = fechasCierre(d, n).abre
  const l = [...futuros.slice(0, 1), ...futuros.filter((x, i) => i > 0 && x.f === anio), ...extra]
  return l.sort((x, y) => x.f.localeCompare(y.f))
}
/** Avisos de una cuenta: los suyos y los de las secciones de sus hijos. */
export function avisosDe(d: Datos, dni: string, alumnos: Alumno[]): Aviso[] {
  if (!dni) return []
  const por = new Map(alumnos.map((a) => [`sec:${a.seccion}`, a.id]))
  if (alumnos.length) por.set('familias', alumnos[0].id)
  return d.avisos.filter((a) => a.para === dni || por.has(a.para)).map((a) => (a.para === dni ? a : { ...a, alumno: por.get(a.para), leido: !!d.lecturas[`${a.id}|${dni}`] }))
}
export const elegirDe = elegir
export const escalaDe = (d: Datos, s: Seccion): Escala => (d ? GRADO[s.grado].escala : 'vigesimal')

// ---------- Pagos ----------
/** Interés legal efectivo anual en soles, según la SBS al 20 de diciembre de 2026. Se usa como tope de la mora. */
export const TASA_LEGAL = 0.0199
/** Interés legal por los días de atraso. Las cuotas de un acuerdo no generan más interés. */
export const interesAl = (d: Datos, c: Pick<Cuota, 'id' | 'monto' | 'vence'>, fecha: string) =>
  d.config.cobranza.interes && fecha > c.vence && !c.id.startsWith('ACU') ? centavos(c.monto * ((1 + TASA_LEGAL) ** (diasEntre(c.vence, fecha) / 360) - 1)) : 0

/** Lo de un alumno, sin recorrer toda la lista cada vez. */
const deAlumno = <T extends { alumno: string }>(d: Datos, clave: string, l: T[], id: string): T[] => memo(d, clave, () => {
  const m = new Map<string, T[]>()
  for (const x of l) m.set(x.alumno, [...(m.get(x.alumno) ?? []), x])
  return m
}).get(id) ?? []
export const becasDe = (d: Datos, id: string) => deAlumno(d, 'becas', d.becas, id)
export const acuerdosDe = (d: Datos, id: string) => deAlumno(d, 'acuerdos', d.acuerdos, id)
export const depositosDe = (d: Datos, id: string) => deAlumno(d, 'depositos', d.depositos, id)
/** La beca por orfandad cubre también la matrícula; las demás, solo pensiones. */
export const cubre = (b: Beca, id: string, vence: string) =>
  b.estado === 'aprobada' && vence >= b.desde && (!b.hasta || vence <= b.hasta) && (/^p\d/.test(id) || (b.tipo === 'orfandad' && id !== 'ing'))

/** De las familias con deuda, cuántas se ponen al día para matricularse. */
export const PAGA_AL_CERRAR = 0.6
function pagoEjemplo(d: Datos, a: Alumno, id: string, vence: string, monto: number): PagoHecho | null {
  // Cada año sigue su propio patrón de pagos
  const y = partes(vence).a === 2027 ? '' : String(partes(vence).a)
  const boleta = `B001-${String((y ? 10000 : 4000) + (semilla(`${a.id}${id}${y}`) % 4900)).padStart(6, '0')}`
  const hecho = (fecha: string): PagoHecho => ({ fecha, medio: elegir(['Yape', 'Banco', 'Tarjeta', 'Caja'], `${id}${a.id}`), boleta, monto })
  if (id === 'mat' || id === 'ing') return hecho(a.matricula.fecha)
  if (id === 's27') return vence < d.hoy ? hecho(vence) : null
  const rosa = a.apoderado === ROSA.dni
  if (id === 'm28') return null
  if (id.startsWith('ACU')) return !rosa && vence < d.hoy && azar(`ac${id}${a.id}`) > 0.2 ? hecho(vence) : null
  if (vence < d.hoy) {
    const x = rosa ? 1 : azar(`mo${y}${a.id}`)
    const debe = x < 0.02 ? id >= 'p03' : x < 0.035 ? id >= 'p04' : x < 0.1 ? id === 'p04' || (id >= 'p05' && azar(`m2${y}${id}${a.id}`) < 0.6) : azar(`m3${y}${id}${a.id}`) < (id > 'p04' && !rosa ? 0.02 : 0)
    if (rosa && (y || id > 'p04')) return null
    if (!debe) return hecho(sumarDias(vence, -(semilla(`${id}f${a.id}`) % 20)))
    // La mayoría se pone al día con semanas de atraso; unas pocas familias no
    const tarde = sumarDias(vence, 15 + (semilla(`${id}t${a.id}`) % 60))
    const interes = interesAl(d, { id, monto, vence }, tarde)
    if (x >= 0.035 && tarde <= d.hoy) return { ...hecho(tarde), ...(interes ? { interes } : {}) }
    // Con deuda no hay matrícula: al cerrarla, unas familias pagan todo y las demás no continúan
    const cierra = y ? undefined : d.apertura.matricula
    return cierra && azar(`mu${a.id}`) < PAGA_AL_CERRAR ? { ...hecho(cierra), interes: interesAl(d, { id, monto, vence }, cierra) } : null
  }
  const { a: an, m } = partes(d.hoy)
  if (!rosa && vence.startsWith(iso(an, m, 1).slice(0, 7)) && azar(`ad${y}${id}${a.id}`) < 0.42) return hecho(iso(an, m, 1 + (semilla(`${a.id}${id}d`) % Math.max(1, partes(d.hoy).d - 1))))
  return null
}
/** Todas las cuotas del año de un alumno, con su beca, su interés y su pago. */
export const cuotas = (d: Datos, a: Alumno): Cuota[] => memo(d, `cu${a.id}`, () => {
  if (d.config.gestion === 'publica') return []
  const anio = partes(a.ingreso).a
  const t = tarifa(d, gradoDe(d, a).nivel, anio)
  const desde = Math.max(3, partes(a.ingreso).m)
  const defs: { id: string; concepto: string; monto: number; vence: string }[] = []
  if (a.matricula.tipo !== 'continuador' && (!a.ejemplo || anio > 2027)) defs.push({ id: 'ing', concepto: 'Cuota de ingreso', monto: t.ingreso, vence: a.matricula.fecha })
  defs.push({ id: 'mat', concepto: `Matrícula ${anio}`, monto: t.matricula, vence: a.ejemplo && anio === 2027 ? '2027-02-26' : a.matricula.fecha })
  if (d.curso?.saldos[a.id]) defs.push({ id: 's27', concepto: 'Saldo de 2027', monto: d.curso.saldos[a.id], vence: '2028-03-31' })
  // Quien se traslada paga hasta el mes en que asistió
  for (let m = desde; m <= 12 && !(a.baja && iso(anio, m, 1) > a.baja); m++) defs.push({ id: `p${String(m).padStart(2, '0')}`, concepto: `Pensión de ${nombreMes(m)}`, monto: t.pension, vence: m === 12 ? iso(anio, 12, 17) : iso(anio, m, ultimoDia(anio, m)) })
  // Quien ya estudia aquí y confirmó que sigue paga la matrícula cuando se abre
  const abre = matriculaAbierta(d, 2028)
  if (anio === 2027 && d.anio === 2027 && !a.baja && abre.abierta && d.ratificaciones[a.id]?.continua) {
    const g = siguienteDe(d, a)
    if (g) defs.push({ id: 'm28', concepto: 'Matrícula 2028', monto: tarifa(d, g.nivel, 2028).matricula, vence: cierraMatricula(d) })
  }
  const acuerdos = acuerdosDe(d, a.id).filter((x) => x.estado === 'aprobado')
  for (const x of acuerdos) x.partes.forEach((p, i) => defs.push({ id: `${x.id}-${i + 1}`, concepto: `Acuerdo, cuota ${i + 1} de ${x.partes.length}`, monto: p.monto, vence: p.vence }))
  const becas = becasDe(d, a.id)
  return defs.map((c): Cuota => {
    const beca = becas.filter((b) => cubre(b, c.id, c.vence)).sort((x, y) => y.pct - x.pct)[0]
    const neto = beca ? centavos(c.monto * (1 - beca.pct / 100)) : c.monto
    const k = `${a.id}|${c.id}`
    const enAcuerdo = acuerdos.some((x) => x.cuotas.includes(c.id))
    const pago = d.pagos[k] ?? (a.ejemplo && neto > 0 && !d.anulados[k] && !enAcuerdo ? pagoEjemplo(d, a, c.id, c.vence, neto) : null) ?? undefined
    const estado = pago ? 'pagado' : neto === 0 ? 'cubierto' : enAcuerdo ? 'acuerdo' : c.vence < d.hoy ? 'vencido' : c.vence.slice(0, 7) === d.hoy.slice(0, 7) ? 'pendiente' : 'programado'
    const monto = pago?.monto ?? neto
    return { ...c, monto, lista: c.monto, interes: pago ? pago.interes ?? 0 : estado === 'vencido' ? interesAl(d, { ...c, monto }, d.hoy) : 0, pago, estado, beca }
  }).sort((x, y) => x.vence.localeCompare(y.vence))
})
/** Lo que todavía se puede pagar, en orden de vencimiento. */
export const porPagar = (cs: Cuota[]) => cs.filter((c) => ['vencido', 'pendiente', 'programado'].includes(c.estado))
export const aPagar = (c: Cuota) => centavos(c.monto + c.interes)
export const sumar = (l: Cuota[]) => centavos(l.reduce((n, c) => n + aPagar(c), 0))
export const vencidas = (d: Datos, a: Alumno) => cuotas(d, a).filter((c) => c.estado === 'vencido')
/** Deuda vencida, sin intereses. */
export const deuda = (d: Datos, a: Alumno) => vencidas(d, a).reduce((n, c) => n + c.monto, 0)

/** Por qué no corresponde cobrarle ahora a una familia que debe. */
export function pausaCobro(d: Datos, a: Alumno): string {
  if (depositosDe(d, a.id).some((x) => x.estado === 'por confirmar')) return 'Depósito por confirmar'
  if (acuerdosDe(d, a.id).some((x) => x.estado === 'pendiente')) return 'Acuerdo por aprobar'
  return becasDe(d, a.id).some((x) => ['pendiente', 'observada'].includes(x.estado)) ? 'Beca en revisión' : ''
}
export interface Moroso { a: Alumno; monto: number; interes: number; cuotas: string[]; dias: number }
export const TRAMOS = [{ t: 'Hasta 30 días', hasta: 30 }, { t: '31 a 60 días', hasta: 60 }, { t: '61 a 90 días', hasta: 90 }, { t: 'Más de 90 días', hasta: Infinity }]
export const tramoDe = (dias: number) => TRAMOS.findIndex((x) => dias <= x.hasta)
export const cobranza = (d: Datos, alumnos: Alumno[]) => {
  const mes = `p${String(mesEscolar(d)).padStart(2, '0')}`
  const r = { esperado: 0, recaudado: 0, vencido: 0, becas: 0, medios: {} as Record<string, number>, tramos: TRAMOS.map((x) => ({ t: x.t, monto: 0, familias: 0 })), morosos: [] as Moroso[] }
  for (const a of alumnos) {
    const cs = cuotas(d, a)
    const c = cs.find((x) => x.id === mes)
    if (c) {
      r.esperado += c.monto
      r.becas += c.lista - c.monto
      if (c.pago) { r.recaudado += c.monto; const m = medioCorto(c.pago.medio); r.medios[m] = (r.medios[m] ?? 0) + c.monto }
    }
    const v = cs.filter((x) => x.estado === 'vencido')
    if (!v.length) continue
    const monto = v.reduce((n, x) => n + x.monto, 0)
    const dias = diasEntre(v[0].vence, d.hoy)
    r.vencido += monto
    for (const x of v) r.tramos[tramoDe(diasEntre(x.vence, d.hoy))].monto += x.monto
    r.tramos[tramoDe(dias)].familias++
    r.morosos.push({ a, monto, interes: centavos(v.reduce((n, x) => n + x.interes, 0)), cuotas: v.map((x) => x.concepto.replace('Pensión de ', '')), dias })
  }
  r.morosos.sort((x, y) => y.dias - x.dias || y.monto - x.monto)
  return r
}
export const medioCorto = (m: string) => (m.startsWith('Depósito') || m === 'Banco' ? 'Banco' : ['Efectivo', 'Caja'].includes(m) ? 'Efectivo' : m)

// ---------- Cuota de ingreso y traslado ----------
/** Cuota de ingreso que pagó la familia: la registrada o, en los alumnos de ejemplo, una ficticia según el año en que entró. */
export function ingresoDe(d: Datos, a: Alumno): { monto: number; anio: number; grado: GradoId } | null {
  const actual = gradoDe(d, a)
  const c = cuotas(d, a).find((x) => x.id === 'ing')
  if (c) return c.pago ? { monto: c.pago.monto, anio: partes(a.ingreso).a, grado: actual.id } : null
  if (!a.ejemplo || d.config.gestion === 'publica') return null
  const lista = GRADOS.filter((g) => d.config.niveles[g.nivel])
  const i = lista.findIndex((g) => g.id === actual.id)
  const entradas = lista.slice(0, i + 1).filter((g) => ['I3', 'P1', 'S1'].includes(g.id) || g.id === lista[0].id)
  const grado = entradas.length ? elegir(entradas, `in${a.id}`) : actual
  const n = i - lista.findIndex((g) => g.id === grado.id)
  return { monto: Math.round((d.config.cuotaIngreso * Math.max(0.6, [1, 0.95, 0.9, 0.86, 0.8][n] ?? 0.8 - (n - 4) * 0.04)) / 50) * 50, anio: d.anio - n, grado: grado.id }
}
/**
 * Cuentas de un alumno que se va hoy. La cuota de ingreso se devuelve en proporción a los grados que no cursará,
 * lo pagado por adelantado vuelve completo y se descuenta lo que debe.
 */
export function liquidacionDe(d: Datos, a: Alumno) {
  const r: Datos = { ...d, cambios: { ...d.cambios, [a.id]: { ...d.cambios[a.id], baja: d.hoy } } }
  const sale = alumnoPor(r, a.id)!
  const quedan = new Set(cuotas(r, sale).map((c) => c.id))
  const adelantadas = cuotas(d, a).filter((c) => c.pago && !quedan.has(c.id))
  const debe = porPagar(cuotas(r, sale))
  const lista = GRADOS.filter((g) => d.config.niveles[g.nivel])
  const ing = ingresoDe(d, a)
  const pos = (g: GradoId) => lista.findIndex((x) => x.id === g)
  const total = ing ? lista.length - pos(ing.grado) : 0
  const cursados = ing ? pos(gradoDe(d, a).id) - pos(ing.grado) + 1 : 0
  const parte = ing ? centavos((ing.monto * (total - cursados)) / total) : 0
  const filas: [string, number][] = []
  if (ing) filas.push([`Cuota de ingreso de ${ing.anio}: ${total - cursados} de ${total} grados sin cursar`, parte])
  if (adelantadas.length) filas.push([`Pagos adelantados (${adelantadas.length})`, sumar(adelantadas)])
  if (d.saldos[a.id]) filas.push(['Saldo del comedor', d.saldos[a.id]])
  if (debe.length) filas.push([`Deuda: ${debe.map((c) => c.concepto.replace('Pensión de ', '')).join(', ')}`, -sumar(debe)])
  return { filas, neto: centavos(filas.reduce((n, [, x]) => n + x, 0)), adelantadas, debe, ing, total, cursados }
}
/** El colegio avisó que retiene los certificados de los periodos no pagados: solo el año que se debe, nunca los demás ni las constancias. */
export const deudaCertificado = (d: Datos, a: Alumno, anio = d.anio as number) => (d.config.gestion === 'privada' && d.config.cobranza.retiene && anio >= 2027 ? vencidas(d, a).filter((c) => (c.id === 's27') === (anio === 2027 && d.anio !== 2027)) : [])

// ---------- Alertas ----------
export interface Alerta { a: Alumno; motivo: string; tipo: 'asistencia' | 'notas' }
export function alertas(d: Datos, alumnos: Alumno[]): Alerta[] {
  const desde = iso(partes(d.hoy).a, partes(d.hoy).m, 1)
  const cerrado = d.hoy > periodos(d)[0].hasta ? ultimoPeriodo(d) : -1
  const r: (Alerta & { peso: number })[] = []
  for (const a of alumnos) {
    const s = resumenAsistencia(d, a, desde, d.hoy)
    if (s.falta >= 3) r.push({ a, motivo: `${s.falta} faltas sin justificar en ${nombreMes(partes(d.hoy).m)}`, tipo: 'asistencia', peso: s.falta * 2 })
    else if (cerrado >= 0) {
      const ar = areasEnRiesgo(d, a, cerrado)
      if (ar.length >= 4) r.push({ a, motivo: `${ar.length} áreas por debajo del mínimo en el ${periodos(d)[cerrado].n} ${d.config.periodo}`, tipo: 'notas', peso: ar.length })
    }
  }
  return r.sort((x, y) => y.peso - x.peso)
}
export const plazo = (hoy: string, limite: string) => {
  const n = habilesHasta(hoy, limite)
  return n < 0 ? `Venció el ${fechaCorta(limite)}` : n === 0 ? 'Vence hoy' : `${n} ${n === 1 ? 'día hábil' : 'días hábiles'}`
}
/** Grado que le toca en 2028. */
export const siguienteDe = (d: Datos, a: Alumno) => (situacionDe(d, a).estado === 'permanece' ? gradoDe(d, a) : siguienteGrado(seccionPor(d, a.seccion)!.grado))
export const esFinDeSemana = (f: string) => [0, 6].includes(diaSemana(f))
export const LETRA_TEXTO: Record<string, string> = { AD: 'Logro destacado', A: 'Logro esperado', B: 'En proceso', C: 'En inicio' }
