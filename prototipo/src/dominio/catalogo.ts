// Catálogos: grados, áreas y competencias del Currículo Nacional, sedes, secciones y personal.
import { azar, semilla } from './base.ts'
import type { Config, Grado, GradoId, Nivel, Persona, Rol, Seccion, Sede, Tono } from './tipos.ts'

export const NIVELES: Nivel[] = ['inicial', 'primaria', 'secundaria']
export const NIVEL_NOMBRE: Record<Nivel, string> = { inicial: 'Inicial', primaria: 'Primaria', secundaria: 'Secundaria' }

const g = (id: GradoId, nivel: Nivel, nombre: string, corto: string, edad: number): Grado => ({
  // La norma 2027 usa 0–20 desde 2.° de primaria; inicial y 1.° siguen con letras.
  id, nivel, nombre, corto, edad, escala: nivel === 'inicial' || id === 'P1' ? 'literal' : 'vigesimal',
})
export const GRADOS: Grado[] = [
  g('I3', 'inicial', '3 años', '3 años', 3), g('I4', 'inicial', '4 años', '4 años', 4), g('I5', 'inicial', '5 años', '5 años', 5),
  ...[1, 2, 3, 4, 5, 6].map((n) => g(`P${n}` as GradoId, 'primaria', `${n}.° de primaria`, `${n}.°`, 5 + n)),
  ...[1, 2, 3, 4, 5].map((n) => g(`S${n}` as GradoId, 'secundaria', `${n}.° de secundaria`, `${n}.°`, 11 + n)),
]
export const GRADO = Object.fromEntries(GRADOS.map((x) => [x.id, x])) as Record<GradoId, Grado>
export const siguienteGrado = (id: GradoId): Grado | null => GRADOS[GRADOS.findIndex((x) => x.id === id) + 1] ?? null

export const SEDES_BASE: Sede[] = [
  { id: 'central', nombre: 'Sede Central', distrito: 'San Borja', color: 'lav' },
  { id: 'norte', nombre: 'Sede Norte', distrito: 'Los Olivos', color: 'peach' },
  { id: 'sur', nombre: 'Sede Sur', distrito: 'Chorrillos', color: 'mint' },
]
export const CONFIG_BASE: Config = {
  colegio: 'Colegio Amanecer',
  gestion: 'privada',
  niveles: { inicial: true, primaria: true, secundaria: true },
  sedes: SEDES_BASE,
  periodo: 'bimestre',
  pension: { inicial: 420, primaria: 480, secundaria: 520 },
  cuotaIngreso: 1500,
  cierre: { entrega: 2, libretas: 3 },
  cobranza: { interes: true, retiene: true, partes: 6 },
  tareas: { primaria: 2, secundaria: 3, tarde: 5 },
  personal: { tolerancia: 5, reemplazos: 3 },
  puestos: { activo: true, primaria: true, secundaria: true, promedios: true },
}

// ---------- Personal (cuentas de prueba) ----------
export interface Empleado extends Persona { rol: Rol; cargo: string; area?: string }
const e = (dni: string, nombres: string, apellidos: string, rol: Rol, cargo: string, area?: string): Empleado => ({
  dni, nombres, apellidos, rol, cargo, area, celular: `90000${dni.slice(-4)}`, correo: `${nombres.split(' ')[0].toLowerCase()}@colegio.example`,
})
export const PERSONAL: Empleado[] = [
  e('99200001', 'Carlos', 'Mendoza Rojas', 'docente', 'Docente de Matemática y tutor de 4.° A', 'Matemática'),
  e('99200002', 'Milagros', 'Soto Ramos', 'docente', 'Docente de 5 años Girasoles'),
  e('99200003', 'Lucía', 'Paredes Gil', 'docente', 'Docente de Comunicación', 'Comunicación'),
  e('99200004', 'Jorge', 'Ríos Salas', 'docente', 'Docente de Ciencia y Tecnología', 'Ciencia y Tecnología'),
  e('99200005', 'Andrea', 'Flores Vera', 'docente', 'Docente de Inglés', 'Inglés'),
  e('99200006', 'Miguel', 'Torres Luna', 'docente', 'Docente de Arte y Cultura', 'Arte y Cultura'),
  e('99200007', 'Diego', 'Campos Rey', 'docente', 'Docente de Educación Física', 'Educación Física'),
  e('99200008', 'Rosa', 'Medina Cruz', 'docente', 'Docente de Educación Religiosa', 'Educación Religiosa'),
  e('99200009', 'Raúl', 'Benites Paz', 'docente', 'Docente de Ciencias Sociales', 'Ciencias Sociales'),
  e('99300001', 'Nelly', 'Cáceres Ponce', 'secretaria', 'Secretaria académica'),
  e('99300002', 'Patricia', 'Salazar Vega', 'direccion', 'Directora general'),
  e('99300003', 'Rocío', 'Valdivia Paz', 'topico', 'Enfermera de tópico'),
  e('99300004', 'Óscar', 'Pumacahua Ríos', 'porteria', 'Portería de la Sede Central'),
  e('99300005', 'Elsa', 'Cruz Palma', 'docente', 'Auxiliar de educación, Sede Central'),
  e('99300006', 'Teresa', 'Valdez Ruiz', 'psicologia', 'Psicóloga'),
]
/** Personas de fuera que dan un servicio al colegio: tienen cuenta, pero no son su personal. */
export const TERCEROS: Empleado[] = [
  e('98900076', 'Lidia', 'Arce Poma', 'comedor', 'Encargada del comedor y kiosko'),
  e('98900073', 'Gladys', 'Torres Inga', 'movilidad', 'Acompañante de la movilidad BXR-482'),
]
/** Docentes sin cuenta en la prueba: nombres generados, siempre los mismos. */
const PLANTEL = new Map<string, Empleado>()
export const empleado = (dni: string) => PERSONAL.find((x) => x.dni === dni) ?? TERCEROS.find((x) => x.dni === dni) ?? PLANTEL.get(dni)
/** Agrega al personal a alguien contratado durante la prueba, o una plaza por cubrir. */
const TEMPORAL = new Set<string>()
export const registrarPersonal = (x: Empleado) => { PLANTEL.set(x.dni, x); TEMPORAL.add(x.dni) }
/** Ya trabajaba en el colegio al empezar la prueba. */
export const esDePlanta = (dni: string) => !!empleado(dni) && !TEMPORAL.has(dni)
/** Cuentas de docente que se manejan a mano en la prueba; a los demás los simula el sistema. */
export const CUENTAS_DOCENTE = ['99200001', '99200002']

// ---------- Áreas y competencias ----------
export interface Area { nombre: string; corto: string; color: Tono; competencias: string[] }
const MAT = ['Resuelve problemas de cantidad', 'Resuelve problemas de regularidad, equivalencia y cambio', 'Resuelve problemas de forma, movimiento y localización', 'Resuelve problemas de gestión de datos e incertidumbre']
const COM = ['Se comunica oralmente en su lengua materna', 'Lee diversos tipos de textos escritos en su lengua materna', 'Escribe diversos tipos de textos en su lengua materna']
const CYT = ['Indaga mediante métodos científicos para construir conocimientos', 'Explica el mundo físico basándose en conocimientos científicos', 'Diseña y construye soluciones tecnológicas']
const IDE = 'Construye su identidad'
const CON = 'Convive y participa democráticamente en la búsqueda del bien común'
const SOC = ['Construye interpretaciones históricas', 'Gestiona responsablemente el espacio y el ambiente', 'Gestiona responsablemente los recursos económicos']
const ART = ['Aprecia de manera crítica manifestaciones artístico-culturales', 'Crea proyectos desde los lenguajes artísticos']
const EFI = ['Se desenvuelve de manera autónoma a través de su motricidad', 'Asume una vida saludable', 'Interactúa a través de sus habilidades sociomotrices']
const REL = ['Construye su identidad como persona humana, amada por Dios', 'Asume la experiencia del encuentro personal y comunitario con Dios']
const ING = ['Se comunica oralmente en inglés como lengua extranjera', 'Lee diversos tipos de textos escritos en inglés', 'Escribe diversos tipos de textos en inglés']
const a = (nombre: string, corto: string, color: Tono, competencias: string[]): Area => ({ nombre, corto, color, competencias })

export const AREAS: Record<Nivel, Area[]> = {
  inicial: [
    a('Personal Social', 'PS', 'sky', [IDE, CON]),
    a('Psicomotriz', 'Ps', 'mint', [EFI[0]]),
    a('Comunicación', 'Co', 'peach', [COM[0], COM[1], COM[2], ART[1]]),
    a('Matemática', 'Ma', 'lav', [MAT[0], MAT[2]]),
    a('Ciencia y Tecnología', 'CT', 'mint', [CYT[0]]),
  ],
  primaria: [
    a('Matemática', 'Ma', 'lav', MAT),
    a('Comunicación', 'Co', 'peach', COM),
    a('Personal Social', 'PS', 'sky', [IDE, CON, ...SOC]),
    a('Ciencia y Tecnología', 'CT', 'mint', CYT),
    a('Inglés', 'In', 'rose', ING),
    a('Arte y Cultura', 'Ar', 'coral', ART),
    a('Educación Física', 'EF', 'mint', EFI),
    a('Educación Religiosa', 'ER', 'sky', REL),
  ],
  secundaria: [
    a('Matemática', 'Ma', 'lav', MAT),
    a('Comunicación', 'Co', 'peach', COM),
    a('Ciencias Sociales', 'CS', 'sky', SOC),
    a('Desarrollo Personal, Ciudadanía y Cívica', 'DP', 'sky', [IDE, CON]),
    a('Ciencia y Tecnología', 'CT', 'mint', CYT),
    a('Inglés', 'In', 'rose', ING),
    a('Arte y Cultura', 'Ar', 'coral', ART),
    a('Educación Física', 'EF', 'mint', EFI),
    a('Educación Religiosa', 'ER', 'sky', REL),
    a('Educación para el Trabajo', 'ET', 'peach', ['Gestiona proyectos de emprendimiento económico o social']),
  ],
}
/** La conducta se califica aparte de las áreas, de 0 a 20, con 11 como mínimo. */
export const CONDUCTA: Area = a('Conducta', 'Cn', 'mint', ['Conducta del periodo'])

/** Tutoría y orientación educativa: tiene horas en el horario, pero no nota. */
export const TUTORIA: Area = a('Tutoría', 'Tu', 'sky', [])
export const areaPor = (nivel: Nivel, corto: string) => (corto === TUTORIA.corto ? TUTORIA : AREAS[nivel].find((x) => x.corto === corto))

// ---------- Plan de estudios ----------
/**
 * Horas pedagógicas de 45 minutos por semana.
 * Primaria: tabla 6 del Currículo Nacional (30 horas). Secundaria: cuadro 06 de la RVM 184-2026 (35 horas).
 */
const HORAS: Record<'P1' | 'P3' | 'S', { areas: Record<string, number>; libres: number }> = {
  P1: { areas: { 'Matemática': 5, 'Comunicación': 5, 'Inglés': 2, 'Personal Social': 3, 'Arte y Cultura': 3, 'Ciencia y Tecnología': 3, 'Educación Física': 3, 'Educación Religiosa': 1, 'Tutoría': 2 }, libres: 3 },
  P3: { areas: { 'Matemática': 4, 'Comunicación': 4, 'Inglés': 3, 'Personal Social': 4, 'Arte y Cultura': 3, 'Ciencia y Tecnología': 4, 'Educación Física': 3, 'Educación Religiosa': 1, 'Tutoría': 2 }, libres: 2 },
  S: { areas: { 'Matemática': 4, 'Comunicación': 4, 'Inglés': 3, 'Arte y Cultura': 3, 'Ciencias Sociales': 3, 'Desarrollo Personal, Ciudadanía y Cívica': 3, 'Educación Física': 3, 'Educación Religiosa': 2, 'Ciencia y Tecnología': 4, 'Educación para el Trabajo': 2, 'Tutoría': 2 }, libres: 2 },
}
export const planDe = (g: GradoId) => HORAS[g[0] === 'S' ? 'S' : g === 'P1' || g === 'P2' ? 'P1' : 'P3']
/** Áreas que reciben las horas de libre disponibilidad. En 1.° y 2.° de primaria son 3; en los demás grados, 2. */
export type Libre = Record<'primaria' | 'secundaria', string[]>
export const LIBRE_BASE: Libre = { primaria: ['Comunicación', 'Matemática', 'Comunicación'], secundaria: ['Comunicación', 'Matemática'] }
export function horasDe(g: GradoId, libre: Libre = LIBRE_BASE): Record<string, number> {
  const { areas, libres } = planDe(g)
  const r = { ...areas }
  for (const x of libre[g[0] === 'S' ? 'secundaria' : 'primaria'].slice(0, libres)) r[x]++
  return r
}

// ---------- Secciones ----------
const LETRAS: Record<string, Record<Nivel, number>> = {
  central: { inicial: 2, primaria: 2, secundaria: 2 },
  norte: { inicial: 1, primaria: 2, secundaria: 1 },
}
const AFORO: Record<Nivel, number> = { inicial: 24, primaria: 30, secundaria: 32 }
const AULA_INICIAL = ['Girasoles', 'Margaritas', 'Tulipanes', 'Claveles']

const yaHechas = new Map<string, Seccion[]>()
export function seccionesDe(sede: string): Seccion[] {
  if (!yaHechas.has(sede)) {
    const nuevas = armarSecciones(sede, (g) => medidaBase(sede, g))
    asignarDocentes(sede, nuevas)
    yaHechas.set(sede, nuevas)
  }
  return yaHechas.get(sede)!
}
/** Cuántas secciones hay por grado y cuántos alumnos caben en cada una. */
export interface Medida { n: number; aforo: number }
export const medidaBase = (sede: string, g: GradoId): Medida => ({ n: LETRAS[sede]?.[GRADO[g].nivel] ?? 1, aforo: AFORO[GRADO[g].nivel] })
export const LETRAS_SECCION = 'ABCD'
export function armarSecciones(sede: string, medida: (g: GradoId) => Medida): Seccion[] {
  const aulas: Record<Nivel, number> = { inicial: 0, primaria: 0, secundaria: 0 }
  return GRADOS.flatMap((gr) => {
    const { n, aforo } = medida(gr.id)
    return Array.from({ length: n }, (_, i): Seccion => {
      const letra = LETRAS_SECCION[i]
      aulas[gr.nivel]++
      return {
        id: `${sede}-${gr.id}-${letra}`, sede, grado: gr.id, letra, aforo, tutor: '',
        nombre: gr.nivel === 'inicial' ? `${gr.nombre} ${AULA_INICIAL[i]}` : `${gr.corto} ${letra}`,
        aula: gr.nivel === 'inicial' ? `Aula ${AULA_INICIAL[i]}` : `Aula ${(gr.nivel === 'primaria' ? 200 : 300) + aulas[gr.nivel]}`,
      }
    })
  })
}
/** Aulas que tiene el local: las que se usan en 2027 y las que están libres. */
export const aulasDe = (sede: string) => seccionesDe(sede).length + (sede === 'central' ? 2 : 1)
export function secciones(c: Config): Seccion[] {
  return c.sedes.flatMap((s) => seccionesDe(s.id)).filter((s) => c.niveles[GRADO[s.grado].nivel])
}
/** Ocupación inicial de cada sección: algunas llenas, otras con pocas vacantes. */
export const ocupacionInicial = (s: Seccion) =>
  !SEDES_BASE.some((x) => x.id === s.sede) ? 0 : s.id === 'central-P4-A' ? 27 : s.id === 'central-S2-B' ? 30 : s.aforo - Math.floor(azar(`oc${s.id}`) * 7)

const DOCENTES = ['Ana Bravo', 'Luis Tello', 'Karina Soto', 'Percy Vilca', 'Silvia Luna', 'Hugo Reyes', 'Norma Pinto', 'Edwin Poma', 'Pilar Núñez', 'Walter Lazo', 'Flor Aguilar', 'César Palomino', 'Julia Yupanqui', 'Freddy Bravo', 'Roxana Díaz', 'Óscar Medina', 'Maribel Cruz', 'Rubén Ayala', 'Gladys Neyra', 'Marco Huerta', 'Verónica Salas', 'Julio Coronado', 'Yesenia Poma', 'Víctor Lozano', 'Carmen Ochoa', 'Raúl Abanto', 'Elizabeth Ríos', 'Wilmer Zapata', 'Jessica Campos', 'José Villanueva']

// ---------- Cuadro de horas: quién dicta qué ----------
/** Tope de horas de clase por docente. La norma pública va de 24 a 26, dentro de una jornada de 30. */
export const MAX_HORAS = 26
/** Áreas que puede dictar un mismo docente. El DNI es quien las lleva en la sede central de la prueba. */
export const ESPECIALIDADES: { areas: string[]; dni?: string }[] = [
  { areas: ['Matemática'], dni: '99200001' },
  { areas: ['Comunicación'], dni: '99200003' },
  { areas: ['Personal Social', 'Ciencias Sociales', 'Desarrollo Personal, Ciudadanía y Cívica'], dni: '99200009' },
  { areas: ['Ciencia y Tecnología'], dni: '99200004' },
  { areas: ['Inglés'], dni: '99200005' },
  { areas: ['Arte y Cultura'], dni: '99200006' },
  { areas: ['Educación Física'], dni: '99200007' },
  { areas: ['Educación Religiosa'], dni: '99200008' },
  { areas: ['Educación para el Trabajo'] },
]
export const areasAfines = (area: string) => ESPECIALIDADES.find((x) => x.areas.includes(area))?.areas ?? []
/** En 1.° a 3.° de primaria la tutora o el tutor dicta estas áreas. */
export const DE_AULA = ['Matemática', 'Comunicación', 'Personal Social', 'Ciencia y Tecnología', 'Educación Religiosa']
export const conTutor = (g: GradoId) => g === 'P1' || g === 'P2' || g === 'P3'
/** Secciones que ya tenían docente cuando empieza la prueba. */
const FIJAS_PRUEBA = new Set([
  ...['central-P4-A', 'central-P4-B', 'central-P5-A'].flatMap((s) => AREAS.primaria.map((x) => `${s}|${x.nombre}`)),
  ...['Matemática', 'Inglés', 'Ciencias Sociales'].map((x) => `central-S2-B|${x}`),
])
const CUADRO = new Map<string, string>() // seccion|area → DNI
const POR_SEDE = new Map<string, string[]>()

function asignarDocentes(sede: string, secs: Seccion[]) {
  const orden = Math.max(0, SEDES_BASE.findIndex((x) => x.id === sede) >= 0 ? SEDES_BASE.findIndex((x) => x.id === sede) : 3 + (semilla(sede) % 9))
  const aqui: string[] = []
  const carga: Record<string, number> = {}
  const nuevo = (cargo: string, area?: string) => {
    const i = aqui.length
    const nombres = DOCENTES[i % 30].split(' ')[0]
    const apellidos = DOCENTES[(i * 7 + orden * 11 + Math.floor(i / 30) + 3) % 30].split(' ')[1]
    const dni = `991${String(orden * 1000 + i).padStart(5, '0')}`
    PLANTEL.set(dni, e(dni, nombres, apellidos, 'docente', cargo, area))
    aqui.push(dni)
    return dni
  }
  const dar = (dni: string, s: Seccion, area: string) => { CUADRO.set(`${s.id}|${area}`, dni); carga[dni] = (carga[dni] ?? 0) + horasDe(s.grado)[area] }

  for (const s of secs) {
    if (GRADO[s.grado].nivel === 'inicial') { s.tutor = s.id === 'central-I5-A' ? '99200002' : nuevo(`Docente de ${s.nombre}`); if (s.tutor === '99200002') aqui.push(s.tutor) }
    else if (conTutor(s.grado)) { s.tutor = nuevo(`Docente y tutoría de ${s.nombre} de primaria`); for (const x of [...DE_AULA, TUTORIA.nombre]) dar(s.tutor, s, x) }
  }
  for (const { areas, dni } of ESPECIALIDADES) {
    const items = secs.filter((s) => GRADO[s.grado].nivel !== 'inicial').flatMap((s) => areas.filter((x) => horasDe(s.grado)[x] && !CUADRO.has(`${s.id}|${x}`)).map((area) => ({ s, area, h: horasDe(s.grado)[area] })))
    let resto = items
    if (sede === 'central' && dni) {
      aqui.push(dni)
      const suyas = items.filter((x) => FIJAS_PRUEBA.has(`${x.s.id}|${x.area}`))
      suyas.forEach((x) => dar(dni, x.s, x.area))
      resto = items.filter((x) => !suyas.includes(x))
      // Las cuentas de prueba conservan solo sus secciones; las demás completan sus horas
      if (!CUENTAS_DOCENTE.includes(dni)) resto = resto.filter((x) => (carga[dni] ?? 0) + x.h > 24 || (dar(dni, x.s, x.area), false))
    }
    const total = resto.reduce((n, x) => n + x.h, 0)
    if (!total) continue
    // Reparte en el menor número de docentes, con cargas parejas
    const n = Math.ceil(total / 24)
    for (let tope = Math.ceil(total / n); ; tope++) {
      const grupos: (typeof resto)[] = [[]]
      let suma = 0
      for (const x of resto) { if (suma + x.h > tope) { grupos.push([]); suma = 0 } grupos.at(-1)!.push(x); suma += x.h }
      if (grupos.length > n && tope < 24) continue
      for (const g of grupos) { const d = nuevo(`Docente de ${areas.find((x) => g.some((y) => y.area === x))}`, g[0].area); g.forEach((x) => dar(d, x.s, x.area)) }
      break
    }
  }
  // Tutorías: una por docente cuando se puede, entre quienes ya enseñan en la sección
  const tutorias: Record<string, number> = {}
  const pendientes = secs.filter((s) => !s.tutor).sort((x, y) => Number(y.id === 'central-P4-A') - Number(x.id === 'central-P4-A'))
  for (const s of pendientes) {
    const suyos = [...new Set(AREAS[GRADO[s.grado].nivel].map((x) => CUADRO.get(`${s.id}|${x.nombre}`)!))]
    const libres = suyos.filter((x) => carga[x] + 2 <= MAX_HORAS && !CUENTAS_DOCENTE.includes(x)).sort((x, y) => (tutorias[x] ?? 0) - (tutorias[y] ?? 0) || carga[x] - carga[y])
    s.tutor = s.id === 'central-P4-A' ? '99200001' : libres[0] ?? suyos[0]
    tutorias[s.tutor] = (tutorias[s.tutor] ?? 0) + 1
    dar(s.tutor, s, TUTORIA.nombre)
  }
  POR_SEDE.set(sede, aqui)
}
/** Docente de un área al empezar el año. En inicial, la docente del aula. */
export const docenteBase = (s: Seccion, area: string): string => CUADRO.get(`${s.id}|${area}`) ?? s.tutor
export const plantelDe = (sede: string): Empleado[] => (seccionesDe(sede), POR_SEDE.get(sede)!.map((x) => empleado(x)!))
