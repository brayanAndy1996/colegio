// Catálogos de los servicios de apoyo.
import type { Libro, Nivel, Producto } from './tipos.ts'

const [I, P, S]: Nivel[] = ['inicial', 'primaria', 'secundaria']
export const LIBROS: Libro[] = [
  { id: 'l1', titulo: 'Los ríos profundos', autor: 'José María Arguedas', categoria: 'Literatura peruana', niveles: [S], total: 6, color: 'mint', pide: 0.6 },
  { id: 'l2', titulo: 'Paco Yunque', autor: 'César Vallejo', categoria: 'Literatura peruana', niveles: [P], total: 8, color: 'peach' },
  { id: 'l3', titulo: 'El caballero Carmelo', autor: 'Abraham Valdelomar', categoria: 'Literatura peruana', niveles: [P, S], total: 5, color: 'coral' },
  { id: 'l4', titulo: 'Tradiciones peruanas', autor: 'Ricardo Palma', categoria: 'Literatura peruana', niveles: [S], total: 4, color: 'lav', pide: 1 },
  { id: 'l9', titulo: 'Mitos, leyendas y cuentos peruanos', autor: 'José María Arguedas y Francisco Izquierdo Ríos', categoria: 'Literatura peruana', niveles: [P, S], total: 6, color: 'sky' },
  { id: 'l10', titulo: 'Cholito en los Andes mágicos', autor: 'Óscar Colchado Lucio', categoria: 'Literatura peruana', niveles: [P], total: 5, color: 'mint' },
  { id: 'l11', titulo: 'Los gallinazos sin plumas', autor: 'Julio Ramón Ribeyro', categoria: 'Literatura peruana', niveles: [S], total: 4, color: 'peach' },
  { id: 'l5', titulo: 'El principito', autor: 'Antoine de Saint-Exupéry', categoria: 'Literatura', niveles: [P, S], total: 10, color: 'sky' },
  { id: 'l6', titulo: 'Mi planta de naranja lima', autor: 'José Mauro de Vasconcelos', categoria: 'Literatura', niveles: [S], total: 4, color: 'mint' },
  { id: 'l12', titulo: 'Matilda', autor: 'Roald Dahl', categoria: 'Literatura', niveles: [P], total: 4, color: 'rose', pide: 1 },
  { id: 'l13', titulo: 'Cuentos de la selva', autor: 'Horacio Quiroga', categoria: 'Literatura', niveles: [P], total: 6, color: 'mint' },
  { id: 'l14', titulo: '¿A qué sabe la luna?', autor: 'Michael Grejniec', categoria: 'Cuentos ilustrados', niveles: [I], total: 4, color: 'lav' },
  { id: 'l15', titulo: 'La oruga muy hambrienta', autor: 'Eric Carle', categoria: 'Cuentos ilustrados', niveles: [I], total: 4, color: 'mint' },
  { id: 'l16', titulo: 'Donde viven los monstruos', autor: 'Maurice Sendak', categoria: 'Cuentos ilustrados', niveles: [I, P], total: 3, color: 'peach' },
  { id: 'l7', titulo: 'Breve historia del tiempo', autor: 'Stephen Hawking', categoria: 'Ciencia', niveles: [S], total: 2, color: 'lav', pide: 0.2 },
  { id: 'l8', titulo: 'Atlas del Perú', autor: 'Edición escolar', categoria: 'Consulta', niveles: [P, S], total: 6, color: 'rose', sala: true },
]
export const DIAS_PRESTAMO = 7

export const AMBIENTES = [
  { id: 'lab', nombre: 'Laboratorio de ciencias', capacidad: 32, color: 'mint' },
  { id: 'comp', nombre: 'Sala de cómputo', capacidad: 30, color: 'sky' },
  { id: 'aud', nombre: 'Auditorio', capacidad: 180, color: 'lav' },
  { id: 'losa', nombre: 'Losa deportiva', capacidad: 60, color: 'peach' },
] as const
export const BLOQUES_DIA = ['8:00', '9:30', '10:35', '12:05']
/** Kiosko: solo alimentos sin octógonos. Los envasados, con registro sanitario y fecha vigente. */
export const PRODUCTOS_BASE: Producto[] = [
  { id: 'k1', t: 'Fruta de estación', m: 2, tipo: 'fresco', alergenos: [] },
  { id: 'k2', t: 'Agua sin gas', m: 1.5, tipo: 'envasado', alergenos: [], registro: 'RS de prueba 0001', vence: '2028-02-28' },
  { id: 'k3', t: 'Pan con palta', m: 3.5, tipo: 'preparado', alergenos: ['gluten'] },
  { id: 'k4', t: 'Sándwich de pollo', m: 5, tipo: 'preparado', alergenos: ['gluten', 'huevo'] },
  { id: 'k5', t: 'Choclo con queso', m: 4, tipo: 'preparado', alergenos: ['leche'] },
  { id: 'k6', t: 'Yogur con fruta', m: 4.5, tipo: 'preparado', alergenos: ['leche'] },
  { id: 'k7', t: 'Maní con pasas', m: 3, tipo: 'envasado', alergenos: ['mani'], registro: 'RS de prueba 0002', vence: '2027-05-21' },
]
