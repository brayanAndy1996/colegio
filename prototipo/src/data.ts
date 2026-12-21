// Datos de ejemplo del prototipo. Todo es ficticio.
// "Hoy" en el prototipo: lunes 17 de mayo de 2027 (año escolar 2027, II bimestre).

export type Nivel = 'inicial' | 'primaria' | 'secundaria'
export type Rol = 'apoderado' | 'docente' | 'direccion'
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
