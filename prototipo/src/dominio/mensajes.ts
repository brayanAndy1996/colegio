// Conversaciones entre una familia y un docente de su hijo. No hay grupos, y los alumnos no escriben en privado a los docentes.
import { sumarHabiles } from './base.ts'
import { AREAS, CUENTAS_DOCENTE, GRADO, empleado } from './catalogo.ts'
import { avisar, falla, horaActual, nuevoId } from './acciones.ts'
import { alumnoPor, apoderadoPor, docenteId, elegirDe, nombreCorto, seccionPor } from './reglas.ts'
import type { Alumno, Datos, Hilo } from './tipos.ts'

/** Horario en que los docentes atienden mensajes. Fuera de él se guardan para el siguiente día hábil. */
export const ATENCION = '7:00 a. m. a 6:00 p. m., de lunes a viernes'
const RESPUESTAS = ['Gracias por escribir. Lo converso hoy en clase y le cuento.', 'Recibido. Le explicaré el tema otra vez mañana y le dejo un ejemplo resuelto.', 'Gracias por avisar. Si desea, podemos verlo en mi hora de atención.']
/** Docentes a los que puede escribir la familia de un alumno; primero el tutor. */
export function docentesDe(d: Datos, a: Alumno): { dni: string; que: string }[] {
  const s = seccionPor(d, a.seccion)!
  const r = new Map<string, string[]>([[s.tutor, ['tutoría']]])
  for (const x of AREAS[GRADO[s.grado].nivel]) { const k = docenteId(d, s, x.nombre); r.set(k, [...(r.get(k) ?? []), x.nombre]) }
  return [...r].map(([dni, q]) => ({ dni, que: q.join(', ') }))
}
/** Un docente sin cuenta contesta al siguiente día hábil. */
const completo = (d: Datos, h: Hilo): Hilo => {
  const u = h.mensajes.at(-1)!
  const cuando = sumarHabiles(u.fecha, 1)
  return u.de === h.docente || CUENTAS_DOCENTE.includes(h.docente) || d.hoy < cuando ? h : { ...h, mensajes: [...h.mensajes, { de: h.docente, texto: elegirDe(RESPUESTAS, h.id + h.mensajes.length), fecha: cuando, hora: '8:10 a. m.' }] }
}
const clave = (h: Hilo, dni: string) => `h:${h.id}|${dni}`
export const hilosDe = (d: Datos, dni: string): Hilo[] => d.hilos.filter((h) => h.docente === dni || h.familia === dni).map((h) => completo(d, h)).sort((x, y) => { const [a, b] = [x.mensajes.at(-1)!, y.mensajes.at(-1)!]; return b.fecha.localeCompare(a.fecha) })
export const sinVer = (d: Datos, h: Hilo, dni: string) => h.mensajes.slice(Number(d.lecturas[clave(h, dni)] ?? 0)).filter((m) => m.de !== dni).length
export const mensajesNuevos = (d: Datos, dni: string) => hilosDe(d, dni).reduce((n, h) => n + (sinVer(d, h, dni) ? 1 : 0), 0)
/** El último mensaje es de la otra parte y espera respuesta del docente. */
export const esperaDocente = (h: Hilo) => h.mensajes.at(-1)!.de !== h.docente
export function verHilo(d: Datos, id: string, dni: string): Datos {
  const h = completo(d, d.hilos.find((x) => x.id === id)!)
  const n = String(h.mensajes.length)
  return d.lecturas[clave(h, dni)] === n ? d : { ...d, lecturas: { ...d.lecturas, [clave(h, dni)]: n } }
}
export function escribir(d: Datos, f: { hilo?: string; alumno: string; docente: string; asunto: string; de: string; texto: string }): [Datos, string] {
  if (f.texto.trim().length < 3) falla('Escribe tu mensaje')
  const a = alumnoPor(d, f.alumno)!
  if (!docentesDe(d, a).some((x) => x.dni === f.docente)) falla('Esa persona no es docente del alumno')
  if (f.de !== f.docente && f.de !== a.apoderado) falla('Solo escriben la familia y el docente')
  const m = { de: f.de, texto: f.texto.trim(), fecha: d.hoy, hora: horaActual() }
  const v = f.hilo ? d.hilos.find((x) => x.id === f.hilo) : d.hilos.find((x) => x.alumno === f.alumno && x.docente === f.docente && x.asunto === f.asunto)
  const id = v?.id ?? nuevoId('h')
  const base = v ? completo(d, v) : undefined
  const h: Hilo = base ? { ...base, mensajes: [...base.mensajes, m] } : { id, alumno: f.alumno, familia: a.apoderado, docente: f.docente, asunto: f.asunto, mensajes: [m] }
  let r: Datos = { ...d, hilos: v ? d.hilos.map((x) => (x.id === id ? h : x)) : [h, ...d.hilos] }
  r = { ...r, lecturas: { ...r.lecturas, [clave(h, f.de)]: String(h.mensajes.length) } }
  const quien = f.de === f.docente ? nombreCorto(empleado(f.docente)!) : apoderadoPor(d, a.apoderado)!.nombres
  return [avisar(r, f.de === f.docente ? a.apoderado : f.docente, `Mensaje de ${quien}`, `${a.nombres} · ${f.asunto}`, { ruta: 'comunicados', alumno: a.id }), id]
}
