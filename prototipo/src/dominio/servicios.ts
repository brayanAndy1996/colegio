// Catálogos de los servicios de apoyo.
import type { Libro, Nivel } from './tipos.ts'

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

/** Menú de lunes a viernes. */
export const MENU = [
  { plato: 'Ají de gallina con arroz', extra: 'Sopa de verduras', bebida: 'Chicha morada' },
  { plato: 'Lentejas con pescado', extra: 'Ensalada fresca', bebida: 'Limonada' },
  { plato: 'Seco de res con frejoles', extra: 'Crema de zapallo', bebida: 'Maracuyá' },
  { plato: 'Arroz chaufa de pollo', extra: 'Sopa de quinua', bebida: 'Emoliente' },
  { plato: 'Pescado a la plancha con puré', extra: 'Ensalada de pallares', bebida: 'Chicha morada' },
]
export const KIOSKO = [{ t: 'Almuerzo del día', m: 9 }, { t: 'Yogur con fruta', m: 4.5 }, { t: 'Sándwich de pollo', m: 5 }, { t: 'Fruta de estación', m: 2 }, { t: 'Agua', m: 1.5 }]

export const RUTA = {
  nombre: 'Ruta 3 · Surquillo – San Borja', conductor: 'Wilfredo Ramos', auxiliar: 'Gladys Torres', placa: 'BXR-482', celular: '900000774',
  paraderos: [
    { nombre: 'Av. Aviación cdra. 41', hora: '6:52 a. m.' },
    { nombre: 'Parque Reducto', hora: '7:01 a. m.' },
    { nombre: 'Tu paradero', hora: '7:09 a. m.', propio: true },
    { nombre: 'Av. San Luis cdra. 25', hora: '7:18 a. m.' },
    { nombre: 'Colegio, Sede Central', hora: '7:32 a. m.' },
  ],
}
export const AMBIENTES = [
  { id: 'lab', nombre: 'Laboratorio de ciencias', capacidad: 32, color: 'mint' },
  { id: 'comp', nombre: 'Sala de cómputo', capacidad: 30, color: 'sky' },
  { id: 'aud', nombre: 'Auditorio', capacidad: 180, color: 'lav' },
  { id: 'losa', nombre: 'Losa deportiva', capacidad: 60, color: 'peach' },
] as const
export const BLOQUES_DIA = ['8:00', '9:30', '10:35', '12:05']
