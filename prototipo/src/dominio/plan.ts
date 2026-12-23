// Planificación 2028: proyección, secciones, nómina, docentes, horario, costos e información a las familias.
import { avisar, descartarHorario, falla, nuevoId } from './acciones.ts'
import { diasEntre, fechaMedia, soles, sumarDias, titulo, validar as campos } from './base.ts'
import {
  AREAS, DE_AULA, ESPECIALIDADES, GRADO, GRADOS, LIBRE_BASE, MAX_HORAS, NIVELES, NIVEL_NOMBRE, TUTORIA, aulasDe, conTutor, empleado, esDePlanta, horasDe, medidaBase, plantelDe, registrarPersonal, seccionesDe,
  type Empleado, type Medida,
} from './catalogo.ts'
import { REGLAS_BASE, conHorario, revisarCuadro, validar, type Celdas, type Problema } from './horario.ts'
import {
  FECHAS_2028, alumnoPor, alumnosDelProximo, clasesDe, decision, docenteId, lista, medida2028, memo, nombreCorto, pasanA, problemaDe, promedio, seccionPor, secciones2028, situacionDe, todasSecciones, ultimoPeriodo, vacantes,
  versionHorario, type Clase, type Decision,
} from './reglas.ts'
import type { Alumno, BorradorHorario, Contratado, Costos, Datos, GradoId, Nivel, Plan2028, Seccion, VersionHorario } from './tipos.ts'

const clave = (sede: string, g: GradoId) => `${sede}|${g}`
export const nombreGrado = (g: GradoId) => (GRADO[g].nivel === 'inicial' ? `${GRADO[g].nombre}, inicial` : GRADO[g].nombre)
const gradosDe = (d: Datos) => GRADOS.filter((g) => d.config.niveles[g.nivel])
/** Referencia de alumnos por aula para colegios públicos. El privado fija el suyo según su local y lo informa. */
export const REFERENCIA: Record<Nivel, number> = { inicial: 25, primaria: 30, secundaria: 30 }

// ---------- 1. Proyección y secciones ----------
/** Ingresantes que harían falta para mantener el tamaño de este año. Sirve de punto de partida. */
export const nuevosBase = (d: Datos, sede: string, g: GradoId): number => memo(d, `nb${sede}${g}`, () => {
  const cuantos = (x: GradoId) => todasSecciones(d).filter((s) => s.sede === sede && s.grado === x).reduce((n, s) => n + lista(d, s.id).length, 0)
  const previo = GRADOS[GRADOS.findIndex((x) => x.id === g) - 1]
  return Math.max(0, cuantos(g) - (previo && d.config.niveles[previo.nivel] ? cuantos(previo.id) : 0))
})
export interface FilaGrado extends Medida {
  sede: string; grado: GradoId; respuestas: Record<Decision, number>
  siguen: number // todos los que no dijeron que se van
  repiten: number; inscritos: number // nuevos ya admitidos o matriculados
  esperados: number // nuevos que se esperan, contando a los inscritos
  total: number; cupos: number; ahora: number
  error: string; aviso: string
}
export function proyeccion(d: Datos, sede: string): FilaGrado[] {
  return memo(d, `pr${sede}`, () => gradosDe(d).map(({ id }) => {
    const { n, aforo } = medida2028(d, sede, id)
    const al = pasanA(d, sede, id)
    const respuestas: FilaGrado['respuestas'] = { si: 0, no: 0, pendiente: 0, deuda: 0 }
    for (const a of al) respuestas[decision(d, a)]++
    const v = vacantes(d, 2028, sede, id)
    const siguen = al.length - respuestas.no
    const inscritos = v.ocupadas - siguen + v.separadas
    const esperados = Math.max(inscritos, d.plan.nuevos[clave(sede, id)] ?? nuevosBase(d, sede, id))
    const cupos = n * aforo
    const total = siguen + esperados
    const faltan = siguen + inscritos - cupos
    return {
      sede, grado: id, n, aforo, respuestas, siguen, repiten: al.filter((a) => situacionDe(d, a).estado === 'permanece').length, inscritos, esperados, total, cupos,
      ahora: todasSecciones(d).filter((s) => s.sede === sede && s.grado === id).reduce((k, s) => k + lista(d, s.id).length, 0),
      error: faltan > 0 ? `Faltan ${faltan} lugares para quienes ya estudian aquí` : '',
      aviso: total > cupos ? `Faltarían ${total - cupos} lugares para los nuevos que esperas` : n > 1 && total <= (n - 1) * aforo ? `Alcanza con ${n - 1} ${n === 2 ? 'sección' : 'secciones'}` : total < 10 ? `Solo ${total} alumnos` : '',
    }
  }))
}
/** Secciones que harían falta con el aforo elegido. */
export const sugeridas = (f: Pick<FilaGrado, 'total' | 'aforo'>) => Math.min(4, Math.max(1, Math.ceil(f.total / f.aforo)))
export const aulasUsadas = (d: Datos, sede: string) => secciones2028(d).filter((s) => s.sede === sede).length
export function problemasSecciones(d: Datos): string[] {
  return d.config.sedes.flatMap((s) => {
    const r = proyeccion(d, s.id).filter((f) => f.error).map((f) => `${s.nombre}, ${nombreGrado(f.grado)}: ${f.error.toLowerCase()}.`)
    const [usa, hay] = [aulasUsadas(d, s.id), aulasDe(s.id)]
    return usa > hay ? [`${s.nombre} tiene ${hay} aulas y el plan usa ${usa}.`, ...r] : r
  })
}
const cambiar = (d: Datos, x: Partial<Plan2028>): Datos => ({ ...d, plan: { ...d.plan, ...x } })
const abierto = (d: Datos) => { if (d.plan.informado) falla('La información 2028 ya se entregó a las familias. Reabre el plan para cambiarlo.') }
export function medirGrado(d: Datos, sede: string, g: GradoId, x: Partial<Medida> & { nuevos?: number }): Datos {
  abierto(d)
  const m = { ...medida2028(d, sede, g), ...(x.n !== undefined ? { n: x.n } : {}), ...(x.aforo !== undefined ? { aforo: x.aforo } : {}) }
  if (m.n < 1 || m.n > 4) falla('Cada grado tiene de 1 a 4 secciones')
  if (m.aforo < 10 || m.aforo > 35) falla('El aforo va de 10 a 35 alumnos')
  const secciones = { ...d.plan.secciones, [clave(sede, g)]: m }
  const b = medidaBase(sede, g)
  if (m.n === b.n && m.aforo === b.aforo) delete secciones[clave(sede, g)]
  return cambiar(d, { secciones, nuevos: x.nuevos === undefined ? d.plan.nuevos : { ...d.plan.nuevos, [clave(sede, g)]: Math.max(0, x.nuevos) }, confirmado: x.n === undefined && x.aforo === undefined ? d.plan.confirmado : undefined })
}
/** Pone en cada grado las secciones que hacen falta según la proyección. */
export function sugerirSecciones(d: Datos, sede: string): [Datos, number] {
  let [r, n] = [d, 0]
  for (const f of proyeccion(d, sede)) if (sugeridas(f) !== f.n) { r = medirGrado(r, sede, f.grado, { n: sugeridas(f) }); n++ }
  return [r, n]
}
export function confirmarSecciones(d: Datos): Datos {
  abierto(d)
  const [p] = problemasSecciones(d)
  if (p) falla(p)
  return cambiar(d, { confirmado: d.hoy })
}
export function recordarContinuidad(d: Datos): [Datos, number] {
  if (d.recordatorios['rat2028'] === d.hoy) falla('Hoy ya se les recordó')
  const n = d.config.sedes.flatMap((s) => proyeccion(d, s.id)).reduce((k, f) => k + f.respuestas.pendiente, 0)
  if (!n) falla('Todas las familias respondieron')
  return [avisar({ ...d, recordatorios: { ...d.recordatorios, rat2028: d.hoy } }, 'familias', 'Confirma si continúas en 2028', 'Entra a Matrícula 2028 y dinos quiénes siguen. Así reservamos su vacante.', { ruta: 'matricula' }), n]
}

// ---------- 2. Nómina ----------
export interface EnNomina { a: Alumno; de: string; repite: boolean; nuevo: boolean; dec: Decision | 'inscrito' }
/** Reparte a los alumnos de 2028 en sus secciones. Se recalcula solo cuando una familia responde o alguien se matricula. */
export const nomina2028 = (d: Datos): Map<string, EnNomina[]> => memo(d, 'nom28', () => {
  const r = new Map<string, EnNomina[]>(secciones2028(d).map((s) => [s.id, []]))
  const per = ultimoPeriodo(d)
  for (const sede of d.config.sedes) for (const g of gradosDe(d)) {
    const secs = secciones2028(d).filter((s) => s.sede === sede.id && s.grado === g.id)
    const menos = () => [...secs].sort((x, y) => r.get(x.id)!.length - r.get(y.id)!.length)[0]
    const poner = (e: EnNomina, id?: string) => { const s = id && r.has(id) ? id : menos().id; r.get(s)!.push(e) }
    const l: EnNomina[] = pasanA(d, sede.id, g.id).filter((a) => decision(d, a) !== 'no').map((a) => ({ a, de: seccionPor(d, a.seccion)!.nombre, repite: situacionDe(d, a).estado === 'permanece', nuevo: false, dec: decision(d, a) }))
    const fijo = (a: Alumno) => (secs.some((s) => s.id === d.plan.mover[a.id]) ? d.plan.mover[a.id] : undefined)
    for (const a of alumnosDelProximo(d)) if (secs.some((s) => s.id === a.seccion)) poner({ a, de: 'Nuevo', repite: false, nuevo: true, dec: 'inscrito' }, fijo(a) ?? a.seccion)
    for (const e of l) { const id = fijo(e.a); if (id) poner(e, id) }
    const resto = l.filter((e) => !fijo(e.a))
    if (d.plan.modo === 'mantener') {
      // Cada grupo sigue junto; si una sección se cierra o se llena, el resto se reparte
      const sobran: EnNomina[] = []
      for (const e of resto) {
        const s = e.repite ? undefined : secs.find((x) => x.letra === seccionPor(d, e.a.seccion)!.letra)
        if (s && r.get(s.id)!.length < s.aforo) poner(e, s.id); else sobran.push(e)
      }
      sobran.forEach((e) => poner(e))
      // Una sección nueva recibe alumnos de las demás hasta quedar pareja
      const total = secs.reduce((n, s) => n + r.get(s.id)!.length, 0)
      const conGrupo = (s: Seccion) => l.some((e) => !e.repite && seccionPor(d, e.a.seccion)!.letra === s.letra)
      for (const s of secs.filter((x) => !conGrupo(x))) while (r.get(s.id)!.length < Math.floor(total / secs.length)) {
        const mas = [...secs].sort((x, y) => r.get(y.id)!.length - r.get(x.id)!.length)[0]
        const i = r.get(mas.id)!.findLastIndex((e) => !fijo(e.a) && !e.nuevo)
        if (i < 0) break
        r.get(s.id)!.push(...r.get(mas.id)!.splice(i, 1))
      }
    } else {
      // Mezcla: reparte por sexo y promedio, de ida y vuelta, para que los grupos queden parecidos
      for (const sexo of ['F', 'M'] as const) {
        resto.filter((e) => e.a.sexo === sexo).map((e) => ({ e, p: promedio(d, e.a, per) ?? 0 })).sort((x, y) => y.p - x.p).forEach(({ e }, i) => {
          const k = i % (secs.length * 2)
          const s = secs[k < secs.length ? k : secs.length * 2 - 1 - k]
          poner(e, r.get(s.id)!.length < s.aforo ? s.id : undefined)
        })
      }
    }
  }
  for (const l of r.values()) l.sort((x, y) => `${x.a.apellidos} ${x.a.nombres}`.localeCompare(`${y.a.apellidos} ${y.a.nombres}`, 'es'))
  return r
})
export const seccion2028De = (d: Datos, id: string): Seccion | undefined => secciones2028(d).find((s) => nomina2028(d).get(s.id)!.some((e) => e.a.id === id))
export function resumenNomina(d: Datos, l: EnNomina[]) {
  const ps = l.map((e) => promedio(d, e.a, ultimoPeriodo(d))).filter((x): x is number => x !== null)
  return { total: l.length, mujeres: l.filter((e) => e.a.sexo === 'F').length, promedio: ps.length ? Math.round((ps.reduce((x, y) => x + y, 0) / ps.length) * 10) / 10 : null, inclusion: l.filter((e) => e.a.nee).length }
}
export function moverAlumno(d: Datos, id: string, seccion: string): Datos {
  const s = secciones2028(d).find((x) => x.id === seccion)!
  if (nomina2028(d).get(seccion)!.length >= s.aforo) falla(`${s.nombre} ya tiene ${s.aforo} alumnos`)
  return cambiar(d, { mover: { ...d.plan.mover, [id]: seccion } })
}
export const repartirAlumnos = (d: Datos, modo: Plan2028['modo']): Datos => cambiar(d, { modo, mover: {} })

// ---------- 3. Docentes ----------
export interface Plaza { dni: string; areas: string[]; horas: number; donde: string[] }
export interface Cuadro { docente: Record<string, string>; tutor: Record<string, string>; carga: Record<string, number>; plazas: Plaza[]; equipo: Empleado[]; sinHoras: Empleado[] }
const GRUPOS = [{ areas: ['Inicial'] }, { areas: ['Aula'] }, ...ESPECIALIDADES]
/** Tipos de plaza que se pueden contratar. */
export const PLAZAS = GRUPOS.map((x) => x.areas[0])
const grupoDe = (x: Empleado, sede: string) => {
  if (x.area) return ESPECIALIDADES.find((g) => g.areas.includes(x.area!))?.areas[0] ?? x.area
  return seccionesDe(sede).some((s) => s.tutor === x.dni && GRADO[s.grado].nivel === 'inicial') ? 'Inicial' : 'Aula'
}
/**
 * Reparte las horas de 2028 entre quienes siguen: primero cada uno conserva sus secciones, luego se completan
 * las cargas más bajas y lo que nadie puede tomar queda como plaza por contratar.
 */
export const cuadro2028 = (d: Datos, sede: string): Cuadro => memo(d, `cu28${sede}`, () => {
  const { bajas, contratados } = d.plan
  for (const x of contratados) registrarPersonal({ dni: x.dni, nombres: x.nombres, apellidos: x.apellidos, celular: x.celular, correo: x.correo, rol: 'docente', cargo: x.area === 'Inicial' ? 'Docente de inicial' : x.area === 'Aula' ? 'Docente de aula, primaria' : `Docente de ${x.area}`, area: ['Inicial', 'Aula'].includes(x.area) ? undefined : x.area })
  const equipo = [...plantelDe(sede).filter((x) => !bajas.includes(x.dni)).map((e) => ({ e, g: grupoDe(e, sede) })), ...contratados.filter((x) => x.sede === sede).map((x) => ({ e: empleado(x.dni)!, g: x.area }))]
  const secs = secciones2028(d).filter((s) => s.sede === sede)
  const antes = new Map(seccionesDe(sede).map((s) => [s.id, s]))
  const c: Cuadro = { docente: {}, tutor: {}, carga: {}, plazas: [], equipo: equipo.map((x) => x.e), sinHoras: [] }
  const dar = (dni: string, s: Seccion, area: string) => { c.docente[`${s.id}|${area}`] = dni; c.carga[dni] = (c.carga[dni] ?? 0) + (horasDe(s.grado, LIBRE_BASE)[area] ?? 0) }
  const plaza = (areas: string[]): Plaza => {
    const x: Plaza = { dni: `plaza-${sede}-${areas[0]}-${c.plazas.filter((y) => y.areas[0] === areas[0]).length + 1}`, areas, horas: 0, donde: [] }
    c.plazas.push(x)
    registrarPersonal({ dni: x.dni, nombres: 'Plaza', apellidos: areas[0], celular: '', correo: '', rol: 'docente', cargo: areas[0], area: ['Inicial', 'Aula'].includes(areas[0]) ? undefined : areas[0] })
    return x
  }
  // Inicial y 1.° a 3.° de primaria: un docente por aula
  for (const [g, mias] of [['Inicial', secs.filter((s) => GRADO[s.grado].nivel === 'inicial')], ['Aula', secs.filter((s) => conTutor(s.grado))]] as const) {
    const libres = equipo.filter((x) => x.g === g).map((x) => x.e.dni)
    const tomar = (s: Seccion, dni: string) => { c.tutor[s.id] = dni; if (libres.includes(dni)) libres.splice(libres.indexOf(dni), 1); if (g === 'Aula') for (const a of [...DE_AULA, TUTORIA.nombre]) dar(dni, s, a) }
    const quedan = mias.filter((s) => { const t = antes.get(s.id)?.tutor; if (t && libres.includes(t)) { tomar(s, t); return false } return true })
    for (const s of quedan) { if (libres.length) tomar(s, libres[0]); else { const p = plaza([g]); p.horas = g === 'Inicial' ? 30 : Object.entries(horasDe(s.grado)).filter(([a]) => [...DE_AULA, TUTORIA.nombre].includes(a)).reduce((n, [, h]) => n + h, 0); p.donde.push(s.nombre); tomar(s, p.dni) } }
  }
  const conHoras = secs.filter((s) => GRADO[s.grado].nivel !== 'inicial')
  // Los tutores de este año guardan 2 horas para su tutoría
  const reserva: Record<string, number> = {}
  for (const s of conHoras) { const t = antes.get(s.id)?.tutor; if (!c.tutor[s.id] && t && equipo.some((x) => x.e.dni === t)) reserva[t] = (reserva[t] ?? 0) + 2 }
  for (const { areas } of ESPECIALIDADES) {
    const mios = equipo.filter((x) => x.g === areas[0]).map((x) => x.e.dni)
    const cabe = (dni: string, h: number, tope: number) => (c.carga[dni] ?? 0) + (reserva[dni] ?? 0) + h <= tope
    let items = conHoras.flatMap((s) => areas.filter((a) => horasDe(s.grado)[a] && !c.docente[`${s.id}|${a}`]).map((a) => ({ s, a, h: horasDe(s.grado)[a] })))
    items = items.filter(({ s, a, h }) => { const v = antes.get(s.id); const t = v && docenteId(d, v, a, '2027-12-31'); if (t && mios.includes(t) && cabe(t, h, MAX_HORAS)) { dar(t, s, a); return false } return true })
    for (const tope of [24, MAX_HORAS]) items = items.filter(({ s, a, h }) => {
      const t = mios.filter((x) => cabe(x, h, tope)).sort((x, y) => (c.carga[x] ?? 0) - (c.carga[y] ?? 0))[0]
      if (t) dar(t, s, a)
      return !t
    })
    let p: Plaza | null = null
    for (const { s, a, h } of items) { if (!p || p.horas + h > 24) p = plaza([...areas]); p.horas += h; if (!p.donde.includes(s.nombre)) p.donde.push(s.nombre); dar(p.dni, s, a) }
  }
  // Tutorías
  const cuantas: Record<string, number> = {}
  const pone = (s: Seccion, dni: string) => { c.tutor[s.id] = dni; cuantas[dni] = (cuantas[dni] ?? 0) + 1; dar(dni, s, TUTORIA.nombre) }
  const ensena = (s: Seccion) => [...new Set(AREAS[GRADO[s.grado].nivel].map((x) => c.docente[`${s.id}|${x.nombre}`]))]
  const sin = conHoras.filter((s) => !c.tutor[s.id]).filter((s) => { const t = antes.get(s.id)?.tutor; if (t && ensena(s).includes(t)) { pone(s, t); return false } return true })
  for (const s of sin) {
    const l = ensena(s).sort((x, y) => Number(x.startsWith('plaza')) - Number(y.startsWith('plaza')) || (cuantas[x] ?? 0) - (cuantas[y] ?? 0) || (c.carga[x] ?? 0) - (c.carga[y] ?? 0))
    pone(s, l.find((x) => (c.carga[x] ?? 0) + 2 <= MAX_HORAS) ?? l[0])
  }
  for (const p of c.plazas) p.horas = c.carga[p.dni] ?? p.horas
  c.sinHoras = c.equipo.filter((e) => !c.carga[e.dni] && !Object.values(c.tutor).includes(e.dni))
  return c
})
export function continuaDocente(d: Datos, dni: string, sigue: boolean): Datos {
  abierto(d)
  return cambiar(d, { bajas: sigue ? d.plan.bajas.filter((x) => x !== dni) : [...d.plan.bajas, dni] })
}
export function contratar(d: Datos, x: Contratado, verificado: boolean): Datos {
  abierto(d)
  const e = campos.texto(x.nombres, 'los nombres') || campos.texto(x.apellidos, 'los apellidos') || campos.dni(x.dni) || campos.celular(x.celular) || campos.correo(x.correo)
  if (e) falla(e)
  if (esDePlanta(x.dni) || d.plan.contratados.some((y) => y.dni === x.dni) || alumnoPor(d, x.dni)) falla('Ya hay una persona registrada con ese DNI')
  if (!verificado) falla('Confirma que revisaste su título y sus antecedentes')
  return cambiar(d, { contratados: [...d.plan.contratados, { ...x, nombres: titulo(x.nombres), apellidos: titulo(x.apellidos) }] })
}
export const quitarContratado = (d: Datos, dni: string): Datos => (abierto(d), cambiar(d, { contratados: d.plan.contratados.filter((x) => x.dni !== dni) }))
export const plazasPorCubrir = (d: Datos) => d.config.sedes.flatMap((s) => cuadro2028(d, s.id).plazas.map((p) => ({ ...p, sede: s })))

// ---------- 4. Horario ----------
/** Los horarios de 2028 se guardan aparte de los de este año. */
export const clave2028 = (sede: string) => `${sede}@2028`
export const es2028 = (k: string) => k.endsWith('@2028')
export const sedeDe = (k: string) => k.split('@')[0]
export function problema2028(d: Datos, sede: string, b?: BorradorHorario): Problema {
  const c = cuadro2028(d, sede)
  const v = versionHorario(d, clave2028(sede), '2099-01-01')
  const cambios = b?.docentes ?? v?.docentes ?? {}
  return {
    secciones: secciones2028(d).filter((s) => s.sede === sede).map((s) => ({ ...s, tutor: c.tutor[s.id] })),
    docente: (s, area) => (area === TUTORIA.nombre ? undefined : cambios[`${s.id}|${area}`]) ?? c.docente[`${s.id}|${area}`] ?? c.tutor[s.id],
    libre: b?.libre ?? v?.libre ?? LIBRE_BASE, noDisponible: b?.noDisponible ?? {}, reglas: b?.reglas ?? { ...REGLAS_BASE, ...v?.limites }, fijas: b?.fijas ?? [], actual: v?.celdas,
  }
}
/** El problema de este año o el de 2028, según la clave de la sede. */
export const problemaPara = (d: Datos, k: string, b?: BorradorHorario) => (es2028(k) ? problema2028(d, sedeDe(k), b) : problemaDe(d, k, b))
export const equipoPara = (d: Datos, k: string) => (es2028(k) ? [...cuadro2028(d, sedeDe(k)).equipo, ...cuadro2028(d, sedeDe(k)).plazas.map((p) => empleado(p.dni)!)] : plantelDe(k))
export function prepararHorario2028(d: Datos, sede: string): Datos {
  abierto(d)
  if (!d.plan.confirmado) falla('Primero confirma las secciones de 2028')
  const v = versionHorario(d, clave2028(sede), '2099-01-01')
  return { ...d, borradores: { ...d.borradores, [clave2028(sede)]: { docentes: { ...v?.docentes }, libre: structuredClone(v?.libre ?? LIBRE_BASE), noDisponible: {}, reglas: { ...REGLAS_BASE, ...v?.limites, conservar: !!v }, fijas: [], celdas: v?.celdas } } }
}
export function guardarHorario2028(d: Datos, sede: string, dni: string): Datos {
  const k = clave2028(sede)
  const b = d.borradores[k] ?? falla('No hay un horario en preparación')
  if (!b.celdas) falla('Primero genera el horario')
  const p = problema2028(d, sede, b)
  const v = validar(p, b.celdas!)
  const mal = [...v.problemas, ...revisarCuadro(p)][0]
  if (mal) falla(`No se puede guardar: ${mal}`)
  const version: VersionHorario = { id: nuevoId('h'), sede: k, desde: FECHAS_2028.inicio, publicado: d.hoy, por: nombreCorto(empleado(dni)!), celdas: b.celdas!, docentes: b.docentes, libre: b.libre, limites: { losa: b.reglas.losa, maxHoras: b.reglas.maxHoras }, cambios: v.bloques }
  return descartarHorario({ ...d, horarios: [...d.horarios.filter((x) => x.sede !== k), version] }, k)
}
export type EstadoHorario = 'falta' | 'listo' | 'desactualizado'
/** Si después de armarlo cambiaron secciones o docentes, el horario hay que rehacerlo. */
export const estadoHorario2028 = (d: Datos, sede: string): EstadoHorario => memo(d, `eh28${sede}`, () => {
  const v = versionHorario(d, clave2028(sede), '2099-01-01')
  if (!conHorario(secciones2028(d).filter((s) => s.sede === sede)).length) return 'listo'
  if (!v) return 'falta'
  const p = problema2028(d, sede)
  return validar(p, v.celdas).problemas.length || revisarCuadro(p).length ? 'desactualizado' : 'listo'
})
export function clases2028(d: Datos, s: Seccion, dia: number): Clase[] {
  const p = problema2028(d, s.sede)
  return clasesDe(p.secciones.find((x) => x.id === s.id)!, (p.actual ?? {}) as Celdas, p.docente, dia)
}
export const semanaDocente2028 = (d: Datos, dni: string): Clase[][] => [0, 1, 2, 3, 4].map((dia) =>
  secciones2028(d).flatMap((s) => clases2028(d, s, dia).filter((c) => c.dni === dni && c.color !== 'gris')).sort((x, y) => x.hora - y.hora))

// ---------- 5. Costos e información ----------
/** Montos de años anteriores (ficticios). La ley pide informar los últimos cinco. */
export const historico = (d: Datos, nivel: Nivel) => [0.8, 0.86, 0.9, 0.95, 1].map((k, i) => ({ anio: 2023 + i, pension: Math.round((d.config.pension[nivel] * k) / 10) * 10, ingreso: Math.round((d.config.cuotaIngreso * k) / 50) * 50 }))
export function revisarCostos(c: Costos, niveles: Nivel[]): string {
  for (const n of niveles) {
    if (!(c.pension[n] >= 50)) return `Indica la pensión de ${NIVEL_NOMBRE[n].toLowerCase()}`
    if (c.matricula[n] > c.pension[n]) return `La matrícula de ${NIVEL_NOMBRE[n].toLowerCase()} no puede superar una pensión (${soles(c.pension[n])})`
  }
  return c.ingreso < 0 ? 'Revisa la cuota de ingreso' : ''
}
const activos = (d: Datos) => NIVELES.filter((n) => d.config.niveles[n])
/** Entrega por escrito los montos de matrícula y pensiones. */
export function informarCostos(d: Datos, costos: Costos): Datos {
  if (d.config.gestion === 'publica') falla('En el colegio público no hay costos que informar')
  if (d.plan.costosInformados) falla('Los costos 2028 ya se informaron')
  const e = revisarCostos(costos, activos(d))
  if (e) falla(e)
  return avisar(cambiar(d, { costos, costosInformados: d.hoy }), 'familias', 'Costos 2028', `${activos(d).map((n) => `${NIVEL_NOMBRE[n]}: pensión ${soles(costos.pension[n])}, matrícula ${soles(costos.matricula[n])}`).join('. ')}. Confirma en Matrícula 2028 quiénes continúan.`, { ruta: 'matricula', canal: 'correo' })
}
export interface Requisito { letra: string; t: string; listo: boolean; falta: string }
/** Lo que pide el artículo 14.1 de la Ley 26549, modificado por la Ley 32562. */
export function requisitos(d: Datos): Requisito[] {
  const p = d.plan
  const horario = d.config.sedes.every((s) => estadoHorario2028(d, s.id) === 'listo')
  const privada = d.config.gestion === 'privada'
  const r: [string, string, boolean, string][] = [
    ['a', 'Reglamento interno actualizado', !!p.reglamento, 'Adjunta el reglamento 2028'],
    ['b, c, d', 'Matrícula, pensiones y cuota de ingreso', !!p.costosInformados, 'Informa los costos'],
    ['e', 'Costos de los últimos cinco años', true, ''],
    ['f', 'Si retiene certificados por deuda', true, ''],
    ['g', 'Vacantes y proceso de ingreso', !!p.confirmado, 'Confirma las secciones'],
    ['h', 'Plan curricular', true, ''],
    ['i', 'Evaluación y control de asistencia', true, ''],
    ['j', 'Calendario y horario de clases', horario, 'Termina el horario 2028 de cada sede'],
    ['k', 'Máximo de estudiantes por aula', !!p.confirmado, 'Confirma las secciones'],
    ['l', 'Servicios de apoyo', !!p.servicios.trim(), 'Escribe los servicios de apoyo'],
    ['m', 'Resoluciones de autorización', !!p.resolucion.trim(), 'Escribe la resolución'],
    ['n', 'Datos del promotor y la dirección', !!p.promotor.trim(), 'Escribe el promotor'],
  ]
  return r.filter(([l]) => privada || !['b, c, d', 'e', 'f', 'n'].includes(l)).map(([letra, t, listo, falta]) => ({ letra, t, listo, falta }))
}
/** Primer día en que se puede matricular si la información se entrega hoy. */
export const matriculaMinima = (d: Datos) => (d.config.gestion === 'publica' ? FECHAS_2028.matriculaPublica : sumarDias(d.hoy, 30))
export function informarTodo(d: Datos): Datos {
  abierto(d)
  const f = requisitos(d).find((x) => !x.listo)
  if (f) falla(`${f.falta}: es parte de la información obligatoria`)
  const publica = d.config.gestion === 'publica'
  if (!publica && diasEntre(d.hoy, d.plan.matricula) < 30) falla(`Si la entregas hoy, la matrícula puede abrir desde el ${fechaMedia(matriculaMinima(d))}. Cambia la fecha.`)
  const abre = publica ? FECHAS_2028.matriculaPublica : d.plan.matricula
  let r = avisar(cambiar(d, { informado: d.hoy }), 'familias', 'Información del año 2028', `Sección, docentes, horario${publica ? '' : ', costos'} y vacantes. La matrícula abre el ${fechaMedia(abre)}.`, { ruta: 'matricula', canal: 'correo' })
  for (const p of d.postulaciones) if (p.anio === 2028 && ['admitida', 'pagada', 'citada', 'recibida', 'espera'].includes(p.etapa)) r = avisar(r, p.apoderado.dni, 'Información del año 2028', `La matrícula abre el ${fechaMedia(abre)}.`, { ruta: 'seguimiento', canal: 'correo' })
  return r
}
/** Para corregir algo ya entregado hay que volver a informarlo, y el plazo de 30 días empieza de nuevo. */
export const reabrir = (d: Datos, que: 'costos' | 'todo'): Datos => cambiar(d, que === 'costos' ? { costosInformados: undefined, informado: undefined } : { informado: undefined })
export const editarPlan = (d: Datos, x: Partial<Plan2028>): Datos => (abierto(d), cambiar(d, x))

// ---------- Avance ----------
export type PasoPlan = 'secciones' | 'alumnos' | 'docentes' | 'horario' | 'informacion'
export function pasosPlan(d: Datos): { id: PasoPlan; t: string; listo: boolean; detalle: string }[] {
  const plazas = plazasPorCubrir(d).length
  const sinHorario = d.config.sedes.filter((s) => estadoHorario2028(d, s.id) !== 'listo').length
  const llenas = [...nomina2028(d)].filter(([id, l]) => l.length > secciones2028(d).find((s) => s.id === id)!.aforo).length
  const pend = d.config.sedes.flatMap((s) => proyeccion(d, s.id)).reduce((n, f) => n + f.respuestas.pendiente, 0)
  const req = requisitos(d).filter((x) => !x.listo).length
  return [
    { id: 'secciones', t: 'Secciones y vacantes', listo: !!d.plan.confirmado, detalle: d.plan.confirmado ? `${secciones2028(d).length} secciones, confirmadas el ${fechaMedia(d.plan.confirmado)}` : problemasSecciones(d)[0] ?? `${secciones2028(d).length} secciones por confirmar` },
    { id: 'alumnos', t: 'Alumnos por sección', listo: !!d.plan.confirmado && !llenas, detalle: llenas ? `${llenas} ${llenas === 1 ? 'sección pasa' : 'secciones pasan'} su aforo` : pend ? `${pend.toLocaleString('en-US')} familias aún no confirman` : 'Todas las familias respondieron' },
    { id: 'docentes', t: 'Docentes', listo: !!d.plan.confirmado && !plazas, detalle: plazas ? `${plazas} ${plazas === 1 ? 'plaza por cubrir' : 'plazas por cubrir'}` : 'Todas las horas tienen docente' },
    { id: 'horario', t: 'Horario', listo: !sinHorario, detalle: sinHorario ? `${sinHorario === d.config.sedes.length ? 'Falta armarlo' : `Falta en ${sinHorario} ${sinHorario === 1 ? 'sede' : 'sedes'}`}` : 'Listo en todas las sedes' },
    { id: 'informacion', t: d.config.gestion === 'publica' ? 'Información a las familias' : 'Costos e información', listo: !!d.plan.informado, detalle: d.plan.informado ? `Entregada el ${fechaMedia(d.plan.informado)}` : d.plan.costosInformados ? `Costos informados; ${req === 1 ? 'falta 1 dato' : `faltan ${req} datos`}` : d.config.gestion === 'publica' ? `${req === 1 ? 'Falta 1 dato' : `Faltan ${req} datos`}` : `Costos: ${diasEntre(d.hoy, FECHAS_2028.costos) >= 0 ? `hasta el ${fechaMedia(FECHAS_2028.costos)}` : `el plazo venció el ${fechaMedia(FECHAS_2028.costos)}`}` },
  ]
}
