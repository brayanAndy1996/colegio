// Educación inclusiva: informe pedagógico, ajustes en el aula, plan educativo personalizado y equipo de apoyo del colegio (SAEI).
import { DIRECCION, avisar, falla, nuevoId } from './acciones.ts'
import { FIN_CLASES, INICIO_CLASES, PERIODOS, azar, enumerar, fechaMedia, habilesHasta, sumarHabiles } from './base.ts'
import { AREAS, CUENTAS_DOCENTE, GRADO, empleado } from './catalogo.ts'
import { CONDICION, ROSA, type Condicion } from './poblacion.ts'
import { alumnoPor, alumnosDelAnio, apoderadoPor, areasDe, areasEnRiesgo, dondeEstudia, fechasCierre, lista, memo, nombreCorto, periodos, seccionPor, seccionesDocente, ultimoCerrado } from './reglas.ts'
import { PSICOLOGIA } from './tutoria.ts'
import type { Alumno, AvanceMeta, Datos, Firmas, MetaPersonal, Pedagogico, PlanPersonal, QuienFirma, Saei, TipoBarrera } from './tipos.ts'

const tutorDe = (d: Datos, a: Alumno) => seccionPor(d, a.seccion)!.tutor
const de = (a: Alumno) => a.nombres.split(' ')[0]
const simulada = (d: Datos, a: Alumno) => !!a.ejemplo && a.apoderado !== ROSA.dni && !d.apoderados[a.apoderado]
const activo = (d: Datos, id: string) => alumnoPor(d, id)?.estado === 'matriculado'

// ---------- Listas del Anexo 1 ----------
/** Lo que se observa en el aula de manera persistente. */
export const OBSERVA: { id: string; dim: string; t: string }[] = [
  { id: 'atencion', dim: 'Cognitiva', t: 'Mantiene la atención en actividades de su edad' },
  { id: 'consignas', dim: 'Cognitiva', t: 'Comprende instrucciones y sigue secuencias' },
  { id: 'memoria', dim: 'Cognitiva', t: 'Recuerda lo reciente y resuelve problemas sencillos' },
  { id: 'expresa', dim: 'Comunicación y lenguaje', t: 'Se expresa con claridad o usa otros medios' },
  { id: 'dialoga', dim: 'Comunicación y lenguaje', t: 'Inicia y mantiene diálogos' },
  { id: 'companeros', dim: 'Social', t: 'Interactúa bien con sus compañeros' },
  { id: 'grupo', dim: 'Social', t: 'Participa con interés en actividades de grupo' },
  { id: 'regula', dim: 'Emocional', t: 'Regula sus emociones ante la frustración o los cambios' },
  { id: 'estimulos', dim: 'Emocional', t: 'Tolera ruidos, luces y texturas' },
  { id: 'mueve', dim: 'Motriz y autonomía', t: 'Se desplaza con coordinación y maneja sus útiles' },
  { id: 'habitos', dim: 'Motriz y autonomía', t: 'Es autónomo en sus hábitos básicos' },
]
/** La barrera está en el entorno, no en el estudiante. */
export const BARRERA: Record<TipoBarrera, { t: string; d: string }> = {
  acceso: { t: 'De acceso', d: 'Espacios, exceso de ruido o luz, mobiliario, falta de otro sistema para comunicarse' },
  actitud: { t: 'De actitud', d: 'Bajas expectativas, etiquetas, poca empatía del grupo' },
  curricular: { t: 'De enseñanza', d: 'Metodología poco flexible, evaluaciones rígidas, textos complejos sin apoyo visual' },
  organizacion: { t: 'De organización', d: 'Tiempos muy rígidos, falta de pausas, cambios bruscos' },
}
export type GrupoAjuste = 'materiales' | 'evaluacion' | 'aula'
export const GRUPO_AJUSTE: Record<GrupoAjuste, string> = { materiales: 'Información y materiales', evaluacion: 'Participación y evaluación', aula: 'Aula y organización' }
export const AJUSTES: { id: string; g: GrupoAjuste; t: string }[] = [
  { id: 'pasos', g: 'materiales', t: 'Instrucciones cortas y por pasos' },
  { id: 'visual', g: 'materiales', t: 'Apoyo visual: pictogramas, dibujos o esquemas' },
  { id: 'concreto', g: 'materiales', t: 'Material concreto' },
  { id: 'grande', g: 'materiales', t: 'Letra grande y buen contraste' },
  { id: 'copia', g: 'materiales', t: 'Entregarle la copia de la pizarra' },
  { id: 'tiempo', g: 'evaluacion', t: 'Más tiempo en tareas y evaluaciones' },
  { id: 'oral', g: 'evaluacion', t: 'Puede responder en voz alta o con dibujos' },
  { id: 'menos', g: 'evaluacion', t: 'Menos ejercicios, con el mismo objetivo' },
  { id: 'leer', g: 'evaluacion', t: 'Leerle las preguntas' },
  { id: 'cerca', g: 'aula', t: 'Ubicarle cerca del docente y lejos de distracciones' },
  { id: 'cara', g: 'aula', t: 'Hablarle de frente y comprobar que escuchó' },
  { id: 'anticipar', g: 'aula', t: 'Avisarle antes los cambios de actividad' },
  { id: 'pausas', g: 'aula', t: 'Pausas cortas para moverse' },
  { id: 'calma', g: 'aula', t: 'Un lugar tranquilo cuando lo necesite' },
  { id: 'recorrido', g: 'aula', t: 'Recorridos sin gradas y mobiliario a su medida' },
]
export const ajuste = (id: string) => AJUSTES.find((x) => x.id === id)!
export const EXTERNOS = ['Evaluación médica o neuropediatría', 'Psicología', 'Terapia de lenguaje u ocupacional', 'Trabajo social o DEMUNA']
export const FIRMA: Record<QuienFirma, string> = { familia: 'Familia', direccion: 'Dirección', saei: 'Equipo de apoyo' }

// ---------- Informe pedagógico ----------
/** Las familias sin cuenta firman a los dos días hábiles. */
const firmasAlDia = (d: Datos, alumno: string, fecha: string, f: Firmas): Firmas => {
  const a = alumnoPor(d, alumno)
  return a && !f.familia && simulada(d, a) && habilesHasta(fecha, d.hoy) >= 2 ? { ...f, familia: { fecha: sumarHabiles(fecha, 2), por: nombreCorto(apoderadoPor(d, a.apoderado)!) } } : f
}
export const pedagogicos = (d: Datos) => memo(d, 'pdg', () => d.pedagogicos.filter((x) => activo(d, x.alumno)).map((x) => ({ ...x, firmas: firmasAlDia(d, x.alumno, x.fecha, x.firmas) })))
export const pedagogicoDe = (d: Datos, alumno: string) => pedagogicos(d).filter((x) => x.alumno === alumno).sort((x, y) => y.fecha.localeCompare(x.fecha))[0]
export const faltanFirmas = (f: Firmas): QuienFirma[] => (['familia', 'direccion', 'saei'] as const).filter((x) => !f[x])
export type FormPedagogico = Omit<Pedagogico, 'id' | 'fecha' | 'por' | 'firmas' | 'alumno'>
export const vacio = (): FormPedagogico => ({ motivo: 'alerta', diagnostico: 'no', cual: '', fortalezas: '', observa: {}, barreras: {}, familia: '', desafios: [], conclusiones: '', ajustes: [], pep: false, inicia: '', externo: [], compromisos: '' })
/** Un informe lleno, para probar sin escribir todo. */
export function ejemploPedagogico(d: Datos, a: Alumno): FormPedagogico {
  const per = Math.max(0, ultimoCerrado(d, a.seccion))
  const area = areasEnRiesgo(d, a, per)[0] ?? areasDe(d, a).find((x) => x.nombre === 'Comunicación') ?? areasDe(d, a)[0]
  const ele = a.sexo === 'F' ? 'a' : 'o'
  return {
    motivo: 'alerta', diagnostico: 'no', cual: '', fortalezas: `${de(a)} explica muy bien sus ideas en voz alta, es creativ${ele} para dibujar y ayuda a sus compañeros.`,
    observa: Object.fromEntries(OBSERVA.map((x) => [x.id, x.id === 'consignas' ? { v: 'a veces' as const, nota: 'Si la consigna tiene más de dos pasos, pregunta qué sigue. Con la lista en la pizarra sí termina.' } : x.id === 'memoria' ? { v: 'a veces' as const, nota: 'Olvida lo leído hace un momento. Con un dibujo lo recuerda.' } : { v: 'si' as const }])),
    barreras: { curricular: 'Las fichas tienen mucho texto y poca imagen, y todas las pruebas son escritas.', organizacion: 'El tiempo de lectura es igual para todos y no alcanza a terminar.' },
    familia: 'Su familia lee con él o ella los fines de semana y quiere saber cómo ayudar en la semana.'.replace('él o ella', a.sexo === 'F' ? 'ella' : 'él'),
    desafios: [{ area: area.nombre, logra: 'Comprende un texto cuando lo escucha o lo ve ilustrado.', apoyo: 'Leer por partes y comprobar cada una antes de seguir.' }],
    conclusiones: 'Aprende mejor escuchando y dibujando. Lo que más limita son los textos largos y el tiempo fijo.', ajustes: ['pasos', 'visual', 'tiempo', 'oral'], pep: true, inicia: sumarHabiles(d.hoy, 5), externo: ['Terapia de lenguaje u ocupacional'],
    compromisos: 'La familia lee diez minutos al día y el colegio envía las fichas ilustradas los viernes.',
  }
}
/** Qué le falta a cada parte del informe, en el orden del formulario. */
export function faltaPedagogico(d: Datos, f: FormPedagogico): { paso: number; t: string }[] {
  const r: { paso: number; t: string }[] = []
  const no = (paso: number, mal: boolean, t: string) => { if (mal) r.push({ paso, t }) }
  no(0, f.fortalezas.trim().length < 15, 'Empieza por lo que hace bien')
  no(0, f.diagnostico === 'si' && (f.cual ?? '').trim().length < 3, 'Escribe qué dice el diagnóstico')
  no(1, OBSERVA.some((x) => !f.observa[x.id]), 'Marca los once puntos de la observación')
  no(1, OBSERVA.some((x) => f.observa[x.id] && f.observa[x.id].v !== 'si' && (f.observa[x.id].nota ?? '').trim().length < 8), 'Describe qué hace en cada punto con «A veces» o «No»')
  no(2, !Object.values(f.barreras).some((x) => (x ?? '').trim().length >= 8), 'Describe al menos una barrera del entorno')
  no(2, !f.desafios.length || f.desafios.some((x) => x.logra.trim().length < 5 || x.apoyo.trim().length < 5), 'Agrega un área: qué logra y en qué necesita apoyo')
  no(3, f.conclusiones.trim().length < 20, 'Escribe las conclusiones')
  no(3, !f.ajustes.length, 'Elige al menos un ajuste para empezar hoy')
  no(3, f.pep && (!f.inicia || f.inicia < d.hoy), 'Elige desde cuándo empieza el plan')
  return r
}
/** Los ajustes empiezan el mismo día: no esperan las firmas ni el plan. */
export function enviarPedagogico(d: Datos, alumno: string, f: FormPedagogico, dni: string): Datos {
  const a = alumnoPor(d, alumno) ?? falla('Elige al estudiante')
  if (tutorDe(d, a) !== dni) falla('Lo prepara quien tiene su aula o tutoría')
  const falta = faltaPedagogico(d, f)[0]
  if (falta) falla(falta.t)
  if (pedagogicos(d).some((x) => x.alumno === alumno && !x.firmas.familia)) falla(`Ya hay un informe de ${de(a)} que espera la firma de su familia`)
  const x: Pedagogico = { ...f, id: nuevoId('pd'), alumno, fecha: d.hoy, por: dni, cual: f.cual?.trim() || undefined, inicia: f.pep ? f.inicia : undefined, firmas: {} }
  let r: Datos = { ...d, pedagogicos: [x, ...d.pedagogicos] }
  r = avisar(r, a.apoderado, `Informe pedagógico de ${de(a)}`, 'Léelo y firma en Tutoría y apoyo. Si algo no es así, escríbelo.', { ruta: 'tutoria', alumno })
  for (const p of [DIRECCION, PSICOLOGIA]) r = avisar(r, p, 'Informe pedagógico por firmar', `${nombreCorto(a)}, ${dondeEstudia(d, a)}`, { ruta: 'inclusion' })
  return r
}
/** Quién puede firmar cada parte. */
const revisarFirma = (a: Alumno, f: Firmas, quien: QuienFirma, dni: string) => {
  if (f[quien]) falla('Ya está firmado')
  if (quien === 'familia' ? a.apoderado !== dni : quien === 'direccion' ? dni !== DIRECCION : dni !== PSICOLOGIA) falla(`Firma ${quien === 'familia' ? 'su familia' : quien === 'direccion' ? 'dirección' : 'el equipo de apoyo'}`)
}
const quienEs = (d: Datos, dni: string) => nombreCorto(empleado(dni) ?? apoderadoPor(d, dni)!)
export function firmarPedagogico(d: Datos, id: string, quien: QuienFirma, dni: string, nota = ''): Datos {
  const x = pedagogicos(d).find((y) => y.id === id) ?? falla('No encontramos ese informe')
  const a = alumnoPor(d, x.alumno)!
  revisarFirma(a, x.firmas, quien, dni)
  const firmas = { ...x.firmas, [quien]: { fecha: d.hoy, por: quienEs(d, dni), ...(nota.trim() ? { nota: nota.trim() } : {}) } }
  const r = { ...d, pedagogicos: d.pedagogicos.map((y) => (y.id === id ? { ...y, firmas } : y)) }
  if (quien !== 'familia' || !CUENTAS_DOCENTE.includes(x.por)) return r
  return avisar(r, x.por, `La familia de ${de(a)} firmó el informe`, nota.trim() ? `Escribió: ${nota.trim()}` : x.pep ? 'Ya puedes preparar su plan personalizado' : 'Sigue con los ajustes', { ruta: 'inclusion' })
}

// ---------- Plan educativo personalizado ----------
const DE_CONDICION: Record<Condicion, string[]> = {
  'TEA nivel 1': ['anticipar', 'visual', 'calma', 'tiempo'], 'TEA nivel 2': ['anticipar', 'visual', 'calma', 'pasos', 'pausas'], hipoacusia: ['cara', 'cerca', 'visual'], 'baja visión': ['grande', 'cerca', 'leer', 'tiempo'],
  'intelectual leve': ['pasos', 'concreto', 'menos', 'oral'], 'intelectual moderada': ['pasos', 'concreto', 'menos', 'visual'], física: ['recorrido', 'tiempo'], otra: ['pasos', 'tiempo', 'leer', 'oral'],
}
const METAS: Record<string, MetaPersonal> = {
  'Matemática': { area: 'Matemática', meta: 'Resolver problemas de dos pasos con apoyo de un esquema', como: 'Explica en voz alta cómo lo resolvió' },
  'Comunicación': { area: 'Comunicación', meta: 'Encontrar la idea principal de un texto corto', como: 'La cuenta con sus palabras o con un dibujo' },
  'Personal Social': { area: 'Personal Social', meta: 'Pedir ayuda cuando algo le incomoda', como: 'Usa la tarjeta o la frase acordada' },
  'Desarrollo Personal, Ciudadanía y Cívica': { area: 'Desarrollo Personal, Ciudadanía y Cívica', meta: 'Participar en un trabajo de equipo con un papel claro', como: 'Cumple su parte y la cuenta al grupo' },
}
const PRIMEROS = 20 // días hábiles para tener listo el plan del año
/** Plan de los estudiantes de ejemplo, firmado al empezar 2027. */
const planEjemplo = (d: Datos, a: Alumno): PlanPersonal | null => {
  const c = CONDICION[a.id]
  const desde = sumarHabiles(INICIO_CLASES[2027], PRIMEROS)
  if (!c || d.hoy < desde) return null
  const nombres = AREAS[GRADO[seccionPor(d, a.seccion)!.grado].nivel].map((x) => x.nombre)
  const fecha = sumarHabiles(INICIO_CLASES[2027], PRIMEROS - 3)
  return {
    id: `pe${a.id}`, alumno: a.id, desde, hasta: FIN_CLASES[2027], por: tutorDe(d, a), ajustes: DE_CONDICION[c], metas: ['Comunicación', 'Matemática', 'Personal Social', 'Desarrollo Personal, Ciudadanía y Cívica'].filter((x) => nombres.includes(x)).slice(azar(`mt${a.id}`) < 0.5 ? 0 : 1).slice(0, 2).map((x) => METAS[x]),
    firmas: { familia: { fecha, por: nombreCorto(apoderadoPor(d, a.apoderado)!) }, direccion: { fecha, por: nombreCorto(empleado(DIRECCION)!) }, saei: { fecha, por: nombreCorto(empleado(PSICOLOGIA)!) } }, revisiones: {},
  }
}
/** Al empezar otro año el plan sigue mientras se actualiza. Los docentes sin cuenta lo actualizan en las primeras semanas. */
const alAnio = (d: Datos, p: PlanPersonal, a: Alumno): PlanPersonal => {
  const desde = sumarHabiles(INICIO_CLASES[d.anio], PRIMEROS)
  return p.hasta >= INICIO_CLASES[d.anio] || CUENTAS_DOCENTE.includes(tutorDe(d, a)) || d.hoy < desde ? p : { ...p, desde, hasta: FIN_CLASES[d.anio], por: tutorDe(d, a), revisiones: {} }
}
const AVANCES = ['Cumplió su primera meta con apoyo visual y pide menos ayuda.', 'Avanza a su ritmo. Mantendremos los apoyos y subiremos el reto de a pocos.']
/** Las revisiones de docentes sin cuenta y las anteriores a la prueba se dan por hechas al cerrar cada periodo. */
const conRevisiones = (d: Datos, p: PlanPersonal, a: Alumno): PlanPersonal => {
  const revisiones = { ...p.revisiones }
  periodos(d).forEach((x, per) => {
    const f = fechasCierre(d, per)
    if (revisiones[per] || p.desde > x.hasta || p.hasta < x.desde || d.hoy <= f.libretas) return
    if (!CUENTAS_DOCENTE.includes(p.por) || f.libretas < '2027-05-17' || d.saltos.some(([i, j]) => f.abre >= i && f.libretas < j)) revisiones[per] = { fecha: f.entrega, por: p.por, texto: AVANCES[azar(`av${a.id}${per}`) < 0.5 ? 0 : 1], avance: p.metas.map((_, i) => (i ? 'avanza' : azar(`am${a.id}${per}`) < 0.4 ? 'lograda' : 'avanza')) }
  })
  return { ...p, revisiones }
}
/** Todos los planes del año: el último de cada estudiante. */
export const planes = (d: Datos): Map<string, PlanPersonal> => memo(d, 'pln', () => {
  const m = new Map<string, PlanPersonal>()
  for (const id of Object.keys(CONDICION)) { const a = alumnoPor(d, id); const p = a?.estado === 'matriculado' ? planEjemplo(d, a) : null; if (p) m.set(id, p) }
  for (const p of [...d.planes].reverse()) if (activo(d, p.alumno)) {
    const x = { ...p, firmas: firmasAlDia(d, p.alumno, p.desde, p.firmas) }
    // Mientras el nuevo no se firma, sigue el anterior
    if (vigente(x) || !m.has(p.alumno)) m.set(p.alumno, x)
  }
  for (const [id, p] of m) { const a = alumnoPor(d, id)!; m.set(id, conRevisiones(d, alAnio(d, p, a), a)) }
  return m
})
export const vigente = (p: PlanPersonal) => !!p.firmas.familia && !!p.firmas.direccion
export const planDe = (d: Datos, alumno: string) => planes(d).get(alumno)
/** Versión nueva que todavía espera firmas. */
export const planPorFirmar = (d: Datos, alumno: string) => { const p = d.planes.find((x) => x.alumno === alumno); if (!p || !activo(d, alumno)) return undefined; const x = { ...p, firmas: firmasAlDia(d, alumno, p.desde, p.firmas) }; return vigente(x) ? undefined : x }
export type EstadoPlan = 'por firmar' | 'vigente' | 'por actualizar'
export const estadoPlan = (d: Datos, p: PlanPersonal): EstadoPlan => (!vigente(p) ? 'por firmar' : p.hasta < INICIO_CLASES[d.anio] ? 'por actualizar' : 'vigente')
/** Cómo apoyar a cada estudiante hoy: los de su plan o, mientras se prepara, los de su informe. */
const todosAjustes = (d: Datos): Map<string, string[]> => memo(d, 'ajs', () => {
  const m = new Map<string, string[]>()
  for (const x of [...pedagogicos(d)].reverse()) m.set(x.alumno, x.ajustes)
  for (const [id, p] of planes(d)) if (vigente(p) && (pedagogicoDe(d, id)?.fecha ?? '') <= p.desde) m.set(id, p.ajustes)
  return m
})
export const ajustesDe = (d: Datos, alumno: string): string[] => todosAjustes(d).get(alumno) ?? []
/** El plan que se propone a partir del informe o del plan anterior. */
export function proponerPlan(d: Datos, a: Alumno): Pick<PlanPersonal, 'metas' | 'ajustes'> {
  const p = planDe(d, a.id)
  const x = pedagogicoDe(d, a.id)
  if (x && (!p || x.fecha > p.desde)) return { ajustes: x.ajustes, metas: x.desafios.map((y) => METAS[y.area] ?? { area: y.area, meta: y.apoyo, como: 'Lo muestra en clase, en voz alta o con un dibujo' }) }
  return p ? { ajustes: p.ajustes, metas: p.metas } : { ajustes: [], metas: [] }
}
export function crearPlan(d: Datos, alumno: string, f: Pick<PlanPersonal, 'metas' | 'ajustes'>, dni: string): Datos {
  const a = alumnoPor(d, alumno) ?? falla('Elige al estudiante')
  if (tutorDe(d, a) !== dni) falla('Lo prepara quien tiene su aula o tutoría')
  const x = pedagogicoDe(d, alumno)
  const antes = planDe(d, alumno)
  if (!x && !antes) falla('Primero va el informe pedagógico')
  if (x && !antes && !x.firmas.familia) falla('Espera la firma de la familia en el informe')
  if (planPorFirmar(d, alumno)) falla('Ya hay un plan que espera firmas')
  if (!f.metas.length) falla('Agrega al menos una meta')
  if (f.metas.length > 4) falla('Son muchas metas: elige hasta cuatro')
  if (f.metas.some((m) => m.meta.trim().length < 10 || m.como.trim().length < 5)) falla('Completa cada meta y cómo se verá que avanza')
  if (!f.ajustes.length) falla('Elige al menos un apoyo')
  const p: PlanPersonal = { id: nuevoId('pp'), alumno, informe: x?.id, desde: d.hoy, hasta: FIN_CLASES[d.anio], por: dni, metas: f.metas.map((m) => ({ ...m, meta: m.meta.trim(), como: m.como.trim() })), ajustes: f.ajustes, firmas: {}, revisiones: {}, ...(antes ? { previo: antes.id } : {}) }
  let r: Datos = { ...d, planes: [p, ...d.planes] }
  r = avisar(r, a.apoderado, `Plan personalizado de ${de(a)}`, 'Revisa sus metas y apoyos, y firma en Tutoría y apoyo.', { ruta: 'tutoria', alumno })
  for (const q of [DIRECCION, PSICOLOGIA]) r = avisar(r, q, 'Plan personalizado por firmar', `${nombreCorto(a)}, ${dondeEstudia(d, a)}`, { ruta: 'inclusion' })
  return r
}
export function firmarPlan(d: Datos, id: string, quien: QuienFirma, dni: string, nota = ''): Datos {
  const p = d.planes.find((x) => x.id === id) ?? falla('No encontramos ese plan')
  const a = alumnoPor(d, p.alumno)!
  const firmas = firmasAlDia(d, p.alumno, p.desde, p.firmas)
  revisarFirma(a, firmas, quien, dni)
  const x = { ...p, firmas: { ...firmas, [quien]: { fecha: d.hoy, por: quienEs(d, dni), ...(nota.trim() ? { nota: nota.trim() } : {}) } } }
  let r: Datos = { ...d, planes: d.planes.map((y) => (y.id === id ? x : y)) }
  // Al quedar vigente, sus demás docentes saben cómo apoyar, sin el diagnóstico
  if (vigente(x) && !(firmas.familia && firmas.direccion)) for (const doc of CUENTAS_DOCENTE) if (seccionesDocente(d, doc).some((s) => s.id === a.seccion)) r = avisar(r, doc, `Cómo apoyar a ${nombreCorto(a)}`, enumerar(x.ajustes.map((y) => ajuste(y).t.toLowerCase())), { ruta: 'inclusion' })
  return r
}
/** En cada cierre se mira cada meta. La libreta lleva los apoyos que se dieron. */
export function revisarPlan(d: Datos, alumno: string, per: number, f: { texto: string; avance: AvanceMeta[] }, dni: string): Datos {
  const p = planDe(d, alumno) ?? falla('No tiene un plan')
  const a = alumnoPor(d, alumno)!
  if (tutorDe(d, a) !== dni) falla('Lo revisa quien tiene su aula o tutoría')
  if (d.hoy < fechasCierre(d, per).abre) falla(`Se revisa desde el ${fechaMedia(fechasCierre(d, per).abre)}`)
  if (p.revisiones[per]) falla('Ese periodo ya está revisado')
  if (f.avance.length !== p.metas.length) falla('Marca cómo va cada meta')
  if (f.texto.trim().length < 15) falla('Cuenta a la familia cómo avanzó')
  const guardado = d.planes.find((x) => x.id === p.id)
  const x: PlanPersonal = { ...(guardado ?? p), revisiones: { ...p.revisiones, [per]: { fecha: d.hoy, por: dni, texto: f.texto.trim(), avance: f.avance } } }
  const r: Datos = { ...d, planes: guardado ? d.planes.map((y) => (y.id === p.id ? x : y)) : [x, ...d.planes] }
  return avisar(r, a.apoderado, `Cómo avanza el plan de ${de(a)}`, f.texto.trim(), { ruta: 'tutoria', alumno })
}
/** Periodos ya en cierre que al plan le falta revisar. */
export const porRevisar = (d: Datos, p: PlanPersonal) => (estadoPlan(d, p) !== 'vigente' ? [] : periodos(d).map((_, i) => i).filter((i) => !p.revisiones[i] && p.desde <= periodos(d)[i].hasta && d.hoy >= fechasCierre(d, i).abre))
/** Apoyos y avance que van en la libreta de un periodo. */
export function apoyosLibreta(d: Datos, a: Alumno, per: number): { ajustes: string[]; texto?: string } | null {
  const p = planDe(d, a.id)
  const x = pedagogicoDe(d, a.id)
  const { hasta, desde } = periodos(d)[per]
  if (p && vigente(p) && p.desde <= hasta && p.hasta >= desde) return { ajustes: p.ajustes, texto: p.revisiones[per]?.texto }
  return x && x.fecha <= hasta && x.fecha >= INICIO_CLASES[d.anio] ? { ajustes: x.ajustes } : null
}

// ---------- Quién ve qué ----------
/** Los docentes ven cómo apoyar; el diagnóstico queda entre su familia, su tutor, psicología y dirección. */
export const veInforme = (d: Datos, a: Alumno, rol: string, dni: string) => rol === 'direccion' || rol === 'psicologia' || (rol === 'apoderado' && a.apoderado === dni) || (rol === 'docente' && tutorDe(d, a) === dni)
export const conAjustes = (d: Datos, dni: string) => memo(d, `caj${dni}`, () => seccionesDocente(d, dni).flatMap((s) => lista(d, s.id)).flatMap((a) => { const l = ajustesDe(d, a.id); return l.length ? [{ a, l }] : [] }))

// ---------- Pendientes ----------
/** Matriculados con discapacidad que todavía no tienen informe ni plan. */
export const sinInforme = (d: Datos) => memo(d, 'sinped', () => alumnosDelAnio(d).filter((a) => a.nee && !planDe(d, a.id) && !pedagogicoDe(d, a.id)))
export function pendientes(d: Datos, dni: string, rol: string) {
  const mio = (a: Alumno) => rol !== 'docente' || tutorDe(d, a) === dni
  const firma: QuienFirma | null = rol === 'direccion' ? 'direccion' : rol === 'psicologia' ? 'saei' : null
  const pd = pedagogicos(d).filter((x) => mio(alumnoPor(d, x.alumno)!))
  const conCuenta = (a: Alumno) => CUENTAS_DOCENTE.includes(tutorDe(d, a))
  return {
    informes: firma ? pd.filter((x) => !x.firmas[firma]) : [],
    planes: firma ? d.planes.filter((p) => activo(d, p.alumno) && !p.firmas[firma]) : [],
    evaluar: sinInforme(d).filter((a) => mio(a) && conCuenta(a)),
    preparar: rol === 'docente' ? pd.filter((x) => x.pep && x.firmas.familia && x === pedagogicoDe(d, x.alumno) && !planPorFirmar(d, x.alumno) && (planDe(d, x.alumno)?.desde ?? '') < x.fecha).map((x) => alumnoPor(d, x.alumno)!) : [],
    actualizar: [...planes(d).values()].filter((p) => estadoPlan(d, p) === 'por actualizar' && !planPorFirmar(d, p.alumno) && mio(alumnoPor(d, p.alumno)!) && conCuenta(alumnoPor(d, p.alumno)!)),
    revisar: [...planes(d).values()].filter((p) => mio(alumnoPor(d, p.alumno)!) && conCuenta(alumnoPor(d, p.alumno)!)).flatMap((p) => porRevisar(d, p).map((per) => ({ p, per }))),
  }
}
export const cuantosPendientes = (d: Datos, dni: string, rol: string) => { const p = pendientes(d, dni, rol); return p.informes.length + p.planes.length + p.preparar.length + (rol === 'docente' ? p.evaluar.length + p.actualizar.length + p.revisar.length : 0) }

// ---------- Equipo de apoyo del colegio (SAEI) ----------
export const FUNCIONES = ['Profesional de apoyo', 'Profesional en educación inclusiva', 'Psicología', 'Auxiliar de educación', 'Terapia ocupacional', 'Intérprete de lengua de señas']
export const ACTIVIDAD: Record<Saei['actividades'][number]['tipo'], { t: string; min: number; d: string }> = {
  docentes: { t: 'Reunión con docentes', min: 1, d: 'Una por trimestre' }, direccion: { t: 'Asesoría a dirección', min: 2, d: 'Dos por trimestre' }, sensibiliza: { t: 'Taller para la comunidad', min: 0, d: 'Al menos uno en el año' },
}
/** Trimestre del calendario oficial, aunque el colegio trabaje por bimestres. */
export const trimestre = (d: Datos) => { const l = PERIODOS[d.anio].trimestre; const i = l.findIndex((p) => d.hoy <= p.hasta); return l[i < 0 ? l.length - 1 : i] }
export const avanceSaei = (d: Datos) => { const t = trimestre(d); return (Object.keys(ACTIVIDAD) as (keyof typeof ACTIVIDAD)[]).map((id) => ({ id, ...ACTIVIDAD[id], n: (d.saei?.actividades ?? []).filter((x) => x.tipo === id && x.fecha >= t.desde && x.fecha <= t.hasta).length })) }
export function formarSaei(d: Datos, miembros: Saei['miembros']): Datos {
  if (miembros.length < 2) falla('El equipo tiene al menos dos integrantes')
  if (new Set(miembros.map((m) => m.dni)).size < miembros.length) falla('Una persona está dos veces')
  const resolucion = `RD-${d.anio}-${String(d.corr.rd).padStart(4, '0')}`
  const r: Datos = { ...d, corr: { ...d.corr, rd: d.corr.rd + 1 }, saei: { resolucion, fecha: d.hoy, miembros, actividades: d.saei?.actividades ?? [] } }
  return miembros.reduce((x, m) => (m.dni === PSICOLOGIA || CUENTAS_DOCENTE.includes(m.dni) ? avisar(x, m.dni, 'Integras el equipo de apoyo', `${m.funcion}. ${resolucion}`, { ruta: 'inclusion' }) : x), r)
}
export function enviarSaei(d: Datos): Datos {
  if (!d.saei) falla('Primero forma el equipo')
  if (d.saei!.ugel) falla('La UGEL ya la recibió')
  return { ...d, saei: { ...d.saei!, ugel: d.hoy } }
}
export function anotarActividad(d: Datos, f: { tipo: keyof typeof ACTIVIDAD; tema: string }, por: string): Datos {
  if (!d.saei) falla('Primero dirección forma el equipo')
  if (f.tema.trim().length < 8) falla('Escribe de qué trató')
  return { ...d, saei: { ...d.saei!, actividades: [{ id: nuevoId('as'), tipo: f.tipo, tema: f.tema.trim(), fecha: d.hoy, por }, ...d.saei!.actividades] } }
}
/** Conteo del Anexo 2, sin datos personales. La norma lo pide solo hasta el 19 de abril de 2027. */
export const CONDICIONES_ANEXO: Condicion[] = ['intelectual leve', 'intelectual moderada', 'física', 'TEA nivel 1', 'TEA nivel 2', 'baja visión', 'hipoacusia', 'otra']
export const conteo = (d: Datos) => memo(d, 'an2', () => { const l = alumnosDelAnio(d); return CONDICIONES_ANEXO.map((c) => ({ c, n: l.filter((a) => CONDICION[a.id] === c && c !== 'otra').length })).filter((x) => x.n) })
