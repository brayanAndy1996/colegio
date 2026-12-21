// Datos de ejemplo del prototipo. Todo es ficticio.
// "Hoy" en el prototipo: lunes 17 de mayo de 2027 (año escolar 2027, II bimestre).

export type Nivel = 'inicial' | 'primaria' | 'secundaria'
export type Rol = 'apoderado' | 'alumno' | 'docente' | 'direccion'
export type Gestion = 'privada' | 'publica'
export type Periodo = 'bimestre' | 'trimestre'

export const HOY = { dia: 17, mes: 5, anio: 2027, texto: 'Lunes 17 de mayo' }

export const NIVEL_NOMBRE: Record<Nivel, string> = {
  inicial: 'Inicial',
  primaria: 'Primaria',
  secundaria: 'Secundaria',
}

export interface Sede {
  id: string
  nombre: string
  distrito: string
  alumnos: number
  color: 'lav' | 'peach' | 'mint' | 'sky'
}

export const SEDES_BASE: Sede[] = [
  { id: 'central', nombre: 'Sede Central', distrito: 'San Borja', alumnos: 742, color: 'lav' },
  { id: 'norte', nombre: 'Sede Norte', distrito: 'Los Olivos', alumnos: 518, color: 'peach' },
  { id: 'sur', nombre: 'Sede Sur', distrito: 'Chorrillos', alumnos: 386, color: 'mint' },
]

/** Escala de calificación por grado, según lo anunciado para 2027 (configurable). */
export type Escala = 'vigesimal' | 'literal'

export interface Hijo {
  id: string
  nombre: string
  apellidos: string
  nivel: Nivel
  grado: string
  seccion: string
  escala: Escala
  racha: number
  asistencia: number
  color: 'lav' | 'peach' | 'mint'
}

export const HIJOS: Hijo[] = [
  { id: 'mateo', nombre: 'Mateo', apellidos: 'Huamán Quispe', nivel: 'primaria', grado: '4.° grado', seccion: 'A', escala: 'vigesimal', racha: 18, asistencia: 96, color: 'lav' },
  { id: 'valentina', nombre: 'Valentina', apellidos: 'Huamán Quispe', nivel: 'inicial', grado: '5 años', seccion: 'Girasoles', escala: 'literal', racha: 4, asistencia: 91, color: 'peach' },
  { id: 'sofia', nombre: 'Sofía', apellidos: 'Huamán Quispe', nivel: 'secundaria', grado: '2.° año', seccion: 'B', escala: 'vigesimal', racha: 26, asistencia: 98, color: 'mint' },
]

export const APODERADO = { nombre: 'Rosa', apellidos: 'Quispe Mamani', iniciales: 'RQ' }
export const DOCENTE = { nombre: 'Carlos', apellidos: 'Mendoza Rojas', iniciales: 'CM', area: 'Matemática' }
export const DIRECTORA = { nombre: 'Patricia', apellidos: 'Salazar Vega', iniciales: 'PS', cargo: 'Directora general' }

// ---------- Asistencia ----------
export type EstadoAsistencia = 'presente' | 'tardanza' | 'falta' | 'justificada'

/** Asistencia de mayo 2027 por hijo (día -> estado). Los fines de semana no se listan. */
export const ASISTENCIA_MAYO: Record<string, Record<number, EstadoAsistencia>> = {
  mateo: { 3: 'presente', 4: 'presente', 5: 'presente', 6: 'tardanza', 7: 'presente', 10: 'presente', 11: 'presente', 12: 'presente', 13: 'presente', 14: 'presente', 17: 'presente' },
  valentina: { 3: 'presente', 4: 'falta', 5: 'presente', 6: 'presente', 7: 'tardanza', 10: 'presente', 11: 'justificada', 12: 'presente', 13: 'presente', 14: 'presente', 17: 'presente' },
  sofia: { 3: 'presente', 4: 'presente', 5: 'presente', 6: 'presente', 7: 'presente', 10: 'presente', 11: 'presente', 12: 'tardanza', 13: 'presente', 14: 'presente', 17: 'presente' },
}

// ---------- Notas ----------
export interface Competencia {
  nombre: string
  notas: (number | null)[] // por periodo
  literal?: ('AD' | 'A' | 'B' | 'C' | null)[]
}
export interface AreaNotas {
  area: string
  color: 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral'
  docente: string
  competencias: Competencia[]
}

export const NOTAS: Record<string, AreaNotas[]> = {
  mateo: [
    { area: 'Matemática', color: 'lav', docente: 'Carlos Mendoza', competencias: [
      { nombre: 'Resuelve problemas de cantidad', notas: [17, 18, null, null] },
      { nombre: 'Resuelve problemas de regularidad, equivalencia y cambio', notas: [15, 16, null, null] },
      { nombre: 'Resuelve problemas de forma, movimiento y localización', notas: [16, null, null, null] },
      { nombre: 'Resuelve problemas de gestión de datos e incertidumbre', notas: [18, null, null, null] },
    ] },
    { area: 'Comunicación', color: 'peach', docente: 'Lucía Paredes', competencias: [
      { nombre: 'Se comunica oralmente en su lengua materna', notas: [16, 17, null, null] },
      { nombre: 'Lee diversos tipos de textos escritos', notas: [14, 15, null, null] },
      { nombre: 'Escribe diversos tipos de textos', notas: [13, null, null, null] },
    ] },
    { area: 'Ciencia y Tecnología', color: 'mint', docente: 'Jorge Ríos', competencias: [
      { nombre: 'Indaga mediante métodos científicos', notas: [15, 16, null, null] },
      { nombre: 'Explica el mundo físico basándose en conocimientos científicos', notas: [14, null, null, null] },
      { nombre: 'Diseña y construye soluciones tecnológicas', notas: [17, null, null, null] },
    ] },
    { area: 'Personal Social', color: 'sky', docente: 'Lucía Paredes', competencias: [
      { nombre: 'Construye su identidad', notas: [17, null, null, null] },
      { nombre: 'Convive y participa democráticamente', notas: [18, null, null, null] },
      { nombre: 'Construye interpretaciones históricas', notas: [15, null, null, null] },
    ] },
    { area: 'Inglés', color: 'rose', docente: 'Andrea Flores', competencias: [
      { nombre: 'Se comunica oralmente en inglés', notas: [12, 13, null, null] },
      { nombre: 'Lee diversos tipos de textos en inglés', notas: [11, null, null, null] },
    ] },
    { area: 'Arte y Cultura', color: 'coral', docente: 'Miguel Torres', competencias: [
      { nombre: 'Aprecia de manera crítica manifestaciones artístico-culturales', notas: [18, null, null, null] },
      { nombre: 'Crea proyectos desde los lenguajes artísticos', notas: [19, null, null, null] },
    ] },
  ],
  sofia: [
    { area: 'Matemática', color: 'lav', docente: 'Carlos Mendoza', competencias: [
      { nombre: 'Resuelve problemas de cantidad', notas: [18, 19, null, null] },
      { nombre: 'Resuelve problemas de regularidad, equivalencia y cambio', notas: [17, null, null, null] },
    ] },
    { area: 'Comunicación', color: 'peach', docente: 'Elena Cárdenas', competencias: [
      { nombre: 'Lee diversos tipos de textos escritos', notas: [17, 18, null, null] },
      { nombre: 'Escribe diversos tipos de textos', notas: [16, null, null, null] },
    ] },
    { area: 'Ciencia y Tecnología', color: 'mint', docente: 'Jorge Ríos', competencias: [
      { nombre: 'Indaga mediante métodos científicos', notas: [16, 17, null, null] },
    ] },
    { area: 'Ciencias Sociales', color: 'sky', docente: 'Raúl Benites', competencias: [
      { nombre: 'Construye interpretaciones históricas', notas: [15, null, null, null] },
      { nombre: 'Gestiona responsablemente el espacio y el ambiente', notas: [16, null, null, null] },
    ] },
    { area: 'Inglés', color: 'rose', docente: 'Andrea Flores', competencias: [
      { nombre: 'Se comunica oralmente en inglés', notas: [18, null, null, null] },
    ] },
  ],
  valentina: [
    { area: 'Personal Social', color: 'sky', docente: 'Milagros Soto', competencias: [
      { nombre: 'Construye su identidad', notas: [], literal: ['A', 'A', null, null] },
      { nombre: 'Convive y participa democráticamente', notas: [], literal: ['B', 'A', null, null] },
    ] },
    { area: 'Psicomotriz', color: 'mint', docente: 'Milagros Soto', competencias: [
      { nombre: 'Se desenvuelve de manera autónoma a través de su motricidad', notas: [], literal: ['AD', null, null, null] },
    ] },
    { area: 'Comunicación', color: 'peach', docente: 'Milagros Soto', competencias: [
      { nombre: 'Se comunica oralmente en su lengua materna', notas: [], literal: ['A', 'AD', null, null] },
      { nombre: 'Lee diversos tipos de textos', notas: [], literal: ['B', null, null, null] },
    ] },
    { area: 'Matemática', color: 'lav', docente: 'Milagros Soto', competencias: [
      { nombre: 'Resuelve problemas de cantidad', notas: [], literal: ['A', null, null, null] },
      { nombre: 'Resuelve problemas de forma, movimiento y localización', notas: [], literal: ['A', null, null, null] },
    ] },
  ],
}

export const CONDUCTA: Record<string, (number | string | null)[]> = {
  mateo: [17, null, null, null],
  sofia: [19, null, null, null],
  valentina: ['A', null, null, null],
}

// ---------- Tareas ----------
export type EstadoTarea = 'pendiente' | 'entregada' | 'revisada'
export interface Tarea {
  id: string
  hijo: string
  area: string
  color: 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral'
  titulo: string
  detalle: string
  entrega: string
  diasRestantes: number
  estado: EstadoTarea
  nota?: number | string
}

export const TAREAS: Tarea[] = [
  { id: 't1', hijo: 'mateo', area: 'Matemática', color: 'lav', titulo: 'Fracciones homogéneas', detalle: 'Resolver los ejercicios 1 al 12 de la página 48 del cuaderno de trabajo y explicar el ejercicio 12 con un dibujo.', entrega: 'Mañana, 8:00 a. m.', diasRestantes: 1, estado: 'pendiente' },
  { id: 't2', hijo: 'mateo', area: 'Comunicación', color: 'peach', titulo: 'Leyenda de mi región', detalle: 'Escribir una leyenda corta (una página) sobre la región de un familiar. Puede llevar ilustración.', entrega: 'Jueves 20', diasRestantes: 3, estado: 'pendiente' },
  { id: 't3', hijo: 'mateo', area: 'Ciencia y Tecnología', color: 'mint', titulo: 'Germinador de frijol', detalle: 'Registrar con fotos el crecimiento del frijol durante 5 días.', entrega: 'Viernes 21', diasRestantes: 4, estado: 'pendiente' },
  { id: 't4', hijo: 'mateo', area: 'Inglés', color: 'rose', titulo: 'My family tree', detalle: 'Árbol genealógico con 8 miembros y una oración por cada uno.', entrega: 'Entregada el 14 de mayo', diasRestantes: 0, estado: 'entregada' },
  { id: 't5', hijo: 'mateo', area: 'Personal Social', color: 'sky', titulo: 'Línea de tiempo personal', detalle: 'Seis momentos importantes de tu vida con fotos o dibujos.', entrega: 'Revisada el 12 de mayo', diasRestantes: 0, estado: 'revisada', nota: 18 },
  { id: 't6', hijo: 'mateo', area: 'Matemática', color: 'lav', titulo: 'Problemas con dinero', detalle: 'Ficha 6: compras en el mercado.', entrega: 'Revisada el 10 de mayo', diasRestantes: 0, estado: 'revisada', nota: 17 },
  { id: 't7', hijo: 'valentina', area: 'Comunicación', color: 'peach', titulo: 'Mi cuento favorito', detalle: 'Traer el cuento favorito de casa para contarlo en ronda.', entrega: 'Miércoles 19', diasRestantes: 2, estado: 'pendiente' },
  { id: 't8', hijo: 'valentina', area: 'Psicomotriz', color: 'mint', titulo: 'Ropa cómoda', detalle: 'Venir con buzo para la actividad en el patio.', entrega: 'Revisada el 13 de mayo', diasRestantes: 0, estado: 'revisada', nota: 'A' },
  { id: 't9', hijo: 'sofia', area: 'Matemática', color: 'lav', titulo: 'Ecuaciones lineales', detalle: 'Práctica dirigida 4: problemas 1 al 15.', entrega: 'Mañana, 8:00 a. m.', diasRestantes: 1, estado: 'pendiente' },
  { id: 't10', hijo: 'sofia', area: 'Ciencias Sociales', color: 'sky', titulo: 'Ensayo: cultura Caral', detalle: 'Ensayo de 2 páginas con 3 fuentes.', entrega: 'Viernes 21', diasRestantes: 4, estado: 'pendiente' },
  { id: 't11', hijo: 'sofia', area: 'Inglés', color: 'rose', titulo: 'Podcast en parejas', detalle: 'Grabar 3 minutos sobre hábitos saludables.', entrega: 'Entregada el 15 de mayo', diasRestantes: 0, estado: 'entregada' },
]

// ---------- Pagos ----------
export type EstadoPago = 'pagado' | 'pendiente' | 'vencido' | 'programado'
export interface Pago {
  id: string
  concepto: string
  monto: number
  vence: string
  estado: EstadoPago
  comprobante?: string
}

const MESES = ['Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']

const VENCE = ['31 mar', '30 abr', '31 may', '30 jun', '31 jul', '31 ago', '30 set', '31 oct', '30 nov', '17 dic']

/** Cronograma 2027: matrícula (no mayor a una pensión) y 10 pensiones de marzo a diciembre. */
export function cronograma(monto: number, serie: number): Pago[] {
  return [
    { id: 'mat', concepto: 'Matrícula 2027', monto, vence: '28 feb', estado: 'pagado', comprobante: `B001-00${serie}` },
    ...MESES.map((m, i): Pago => ({
      id: `p${i}`,
      concepto: `Pensión de ${m.toLowerCase()}`,
      monto,
      vence: VENCE[i],
      estado: i < 2 ? 'pagado' : i === 2 ? 'pendiente' : 'programado',
      comprobante: i < 2 ? `B001-00${serie + 120 + i * 117}` : undefined,
    })),
  ]
}

export const PENSION_NIVEL: Record<Nivel, number> = { inicial: 420, primaria: 480, secundaria: 520 }

export const PAGOS_BASE: Record<string, Pago[]> = {
  mateo: cronograma(PENSION_NIVEL.primaria, 4512),
  valentina: cronograma(PENSION_NIVEL.inicial, 4513),
  sofia: cronograma(PENSION_NIVEL.secundaria, 4514),
}

// ---------- Comunicados ----------
export interface Comunicado {
  id: string
  titulo: string
  resumen: string
  cuerpo: string
  de: string
  fecha: string
  tipo: 'general' | 'aula' | 'urgente' | 'autorizacion'
  leido: boolean
}

export const COMUNICADOS: Comunicado[] = [
  { id: 'c1', titulo: 'Autorización: visita al Museo de Sitio', resumen: '4.° grado · viernes 28 de mayo', cuerpo: 'Los alumnos de 4.° grado visitarán un museo de sitio el viernes 28 de mayo de 8:30 a. m. a 12:30 p. m. El traslado es en bus contratado por el colegio. Necesitamos su autorización antes del miércoles 26.', de: 'Coordinación de Primaria', fecha: 'Hoy, 7:12 a. m.', tipo: 'autorizacion', leido: false },
  { id: 'c2', titulo: 'Simulacro de sismo', resumen: 'Jueves 20 de mayo, 10:00 a. m.', cuerpo: 'Realizaremos un simulacro de evacuación por sismo. Recuerde actualizar el contacto de emergencia en la ficha de su hijo.', de: 'Dirección', fecha: 'Ayer', tipo: 'urgente', leido: false },
  { id: 'c3', titulo: 'Reunión de padres 4.° A', resumen: 'Viernes 21 de mayo, 6:00 p. m.', cuerpo: 'Revisaremos los resultados del I bimestre y el plan del II bimestre. La reunión es presencial en el aula 204.', de: 'Lucía Paredes, tutora 4.° A', fecha: '14 may', tipo: 'aula', leido: true },
  { id: 'c4', titulo: 'Libretas del I bimestre disponibles', resumen: 'Puede descargarlas desde la app', cuerpo: 'Las libretas del I bimestre ya están publicadas en la sección Notas.', de: 'Secretaría académica', fecha: '12 may', tipo: 'general', leido: true },
]

// ---------- Horario ----------
export interface Bloque {
  inicio: string
  fin: string
  area: string
  docente: string
  aula: string
  color: 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral' | 'gris'
}

export const HORARIO_MATEO: Record<string, Bloque[]> = {
  L: [
    { inicio: '7:45', fin: '8:00', area: 'Formación', docente: 'Patio', aula: 'Patio central', color: 'gris' },
    { inicio: '8:00', fin: '9:30', area: 'Matemática', docente: 'Carlos Mendoza', aula: 'Aula 204', color: 'lav' },
    { inicio: '9:30', fin: '10:15', area: 'Comunicación', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'peach' },
    { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' },
    { inicio: '10:35', fin: '11:20', area: 'Inglés', docente: 'Andrea Flores', aula: 'Aula 204', color: 'rose' },
    { inicio: '11:20', fin: '12:50', area: 'Ciencia y Tecnología', docente: 'Jorge Ríos', aula: 'Laboratorio 1', color: 'mint' },
    { inicio: '12:50', fin: '13:35', area: 'Arte y Cultura', docente: 'Miguel Torres', aula: 'Taller de arte', color: 'coral' },
  ],
  M: [
    { inicio: '8:00', fin: '9:30', area: 'Comunicación', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'peach' },
    { inicio: '9:30', fin: '10:15', area: 'Personal Social', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'sky' },
    { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' },
    { inicio: '10:35', fin: '12:05', area: 'Matemática', docente: 'Carlos Mendoza', aula: 'Aula 204', color: 'lav' },
    { inicio: '12:05', fin: '13:35', area: 'Educación Física', docente: 'Diego Campos', aula: 'Losa deportiva', color: 'mint' },
  ],
  X: [
    { inicio: '8:00', fin: '9:30', area: 'Ciencia y Tecnología', docente: 'Jorge Ríos', aula: 'Laboratorio 1', color: 'mint' },
    { inicio: '9:30', fin: '10:15', area: 'Inglés', docente: 'Andrea Flores', aula: 'Aula 204', color: 'rose' },
    { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' },
    { inicio: '10:35', fin: '12:05', area: 'Matemática', docente: 'Carlos Mendoza', aula: 'Aula 204', color: 'lav' },
    { inicio: '12:05', fin: '13:35', area: 'Tutoría', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'sky' },
  ],
  J: [
    { inicio: '8:00', fin: '9:30', area: 'Comunicación', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'peach' },
    { inicio: '9:30', fin: '10:15', area: 'Educación Religiosa', docente: 'Rosa Medina', aula: 'Aula 204', color: 'coral' },
    { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' },
    { inicio: '10:35', fin: '12:05', area: 'Personal Social', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'sky' },
    { inicio: '12:05', fin: '13:35', area: 'Matemática', docente: 'Carlos Mendoza', aula: 'Aula 204', color: 'lav' },
  ],
  V: [
    { inicio: '8:00', fin: '9:30', area: 'Educación Física', docente: 'Diego Campos', aula: 'Losa deportiva', color: 'mint' },
    { inicio: '9:30', fin: '10:15', area: 'Inglés', docente: 'Andrea Flores', aula: 'Aula 204', color: 'rose' },
    { inicio: '10:15', fin: '10:35', area: 'Recreo', docente: '', aula: '', color: 'gris' },
    { inicio: '10:35', fin: '12:05', area: 'Comunicación', docente: 'Lucía Paredes', aula: 'Aula 204', color: 'peach' },
    { inicio: '12:05', fin: '13:35', area: 'Arte y Cultura', docente: 'Miguel Torres', aula: 'Taller de arte', color: 'coral' },
  ],
}

// ---------- Docente ----------
export interface ClaseHoy {
  id: string
  inicio: string
  fin: string
  seccion: string
  nivel: Nivel
  aula: string
  alumnos: number
  estado: 'hecha' | 'ahora' | 'proxima'
}

export const CLASES_DOCENTE: ClaseHoy[] = [
  { id: 'k1', inicio: '8:00', fin: '9:30', seccion: '4.° A', nivel: 'primaria', aula: 'Aula 204', alumnos: 28, estado: 'hecha' },
  { id: 'k2', inicio: '9:30', fin: '11:00', seccion: '4.° B', nivel: 'primaria', aula: 'Aula 205', alumnos: 27, estado: 'ahora' },
  { id: 'k3', inicio: '11:20', fin: '12:50', seccion: '2.° B', nivel: 'secundaria', aula: 'Aula 302', alumnos: 30, estado: 'proxima' },
  { id: 'k4', inicio: '12:50', fin: '13:35', seccion: '5 años', nivel: 'inicial', aula: 'Aula Girasoles', alumnos: 20, estado: 'proxima' },
]

export const ALUMNOS_SECCION = [
  'Abanto Ríos, Luciana', 'Cárdenas Lazo, Thiago', 'Chávez Poma, Camila', 'Condori Vilca, Adrián',
  'Espinoza Huerta, Valeria', 'Flores Ccama, Sebastián', 'García Neyra, Daniela', 'Gutiérrez Salas, Leonardo',
  'Huamán Quispe, Mateo', 'Mamani Torres, Ariana', 'Mendoza Reyes, Joaquín', 'Paredes Luna, Fernanda',
  'Quispe Ayala, Gael', 'Ramírez Coronado, Isabella', 'Rojas Velásquez, Santiago', 'Salazar Pinto, Mía',
  'Torres Huamaní, Matías', 'Vargas Lozano, Antonella', 'Villanueva Ochoa, Rodrigo', 'Zapata Ccori, Emma',
]

// ---------- Dirección ----------
export const KPI_SEDE: Record<string, { asistencia: number; alumnos: number; docentes: number; morosidad: number; incidencias: number }> = {
  todas: { asistencia: 94, alumnos: 1646, docentes: 112, morosidad: 11, incidencias: 7 },
  central: { asistencia: 95, alumnos: 742, docentes: 49, morosidad: 9, incidencias: 3 },
  norte: { asistencia: 93, alumnos: 518, docentes: 36, morosidad: 13, incidencias: 2 },
  sur: { asistencia: 92, alumnos: 386, docentes: 27, morosidad: 12, incidencias: 2 },
}

export const ASISTENCIA_SEMANA = [
  { dia: 'L', valor: 95 },
  { dia: 'M', valor: 93 },
  { dia: 'X', valor: 96 },
  { dia: 'J', valor: 91 },
  { dia: 'V', valor: 89 },
]

export const ALERTAS = [
  { alumno: 'Gael Quispe Ayala', seccion: '4.° B · Primaria', motivo: '4 faltas sin justificar en mayo', tipo: 'asistencia' as const },
  { alumno: 'Camila Chávez Poma', seccion: '2.° B · Secundaria', motivo: 'Bajó 4 puntos en Matemática', tipo: 'notas' as const },
  { alumno: 'Thiago Cárdenas Lazo', seccion: '5 años · Inicial', motivo: 'Incidencia registrada el 14 de mayo', tipo: 'convivencia' as const },
]

// ---------- Ficha del alumno y recojo seguro ----------
export interface Autorizado {
  id: string
  nombre: string
  parentesco: string
  dni: string
  celular: string
}

export const AUTORIZADOS: Autorizado[] = [
  { id: 'a1', nombre: 'Rosa Quispe Mamani', parentesco: 'Madre', dni: '45781236', celular: '987 654 321' },
  { id: 'a2', nombre: 'Julio Huamán Torres', parentesco: 'Padre', dni: '43125987', celular: '976 543 210' },
  { id: 'a3', nombre: 'Carmen Mamani Ccori', parentesco: 'Abuela', dni: '09876543', celular: '965 432 109' },
]

export const SALUD: Record<string, { sangre: string; alergias: string[]; seguro: string; condiciones: string; peso: string; talla: string }> = {
  mateo: { sangre: 'O+', alergias: ['Penicilina'], seguro: 'EsSalud', condiciones: 'Ninguna', peso: '31 kg', talla: '1,36 m' },
  valentina: { sangre: 'O+', alergias: [], seguro: 'EsSalud', condiciones: 'Asma leve (inhalador en mochila)', peso: '19 kg', talla: '1,10 m' },
  sofia: { sangre: 'A+', alergias: ['Maní'], seguro: 'EsSalud', condiciones: 'Ninguna', peso: '48 kg', talla: '1,57 m' },
}

// ---------- Trámites ----------
export type EstadoTramite = 'recibido' | 'en proceso' | 'listo' | 'atendido'
export interface Tramite {
  id: string
  tipo: string
  detalle: string
  fecha: string
  estado: EstadoTramite
  codigo: string
}

export const TRAMITES: Tramite[] = [
  { id: 'tr1', tipo: 'Constancia de matrícula', detalle: 'Mateo · para EsSalud', fecha: '12 may', estado: 'listo', codigo: 'TR-2027-0412' },
  { id: 'tr2', tipo: 'Cita con la tutora', detalle: 'Lucía Paredes · 4.° A', fecha: '10 may', estado: 'atendido', codigo: 'TR-2027-0398' },
]

export const TIPOS_TRAMITE = [
  { id: 'constancia-estudios', t: 'Constancia de estudios', d: 'Lista en 2 días hábiles' },
  { id: 'constancia-matricula', t: 'Constancia de matrícula', d: 'Lista en 1 día hábil' },
  { id: 'certificado', t: 'Certificado de estudios', d: 'Lista en 5 días hábiles' },
  { id: 'cita', t: 'Cita con docente o tutora', d: 'Eliges fecha y hora' },
  { id: 'traslado', t: 'Solicitud de traslado', d: 'Inicia el proceso de salida' },
]

// ---------- Convivencia ----------
export type EstadoIncidencia = 'registrada' | 'en seguimiento' | 'cerrada'
export interface Incidencia {
  id: string
  fecha: string
  tipo: 'conducta' | 'violencia' | 'accidente' | 'otro'
  alumnos: string
  seccion: string
  descripcion: string
  registra: string
  estado: EstadoIncidencia
  siseve?: boolean
}

export const INCIDENCIAS: Incidencia[] = [
  { id: 'i1', fecha: '14 may', tipo: 'violencia', alumnos: 'Dos alumnos de 5 años', seccion: '5 años · Inicial', descripcion: 'Empujones repetidos durante el recreo.', registra: 'Milagros Soto', estado: 'en seguimiento', siseve: true },
  { id: 'i2', fecha: '12 may', tipo: 'conducta', alumnos: 'Un alumno de 2.° B', seccion: '2.° B · Secundaria', descripcion: 'Uso del celular durante la evaluación.', registra: 'Carlos Mendoza', estado: 'cerrada' },
  { id: 'i3', fecha: '7 may', tipo: 'accidente', alumnos: 'Una alumna de 4.° B', seccion: '4.° B · Primaria', descripcion: 'Caída en la losa deportiva. Atendida en tópico, se avisó a la familia.', registra: 'Diego Campos', estado: 'cerrada' },
]

// ---------- Directorio de alumnos ----------
export interface Estudiante {
  id: string
  nombre: string
  apellidos: string
  nivel: Nivel
  grado: string
  sede: string
  asistencia: number
  promedio: number | string
  deuda: number
  alerta?: string
}

export const ESTUDIANTES: Estudiante[] = [
  { id: 'mateo', nombre: 'Mateo', apellidos: 'Huamán Quispe', nivel: 'primaria', grado: '4.° A', sede: 'central', asistencia: 96, promedio: 15.7, deuda: 0 },
  { id: 'e2', nombre: 'Luciana', apellidos: 'Abanto Ríos', nivel: 'primaria', grado: '4.° A', sede: 'central', asistencia: 98, promedio: 17.2, deuda: 0 },
  { id: 'e3', nombre: 'Gael', apellidos: 'Quispe Ayala', nivel: 'primaria', grado: '4.° B', sede: 'central', asistencia: 81, promedio: 12.4, deuda: 960, alerta: '4 faltas sin justificar' },
  { id: 'e4', nombre: 'Camila', apellidos: 'Chávez Poma', nivel: 'secundaria', grado: '2.° B', sede: 'central', asistencia: 94, promedio: 13.1, deuda: 0, alerta: 'Bajó 4 puntos en Matemática' },
  { id: 'sofia', nombre: 'Sofía', apellidos: 'Huamán Quispe', nivel: 'secundaria', grado: '2.° B', sede: 'central', asistencia: 98, promedio: 17.3, deuda: 0 },
  { id: 'valentina', nombre: 'Valentina', apellidos: 'Huamán Quispe', nivel: 'inicial', grado: '5 años', sede: 'central', asistencia: 91, promedio: 'A', deuda: 0 },
  { id: 'e7', nombre: 'Thiago', apellidos: 'Cárdenas Lazo', nivel: 'inicial', grado: '5 años', sede: 'norte', asistencia: 90, promedio: 'B', deuda: 420, alerta: 'Incidencia del 14 de mayo' },
  { id: 'e8', nombre: 'Valeria', apellidos: 'Espinoza Huerta', nivel: 'secundaria', grado: '4.° A', sede: 'norte', asistencia: 97, promedio: 16.8, deuda: 0 },
  { id: 'e9', nombre: 'Leonardo', apellidos: 'Gutiérrez Salas', nivel: 'primaria', grado: '6.° A', sede: 'sur', asistencia: 95, promedio: 14.6, deuda: 480 },
  { id: 'e10', nombre: 'Ariana', apellidos: 'Mamani Torres', nivel: 'primaria', grado: '1.° B', sede: 'sur', asistencia: 99, promedio: 'AD', deuda: 0 },
  { id: 'e11', nombre: 'Joaquín', apellidos: 'Mendoza Reyes', nivel: 'secundaria', grado: '5.° A', sede: 'sur', asistencia: 92, promedio: 15.1, deuda: 1040 },
  { id: 'e12', nombre: 'Emma', apellidos: 'Zapata Ccori', nivel: 'inicial', grado: '3 años', sede: 'norte', asistencia: 88, promedio: 'A', deuda: 0 },
]

// ---------- Admisión 2028 ----------
export type EtapaPostulante = 'inscrito' | 'evaluacion' | 'admitido' | 'matriculado'
export interface Postulante {
  id: string
  nombre: string
  grado: string
  nivel: Nivel
  sede: string
  etapa: EtapaPostulante
  fecha: string
  hermano?: boolean
}

export const POSTULANTES: Postulante[] = [
  { id: 'p1', nombre: 'Renata Flores Ccama', grado: '3 años', nivel: 'inicial', sede: 'central', etapa: 'admitido', fecha: '10 may', hermano: true },
  { id: 'p2', nombre: 'Bruno Salas Neyra', grado: '3 años', nivel: 'inicial', sede: 'norte', etapa: 'evaluacion', fecha: '12 may' },
  { id: 'p3', nombre: 'Amaru Condori Vilca', grado: '1.° primaria', nivel: 'primaria', sede: 'central', etapa: 'inscrito', fecha: '15 may' },
  { id: 'p4', nombre: 'Kiara Lozano Pinto', grado: '1.° primaria', nivel: 'primaria', sede: 'sur', etapa: 'evaluacion', fecha: '13 may' },
  { id: 'p5', nombre: 'Dylan Ochoa Ramos', grado: '1.° secundaria', nivel: 'secundaria', sede: 'central', etapa: 'matriculado', fecha: '3 may' },
  { id: 'p6', nombre: 'Alessia Vega Huerta', grado: '4 años', nivel: 'inicial', sede: 'central', etapa: 'inscrito', fecha: '16 may', hermano: true },
]

export const VACANTES: { grado: string; nivel: Nivel; total: number; ocupadas: number }[] = [
  { grado: '3 años', nivel: 'inicial', total: 40, ocupadas: 26 },
  { grado: '4 años', nivel: 'inicial', total: 10, ocupadas: 7 },
  { grado: '1.° primaria', nivel: 'primaria', total: 20, ocupadas: 11 },
  { grado: 'Otros de primaria', nivel: 'primaria', total: 14, ocupadas: 3 },
  { grado: '1.° secundaria', nivel: 'secundaria', total: 25, ocupadas: 19 },
  { grado: 'Otros de secundaria', nivel: 'secundaria', total: 12, ocupadas: 4 },
]

// ---------- Cobranza y reclamos ----------
export const COBRANZA_MES = { esperado: 761_440, recaudado: 642_120, familias: 1_412, conDeuda: 158 }

export const DEUDA_NIVEL: { nivel: Nivel; pct: number; monto: number }[] = [
  { nivel: 'inicial', pct: 9, monto: 18_480 },
  { nivel: 'primaria', pct: 12, monto: 52_800 },
  { nivel: 'secundaria', pct: 11, monto: 48_040 },
]

export interface Reclamo {
  id: string
  codigo: string
  tipo: 'reclamo' | 'queja'
  asunto: string
  fecha: string
  diasHabilesRestantes: number
  estado: 'pendiente' | 'respondido'
}

export const RECLAMOS: Reclamo[] = [
  { id: 'r1', codigo: 'LR-2027-014', tipo: 'reclamo', asunto: 'Cobro duplicado de la pensión de abril', fecha: '5 may', diasHabilesRestantes: 7, estado: 'pendiente' },
  { id: 'r2', codigo: 'LR-2027-015', tipo: 'queja', asunto: 'Demora en la atención de secretaría', fecha: '11 may', diasHabilesRestantes: 11, estado: 'pendiente' },
  { id: 'r3', codigo: 'LR-2027-011', tipo: 'reclamo', asunto: 'Libro de texto no entregado', fecha: '20 abr', diasHabilesRestantes: 0, estado: 'respondido' },
]

// ---------- Biblioteca ----------
export interface Libro {
  id: string
  titulo: string
  autor: string
  categoria: 'Literatura peruana' | 'Literatura' | 'Ciencia' | 'Consulta'
  disponibles: number
  total: number
  color: 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral'
}

export const LIBROS: Libro[] = [
  { id: 'l1', titulo: 'Los ríos profundos', autor: 'José María Arguedas', categoria: 'Literatura peruana', disponibles: 0, total: 6, color: 'mint' },
  { id: 'l2', titulo: 'Paco Yunque', autor: 'César Vallejo', categoria: 'Literatura peruana', disponibles: 4, total: 8, color: 'peach' },
  { id: 'l3', titulo: 'El caballero Carmelo', autor: 'Abraham Valdelomar', categoria: 'Literatura peruana', disponibles: 3, total: 5, color: 'coral' },
  { id: 'l4', titulo: 'Tradiciones peruanas', autor: 'Ricardo Palma', categoria: 'Literatura peruana', disponibles: 2, total: 4, color: 'lav' },
  { id: 'l5', titulo: 'El principito', autor: 'Antoine de Saint-Exupéry', categoria: 'Literatura', disponibles: 5, total: 10, color: 'sky' },
  { id: 'l6', titulo: 'Mi planta de naranja lima', autor: 'José Mauro de Vasconcelos', categoria: 'Literatura', disponibles: 1, total: 4, color: 'mint' },
  { id: 'l7', titulo: 'Breve historia del tiempo', autor: 'Stephen Hawking', categoria: 'Ciencia', disponibles: 2, total: 2, color: 'lav' },
  { id: 'l8', titulo: 'Atlas del Perú', autor: 'Edición escolar', categoria: 'Consulta', disponibles: 6, total: 6, color: 'rose' },
]

export interface Prestamo { id: string; libro: string; vence: string; dias: number; renovado?: boolean }

export const PRESTAMOS: Prestamo[] = [{ id: 'pr1', libro: 'l1', vence: 'viernes 21 de mayo', dias: 4 }]

// ---------- Comedor y kiosko ----------
export const MENU_SEMANA = [
  { dia: 'Lun 17', plato: 'Ají de gallina con arroz', extra: 'Sopa de verduras', bebida: 'Chicha morada' },
  { dia: 'Mar 18', plato: 'Lentejas con pescado frito', extra: 'Ensalada fresca', bebida: 'Limonada' },
  { dia: 'Mié 19', plato: 'Seco de res con frejoles', extra: 'Crema de zapallo', bebida: 'Maracuyá' },
  { dia: 'Jue 20', plato: 'Arroz chaufa de pollo', extra: 'Sopa de quinua', bebida: 'Emoliente' },
  { dia: 'Vie 21', plato: 'Pescado a la plancha con puré', extra: 'Ensalada de pallares', bebida: 'Chicha morada' },
]

export interface Consumo { id: string; detalle: string; cuando: string; monto: number }

export const CONSUMOS: Consumo[] = [
  { id: 'k1', detalle: 'Almuerzo del día', cuando: 'Hoy, 1:10 p. m.', monto: 9 },
  { id: 'k2', detalle: 'Yogur y fruta', cuando: 'Hoy, 10:20 a. m.', monto: 4.5 },
  { id: 'k3', detalle: 'Almuerzo del día', cuando: 'Vie 14, 1:05 p. m.', monto: 9 },
  { id: 'k4', detalle: 'Recarga desde la app', cuando: 'Jue 13', monto: -50 },
]

// ---------- Movilidad ----------
export const RUTA_MOVILIDAD = {
  nombre: 'Ruta 3 · Surquillo – San Borja',
  conductor: 'Wilfredo Ramos',
  auxiliar: 'Gladys Torres',
  placa: 'BXR-482',
  celular: '955 210 774',
  paraderos: [
    { nombre: 'Av. Aviación cdra. 41', hora: '6:52 a. m.' },
    { nombre: 'Parque Reducto', hora: '7:01 a. m.' },
    { nombre: 'Av. Las Begonias 412 (casa)', hora: '7:09 a. m.', propio: true },
    { nombre: 'Av. San Luis cdra. 25', hora: '7:18 a. m.' },
    { nombre: 'Colegio · Sede Central', hora: '7:32 a. m.' },
  ],
}

// ---------- Tópico ----------
export interface Atencion { id: string; hora: string; alumno: string; seccion: string; motivo: string; accion: string; familia: boolean }

export const ATENCIONES_HOY: Atencion[] = [
  { id: 'at1', hora: '9:42 a. m.', alumno: 'Adrián Condori Vilca', seccion: '4.° A', motivo: 'Dolor de cabeza', accion: 'Reposo 15 minutos y agua. Volvió a clase.', familia: true },
  { id: 'at2', hora: '10:25 a. m.', alumno: 'Emma Zapata Ccori', seccion: '3 años', motivo: 'Raspón en la rodilla', accion: 'Limpieza y curita.', familia: true },
]

// ---------- Personal ----------
export interface Permiso { id: string; persona: string; cargo: string; tipo: string; fecha: string; detalle: string; estado: 'pendiente' | 'aprobado' | 'rechazado' }

export const PERMISOS: Permiso[] = [
  { id: 'pm1', persona: 'Andrea Flores', cargo: 'Docente de Inglés', tipo: 'Salud', fecha: 'Jue 20 · todo el día', detalle: 'Cita médica en EsSalud', estado: 'pendiente' },
  { id: 'pm2', persona: 'Jorge Ríos', cargo: 'Docente de Ciencia', tipo: 'Capacitación', fecha: 'Vie 21 · 8:00 a 11:00', detalle: 'Taller de la UGEL', estado: 'pendiente' },
  { id: 'pm3', persona: 'Carlos Mendoza', cargo: 'Docente de Matemática', tipo: 'Personal', fecha: 'Lun 10 · 12:00 a 13:35', detalle: 'Trámite bancario', estado: 'aprobado' },
]

export const MARCACIONES = [
  { dia: 'Lun 17', entrada: '7:21 a. m.', salida: '—', estado: 'a tiempo' },
  { dia: 'Vie 14', entrada: '7:18 a. m.', salida: '2:42 p. m.', estado: 'a tiempo' },
  { dia: 'Jue 13', entrada: '7:46 a. m.', salida: '2:40 p. m.', estado: 'tardanza' },
  { dia: 'Mié 12', entrada: '7:24 a. m.', salida: '2:45 p. m.', estado: 'a tiempo' },
  { dia: 'Mar 11', entrada: '7:20 a. m.', salida: '2:38 p. m.', estado: 'a tiempo' },
]

export const PERSONAL_HOY = { total: 112, presentes: 101, tardanzas: 4, permiso: 5, sinMarcar: 2 }

// ---------- Ambientes e inventario ----------
export interface Ambiente { id: string; nombre: string; capacidad: number; color: 'lav' | 'peach' | 'mint' | 'sky' }

export const AMBIENTES: Ambiente[] = [
  { id: 'lab', nombre: 'Laboratorio de ciencias', capacidad: 32, color: 'mint' },
  { id: 'comp', nombre: 'Sala de cómputo', capacidad: 30, color: 'sky' },
  { id: 'aud', nombre: 'Auditorio', capacidad: 180, color: 'lav' },
  { id: 'losa', nombre: 'Losa deportiva', capacidad: 60, color: 'peach' },
]

export const BLOQUES_DIA = ['8:00', '9:30', '11:20', '12:50']

export interface Reserva { id: string; ambiente: string; dia: string; bloque: string; quien: string }

export const RESERVAS: Reserva[] = [
  { id: 'rv1', ambiente: 'lab', dia: 'Mar 18', bloque: '8:00', quien: 'Jorge Ríos · 4.° A' },
  { id: 'rv2', ambiente: 'lab', dia: 'Mar 18', bloque: '11:20', quien: 'Jorge Ríos · 2.° B' },
  { id: 'rv3', ambiente: 'comp', dia: 'Mar 18', bloque: '9:30', quien: 'Andrea Flores · 5.° A' },
  { id: 'rv4', ambiente: 'aud', dia: 'Jue 20', bloque: '9:30', quien: 'Dirección · Simulacro' },
  { id: 'rv5', ambiente: 'comp', dia: 'Mié 19', bloque: '12:50', quien: 'Lucía Paredes · 4.° A' },
]

export const INVENTARIO = [
  { bien: 'Proyectores', total: 24, operativos: 22, ubicacion: 'Aulas y auditorio' },
  { bien: 'Laptops para alumnos', total: 60, operativos: 57, ubicacion: 'Sala de cómputo' },
  { bien: 'Microscopios', total: 16, operativos: 16, ubicacion: 'Laboratorio de ciencias' },
  { bien: 'Pizarras digitales', total: 8, operativos: 7, ubicacion: 'Aulas de secundaria' },
  { bien: 'Extintores', total: 18, operativos: 18, ubicacion: 'Todo el local · vencen en marzo 2028' },
]

// ---------- Horarios ----------
export const CARGA_DOCENTE = [
  { docente: 'Carlos Mendoza', area: 'Matemática', horas: 26, max: 30 },
  { docente: 'Lucía Paredes', area: 'Comunicación', horas: 28, max: 30 },
  { docente: 'Jorge Ríos', area: 'Ciencia y Tecnología', horas: 24, max: 30 },
  { docente: 'Andrea Flores', area: 'Inglés', horas: 30, max: 30 },
  { docente: 'Diego Campos', area: 'Educación Física', horas: 22, max: 30 },
]

// ---------- Reportes ----------
export const ASISTENCIA_MES: { mes: string; inicial: number; primaria: number; secundaria: number }[] = [
  { mes: 'Mar', inicial: 89, primaria: 95, secundaria: 94 },
  { mes: 'Abr', inicial: 91, primaria: 96, secundaria: 93 },
  { mes: 'May', inicial: 90, primaria: 94, secundaria: 92 },
]

export const PROMEDIO_AREA = [
  { area: 'Arte y Cultura', valor: 17.4 },
  { area: 'Personal Social', valor: 16.1 },
  { area: 'Ciencia y Tecnología', valor: 15.2 },
  { area: 'Comunicación', valor: 14.8 },
  { area: 'Matemática', valor: 14.1 },
  { area: 'Inglés', valor: 13.2 },
]
