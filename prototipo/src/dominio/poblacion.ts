// Población de ejemplo generada: nombres ficticios, siempre los mismos.
// Los DNI empiezan en 98 o 99, series que no corresponden a personas reales de esa edad.
import { azar, elegir, iso, semilla, sinTildes } from './base.ts'
import { GRADO, SEDES_BASE, ocupacionInicial, seccionesDe } from './catalogo.ts'
import type { Alumno, Apoderado, Salud } from './tipos.ts'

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
      const c = `${s.id}#${k}`
      const sexo = azar(`sx${c}`) < 0.5 ? 'F' : 'M'
      const [p, m] = [elegir(APELLIDOS, `ap${c}`), elegir(APELLIDOS, `am${c}`)]
      const madre = azar(`md${c}`) < 0.72
      const dniApo = String(98500000 + n)
      const nom = elegir(madre ? ADULTAS : ADULTOS, `an${c}`)
      const ape = `${madre ? m : p} ${elegir(APELLIDOS, `ax${c}`)}`
      apoderados[dniApo] = {
        dni: dniApo, nombres: nom, apellidos: ape, parentesco: madre ? 'Madre' : 'Padre', celular: `9000${String(10000 + n).slice(-5)}`,
        correo: correoDe(nom, ape, n), direccion: `${elegir(CALLES, `ca${c}`)} ${100 + (semilla(`nu${c}`) % 900)}, ${SEDES_BASE.find((x) => x.id === s.sede)!.distrito}`,
      }
      // Cumple la edad del grado al 31 de marzo de 2027
      const dia = semilla(`na${c}`) % 365
      const nac = new Date(Date.UTC(2027 - GRADO[s.grado].edad - 1, 3, 1 + dia)).toISOString().slice(0, 10)
      alumnos.push(base(String(99500000 + n), elegir(sexo === 'F' ? NINAS : NINOS, `no${c}`), `${p} ${m}`, sexo, nac, s.id, dniApo, n))
    }
  }
  return { alumnos, apoderados }
}
export const EJEMPLO = crear()

export function saludEjemplo(a: Alumno): Salud {
  const fijo: Record<string, Partial<Salud>> = {
    [MATEO]: { alergias: 'Penicilina' },
    [VALENTINA]: { condiciones: 'Asma leve (inhalador en la mochila)' },
    [SOFIA]: { alergias: 'Maní' },
  }
  return {
    sangre: elegir(['O+', 'O+', 'O+', 'A+', 'B+', 'O-'], `sg${a.id}`),
    alergias: azar(`al${a.id}`) < 0.05 ? elegir(['Penicilina', 'Maní', 'Polvo', 'Mariscos', 'Ibuprofeno'], `at${a.id}`) : '',
    condiciones: azar(`co${a.id}`) < 0.03 ? elegir(['Asma leve', 'Usa lentes', 'Migraña'], `ct${a.id}`) : '',
    seguro: elegir(['EsSalud', 'EsSalud', 'SIS', 'Seguro privado'], `se${a.id}`),
    emergencia: '',
    ...fijo[a.id],
  }
}
