// Catálogos de los servicios de apoyo.
import type { Tono } from './tipos.ts'

export interface Libro { id: string; titulo: string; autor: string; categoria: string; total: number; prestados: number; color: Tono }
export const LIBROS: Libro[] = [
  { id: 'l1', titulo: 'Los ríos profundos', autor: 'José María Arguedas', categoria: 'Literatura peruana', total: 6, prestados: 5, color: 'mint' },
  { id: 'l2', titulo: 'Paco Yunque', autor: 'César Vallejo', categoria: 'Literatura peruana', total: 8, prestados: 4, color: 'peach' },
  { id: 'l3', titulo: 'El caballero Carmelo', autor: 'Abraham Valdelomar', categoria: 'Literatura peruana', total: 5, prestados: 2, color: 'coral' },
  { id: 'l4', titulo: 'Tradiciones peruanas', autor: 'Ricardo Palma', categoria: 'Literatura peruana', total: 4, prestados: 4, color: 'lav' },
  { id: 'l5', titulo: 'El principito', autor: 'Antoine de Saint-Exupéry', categoria: 'Literatura', total: 10, prestados: 5, color: 'sky' },
  { id: 'l6', titulo: 'Mi planta de naranja lima', autor: 'José Mauro de Vasconcelos', categoria: 'Literatura', total: 4, prestados: 3, color: 'mint' },
  { id: 'l7', titulo: 'Breve historia del tiempo', autor: 'Stephen Hawking', categoria: 'Ciencia', total: 2, prestados: 0, color: 'lav' },
  { id: 'l8', titulo: 'Atlas del Perú', autor: 'Edición escolar', categoria: 'Consulta', total: 6, prestados: 0, color: 'rose' },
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
export const INVENTARIO = [
  { bien: 'Proyectores', total: 24, operativos: 22, ubicacion: 'Aulas y auditorio' },
  { bien: 'Laptops para alumnos', total: 60, operativos: 57, ubicacion: 'Sala de cómputo' },
  { bien: 'Microscopios', total: 16, operativos: 16, ubicacion: 'Laboratorio de ciencias' },
  { bien: 'Pizarras digitales', total: 8, operativos: 7, ubicacion: 'Aulas de secundaria' },
  { bien: 'Extintores', total: 18, operativos: 18, ubicacion: 'Todo el local' },
]
