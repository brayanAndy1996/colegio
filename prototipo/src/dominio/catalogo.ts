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
]
/** Tutores de las demás secciones (nombres generados, sin cuenta en la prueba). */
const TUTORES = new Map<string, Empleado>()
export const empleado = (dni: string) => PERSONAL.find((x) => x.dni === dni) ?? TUTORES.get(dni)
const NOMBRE_AREA: Record<string, string> = Object.fromEntries(PERSONAL.filter((x) => x.area).map((x) => [x.area!, x.dni]))
NOMBRE_AREA['Personal Social'] = '99200009'
NOMBRE_AREA['Desarrollo Personal, Ciudadanía y Cívica'] = '99200009'
NOMBRE_AREA['Educación para el Trabajo'] = '99200004'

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

// ---------- Secciones ----------
const LETRAS: Record<string, Record<Nivel, number>> = {
  central: { inicial: 2, primaria: 2, secundaria: 2 },
  norte: { inicial: 1, primaria: 2, secundaria: 1 },
}
const AFORO: Record<Nivel, number> = { inicial: 24, primaria: 30, secundaria: 32 }
const AULA_INICIAL = ['Girasoles', 'Margaritas']

const yaHechas = new Map<string, Seccion[]>()
export function seccionesDe(sede: string): Seccion[] {
  if (!yaHechas.has(sede)) {
    const nuevas = crearSecciones(sede)
    yaHechas.set(sede, nuevas)
    nuevas.forEach((s, i) => {
      if (PERSONAL.some((x) => x.dni === s.tutor)) return
      const [nombres, ...ap] = GRADO[s.grado].nivel === 'inicial' ? `${DOCENTES[(i + semilla(sede)) % 30].split(' ')[0]} ${DOCENTES[(i * 7 + semilla(sede) + 13) % 30].split(' ')[1]}`.split(' ') : docenteDe(s, 'Comunicación').split(' ')
      TUTORES.set(s.tutor, e(s.tutor, nombres, ap.join(' '), 'docente', `Tutoría de ${s.nombre}`))
    })
  }
  return yaHechas.get(sede)!
}
function crearSecciones(sede: string): Seccion[] {
  return GRADOS.flatMap((gr) => {
    const n = LETRAS[sede]?.[gr.nivel] ?? 1
    return Array.from({ length: n }, (_, i): Seccion => {
      const letra = 'AB'[i]
      const id = `${sede}-${gr.id}-${letra}`
      const tutor = id === 'central-P4-A' ? '99200001' : id === 'central-I5-A' ? '99200002' : `991${String(semilla(id) % 100000).padStart(5, '0')}`
      return {
        id, sede, grado: gr.id, letra, aforo: AFORO[gr.nivel], tutor,
        nombre: gr.nivel === 'inicial' ? `${gr.nombre} ${AULA_INICIAL[i]}` : `${gr.corto} ${letra}`,
        aula: gr.nivel === 'inicial' ? `Aula ${AULA_INICIAL[i]}` : `Aula ${gr.nivel === 'primaria' ? 2 : 3}0${(+gr.id[1] - 1) * n + i + 1}`,
      }
    })
  })
}
export function secciones(c: Config): Seccion[] {
  return c.sedes.flatMap((s) => seccionesDe(s.id)).filter((s) => c.niveles[GRADO[s.grado].nivel])
}
/** Ocupación inicial de cada sección: algunas llenas, otras con pocas vacantes. */
export const ocupacionInicial = (s: Seccion) =>
  !SEDES_BASE.some((x) => x.id === s.sede) ? 0 : s.id === 'central-P4-A' ? 27 : s.id === 'central-S2-B' ? 30 : s.aforo - Math.floor(azar(`oc${s.id}`) * 7)

const DOCENTES = ['Ana Bravo', 'Luis Tello', 'Karina Soto', 'Percy Vilca', 'Silvia Luna', 'Hugo Reyes', 'Norma Pinto', 'Edwin Poma', 'Pilar Núñez', 'Walter Lazo', 'Flor Aguilar', 'César Palomino', 'Julia Yupanqui', 'Freddy Bravo', 'Roxana Díaz', 'Óscar Medina', 'Maribel Cruz', 'Rubén Ayala', 'Gladys Neyra', 'Marco Huerta', 'Verónica Salas', 'Julio Coronado', 'Yesenia Poma', 'Víctor Lozano', 'Carmen Ochoa', 'Raúl Abanto', 'Elizabeth Ríos', 'Wilmer Zapata', 'Jessica Campos', 'José Villanueva']
const nombreDocente = (n: number) => `${DOCENTES[n % DOCENTES.length]}${n >= DOCENTES.length ? ` ${'ABCDEFGHJLMNPRSTVWYZIKOQUX'[Math.floor(n / DOCENTES.length) % 26]}.` : ''}`
const DE_LA_PRUEBA = ['central-P4-A', 'central-P4-B', 'central-S2-B', 'central-P5-A']
/** Lugar de la sección en su grupo de 4: cada grupo comparte docentes y rota sus horas para que no se crucen. */
function turno(s: Seccion) {
  const k = DE_LA_PRUEBA.indexOf(s.id)
  if (k >= 0) return { grupo: -1, k }
  const nivel = GRADO[s.grado].nivel
  const i = seccionesDe(s.sede).filter((x) => GRADO[x.grado].nivel === nivel && !DE_LA_PRUEBA.includes(x.id)).findIndex((x) => x.id === s.id)
  return { grupo: Math.floor(i / 4), k: i % 4 }
}
export function docenteDe(s: Seccion, area: string): string {
  const nivel = GRADO[s.grado].nivel
  const nombre = (dni: string) => { const x = empleado(dni)!; return `${x.nombres} ${x.apellidos.split(' ')[0]}` }
  if (nivel === 'inicial') return nombre(s.tutor)
  const { grupo } = turno(s)
  if (grupo < 0 && (nivel === 'primaria' || ['Matemática', 'Inglés', 'Ciencias Sociales'].includes(area))) return nombre(NOMBRE_AREA[area] ?? s.tutor)
  // Un docente distinto por sede, nivel, grupo y área
  const orden = SEDES_BASE.findIndex((x) => x.id === s.sede) * 97 + (nivel === 'primaria' ? 0 : 41) + (grupo + 1) * 11 + AREAS[nivel].findIndex((x) => x.nombre === area)
  return nombreDocente(orden)
}
/** Secciones a cargo de un docente en la prueba. */
export const SECCIONES_DOCENTE: Record<string, { seccion: string; inicio: string; fin: string }[]> = {
  '99200001': [
    { seccion: 'central-P4-A', inicio: '8:00', fin: '9:30' },
    { seccion: 'central-P4-B', inicio: '9:30', fin: '10:15' },
    { seccion: 'central-S2-B', inicio: '10:35', fin: '12:05' },
    { seccion: 'central-P5-A', inicio: '12:05', fin: '13:35' },
  ],
  '99200002': [{ seccion: 'central-I5-A', inicio: '8:00', fin: '12:30' }],
}

// ---------- Horarios ----------
export interface Bloque { inicio: string; fin: string; area: string; docente: string; aula: string; color: Tono }
const BLOQUES = [['8:00', '9:30'], ['9:30', '10:15'], ['10:35', '12:05'], ['12:05', '13:35']]
const PLAN: Record<'primaria' | 'secundaria', string[][]> = {
  primaria: [
    ['Matemática', 'Comunicación', 'Ciencia y Tecnología', 'Inglés'],
    ['Comunicación', 'Personal Social', 'Matemática', 'Educación Física'],
    ['Ciencia y Tecnología', 'Inglés', 'Personal Social', 'Arte y Cultura'],
    ['Comunicación', 'Matemática', 'Educación Religiosa', 'Educación Física'],
    ['Matemática', 'Inglés', 'Comunicación', 'Arte y Cultura'],
  ],
  secundaria: [
    ['Comunicación', 'Inglés', 'Matemática', 'Ciencias Sociales'],
    ['Ciencia y Tecnología', 'Educación Religiosa', 'Comunicación', 'Matemática'],
    ['Desarrollo Personal, Ciudadanía y Cívica', 'Inglés', 'Educación Física', 'Arte y Cultura'],
    ['Matemática', 'Comunicación', 'Ciencia y Tecnología', 'Educación para el Trabajo'],
    ['Ciencias Sociales', 'Matemática', 'Educación para el Trabajo', 'Desarrollo Personal, Ciudadanía y Cívica'],
  ],
}
/** Horario de una sección para el día 1 (lunes) a 5 (viernes). */
export function horarioDe(s: Seccion, dia: number): Bloque[] {
  const nivel = GRADO[s.grado].nivel
  const recreo: Bloque = { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' }
  if (nivel === 'inicial') {
    const t = docenteDe(s, '')
    const ar = (n: number) => AREAS.inicial[n % 5]
    return [
      { inicio: '8:00', fin: '8:45', area: 'Juego libre en sectores', docente: t, aula: s.aula, color: 'mint' },
      { inicio: '8:45', fin: '10:15', area: ar(dia).nombre, docente: t, aula: s.aula, color: ar(dia).color },
      { ...recreo, area: 'Lonchera y recreo' },
      { inicio: '10:35', fin: '12:30', area: ar(dia + 2).nombre, docente: t, aula: s.aula, color: ar(dia + 2).color },
    ]
  }
  const { k } = turno(s)
  const plan = PLAN[nivel][dia - 1]
  const mate = plan.indexOf('Matemática')
  // La rotación deja la misma área en horas distintas dentro de cada grupo de secciones
  const giro = (k + (mate >= 0 ? dia - 1 - mate : 0) + 8) % 4
  const r = BLOQUES.map(([inicio, fin], i): Bloque => {
    const ar = AREAS[nivel].find((x) => x.nombre === plan[(i - giro + 4) % 4])!
    return { inicio, fin, area: ar.nombre, docente: docenteDe(s, ar.nombre), aula: ar.nombre === 'Educación Física' ? 'Losa deportiva' : s.aula, color: ar.color }
  })
  return [...r.slice(0, 2), recreo, ...r.slice(2)]
}
/** Revisa que ningún docente tenga dos secciones a la misma hora y suma sus horas de clase. */
export function revisarHorario(secs: Seccion[]) {
  const usados = new Map<string, string>()
  const horas: Record<string, { horas: number; area: string; secciones: Set<string> }> = {}
  const cruces: string[] = []
  for (const s of secs) for (let d = 1; d <= 5; d++) for (const b of horarioDe(s, d)) {
    if (!b.docente) continue
    const k = `${s.sede}|${b.docente}|${d}|${b.inicio}`
    if (usados.has(k)) cruces.push(`${b.docente}: ${usados.get(k)} y ${s.nombre}, día ${d}, ${b.inicio}`)
    usados.set(k, s.nombre)
    const h = (horas[`${b.docente}`] ??= { horas: 0, area: b.area, secciones: new Set() })
    const [x, y] = [b.inicio, b.fin].map((t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]))
    h.horas += (y - x) / 45
    h.secciones.add(s.id)
  }
  return { cruces, horas }
}
