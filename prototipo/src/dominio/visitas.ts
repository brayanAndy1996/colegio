// Visitas de estudio: expediente, permiso de las familias, verificación antes de subir y regreso.
// Sigue la RVM 271-2019-MINEDU. Hasta 24 horas: participantes con su permiso, transporte acreditado y verificación. Más de 24 horas: además, expediente completo con sus plazos y aviso a la UGEL.
import { diasEntre, enumerar, esLectivo, fechaMedia, habilesHasta, sumarDias } from './base.ts'
import { CUENTAS_DOCENTE, empleado } from './catalogo.ts'
import { DIRECCION, avisar, cod, falla, horaActual, nuevoId } from './acciones.ts'
import { publicarComunicado, respuestaAlumno } from './comunicados.ts'
import { lista, nombreCorto, saludDe, seccionPor, seccionesDocente } from './reglas.ts'
import type { Alumno, Audiencia, Comunicado, Datos, Visita } from './tipos.ts'

export const ESTADO_VISITA: Record<Visita['estado'], { t: string; c: 'warning' | 'danger' | 'accent' | 'success' | 'default' }> = {
  'por aprobar': { t: 'Por aprobar', c: 'warning' }, observada: { t: 'Observada', c: 'danger' }, aprobada: { t: 'Aprobada', c: 'accent' }, 'en curso': { t: 'En curso', c: 'warning' }, realizada: { t: 'Realizada', c: 'success' }, suspendida: { t: 'Suspendida', c: 'default' },
}
/** Lo que acredita a quien lleva a los alumnos. */
export const DOCS_TRANSPORTE = [
  { id: 'ruc', t: 'RUC activo y habido', de: ['transporte', 'agencia'] }, { id: 'mtc', t: 'Autorización vigente de transporte (MTC, región o provincia)', de: ['transporte', 'agencia'] },
  { id: 'mincetur', t: 'Inscripción en el directorio del MINCETUR', de: ['agencia'] }, { id: 'accesible', t: 'Condiciones para llevar a estudiantes con discapacidad', de: ['transporte', 'agencia'] },
] as const
/** Lo que se revisa al pie del bus, de ida y de vuelta. */
export const VERIFICAR = [{ id: 'soat', t: 'SOAT vigente' }, { id: 'itv', t: 'Inspección técnica vehicular vigente' }, { id: 'tuc', t: 'Tarjeta única de circulación vigente' }, { id: 'licencia', t: 'Licencia profesional del conductor, sin sanciones graves' }, { id: 'segundo', t: 'Segundo conductor, por ser un trayecto de más de 4 horas' }] as const
export const larga = (v: Pick<Visita, 'fecha' | 'vuelve'>) => v.vuelve > v.fecha
export const alumnosVisita = (d: Datos, v: Visita): Alumno[] => v.secciones.flatMap((s) => lista(d, s)).filter((a) => a.ingreso <= v.fecha)
export const docsDe = (d: Datos, v: Visita) => (v.traslado === 'pie' ? [] : DOCS_TRANSPORTE.filter((x) => (x.de as readonly string[]).includes(v.traslado) && (x.id !== 'accesible' || alumnosVisita(d, v).some((a) => a.nee))))
export const verificarDe = (v: Visita) => (v.traslado === 'pie' ? [] : VERIFICAR.filter((x) => x.id !== 'segundo' || v.horas > 4))
export const comunicadoDe = (d: Datos, v: Visita): Comunicado | undefined => d.comunicados.find((c) => c.id === v.comunicado)
export const visitasDe = (d: Datos, dni: string) => (empleado(dni)?.rol === 'docente' ? d.visitas.filter((v) => v.responsable === dni || v.acompanan.includes(dni)) : d.visitas).map((v) => alDia(d, v)).sort((x, y) => y.fecha.localeCompare(x.fecha))
/** Cómo está el permiso de cada alumno. */
export function permisos(d: Datos, v: Visita) {
  const c = comunicadoDe(d, v)
  const l = alumnosVisita(d, v).map((a) => ({ a, r: c ? respuestaAlumno(d, c, a) : null, sin: c ? d.firmas[`${c.id}|${a.id}`]?.sin ?? [] : [], papel: !!c && !!d.firmas[`${c.id}|${a.id}`]?.papel }))
  return { l, si: l.filter((x) => x.r === 'si'), no: l.filter((x) => x.r === 'no'), faltan: l.filter((x) => !x.r) }
}
export type FormVisita = Pick<Visita, 'secciones' | 'destino' | 'lugar' | 'objetivo' | 'fecha' | 'vuelve' | 'sale' | 'regresa' | 'actividades' | 'acompanan' | 'traslado' | 'proveedor' | 'horas' | 'docs'> & { presupuesto?: string }
function revisar(d: Datos, f: FormVisita) {
  if (!f.secciones.length) falla('Elige al menos una sección')
  if (f.destino.trim().length < 4 || f.lugar.trim().length < 4) falla('Escribe el destino y la dirección')
  if (f.objetivo.trim().length < 15) falla('Escribe qué aprenderán y en qué áreas')
  if (!f.actividades.filter((x) => x.trim()).length) falla('Agrega al menos una actividad del programa')
  if (!esLectivo(f.fecha)) falla('La visita se hace en un día de clases')
  if (f.vuelve < f.fecha) falla('Revisa la fecha de regreso')
  if (larga(f)) {
    if (diasEntre(d.hoy, f.fecha) < 60) falla(`Un viaje de más de 24 horas se presenta dos meses antes: desde el ${fechaMedia(sumarDias(d.hoy, 60))}`)
    if (!f.presupuesto?.trim()) falla('Escribe el presupuesto y cómo se financia')
  } else if (habilesHasta(d.hoy, f.fecha) < 5) falla('Pídela con al menos cinco días hábiles')
  if (f.traslado !== 'pie' && (f.proveedor ?? '').trim().length < 4) falla('Escribe la empresa que hace el traslado')
  if (!f.acompanan.length) falla('Debe ir al menos otra persona del colegio')
}
const cambiar = (d: Datos, id: string, x: Partial<Visita>): Datos => ({ ...d, visitas: d.visitas.map((v) => (v.id === id ? { ...alDia(d, v), ...x } : v)) })
/** Cómo está hoy una visita. Los docentes sin cuenta corrigen y salen solos; lo que quedó dentro de un salto también se hizo. */
export function alDia(d: Datos, v: Visita): Visita {
  const solo = !CUENTAS_DOCENTE.includes(v.responsable) || d.saltos.some(([a, b]) => v.fecha >= a && v.vuelve < b)
  if (v.estado === 'observada' && solo && v.observada && v.observada < d.hoy) return alDia(d, { ...v, estado: 'por aprobar', obs: undefined, docs: { ...Object.fromEntries(docsDe(d, v).map((x) => [x.id, `${x.id}-corregido.pdf`])), ...v.docs } })
  if (v.fecha >= d.hoy || !['por aprobar', 'observada', 'aprobada'].includes(v.estado)) return v
  if (v.estado !== 'aprobada') return { ...v, estado: 'suspendida', obs: 'No se aprobó a tiempo' }
  if (!solo) return { ...v, estado: 'suspendida', obs: 'No se registró la salida' }
  const suben = permisos(d, v).si.map((x) => x.a.id)
  return { ...v, estado: 'realizada', salida: { hora: v.sale, revisados: verificarDe(v).map((x) => x.id), suben }, retorno: { hora: v.regresa, vuelven: suben } }
}
export const visitaPor = (d: Datos, id: string) => { const v = d.visitas.find((x) => x.id === id); return v && alDia(d, v) }
export function pedirVisita(d: Datos, dni: string, f: FormVisita): [Datos, string] {
  revisar(d, f)
  if (!f.secciones.every((s) => seccionesDocente(d, dni).some((x) => x.id === s))) falla('Solo puedes llevar a tus secciones')
  const codigo = cod('VE', d.anio, d.corr.vis)
  const v: Visita = { ...f, id: nuevoId('v'), codigo, responsable: dni, estado: 'por aprobar', pedida: d.hoy, actividades: f.actividades.map((x) => x.trim()).filter(Boolean) }
  const r = { ...d, visitas: [v, ...d.visitas], corr: { ...d.corr, vis: d.corr.vis + 1 } }
  return [avisar(r, DIRECCION, `Visita por aprobar: ${v.destino}`, `${nombreCorto(empleado(dni)!)} · ${fechaMedia(v.fecha)}`, { ruta: 'visitas' }), codigo]
}
/** Corrige lo que dirección observó y la vuelve a presentar. */
export function corregirVisita(d: Datos, id: string, f: FormVisita): Datos {
  const v = visitaPor(d, id)!
  if (v.estado !== 'observada') falla('Solo se corrige una visita observada')
  revisar(d, f)
  return avisar(cambiar(d, id, { ...f, estado: 'por aprobar', obs: undefined }), DIRECCION, `Visita corregida: ${v.destino}`, fechaMedia(f.fecha), { ruta: 'visitas' })
}
export function observarVisita(d: Datos, id: string, obs: string): Datos {
  const v = visitaPor(d, id)!
  if (obs.trim().length < 10) falla('Escribe qué falta')
  return avisar(cambiar(d, id, { estado: 'observada', obs: obs.trim(), observada: d.hoy }), v.responsable, `Visita observada: ${v.destino}`, obs.trim(), { ruta: 'visitas' })
}
export const faltanDocs = (d: Datos, v: Visita) => docsDe(d, v).filter((x) => !v.docs[x.id])
/** Cierra una frase sin repetir el punto de «a. m.» o «S.A.C.». */
const punto = (x: string) => (x.trim().endsWith('.') ? x.trim() : `${x.trim()}.`)
const textoPermiso = (d: Datos, v: Visita) => [
  punto(`${larga(v) ? `Del ${fechaMedia(v.fecha)} al ${fechaMedia(v.vuelve)}` : `El ${fechaMedia(v.fecha)}`} visitaremos ${v.destino}, en ${v.lugar}, de ${v.sale} a ${v.regresa}`),
  punto(v.traslado === 'pie' ? 'Iremos a pie' : `El traslado lo hace ${v.proveedor}`), punto(`Objetivo: ${v.objetivo}`), punto(`Acompañan ${enumerar([v.responsable, ...v.acompanan].map((x) => nombreCorto(empleado(x)!)))}`),
  'Sin su permiso firmado, su hijo se queda en el colegio con actividades.', larga(v) ? 'Por durar más de un día, también se necesita la autorización notarial.' : '', d.config.gestion === 'privada' ? 'No tiene costo adicional.' : '',
].filter(Boolean).join(' ')
/** Dirección aprueba y el permiso sale a las familias. */
export function aprobarVisita(d: Datos, id: string, dni: string): Datos {
  const v = visitaPor(d, id)!
  if (v.estado !== 'por aprobar') falla('No está por aprobar')
  const f = faltanDocs(d, v)
  if (f.length) falla(`Falta: ${f[0].t}`)
  if (larga(v) && diasEntre(d.hoy, v.fecha) < 45) falla('Un viaje de más de 24 horas se decide 45 días antes')
  if (habilesHasta(d.hoy, v.fecha) < 4) falla('Ya no hay tiempo para recoger los permisos')
  // El permiso se recibe hasta dos días hábiles antes de salir
  let limite = v.fecha
  for (let n = 2; n > 0; ) { limite = sumarDias(limite, -1); if (esLectivo(limite)) n-- }
  const codigo = larga(v) ? cod('RD', d.anio, 40 + d.corr.vis) : undefined
  let r = cambiar(d, id, { estado: 'aprobada', aprobada: { fecha: d.hoy, por: nombreCorto(empleado(dni)!), ...(codigo ? { resolucion: codigo } : {}) } })
  const para: Audiencia = v.secciones.length > 1 ? { tipo: 'alumnos', ids: alumnosVisita(d, v).map((a) => a.id) } : { tipo: 'seccion', id: v.secciones[0] }
  ;[r] = publicarComunicado(r, DIRECCION, { para, tipo: 'autorizacion', titulo: `Permiso: ${v.destino}`, cuerpo: textoPermiso(d, v), limite, visita: id })
  r = cambiar(r, id, { comunicado: r.comunicados[0].id })
  return avisar(r, v.responsable, `Visita aprobada: ${v.destino}`, `Los permisos se reciben hasta el ${fechaMedia(limite)}`, { ruta: 'visitas' })
}
/** La copia del expediente va a la UGEL en los 7 días siguientes a la resolución. */
export const limiteUgel = (v: Visita) => (larga(v) && v.aprobada ? sumarDias(v.aprobada.fecha, 7) : '')
export const enviarUgel = (d: Datos, id: string): Datos => cambiar(d, id, { ugel: d.hoy })
/** Salida: solo suben quienes tienen permiso y con el vehículo en regla. */
export function embarcar(d: Datos, id: string, revisados: string[], suben: string[]): Datos {
  const v = visitaPor(d, id)!
  if (v.estado !== 'aprobada') falla('La visita no está aprobada')
  if (v.fecha !== d.hoy) falla(`La salida es el ${fechaMedia(v.fecha)}`)
  const mal = verificarDe(v).filter((x) => !revisados.includes(x.id))
  if (mal.length) falla(`No se puede salir sin verificar: ${mal[0].t}`)
  const si = new Set(permisos(d, v).si.map((x) => x.a.id))
  const no = suben.find((x) => !si.has(x))
  if (no) falla(`${nombreCorto(alumnosVisita(d, v).find((a) => a.id === no)!)} no tiene permiso firmado: se queda en el colegio`)
  if (!suben.length) falla('Marca a quienes suben')
  return avisar(cambiar(d, id, { estado: 'en curso', salida: { hora: horaActual(), revisados, suben } }), DIRECCION, `Salieron a ${v.destino}`, `${suben.length} alumnos`, { ruta: 'visitas' })
}
export function regresar(d: Datos, id: string, vuelven: string[], novedades: string): Datos {
  const v = visitaPor(d, id)!
  if (v.estado !== 'en curso') falla('La visita no está en curso')
  if (d.hoy < v.vuelve) falla(`El regreso es el ${fechaMedia(v.vuelve)}`)
  const f = v.salida!.suben.filter((x) => !vuelven.includes(x))
  if (f.length && novedades.trim().length < 10) falla(`Falta ${nombreCorto(alumnosVisita(d, v).find((a) => a.id === f[0])!)}. Escribe qué pasó`)
  return avisar(cambiar(d, id, { estado: 'realizada', retorno: { hora: horaActual(), vuelven, novedades: novedades.trim() || undefined } }), DIRECCION, `Regresaron de ${v.destino}`, `${vuelven.length} de ${v.salida!.suben.length} alumnos`, { ruta: 'visitas' })
}
export function suspenderVisita(d: Datos, id: string, motivo: string): Datos {
  const v = visitaPor(d, id)!
  if (['realizada', 'en curso', 'suspendida'].includes(v.estado)) falla('Ya no se puede suspender')
  if (motivo.trim().length < 5) falla('Escribe el motivo')
  const c = comunicadoDe(d, v)
  const r: Datos = cambiar(d, id, { estado: 'suspendida', obs: motivo.trim() })
  return c ? { ...r, comunicados: r.comunicados.map((x) => (x.id === c.id ? { ...x, anulado: { fecha: d.hoy, motivo: `Se suspendió la visita: ${motivo.trim()}` } } : x)), lecturas: Object.fromEntries(Object.entries(r.lecturas).filter(([k]) => !k.startsWith(`${c.id}|`))) } : r
}
/** Cuidados que conviene llevar a la vista. */
export const cuidados = (d: Datos, l: Alumno[]) => l.flatMap((a) => { const s = saludDe(d, a); const t = [s.alergias && `alergia: ${s.alergias}`, s.condiciones].filter(Boolean).join(' · '); return t ? [{ a, t }] : [] })
export const nombreSecciones = (d: Datos, v: Pick<Visita, 'secciones'>) => enumerar(v.secciones.map((s) => seccionPor(d, s)?.nombre ?? ''))
