// Salud escolar: ficha e historia, medicinas con receta, atenciones, accidentes, contagios, campañas y botiquín.
import { INICIO_CLASES, azar, diasEntre, elegir, enumerar, esLectivo, fechaMedia, habilesHasta, lectivosEntre, semilla, sinTildes, sumarDias } from './base.ts'
import { DIRECCION, avisar, cod, falla, horaActual, nuevoId } from './acciones.ts'
import { ROSA } from './poblacion.ts'
import { publicarComunicado, respuestaAlumno } from './comunicados.ts'
import { alumnoPor, alumnosDelAnio, apoderadoPor, asistio, dondeEstudia, finAislamiento, lista, marcaDe, memo, nombreCorto, saludDe, seccionPor, seccionesDocente } from './reglas.ts'
import type { Accidente, Alumno, Atencion, Campana, Contagio, Datos, Destino, Historia, Medicina, Salud } from './tipos.ts'

export const TOPICO = '99300003'
const enSede = (d: Datos, alumno: string, sede: string) => sede === 'todas' || seccionPor(d, alumnoPor(d, alumno)?.seccion ?? '')?.sede === sede
const deCasa = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.apoderados[a.apoderado]

// ---------- Ficha e historia ----------
/** La familia la confirma una vez por año. */
export const fichaAlDia = (d: Datos, a: Alumno) => !deCasa(d, a) || (saludDe(d, a).confirmada ?? '').startsWith(String(d.anio))
export function guardarFicha(d: Datos, alumno: string, s: Salud): Datos {
  if (!/^9\d{8}$/.test(s.emergencia)) falla('Escribe un celular de emergencia de 9 dígitos')
  if (s.grave && (s.plan ?? '').trim().length < 10) falla('Si es grave, escribe qué debemos hacer en una crisis')
  const a = alumnoPor(d, alumno)!
  const r = { ...d, salud: { ...d.salud, [alumno]: { ...s, alergias: s.alergias.trim(), condiciones: s.condiciones.trim(), confirmada: d.hoy } } }
  return s.grave && !saludDe(d, a).grave ? avisar(r, TOPICO, `Nueva alerta de salud: ${nombreCorto(a)}`, s.alergias || s.condiciones, { ruta: 'topico' }) : r
}
export const tieneCuidados = (s: Salud) => !!(s.alergias || s.condiciones || s.limite)
/** Falta la entrevista con la familia de quien tiene algún cuidado. */
export const porEntrevistar = (d: Datos, sede = 'todas') => memo(d, `pent${sede}`, () => alumnosDelAnio(d).filter((a) => enSede(d, a.id, sede) && !d.historias[a.id] && (saludDe(d, a).grave || (deCasa(d, a) && tieneCuidados(saludDe(d, a))))))
export function guardarHistoria(d: Datos, alumno: string, h: Omit<Historia, 'fecha' | 'por'>, por: string): Datos {
  if (h.escuela.trim().length < 10) falla('Escribe los cuidados en el colegio')
  if (h.docentes.trim().length < 5) falla('Escribe qué deben saber sus docentes')
  const a = alumnoPor(d, alumno)!
  const r = { ...d, historias: { ...d.historias, [alumno]: { ...h, fecha: d.hoy, por } } }
  return avisar(avisar(r, seccionPor(d, a.seccion)!.tutor, `Cuidados de ${nombreCorto(a)}`, h.docentes.trim(), { ruta: 'alumnos' }), a.apoderado, `Cuidados de ${a.nombres}`, `Tópico registró lo conversado. En casa: ${h.hogar.trim() || 'sin indicaciones'}`, { ruta: 'ficha', alumno })
}
/** Lo que un docente necesita para actuar. No incluye diagnósticos ni atenciones. */
export function alertaDocente(d: Datos, a: Alumno): { t: string; grave: boolean; plan: string } | null {
  const s = saludDe(d, a)
  const t = d.historias[a.id]?.docentes ?? [s.alergias && `Alergia: ${s.alergias}`, s.condiciones, s.limite && `No puede: ${s.limite}`].filter(Boolean).join('. ')
  return t ? { t, grave: !!s.grave, plan: s.plan ?? '' } : null
}
export const cuidadosDocente = (d: Datos, dni: string) => memo(d, `cud${dni}`, () => seccionesDocente(d, dni).flatMap((s) => lista(d, s.id)).flatMap((a) => { const x = alertaDocente(d, a); return x ? [{ a, ...x }] : [] }).sort((x, y) => Number(y.grave) - Number(x.grave)))

// ---------- Medicinas ----------
/** Grupos que se deben evitar juntos: quien es alérgico a uno puede reaccionar a los demás. */
const GRUPOS: { alergia: RegExp; incluye: RegExp; t: string }[] = [
  { alergia: /penicilina|amoxicilina/, incluye: /penicilina|amoxicilina|ampicilina|dicloxacilina/, t: 'es de la familia de la penicilina' },
  { alergia: /ibuprofeno|naproxeno|aspirina/, incluye: /ibuprofeno|naproxeno|diclofenaco|aspirina|acido acetilsalicilico/, t: 'es del mismo grupo que el ibuprofeno' },
]
/** Avisa si una medicina choca con una alergia registrada. No reemplaza al médico. */
export function choca(d: Datos, a: Alumno, medicina: string): string {
  const [al, m] = [sinTildes(saludDe(d, a).alergias), sinTildes(medicina)]
  if (!al || m.length < 4) return ''
  const g = GRUPOS.find((x) => x.alergia.test(al) && x.incluye.test(m))
  return g ? `${a.nombres} tiene alergia a ${saludDe(d, a).alergias.toLowerCase()} y ${medicina.trim().toLowerCase()} ${g.t}. Consúltalo con su médico` : al.split(/[,;]/).some((x) => x.trim().length > 3 && m.includes(x.trim())) ? `${a.nombres} tiene registrada una alergia a ${medicina.trim().toLowerCase()}` : ''
}
export type FormMedicina = Pick<Medicina, 'alumno' | 'nombre' | 'dosis' | 'hora' | 'motivo' | 'desde' | 'hasta' | 'receta' | 'caduca'>
export function pedirMedicina(d: Datos, dni: string, f: FormMedicina): Datos {
  const a = alumnoPor(d, f.alumno)!
  if (a.apoderado !== dni) falla('Solo lo pide la familia del alumno')
  if (f.nombre.trim().length < 4 || f.dosis.trim().length < 3) falla('Escribe la medicina y la dosis, como en la receta')
  if (!f.receta) falla('Adjunta la receta. Sin receta, tópico no puede dar medicinas')
  if (!f.desde || !f.hasta || f.hasta < f.desde || f.hasta < d.hoy) falla('Revisa las fechas del tratamiento')
  if (!f.caduca || f.caduca <= f.hasta) falla('El envase vence antes de terminar el tratamiento')
  const c = choca(d, a, f.nombre)
  if (c) falla(c)
  const p = apoderadoPor(d, dni)!
  const m: Medicina = { ...f, nombre: f.nombre.trim(), dosis: f.dosis.trim(), motivo: f.motivo.trim(), id: nuevoId('md'), unidades: 0, estado: 'por revisar', pedida: d.hoy, firma: `${p.nombres} ${p.apellidos}` }
  return avisar({ ...d, medicinas: [m, ...d.medicinas] }, TOPICO, 'Medicina por recibir', `${m.nombre} · ${nombreCorto(a)}`, { ruta: 'topico' })
}
const ponerMed = (d: Datos, id: string, x: Partial<Medicina>): Datos => ({ ...d, medicinas: d.medicinas.map((m) => (m.id === id ? { ...m, ...x } : m)) })
const med = (d: Datos, id: string) => d.medicinas.find((m) => m.id === id)!
/** Tópico compara la receta con el envase y cuenta lo que recibe. */
export function recibirMedicina(d: Datos, id: string, unidades: number, por: string): Datos {
  const m = med(d, id)
  if (!Number.isInteger(unidades) || unidades < 1) falla('Cuenta cuántas dosis trae el envase')
  const r = ponerMed(d, id, { estado: 'activa', unidades: m.unidades + unidades, revisada: { fecha: d.hoy, por }, obs: undefined })
  return avisar(r, alumnoPor(d, m.alumno)!.apoderado, `Tópico recibió ${m.nombre}`, m.hora ? `Se dará a las ${m.hora}, desde el ${fechaMedia(m.desde)}` : 'Se dará solo si la necesita', { ruta: 'ficha', alumno: m.alumno })
}
export function observarMedicina(d: Datos, id: string, obs: string): Datos {
  if (obs.trim().length < 8) falla('Escribe qué falta')
  const m = med(d, id)
  return avisar(ponerMed(d, id, { estado: 'observada', obs: obs.trim() }), alumnoPor(d, m.alumno)!.apoderado, `Falta algo para dar ${m.nombre}`, obs.trim(), { ruta: 'ficha', alumno: m.alumno, canal: 'correo' })
}
export const terminada = (d: Datos, m: Medicina) => m.estado === 'terminada' || m.hasta < d.hoy
export const vigentes = (d: Datos, sede = 'todas') => d.medicinas.filter((m) => m.estado === 'activa' && !terminada(d, m) && alumnoPor(d, m.alumno) && enSede(d, m.alumno, sede))
export const suspender = (d: Datos, id: string): Datos => avisar(ponerMed(d, id, { estado: 'terminada' }), TOPICO, 'La familia suspendió una medicina', `${med(d, id).nombre} · ${nombreCorto(alumnoPor(d, med(d, id).alumno)!)}`, { ruta: 'topico' })
/** Dosis con hora que tocan hoy, en orden. */
export const dosisDeHoy = (d: Datos, sede = 'todas') => (esLectivo(d.hoy) ? vigentes(d, sede).filter((m) => m.hora && m.desde <= d.hoy).map((m) => ({ m, a: alumnoPor(d, m.alumno)!, hecha: d.dosis.find((x) => x.medicina === m.id && x.fecha === d.hoy), vino: marcaDe(d, alumnoPor(d, m.alumno)!, d.hoy) })).sort((x, y) => minutos(x.m.hora) - minutos(y.m.hora)) : [])
/** "10:30 a. m." a minutos, para ordenar. */
export const minutos = (h: string) => { const [, a, b, t] = /^(\d+):(\d+)\s*(a|p)/.exec(h) ?? ['', '0', '0', 'a']; return ((+a! % 12) + (t === 'p' ? 12 : 0)) * 60 + +b! }
export function darDosis(d: Datos, id: string, dada: boolean, nota: string, por: string): Datos {
  const m = med(d, id)
  if (m.estado !== 'activa' || terminada(d, m)) falla('El tratamiento no está vigente')
  if (m.desde > d.hoy) falla(`El tratamiento empieza el ${fechaMedia(m.desde)}`)
  if (m.caduca <= d.hoy) falla('El envase está vencido. Pide uno nuevo a la familia')
  const a = alumnoPor(d, m.alumno)!
  if (dada && !asistio(marcaDe(d, a, d.hoy)) && marcaDe(d, a, d.hoy)) falla(`${a.nombres} no vino hoy`)
  if (dada && m.unidades < 1) falla('Ya no queda. Pide más a la familia')
  if (m.hora && d.dosis.some((x) => x.medicina === id && x.fecha === d.hoy && x.dada)) falla('La dosis de hoy ya está registrada')
  if (!dada && nota.trim().length < 5) falla('Escribe por qué no se dio')
  if (!m.hora && dada && nota.trim().length < 5) falla('Escribe por qué la necesitó')
  const h = horaActual()
  let r = ponerMed(d, id, { unidades: m.unidades - (dada ? 1 : 0) })
  r = { ...r, dosis: [{ id: nuevoId('ds'), medicina: id, alumno: a.id, fecha: d.hoy, hora: h, dada, nota: nota.trim(), por }, ...r.dosis] }
  r = avisar(r, a.apoderado, dada ? `${a.nombres} recibió ${m.nombre}` : `No se dio ${m.nombre}`, `${dada ? `${m.dosis}, a las ${h}` : nota.trim()}${dada && nota.trim() ? `. ${nota.trim()}` : ''}`, { ruta: 'ficha', alumno: a.id })
  return dada && m.unidades - 1 <= 2 ? avisar(r, a.apoderado, `Queda poco de ${m.nombre}`, m.unidades - 1 ? `${m.unidades - 1} ${m.unidades - 1 === 1 ? 'dosis' : 'dosis'} en tópico` : 'Ya no queda en tópico', { ruta: 'ficha', alumno: a.id }) : r
}

// ---------- Atenciones ----------
export const MOTIVOS = ['Dolor de cabeza', 'Malestar estomacal', 'Fiebre', 'Golpe o caída', 'Golpe en la cabeza', 'Herida o corte', 'Reacción alérgica', 'Dificultad para respirar', 'Signos de contagio', 'Otro']
/** Siempre se avisa a la familia. */
const AVISO_OBLIGATORIO = ['Fiebre', 'Golpe en la cabeza', 'Reacción alérgica', 'Dificultad para respirar', 'Signos de contagio']
export const DESTINOS: Record<Destino, { t: string; d: string }> = {
  clase: { t: 'Volvió a clase', d: 'Se siente bien' }, reposo: { t: 'Descansa en tópico', d: 'Se le vuelve a revisar' }, recogen: { t: 'Va a casa', d: 'Se avisa a la familia y a portería' }, derivado: { t: 'Va a un centro de salud', d: 'Se abre el registro de accidente o emergencia' },
}
export const debeAvisar = (motivo: string, temp?: number) => AVISO_OBLIGATORIO.includes(motivo) || (temp ?? 0) >= FIEBRE
export const FIEBRE = 38
export interface FormAtencion { alumno: string; motivo: string; accion: string; temperatura?: number; destino: Destino; familia: boolean; lugar?: string }
export function atender(d: Datos, f: FormAtencion, por: string): Datos {
  if (!f.alumno) falla('Elige al alumno')
  if (f.accion.trim().length < 5) falla('Escribe qué se hizo')
  if (f.motivo === 'Fiebre' && !f.temperatura) falla('Registra la temperatura')
  if (f.temperatura !== undefined && (f.temperatura < 34 || f.temperatura > 43)) falla('Revisa la temperatura')
  if ((f.temperatura ?? 0) >= FIEBRE && f.destino === 'clase') falla(`Con ${f.temperatura} °C no vuelve a clase`)
  if (f.motivo === 'Signos de contagio' && f.destino !== 'recogen' && f.destino !== 'derivado') falla('Con signos de contagio debe irse a casa o a un centro de salud')
  const a = alumnoPor(d, f.alumno)!
  const familia = f.familia || debeAvisar(f.motivo, f.temperatura) || f.destino !== 'clase'
  const at = { id: nuevoId('at'), fecha: d.hoy, hora: horaActual(), alumno: a.id, motivo: f.motivo, accion: f.accion.trim(), familia, temperatura: f.temperatura, destino: f.destino, por }
  let r: Datos = { ...d, atenciones: [at, ...d.atenciones] }
  // A tutoría le llega dónde está, no qué tiene
  if (f.destino !== 'clase') r = avisar(r, seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} está en tópico`, DESTINOS[f.destino].t, { ruta: 'inicio' })
  const urge = f.destino === 'recogen' || f.destino === 'derivado'
  if (familia) r = avisar(r, a.apoderado, f.destino === 'recogen' ? `Ven por ${a.nombres}` : f.destino === 'derivado' ? `Urgente: ${a.nombres} va a un centro de salud` : `${a.nombres} fue ${a.sexo === 'F' ? 'atendida' : 'atendido'} en tópico`, `${f.motivo}${f.temperatura ? `, ${f.temperatura} °C` : ''}. ${f.accion.trim()}`, { ruta: urge ? 'inicio' : 'ficha', alumno: a.id, canal: 'app' })
  if (f.destino === 'recogen') r = { ...r, retiros: [{ id: nuevoId('rt'), alumno: a.id, fecha: d.hoy, hora: 'Ahora', motivo: f.motivo, origen: 'topico', quien: '', estado: 'aprobado' }, ...r.retiros] }
  if (f.destino === 'derivado') {
    const x: Accidente = { id: nuevoId('ac'), codigo: cod('ACC', d.anio, d.corr.acc), alumno: a.id, fecha: d.hoy, hora: at.hora, lugar: (f.lugar ?? '').trim() || 'En el colegio', que: `${f.motivo}. ${f.accion.trim()}`, grave: true, por, llamadas: [] }
    r = { ...r, accidentes: [x, ...r.accidentes], corr: { ...r.corr, acc: r.corr.acc + 1 } }
    r = avisar(r, DIRECCION, `Emergencia: ${nombreCorto(a)}`, `${f.motivo} · ${dondeEstudia(d, a)}`, { ruta: 'topico' })
  }
  return r
}
// Lo que atendió tópico a las familias sin cuenta, para que la lista no esté vacía
const COMUNES: [string, string, Destino, number?][] = [['Dolor de cabeza', 'Descansó quince minutos y tomó agua.', 'clase'], ['Malestar estomacal', 'Reposo. No había tomado desayuno.', 'clase'], ['Golpe o caída', 'Hielo en la rodilla durante el recreo.', 'clase'], ['Herida o corte', 'Limpieza con agua y jabón, y gasa.', 'clase'], ['Malestar estomacal', 'Reposo. No mejoró y se llamó a su familia.', 'recogen'], ['Fiebre', 'Reposo aparte y agua.', 'recogen', 38.3], ['Golpe o caída', 'Hielo en el tobillo. Camina bien.', 'clase'], ['Otro', 'Sangrado de nariz. Se detuvo en cinco minutos.', 'clase']]
const simuladas = (d: Datos) => memo(d, 'atsim', (): Atencion[] => {
  const l = alumnosDelAnio(d).filter((a) => a.ejemplo && a.apoderado !== ROSA.dni && !d.apoderados[a.apoderado])
  if (!l.length) return []
  return lectivosEntre(INICIO_CLASES[d.anio], sumarDias(d.hoy, -1)).reverse().flatMap((f) => Array.from({ length: 2 + (semilla(`nat${f}`) % 4) }, (_, i): Atencion[] => {
    const k = `at${f}${i}`
    // Unos pocos alumnos vienen seguido
    const a = azar(`${k}f`) < 0.1 ? l[semilla(`fr${d.anio}${semilla(k) % 3}`) % l.length] : l[semilla(k) % l.length]
    const [motivo, accion, destino, temperatura] = elegir(COMUNES, `${k}m`)
    return a.ingreso <= f && asistio(marcaDe(d, a, f)) ? [{ id: `s${k}`, fecha: f, hora: `${8 + i}:${String(5 + (semilla(`${k}h`) % 50)).padStart(2, '0')} a. m.`.replace(/^12(.*)a\. m\./, '12$1p. m.'), alumno: a.id, motivo, accion, destino, temperatura, familia: destino !== 'clase' || azar(`${k}a`) < 0.5, por: 'Rocío Valdivia' }] : []
  }).flat())
})
/** Todas las atenciones del año, de la más reciente a la más antigua. */
export const atenciones = (d: Datos) => memo(d, 'atodas', () => [...d.atenciones, ...simuladas(d)].sort((x, y) => y.fecha.localeCompare(x.fecha)))
export const atencionesDe = (d: Datos, alumno: string) => atenciones(d).filter((x) => x.alumno === alumno)
/** Quien viene seguido a tópico: conviene hablar con la familia y tutoría. */
export const frecuentes = (d: Datos, sede = 'todas') => { const n: Record<string, number> = {}; for (const x of atenciones(d)) if (diasEntre(x.fecha, d.hoy) <= 30 && enSede(d, x.alumno, sede)) n[x.alumno] = (n[x.alumno] ?? 0) + 1; return Object.entries(n).filter(([, k]) => k >= 3).map(([id, k]) => ({ a: alumnoPor(d, id)!, n: k })) }

// ---------- Accidentes y emergencias ----------
export const EMERGENCIAS = [{ t: 'SAMU', n: '106' }, { t: 'Bomberos', n: '116' }, { t: 'Policía', n: '105' }] as const
export const MEDIOS = ['Ambulancia del SAMU (106)', 'Bomberos (116)', 'Vehículo del colegio', 'Lo lleva su familia']
/** Establecimientos cercanos a cada sede. Nombres de prueba. */
export const CENTROS: Record<string, string[]> = { central: ['Centro de Salud San Borja', 'Hospital de Prueba, emergencia', 'Clínica de Prueba'], norte: ['Centro de Salud Los Olivos', 'Hospital de Prueba Norte'], sur: ['Centro de Salud Surco', 'Hospital de Prueba Sur'] }
export const centrosDe = (sede: string) => CENTROS[sede] ?? ['Centro de salud más cercano']
const cambiarAcc = (d: Datos, id: string, x: Partial<Accidente>): Datos => ({ ...d, accidentes: d.accidentes.map((y) => (y.id === id ? { ...y, ...x } : y)) })
const acc = (d: Datos, id: string) => d.accidentes.find((x) => x.id === id)!
export const PASOS_ACC = [{ id: 'familia', t: 'Hablar con la familia' }, { id: 'traslado', t: 'Registrar el traslado' }, { id: 'informe', t: 'Pedir copia del informe médico' }, { id: 'medida', t: 'Decidir qué se corrige' }] as const
export const hechoAcc = (x: Accidente, id: string) => (id === 'familia' ? x.llamadas.length > 0 : id === 'traslado' ? !!x.traslado : id === 'informe' ? !!x.informe : !!x.medida)
export const faltaAcc = (x: Accidente) => (x.cerrado ? undefined : PASOS_ACC.find((p) => !hechoAcc(x, p.id)))
export function llamarPorAccidente(d: Datos, id: string, texto: string, por: string): Datos {
  if (texto.trim().length < 8) falla('Escribe con quién hablaste y qué dijo')
  return cambiarAcc(d, id, { llamadas: [...acc(d, id).llamadas, { fecha: d.hoy, hora: horaActual(), texto: texto.trim(), por }] })
}
export function trasladar(d: Datos, id: string, f: { medio: string; lugar: string; acompana: string; seguro: string }): Datos {
  if (f.acompana.trim().length < 4) falla('Escribe quién lo acompaña. Nunca va solo')
  const x = acc(d, id)
  const a = alumnoPor(d, x.alumno)!
  return avisar(cambiarAcc(d, id, { traslado: { ...f, acompana: f.acompana.trim(), hora: horaActual() } }), a.apoderado, `${a.nombres} va a ${f.lugar}`, `${f.medio}. Lo acompaña ${f.acompana.trim()}. Lleva su DNI. Seguro: ${f.seguro}`, { ruta: 'inicio', alumno: a.id })
}
export const adjuntarInforme = (d: Datos, id: string, archivo: string): Datos => (archivo ? cambiarAcc(d, id, { informe: archivo }) : falla('Adjunta el informe'))
export function corregirCausa(d: Datos, id: string, texto: string, por: string): Datos {
  if (texto.trim().length < 10) falla('Escribe qué se corrige para que no se repita')
  return cambiarAcc(d, id, { medida: { texto: texto.trim(), por, fecha: d.hoy } })
}
export function cerrarAccidente(d: Datos, id: string): Datos {
  const f = faltaAcc(acc(d, id))
  if (f) falla(`Falta: ${f.t.toLowerCase()}`)
  return cambiarAcc(d, id, { cerrado: d.hoy })
}
export const accidentesAbiertos = (d: Datos, sede = 'todas') => d.accidentes.filter((x) => !x.cerrado && enSede(d, x.alumno, sede))

// ---------- Contagios ----------
export const ENFERMEDADES = ['Manos, pies y boca', 'Varicela', 'Sarampión', 'Tos ferina', 'Conjuntivitis', 'Gripe o influenza', 'Otra']
/** Casos de la misma enfermedad en la sección, en las dos últimas semanas. */
const casosEn = (d: Datos, seccion: string, enfermedad: string, hasta: string) => d.contagios.filter((c) => c.seccion === seccion && c.enfermedad === enfermedad && c.estado !== 'descartado' && diasEntre(c.fecha, hasta) <= 14)
export const grupoDe = (d: Datos, c: Contagio) => casosEn(d, c.seccion, c.enfermedad, d.hoy)
export const PASOS_CONT = [{ id: 'centro', t: 'Avisar al centro de salud' }, { id: 'ugel', t: 'Comunicar a la UGEL' }, { id: 'familias', t: 'Orientar a las familias de la sección' }] as const
export const hechoCont = (c: Contagio, id: string) => (id === 'centro' ? !!c.centro : id === 'ugel' ? !!c.ugel : !!c.comunicado)
export const enCasa = (d: Datos, c: Contagio) => c.estado !== 'descartado' && (!finAislamiento(d, c) || d.hoy < finAislamiento(d, c))
export const contagiosAbiertos = (d: Datos, sede = 'todas') => d.contagios.filter((c) => c.estado !== 'descartado' && enSede(d, c.alumno, sede) && (enCasa(d, c) || PASOS_CONT.some((p) => !hechoCont(c, p.id))))
export function registrarContagio(d: Datos, alumno: string, enfermedad: string, por: string): Datos {
  if (!alumno) falla('Elige al alumno')
  if (d.contagios.some((c) => c.alumno === alumno && enCasa(d, c))) falla('Ya tiene un registro abierto')
  const a = alumnoPor(d, alumno)!
  const c: Contagio = { id: nuevoId('cg'), alumno, seccion: a.seccion, enfermedad, fecha: d.hoy, estado: 'sospecha', por }
  // Si ya se avisó por otro caso de la misma sección, no se repite
  const otro = casosEn(d, a.seccion, enfermedad, d.hoy).find((x) => x.centro || x.ugel || x.comunicado)
  const r: Datos = { ...d, contagios: [{ ...c, ...(otro?.comunicado ? { comunicado: otro.comunicado } : {}) }, ...d.contagios] }
  return avisar(r, DIRECCION, `Posible contagio en ${seccionPor(d, a.seccion)!.nombre}`, `${enfermedad}. Falta avisar al centro de salud y a la UGEL`, { ruta: 'topico' })
}
const cambiarCont = (d: Datos, id: string, x: Partial<Contagio>): Datos => ({ ...d, contagios: d.contagios.map((c) => (c.id === id ? { ...c, ...x } : c)) })
export const estadoContagio = (d: Datos, id: string, estado: Contagio['estado']): Datos => cambiarCont(d, id, { estado })
export const avisarContagio = (d: Datos, id: string, a: 'centro' | 'ugel'): Datos => cambiarCont(d, id, { [a]: d.hoy })
/** Orienta a la sección sin decir quién enfermó. */
export function orientarFamilias(d: Datos, id: string): Datos {
  const c = d.contagios.find((x) => x.id === id)!
  const s = seccionPor(d, c.seccion)!
  const [r] = publicarComunicado(d, DIRECCION, { para: { tipo: 'seccion', id: c.seccion }, tipo: 'importante', titulo: `Cuidados por ${c.enfermedad.toLowerCase()}`, cuerpo: `En ${s.nombre} hay ${c.estado === 'confirmado' ? 'un caso confirmado' : 'un caso en evaluación'} de ${c.enfermedad.toLowerCase()}. Las clases continúan. Revise si su hijo tiene fiebre, ronchas o ampollas, y si aparece algún signo no lo envíe y llévelo al centro de salud. Refuerce el lavado de manos. Por respeto a la familia, no compartimos quién enfermó.` })
  const com = r.comunicados[0].id
  return { ...r, contagios: r.contagios.map((x) => (x.seccion === c.seccion && x.enfermedad === c.enfermedad && !x.comunicado ? { ...x, comunicado: com } : x)) }
}
export function darAlta(d: Datos, id: string, archivo: string, vuelve: string): Datos {
  if (!archivo) falla('Adjunta el alta o la constancia médica')
  if (!esLectivo(vuelve) || vuelve < d.hoy) falla('Elige un día de clases desde hoy')
  const c = d.contagios.find((x) => x.id === id)!
  const a = alumnoPor(d, c.alumno)!
  return avisar(cambiarCont(d, id, { alta: { fecha: vuelve, archivo } }), seccionPor(d, a.seccion)!.tutor, `${nombreCorto(a)} vuelve a clases`, `El ${fechaMedia(vuelve)}, con alta médica`, { ruta: 'asistencia' })
}

// ---------- Campañas ----------
export function crearCampana(d: Datos, f: { titulo: string; que: string; fecha: string; centro: string; secciones: string[] }, dni: string): Datos {
  if (f.titulo.trim().length < 5) falla('Escribe el nombre de la campaña')
  if (f.que.trim().length < 20) falla('Explica para qué sirve y qué molestias puede dar')
  if (!f.secciones.length) falla('Elige las secciones')
  if (!esLectivo(f.fecha) || habilesHasta(d.hoy, f.fecha) < 5) falla('Elige un día de clases con al menos cinco días hábiles para recoger los permisos')
  let limite = sumarDias(f.fecha, -1)
  while (!esLectivo(limite)) limite = sumarDias(limite, -1)
  const ids = f.secciones.flatMap((s) => lista(d, s)).map((a) => a.id)
  const [r] = publicarComunicado(d, dni, { para: { tipo: 'alumnos', ids }, tipo: 'autorizacion', titulo: f.titulo.trim(), limite, cuerpo: `El ${fechaMedia(f.fecha)}, personal de ${f.centro} vendrá al colegio. ${f.que.trim()} Es gratuita. Solo se atiende a quienes tengan el consentimiento firmado. Si su hijo estuvo enfermo o tuvo una reacción antes, escríbale a tópico.` })
  const c: Campana = { ...f, titulo: f.titulo.trim(), que: f.que.trim(), id: nuevoId('cm'), comunicado: r.comunicados[0].id, resultados: {} }
  return { ...r, campanas: [c, ...r.campanas] }
}
export function consentimientos(d: Datos, c: Campana) {
  const com = d.comunicados.find((x) => x.id === c.comunicado)!
  return c.secciones.flatMap((s) => lista(d, s)).map((a) => ({ a, r: respuestaAlumno(d, com, a), hecho: c.resultados[a.id] }))
}
export function aplicar(d: Datos, id: string, alumno: string, r: Campana['resultados'][string]): Datos {
  const c = d.campanas.find((x) => x.id === id)!
  if (c.fecha !== d.hoy) falla(`La campaña es el ${fechaMedia(c.fecha)}`)
  const x = consentimientos(d, c).find((y) => y.a.id === alumno)!
  if (r === 'aplicado' && x.r !== 'si') falla(`${nombreCorto(x.a)} no tiene el consentimiento firmado`)
  const n: Datos = { ...d, campanas: d.campanas.map((y) => (y.id === id ? { ...y, resultados: { ...y.resultados, [alumno]: r } } : y)) }
  return r === 'aplicado' ? avisar(n, x.a.apoderado, `${c.titulo}: listo`, `${x.a.nombres} fue ${x.a.sexo === 'F' ? 'atendida' : 'atendido'} hoy. Puede sentir molestias leves`, { ruta: 'ficha', alumno }) : n
}
/** Registra de una vez a todos los que tienen consentimiento y vinieron. */
export function aplicarTodos(d: Datos, id: string): [Datos, number] {
  const c = d.campanas.find((x) => x.id === id)!
  if (c.fecha !== d.hoy) falla(`La campaña es el ${fechaMedia(c.fecha)}`)
  const l = consentimientos(d, c).filter((x) => x.r === 'si' && !x.hecho)
  if (!l.length) falla('Ya están registrados')
  const resultados = { ...c.resultados, ...Object.fromEntries(l.map((x) => [x.a.id, asistio(marcaDe(d, x.a, d.hoy)) || !marcaDe(d, x.a, d.hoy) ? 'aplicado' as const : 'no vino' as const])) }
  let r: Datos = { ...d, campanas: d.campanas.map((y) => (y.id === id ? { ...y, resultados } : y)) }
  for (const x of l.filter((y) => deCasa(d, y.a) && resultados[y.a.id] === 'aplicado')) r = avisar(r, x.a.apoderado, `${c.titulo}: listo`, `${x.a.nombres} fue ${x.a.sexo === 'F' ? 'atendida' : 'atendido'} hoy. Puede sentir molestias leves`, { ruta: 'ficha', alumno: x.a.id })
  return [r, l.length]
}

// ---------- Botiquín ----------
/** Lista del MINSA para un botiquín escolar. Las medicinas se dan solo con indicación médica. */
export const BOTIQUIN = [
  { id: 'agua', t: 'Agua oxigenada, 120 ml', n: 1, caduca: true }, { id: 'alcohol', t: 'Alcohol, 500 ml', n: 1, caduca: true }, { id: 'algodon', t: 'Algodón, 100 g', n: 1, caduca: false }, { id: 'espar', t: 'Esparadrapo antialérgico', n: 1, caduca: false },
  { id: 'gasa', t: 'Gasa estéril, sobres', n: 10, caduca: true }, { id: 'yodo', t: 'Yodopovidona, 120 ml', n: 1, caduca: true }, { id: 'jabon', t: 'Jabón líquido, 400 ml', n: 1, caduca: false }, { id: 'termo', t: 'Termómetro', n: 1, caduca: false },
  { id: 'tijera', t: 'Tijera de punta redonda', n: 1, caduca: false }, { id: 'venda', t: 'Vendas elásticas', n: 2, caduca: false }, { id: 'guantes', t: 'Guantes, pares', n: 10, caduca: true }, { id: 'suero', t: 'Suero fisiológico', n: 2, caduca: true },
] as const
export const enBotiquin = (d: Datos, sede: string, id: string) => d.botiquin[`${sede}|${id}`] ?? { cantidad: BOTIQUIN.find((x) => x.id === id)!.n, vence: BOTIQUIN.find((x) => x.id === id)!.caduca ? `${d.anio + 1}-03-31` : undefined }
export function estadoBotiquin(d: Datos, sede: string) {
  return BOTIQUIN.map((x) => { const y = enBotiquin(d, sede, x.id); return { ...x, ...y, mal: y.vence && y.vence < d.hoy ? 'Vencido' : y.cantidad < x.n ? `Faltan ${x.n - y.cantidad}` : y.vence && diasEntre(d.hoy, y.vence) <= 30 ? `Vence el ${fechaMedia(y.vence)}` : '' } })
}
/** Se revisa cada mes. */
export const tocaBotiquin = (d: Datos, sede: string) => (d.botiquinRevisado[sede]?.fecha ?? '').slice(0, 7) < d.hoy.slice(0, 7)
export function reponer(d: Datos, sede: string, id: string, cantidad: number, vence?: string): Datos {
  const x = BOTIQUIN.find((y) => y.id === id)!
  if (cantidad < 0) falla('Revisa la cantidad')
  if (x.caduca && cantidad > 0 && (!vence || vence <= d.hoy)) falla('Escribe una fecha de vencimiento desde mañana')
  return { ...d, botiquin: { ...d.botiquin, [`${sede}|${id}`]: { cantidad, ...(x.caduca ? { vence } : {}) } } }
}
export function revisarBotiquin(d: Datos, sede: string, por: string): Datos {
  const mal = estadoBotiquin(d, sede).filter((x) => x.mal === 'Vencido')
  if (mal.length) falla(`Retira lo vencido: ${enumerar(mal.map((x) => x.t.split(',')[0].toLowerCase()))}`)
  return { ...d, botiquinRevisado: { ...d.botiquinRevisado, [sede]: { fecha: d.hoy, por } } }
}
/** Al saltar varios días, tópico siguió trabajando: cierra lo de ejemplo que quedó abierto, aplica las campañas y revisa el botiquín. */
export function saltarSalud(d: Datos, hasta: string): Datos {
  let r = d
  for (const c of d.contagios) if (/^cg\d$/.test(c.id) && c.estado !== 'descartado') r = c.comunicado ? r : orientarFamilias(avisarContagio(avisarContagio(r, c.id, 'centro'), c.id, 'ugel'), c.id)
  r = { ...r, accidentes: r.accidentes.map((x) => (/^ac\d$/.test(x.id) && !x.cerrado && diasEntre(x.fecha, hasta) > 14 ? { ...x, informe: x.informe ?? 'informe-medico.pdf', medida: x.medida ?? { texto: 'Se reparó el piso de la losa.', por: 'Patricia Salazar', fecha: sumarDias(x.fecha, 14) }, cerrado: sumarDias(x.fecha, 14) } : x)) }
  for (const c of d.campanas) if (c.fecha > d.hoy && c.fecha < hasta) r = { ...aplicarTodos({ ...r, hoy: c.fecha }, c.id)[0], hoy: d.hoy }
  const dia = lectivosEntre(`${hasta.slice(0, 7)}-01`, sumarDias(hasta, -1))[0] ?? lectivosEntre(d.hoy, sumarDias(hasta, -1)).at(-1)
  if (dia && dia > d.hoy) for (const s of d.config.sedes) r = { ...r, botiquin: Object.fromEntries(Object.entries(r.botiquin).filter(([k]) => !k.startsWith(`${s.id}|`))), botiquinRevisado: { ...r.botiquinRevisado, [s.id]: { fecha: dia, por: 'Rocío Valdivia' } } }
  return r
}
/** Lo que espera a tópico. */
export const pendientesTopico = (d: Datos, sede = 'todas') => ({
  recibir: d.medicinas.filter((m) => m.estado === 'por revisar' && !terminada(d, m) && enSede(d, m.alumno, sede)), dosis: dosisDeHoy(d, sede).filter((x) => !x.hecha && (!x.vino || asistio(x.vino))),
  accidentes: accidentesAbiertos(d, sede), contagios: contagiosAbiertos(d, sede), entrevistas: porEntrevistar(d, sede),
})
