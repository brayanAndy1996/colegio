// Utilidades del dominio: azar repetible, fechas del calendario escolar y validaciones.

/** Número repetible a partir de un texto (los datos de ejemplo salen siempre iguales). */
export function semilla(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}
export const azar = (s: string) => semilla(s) / 4294967296
export const elegir = <T,>(lista: T[], s: string): T => lista[semilla(s) % lista.length]

// ---------- Fechas (siempre en texto AAAA-MM-DD, sin zona horaria) ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const aFecha = (iso: string) => new Date(`${iso}T12:00:00Z`)
export const iso = (a: number, m: number, d: number) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export function sumarDias(f: string, n: number) {
  const d = aFecha(f)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** 0 = domingo … 6 = sábado */
export const diaSemana = (f: string) => aFecha(f).getUTCDay()
export const diasEntre = (a: string, b: string) => Math.round((aFecha(b).getTime() - aFecha(a).getTime()) / 86400000)
export const partes = (f: string) => ({ a: +f.slice(0, 4), m: +f.slice(5, 7), d: +f.slice(8, 10) })
export const nombreMes = (m: number) => MESES[m - 1]
/** Mes del año escolar en curso: fuera de marzo a diciembre se queda en el más cercano. */
export const mesEscolar = ({ hoy, anio }: { hoy: string; anio: number }) => (hoy > `${anio}-12-31` ? 12 : hoy < `${anio}-03-01` ? 3 : +hoy.slice(5, 7))
export const ultimoDia = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate()

/** Misma fecha n meses después; si ese mes es más corto, su último día. */
export function sumarMeses(f: string, n: number) {
  const { a, m, d } = partes(f)
  const t = a * 12 + m - 1 + n
  const [y, k] = [Math.floor(t / 12), (t % 12) + 1]
  return iso(y, k, Math.min(d, ultimoDia(y, k)))
}

export const fechaCorta = (f: string) => `${partes(f).d} ${MESES[partes(f).m - 1].slice(0, 3)}`
export const fechaMedia = (f: string) => `${DIAS[diaSemana(f)].slice(0, 3)} ${fechaCorta(f)}`
export const fechaLarga = (f: string) => `${DIAS[diaSemana(f)]} ${partes(f).d} de ${MESES[partes(f).m - 1]}`
export const fechaDoc = (f: string) => `${partes(f).d} de ${MESES[partes(f).m - 1]} de ${partes(f).a}`
export const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** "hoy", "ayer", "mañana" o la fecha corta. */
export function relativa(f: string, hoy: string) {
  const n = diasEntre(hoy, f)
  return n === 0 ? 'hoy' : n === -1 ? 'ayer' : n === 1 ? 'mañana' : fechaMedia(f)
}

// ---------- Calendario escolar ----------
/** Bloques lectivos. Los de 2027 son de la norma; los de 2028 son provisionales, con la misma estructura. */
export const BLOQUES_LECTIVOS = [
  { desde: '2027-03-08', hasta: '2027-07-23' },
  { desde: '2027-08-09', hasta: '2027-12-17' },
  { desde: '2028-03-13', hasta: '2028-07-21' },
  { desde: '2028-08-07', hasta: '2028-12-15' },
]
export const INICIO_CLASES = { 2027: '2027-03-08', 2028: '2028-03-13' }
export const FIN_CLASES = { 2027: '2027-12-17', 2028: '2028-12-15' }
/** Feriados nacionales que caen entre lunes y viernes. */
export const FERIADOS: Record<string, string> = {
  '2027-01-01': 'Año Nuevo',
  '2027-03-25': 'Jueves Santo',
  '2027-03-26': 'Viernes Santo',
  '2027-06-07': 'Batalla de Arica',
  '2027-06-29': 'San Pedro y San Pablo',
  '2027-07-23': 'Día de la Fuerza Aérea',
  '2027-07-28': 'Fiestas Patrias',
  '2027-07-29': 'Fiestas Patrias',
  '2027-08-06': 'Batalla de Junín',
  '2027-08-30': 'Santa Rosa de Lima',
  '2027-10-08': 'Combate de Angamos',
  '2027-11-01': 'Todos los Santos',
  '2027-12-08': 'Inmaculada Concepción',
  '2027-12-09': 'Batalla de Ayacucho',
  '2028-04-13': 'Jueves Santo',
  '2028-04-14': 'Viernes Santo',
  '2028-05-01': 'Día del Trabajo',
  '2028-06-07': 'Batalla de Arica',
  '2028-06-29': 'San Pedro y San Pablo',
  '2028-07-28': 'Fiestas Patrias',
  '2028-08-30': 'Santa Rosa de Lima',
  '2028-11-01': 'Todos los Santos',
  '2028-12-08': 'Inmaculada Concepción',
  '2028-12-25': 'Navidad',
  '2029-01-01': 'Año Nuevo',
}
/** "10:30 a. m." o "14:45" a minutos, para ordenar y comparar. */
export const minutos = (h: string) => { const [, a, b, t] = /^(\d+):(\d+)\s*(a|p)?/.exec(h) ?? ['', '0', '0', '']; return (t ? (+a! % 12) + (t === 'p' ? 12 : 0) : +a!) * 60 + +b! }
/** "14:45" a "2:45 p. m." */
export const hora12 = (h: string) => { const m = minutos(h); const x = Math.floor(m / 60); return `${x % 12 || 12}:${String(m % 60).padStart(2, '0')} ${x < 12 ? 'a. m.' : 'p. m.'}` }
export const esHabil = (f: string) => ![0, 6].includes(diaSemana(f)) && !FERIADOS[f]
export const esLectivo = (f: string) => esHabil(f) && BLOQUES_LECTIVOS.some((b) => f >= b.desde && f <= b.hasta)

export function siguienteLectivo(f: string) {
  let x = sumarDias(f, 1)
  while (!esLectivo(x) && x < FIN_CLASES[2028]) x = sumarDias(x, 1)
  return x
}
export function sumarHabiles(f: string, n: number) {
  let x = f
  while (n > 0) {
    x = sumarDias(x, 1)
    if (esHabil(x)) n--
  }
  return x
}
/** Días hábiles que quedan hasta la fecha (negativo si ya pasó). */
const contados = new Map<string, number>()
export function habilesHasta(hoy: string, limite: string) {
  // Se pregunta por las mismas fechas para cada alumno: se cuenta una vez
  const clave = hoy + limite
  const ya = contados.get(clave)
  if (ya !== undefined) return ya
  const adelante = limite >= hoy
  let [x, n] = [adelante ? hoy : limite, 0]
  const fin = adelante ? limite : hoy
  while (x < fin) {
    x = sumarDias(x, 1)
    if (esHabil(x)) n++
  }
  contados.set(clave, adelante ? n : -n)
  return adelante ? n : -n
}
export function lectivosEntre(desde: string, hasta: string) {
  const r: string[] = []
  for (let x = desde; x <= hasta; x = sumarDias(x, 1)) if (esLectivo(x)) r.push(x)
  return r
}

/** Periodos definidos por el colegio dentro de los bloques lectivos. */
export const PERIODOS = {
  2027: {
    bimestre: [
      { n: 'I', desde: '2027-03-08', hasta: '2027-05-07' },
      { n: 'II', desde: '2027-05-10', hasta: '2027-07-23' },
      { n: 'III', desde: '2027-08-09', hasta: '2027-10-07' },
      { n: 'IV', desde: '2027-10-11', hasta: '2027-12-17' },
    ],
    trimestre: [
      { n: 'I', desde: '2027-03-08', hasta: '2027-06-04' },
      { n: 'II', desde: '2027-06-08', hasta: '2027-09-10' },
      { n: 'III', desde: '2027-09-13', hasta: '2027-12-17' },
    ],
  },
  2028: {
    bimestre: [
      { n: 'I', desde: '2028-03-13', hasta: '2028-05-12' },
      { n: 'II', desde: '2028-05-15', hasta: '2028-07-21' },
      { n: 'III', desde: '2028-08-07', hasta: '2028-10-06' },
      { n: 'IV', desde: '2028-10-09', hasta: '2028-12-15' },
    ],
    trimestre: [
      { n: 'I', desde: '2028-03-13', hasta: '2028-06-09' },
      { n: 'II', desde: '2028-06-12', hasta: '2028-09-08' },
      { n: 'III', desde: '2028-09-11', hasta: '2028-12-15' },
    ],
  },
}

// ---------- Validaciones de formularios ----------
export const soloDigitos = (s: string, n: number) => s.replace(/\D/g, '').slice(0, n)
export const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const titulo = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())

export const validar = {
  texto: (s: string, que: string) => (s.trim().length < 2 ? `Escribe ${que}` : /\d/.test(s) ? 'No debe llevar números' : ''),
  dni: (s: string) => (/^\d{8}$/.test(s) ? '' : 'El DNI tiene 8 dígitos'),
  celular: (s: string) => (/^9\d{8}$/.test(s) ? '' : 'El celular tiene 9 dígitos y empieza con 9'),
  ruc: (s: string) => {
    if (!/^(10|15|17|20)\d{9}$/.test(s)) return 'El RUC tiene 11 dígitos y empieza con 10 o 20'
    const r = 11 - ([5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((n, p, i) => n + p * +s[i], 0) % 11)
    return r % 10 === +s[10] ? '' : 'Revisa el RUC: el último dígito no coincide'
  },
  correo: (s: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : 'Revisa el correo, por ejemplo nombre@correo.com'),
}

/** Une nombres como se dice: "Ana, Luis y Rosa". */
export const enumerar = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)
export const soles = (n: number) => `S/ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const centavos = (n: number) => Math.round(n * 100) / 100
const BASICOS = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ')
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']
function letras(n: number): string {
  if (n < 30) return BASICOS[n]
  if (n < 100) return DECENAS[Math.floor(n / 10)] + (n % 10 ? ` y ${BASICOS[n % 10]}` : '')
  if (n === 100) return 'cien'
  if (n < 1000) return CENTENAS[Math.floor(n / 100)] + (n % 100 ? ` ${letras(n % 100)}` : '')
  const m = Math.floor(n / 1000)
  return (m === 1 ? 'mil' : `${letras(m).replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')} mil`) + (n % 1000 ? ` ${letras(n % 1000)}` : '')
}
/** Monto en letras, como lo llevan los comprobantes. */
export const enLetras = (n: number) => { const c = Math.round(n * 100); return `${letras(Math.floor(c / 100)).toUpperCase()} CON ${String(c % 100).padStart(2, '0')}/100 SOLES` }
export const miles = (n: number) => n.toLocaleString('en-US')
