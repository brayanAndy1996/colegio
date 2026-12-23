// Población de ejemplo generada: nombres ficticios, siempre los mismos.
// Los DNI empiezan en 98 o 99, series que no corresponden a personas reales de esa edad.
import { INICIO_CLASES, azar, elegir, iso, semilla, sinTildes } from './base.ts'
import { GRADO, SEDES_BASE, ocupacionInicial, seccionesDe } from './catalogo.ts'
import type { Alumno, Apoderado, GradoId, Salud } from './tipos.ts'

const NINAS = ['Luciana', 'Camila', 'Valeria', 'Daniela', 'Ariana', 'Fernanda', 'Isabella', 'Mía', 'Antonella', 'Emma', 'Renata', 'Alessia', 'Kiara', 'Zoe', 'Micaela', 'Briana', 'Nicole', 'Ximena', 'Killa', 'Abigail', 'Romina', 'Danna', 'Gabriela', 'Milagros', 'Naomi', 'Rafaela', 'Samira', 'Yamileth', 'Adriana', 'Celeste']
const NINOS = ['Thiago', 'Adrián', 'Sebastián', 'Leonardo', 'Joaquín', 'Gael', 'Santiago', 'Matías', 'Rodrigo', 'Bruno', 'Amaru', 'Dylan', 'Fabricio', 'Liam', 'Iker', 'Benjamín', 'Piero', 'Alonso', 'Inti', 'Emiliano', 'Diego', 'Gonzalo', 'Kevin', 'Luis', 'André', 'Franco', 'Jhosep', 'Nicolás', 'Ángel', 'Renzo']
const ADULTAS = ['María', 'Rosa', 'Carmen', 'Julia', 'Elizabeth', 'Yesenia', 'Karina', 'Gladys', 'Norma', 'Silvia', 'Verónica', 'Flor', 'Maribel', 'Jessica', 'Pilar', 'Roxana']
const ADULTOS = ['José', 'Juan', 'Luis', 'César', 'Walter', 'Edwin', 'Percy', 'Rubén', 'Hugo', 'Víctor', 'Óscar', 'Raúl', 'Freddy', 'Marco', 'Julio', 'Wilmer']
const APELLIDOS = ['Quispe', 'Huamán', 'Flores', 'Mamani', 'Rojas', 'García', 'Sánchez', 'Rodríguez', 'Condori', 'Torres', 'Chávez', 'Ramos', 'Díaz', 'Mendoza', 'Vásquez', 'Castillo', 'Espinoza', 'Gutiérrez', 'Cárdenas', 'Paredes', 'Salazar', 'Vargas', 'Zapata', 'Villanueva', 'Ccori', 'Abanto', 'Poma', 'Vilca', 'Huerta', 'Neyra', 'Coronado', 'Luna', 'Ayala', 'Ochoa', 'Pinto', 'Lozano', 'Reyes', 'Salas', 'Lazo', 'Ríos', 'Aguilar', 'Palomino', 'Yupanqui', 'Tello', 'Soto', 'Cruz', 'Medina', 'Campos', 'Bravo', 'Núñez']
const CALLES = ['Av. Aviación', 'Jr. Los Olivos', 'Calle Las Magnolias', 'Av. Universitaria', 'Jr. Huáscar', 'Calle Los Jazmines', 'Av. Guardia Civil', 'Pasaje San Martín']

const correoDe = (n: string, a: string, i: number) => `${sinTildes(n.split(' ')[0])}.${sinTildes(a.split(' ')[0])}${i}@correo.example`

export const ROSA: Apoderado = { dni: '98100001', nombres: 'Rosa', apellidos: 'Quispe Mamani', parentesco: 'Madre', celular: '900000001', correo: 'rosa.quispe@correo.example', direccion: 'Av. Las Begonias 412, San Borja' }
export const MATEO = '99400001'
export const VALENTINA = '99400002'
export const SOFIA = '99400003'

/** Alumno ficticio con su familia; la misma clave da siempre la misma persona. */
function persona(c: string, grado: GradoId, sede: string, n: number, anio: number, dni: string) {
  const sexo: 'F' | 'M' = azar(`sx${c}`) < 0.5 ? 'F' : 'M'
  const [p, m] = [elegir(APELLIDOS, `ap${c}`), elegir(APELLIDOS, `am${c}`)]
  const madre = azar(`md${c}`) < 0.72
  const nom = elegir(madre ? ADULTAS : ADULTOS, `an${c}`)
  const ape = `${madre ? m : p} ${elegir(APELLIDOS, `ax${c}`)}`
  const apoderado: Apoderado = {
    dni, nombres: nom, apellidos: ape, parentesco: madre ? 'Madre' : 'Padre', celular: `9000${String(10000 + n).slice(-5)}`,
    correo: correoDe(nom, ape, n), direccion: `${elegir(CALLES, `ca${c}`)} ${100 + (semilla(`nu${c}`) % 900)}, ${SEDES_BASE.find((x) => x.id === sede)!.distrito}`,
  }
  // Cumple la edad del grado al 31 de marzo de ese año
  const nacimiento = new Date(Date.UTC(anio - GRADO[grado].edad - 1, 3, 1 + (semilla(`na${c}`) % 365))).toISOString().slice(0, 10)
  return { sexo, nombres: elegir(sexo === 'F' ? NINAS : NINOS, `no${c}`), apellidos: `${p} ${m}`, nacimiento, apoderado }
}

/** Tipos de discapacidad que pide el Anexo 2 de la norma del año escolar. "Otra" incluye condiciones del neurodesarrollo y del aprendizaje. */
export type Condicion = 'intelectual leve' | 'intelectual moderada' | 'física' | 'TEA nivel 1' | 'TEA nivel 2' | 'baja visión' | 'hipoacusia' | 'otra'
/** Estudiantes de ejemplo que ya tienen un plan educativo personalizado: sección, puesto en la lista y condición. */
const CON_PLAN: [string, number, Condicion][] = [
  ['central-P4-A', 6, 'TEA nivel 1'], ['central-I5-A', 5, 'hipoacusia'], ['central-S2-B', 9, 'baja visión'], ['central-P5-A', 10, 'otra'], ['central-P3-A', 12, 'hipoacusia'], ['central-P2-B', 7, 'intelectual leve'], ['central-S4-A', 11, 'física'], ['central-P6-A', 4, 'TEA nivel 1'],
  ['norte-P3-A', 8, 'TEA nivel 2'], ['norte-I4-A', 3, 'TEA nivel 1'], ['norte-S1-A', 5, 'intelectual leve'], ['sur-P5-A', 6, 'intelectual moderada'], ['sur-S3-A', 9, 'hipoacusia'],
]
/** Alumno → su condición. */
export const CONDICION: Record<string, Condicion> = {}

function crear() {
  const alumnos: Alumno[] = []
  const apoderados: Record<string, Apoderado> = { [ROSA.dni]: ROSA }
  const base = (id: string, nombres: string, apellidos: string, sexo: 'F' | 'M', nacimiento: string, seccion: string, apoderado: string, n: number): Alumno => ({
    id, nombres, apellidos, sexo, nacimiento, seccion, apoderado, ingreso: '2027-03-08', estado: 'matriculado', ejemplo: true,
    matricula: { codigo: `MAT-2027-${String(n).padStart(4, '0')}`, fecha: iso(2027, 1 + (n % 2), 4 + (n % 22)), tipo: 'continuador' },
    siagie: { estado: 'registrado' },
  })
  let n = 0
  for (const s of SEDES_BASE.flatMap((x) => seccionesDe(x.id))) {
    const total = ocupacionInicial(s)
    const de = (id: string, nom: string, sexo: 'F' | 'M', nac: string) => alumnos.push(base(id, nom, 'Huamán Quispe', sexo, nac, s.id, ROSA.dni, ++n))
    let k = 0
    if (s.id === 'central-P4-A') { de(MATEO, 'Mateo', 'M', '2017-08-14'); k = 1 }
    if (s.id === 'central-I5-A') { de(VALENTINA, 'Valentina', 'F', '2021-10-03'); k = 1 }
    if (s.id === 'central-S2-B') { de(SOFIA, 'Sofía', 'F', '2013-06-21'); k = 1 }
    for (; k < total; k++) {
      n++
      const p = persona(`${s.id}#${k}`, s.grado, s.sede, n, 2027, String(98500000 + n))
      apoderados[p.apoderado.dni] = p.apoderado
      const id = String(99500000 + n)
      const c = CON_PLAN.find((x) => x[0] === s.id && x[1] === k)
      if (c) CONDICION[id] = c[2]
      alumnos.push({ ...base(id, p.nombres, p.apellidos, p.sexo, p.nacimiento, s.id, p.apoderado.dni, n), ...(c && c[2] !== 'otra' ? { nee: true } : {}) })
    }
  }
  return { alumnos, apoderados }
}
export const EJEMPLO = crear()

/** Familias nuevas de 2028, para poder buscarlas por su DNI. */
export const NUEVOS: { apoderados: Record<string, Apoderado> } = { apoderados: {} }
const hechos = new Map<string, Alumno[]>()
/** Alumnos nuevos simulados de 2028: cuántos entran a cada sección. */
export function ingresantes(cuantos: Record<string, number>): Alumno[] {
  const clave = JSON.stringify(cuantos)
  const ya = hechos.get(clave)
  if (ya) return ya
  let n = 0
  const r = Object.entries(cuantos).flatMap(([seccion, total]) => Array.from({ length: total }, (_, k): Alumno => {
    n++
    const [sede, grado] = seccion.split('-') as [string, GradoId]
    const p = persona(`28${seccion}#${k}`, grado, sede, 3000 + n, 2028, String(98700000 + n))
    NUEVOS.apoderados[p.apoderado.dni] = p.apoderado
    return {
      id: String(99700000 + n), nombres: p.nombres, apellidos: p.apellidos, sexo: p.sexo, nacimiento: p.nacimiento, seccion, apoderado: p.apoderado.dni, ingreso: INICIO_CLASES[2028], estado: 'matriculado', ejemplo: true,
      matricula: { codigo: `MAT-2028-${String(1800 + n)}`, fecha: iso(2028, 1, 12 + (n % 18)), tipo: 'ingresante' }, siagie: { estado: 'registrado' },
    }
  }))
  hechos.set(clave, r)
  return r
}

export function saludEjemplo(a: Alumno): Salud {
  const fijo: Record<string, Partial<Salud>> = {
    [MATEO]: { alergias: 'Penicilina' },
    [VALENTINA]: { condiciones: 'Asma leve (inhalador en la mochila)' },
    [SOFIA]: { alergias: 'Maní' },
  }
  const alergias = azar(`al${a.id}`) < 0.05 ? elegir(['Penicilina', 'Maní', 'Polvo', 'Mariscos', 'Ibuprofeno'], `at${a.id}`) : ''
  const grave = alergias !== 'Polvo' && !!alergias && azar(`gr${a.id}`) < 0.12
  return {
    sangre: elegir(['O+', 'O+', 'O+', 'A+', 'B+', 'O-'], `sg${a.id}`),
    alergias,
    condiciones: azar(`co${a.id}`) < 0.03 ? elegir(['Asma leve', 'Usa lentes', 'Migraña'], `ct${a.id}`) : '',
    seguro: elegir(['EsSalud', 'EsSalud', 'SIS', 'Seguro privado'], `se${a.id}`),
    emergencia: '',
    ...(grave ? { grave: true, plan: 'Llamar al 106 y a su familia. No dejar sin compañía.' } : {}),
    ...fijo[a.id],
  }
}
