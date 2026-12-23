// Comedor y kiosko: menú, alergias, almuerzos por adelantado, venta con carné, supervisión de la concesión y, en el público, las raciones del PAE.
// En el colegio solo se venden alimentos sin octógonos (Ley 30021 y RM 195-2019/MINSA). El servicio del PAE no se cobra.
import { azar, centavos, diaSemana, diasEntre, esLectivo, fechaMedia, minutos, semilla, sinTildes, sumarDias } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, empleado } from './catalogo.ts'
import { DIRECCION, SECRETARIA, avisar, consumir, falla, horaActual, nuevoId } from './acciones.ts'
import { publica } from './personal.ts'
import { ROSA } from './poblacion.ts'
import { alumnoPor, alumnosDelAnio, asistio, gradoDe, hijosDe, lista, marcaDe, memo, nombreCorto, saludDe, seccionPor, todasSecciones } from './reglas.ts'
import type { Alergeno, Alumno, Cae, Datos, EntregaPae, MenuDia, Nivel, Producto, Supervision } from './tipos.ts'

export const COMEDOR = '98900076'
const TOPICO = '99300003'
const clave = (f: string, a: string) => `${f}|${a}`
const propio = (d: Datos, a: Alumno) => !a.ejemplo || a.apoderado === ROSA.dni || !!d.apoderados[a.apoderado]

// ---------- Alergias a alimentos ----------
export const ALERGENOS: { id: Alergeno; t: string; busca: RegExp }[] = [
  { id: 'mani', t: 'maní y frutos secos', busca: /mani\b|nuez|nueces|almendra|pecana|fruto seco|frutos secos/ }, { id: 'leche', t: 'leche', busca: /leche|lactosa|lacteo/ }, { id: 'huevo', t: 'huevo', busca: /huevo/ },
  { id: 'gluten', t: 'gluten', busca: /gluten|trigo|celiac/ }, { id: 'pescado', t: 'pescado', busca: /pescado/ }, { id: 'mariscos', t: 'mariscos', busca: /marisco|camaron|langostino/ }, { id: 'soya', t: 'soya', busca: /soya/ },
]
export const nombreAlergeno = (id: Alergeno) => ALERGENOS.find((x) => x.id === id)!.t
/** Solo las que tienen que ver con la comida: es lo único que ve el comedor de la ficha de salud. */
export const alergiasDe = (d: Datos, a: Alumno): Alergeno[] => { const s = saludDe(d, a); const t = sinTildes(`${s.alergias} ${s.condiciones}`); return ALERGENOS.filter((x) => x.busca.test(t)).map((x) => x.id) }
export const chocan = (d: Datos, a: Alumno, l: Alergeno[]) => alergiasDe(d, a).filter((x) => l.includes(x))
const juntar = (l: Alergeno[]) => l.map(nombreAlergeno).join(' y ')

// ---------- Menú ----------
export const PRECIO_ALMUERZO = 9
const m = (plato: string, alergenos: Alergeno[], entrada: string, bebida: string, otra: string, deOtra: Alergeno[] = []): MenuDia => ({ plato, alergenos, entrada, bebida, otra: { plato: otra, alergenos: deOtra } })
/** Dos semanas que se alternan. La segunda opción es para quien no puede o no quiere el plato del día. */
export const MENU_BASE: MenuDia[] = [
  m('Ají de gallina con arroz', ['mani', 'leche', 'gluten'], 'Sopa de verduras', 'Chicha morada', 'Pollo al horno con arroz y ensalada'),
  m('Lentejas con pescado a la plancha', ['pescado'], 'Ensalada fresca', 'Limonada', 'Lentejas con huevo', ['huevo']),
  m('Seco de res con frejoles', [], 'Crema de zapallo', 'Maracuyá', 'Tortilla de verduras con arroz', ['huevo']),
  m('Arroz con pollo', [], 'Sopa de quinua', 'Emoliente', 'Guiso de quinua con queso', ['leche']),
  m('Pescado al horno con puré', ['pescado', 'leche'], 'Ensalada de pallares', 'Chicha morada', 'Estofado de pollo con papa'),
  m('Tallarines con pollo', ['gluten', 'huevo'], 'Ensalada de palta', 'Manzana hervida', 'Arroz con menestra y pollo'),
  m('Carapulcra con arroz', ['mani'], 'Sopa de verduras', 'Limonada', 'Pollo a la plancha con papa'),
  m('Pescado sudado con yuca', ['pescado'], 'Crema de zanahoria', 'Chicha morada', 'Pollo sudado con yuca'),
  m('Locro de zapallo con arroz', ['leche'], 'Ensalada de betarraga', 'Maracuyá', 'Lomo de res con verduras', ['soya']),
  m('Arroz a la jardinera con pavita', [], 'Sopa de quinua', 'Emoliente', 'Causa de verduras'),
]
export const menuDe = (d: Datos, f: string): MenuDia | null => {
  const dia = diaSemana(f)
  if (!esLectivo(f)) return null
  return d.menus[f] ?? MENU_BASE[((Math.floor(diasEntre('2027-01-04', f) / 7) + 1) % 2) * 5 + dia - 1]
}
/** Lunes a viernes de la semana de una fecha, solo los días de clase. */
export const semana = (f: string) => { const lunes = sumarDias(f, 1 - (diaSemana(f) || 7)); return [0, 1, 2, 3, 4].map((n) => sumarDias(lunes, n)).filter(esLectivo) }
/** Qué puede comer ese día: el menú, la otra opción o ninguna. */
export function platoPara(d: Datos, a: Alumno, f: string): 'menu' | 'otra' | null {
  const x = menuDe(d, f)
  if (!x) return null
  return !chocan(d, a, x.alergenos).length ? 'menu' : !chocan(d, a, x.otra.alergenos).length ? 'otra' : null
}
export function cambiarMenu(d: Datos, f: string, x: MenuDia): [Datos, number] {
  if (f <= d.hoy) falla('El menú de hoy ya no se cambia')
  if (!esLectivo(f)) falla('Ese día no hay clases')
  if (x.plato.trim().length < 4 || x.otra.plato.trim().length < 4) falla('Escribe el plato y la otra opción')
  let r: Datos = { ...d, menus: { ...d.menus, [f]: x } }
  let n = 0
  // Quien ya había pedido y ahora no puede comerlo pasa a la otra opción, y su familia se entera
  for (const [k, al] of Object.entries(d.almuerzos)) {
    const [fecha, id] = k.split('|')
    const a = fecha === f && !al.servido ? alumnoPor(r, id) : undefined
    if (!a) continue
    const p = platoPara(r, a, f)
    if (chocan(r, a, al.plato === 'menu' ? x.alergenos : x.otra.alergenos).length) {
      n++
      const almuerzos = { ...r.almuerzos }
      if (p) almuerzos[k] = { ...al, plato: p }
      else delete almuerzos[k]
      r = avisar({ ...r, almuerzos }, a.apoderado, `Cambió el menú del ${fechaMedia(f)}`, p ? `${a.nombres} comerá ${(p === 'menu' ? x : x.otra).plato.toLowerCase()}, por su alergia.` : `Ese día no hay un plato para ${a.nombres}. Manda su lonchera.`, { ruta: 'comedor', alumno: a.id })
    }
  }
  return [r, n]
}

// ---------- Almuerzos por adelantado (privado) ----------
/** Se pide y se cancela hasta el día anterior. Se cobra cuando se sirve; si falta a clases, no se cobra. */
export function pedirAlmuerzo(d: Datos, alumno: string, fechas: string[], por: string, elige?: 'menu' | 'otra'): [Datos, number] {
  const a = alumnoPor(d, alumno)!
  if (publica(d)) falla('En el colegio público la alimentación no se cobra')
  if (fechas.some((f) => f <= d.hoy)) falla('Se pide hasta el día anterior')
  let [r, n, sin] = [d, 0, '']
  for (const f of fechas) {
    const x = menuDe(d, f)
    if (!x) continue
    const p = elige ?? platoPara(d, a, f)
    if (!p) { sin = f; continue }
    const mal = chocan(d, a, p === 'menu' ? x.alergenos : x.otra.alergenos)
    if (mal.length) falla(`${a.nombres} tiene alergia: ese plato lleva ${juntar(mal)}`)
    r = { ...r, almuerzos: { ...r.almuerzos, [clave(f, alumno)]: { plato: p, por } } }; n++
  }
  if (!n && sin) falla(`El ${fechaMedia(sin)} no hay un plato sin lo que le da alergia. Manda su lonchera`)
  return [r, n]
}
export function cancelarAlmuerzo(d: Datos, alumno: string, f: string): Datos {
  if (f <= d.hoy) falla('Se cancela hasta el día anterior')
  const almuerzos = { ...d.almuerzos }
  delete almuerzos[clave(f, alumno)]
  return { ...d, almuerzos }
}
export const almuerzoDe = (d: Datos, alumno: string, f: string) => d.almuerzos[clave(f, alumno)]
/** Cuánto comprometen los almuerzos ya pedidos. */
export const comprometido = (d: Datos, alumno: string) => Object.entries(d.almuerzos).filter(([k, x]) => k.endsWith(`|${alumno}`) && k.slice(0, 10) >= d.hoy && !x.servido).length * PRECIO_ALMUERZO
export interface Comensal { a: Alumno; plato: 'menu' | 'otra'; servido?: string; alergias: Alergeno[]; sim: boolean }
/** Quiénes almuerzan ese día en una sede. Las familias sin cuenta que lo usan casi siempre piden. Quien faltó no cuenta. */
export const comensales = (d: Datos, f = d.hoy, sede = d.config.sedes[0].id): Comensal[] => memo(d, `com${f}${sede}`, () => (!menuDe(d, f) ? [] : alumnosDelAnio(d).filter((a) => a.ingreso <= f && seccionPor(d, a.seccion)!.sede === sede).flatMap((a): Comensal[] => {
  const x = almuerzoDe(d, a.id, f)
  const sim = !propio(d, a)
  if (!x && !(sim && azar(`alm${a.id}`) < 0.34 && azar(`alm${a.id}${f}`) < 0.9)) return []
  const mk = f <= d.hoy ? marcaDe(d, a, f) : null
  if (mk && !asistio(mk)) return []
  const p = x?.plato ?? platoPara(d, a, f)
  return p ? [{ a, plato: p, alergias: alergiasDe(d, a), sim: !x, ...(x?.servido ? { servido: x.servido } : {}) }] : []
})))
const SIN_PAGAR = -2 * PRECIO_ALMUERZO
/** A nadie se le niega el almuerzo por falta de saldo: se sirve, se anota y se avisa a la familia. */
export function servir(d: Datos, alumno: string, elige?: 'menu' | 'otra'): Datos {
  const a = alumnoPor(d, alumno)!
  const x = menuDe(d, d.hoy)
  if (!x) return falla('Hoy no hay comedor')
  const y = almuerzoDe(d, alumno, d.hoy)
  if (y?.servido) falla(`${a.nombres} ya almorzó, a las ${y.servido}`)
  const p = elige ?? y?.plato ?? platoPara(d, a, d.hoy)
  if (!p) return falla(`${a.nombres} no puede comer ninguno de los platos de hoy. Avisa a tópico`)
  const mal = chocan(d, a, p === 'menu' ? x.alergenos : x.otra.alergenos)
  if (mal.length) falla(`${a.nombres} tiene alergia: ese plato lleva ${juntar(mal)}`)
  const hora = horaActual()
  const saldo = centavos((d.saldos[alumno] ?? 0) - PRECIO_ALMUERZO)
  let r: Datos = { ...d, almuerzos: { ...d.almuerzos, [clave(d.hoy, alumno)]: { plato: p, por: y?.por ?? COMEDOR, servido: hora } }, saldos: { ...d.saldos, [alumno]: saldo }, movimientos: [{ id: nuevoId('k'), alumno, detalle: 'Almuerzo del día', fecha: d.hoy, hora, monto: -PRECIO_ALMUERZO }, ...d.movimientos] }
  if (saldo < 0 && propio(d, a)) r = avisar(r, a.apoderado, `Recarga el saldo de ${a.nombres}`, 'Hoy almorzó y quedó anotado. Puedes recargar desde la app.', { ruta: 'comedor', alumno })
  if (saldo <= SIN_PAGAR && saldo + PRECIO_ALMUERZO > SIN_PAGAR) r = avisar(r, SECRETARIA, `Dos almuerzos sin pagar: ${nombreCorto(a)}`, 'Conversa con su familia, en privado', { ruta: 'alumnos' })
  return r
}
/** Si nadie marcó los almuerzos de un día que ya pasó, se dan por servidos a quienes vinieron. */
export function pasarComedor(d: Datos): Datos {
  let r = d
  for (const [k, x] of Object.entries(d.almuerzos)) {
    const [f, id] = k.split('|')
    if (f >= d.hoy || x.servido) continue
    const a = alumnoPor(d, id)
    const vino = a && asistio(marcaDe(d, a, f)) && !publica(d)
    const almuerzos = { ...r.almuerzos }
    if (!vino) { delete almuerzos[k]; r = { ...r, almuerzos }; continue }
    almuerzos[k] = { ...x, servido: '12:40 p. m.' }
    r = { ...r, almuerzos, saldos: { ...r.saldos, [id]: centavos((r.saldos[id] ?? 0) - PRECIO_ALMUERZO) }, movimientos: [{ id: nuevoId('k'), alumno: id, detalle: 'Almuerzo del día', fecha: f, hora: '12:40 p. m.', monto: -PRECIO_ALMUERZO }, ...r.movimientos] }
  }
  return r
}

// ---------- Kiosko ----------
export function agregarProducto(d: Datos, f: { t: string; m: string; tipo: Producto['tipo']; alergenos: Alergeno[]; octogonos: boolean; registro: string; vence: string }): Datos {
  const precio = Number(f.m.replace(',', '.'))
  if (f.t.trim().length < 3) falla('Escribe el producto')
  if (!(precio >= 0.5 && precio <= 20)) falla('El precio va de S/ 0.50 a S/ 20.00')
  if (f.octogonos) falla('Tiene octógonos: no se puede vender en un colegio')
  if (d.productos.some((p) => sinTildes(p.t) === sinTildes(f.t.trim()))) falla('Ese producto ya está')
  if (f.tipo === 'envasado' && f.registro.trim().length < 4) falla('Escribe su registro sanitario')
  if (f.tipo === 'envasado' && (!f.vence || f.vence <= d.hoy)) falla('Revisa la fecha de vencimiento')
  return { ...d, productos: [...d.productos, { id: nuevoId('pd'), t: f.t.trim(), m: centavos(precio), tipo: f.tipo, alergenos: f.alergenos, ...(f.tipo === 'envasado' ? { registro: f.registro.trim(), vence: f.vence } : {}) }] }
}
export const quitarProducto = (d: Datos, id: string): Datos => ({ ...d, productos: d.productos.filter((p) => p.id !== id) })
export const nuevoLote = (d: Datos, id: string, vence: string): Datos => { if (!vence || vence <= d.hoy) falla('La fecha debe ser futura'); return { ...d, productos: d.productos.map((p) => (p.id === id ? { ...p, vence } : p)) } }
/** Por qué no se le puede vender, o vacío si se puede. */
export function impideVender(d: Datos, a: Alumno, p: Producto): string {
  if (p.vence && p.vence < d.hoy) return `Venció el ${fechaMedia(p.vence)}: retíralo`
  const mal = chocan(d, a, p.alergenos)
  if (mal.length) return `Alergia a ${juntar(mal)}`
  if (d.bloqueos[a.id]?.includes(p.id)) return 'Su familia no lo permite'
  return ''
}
export function vender(d: Datos, alumno: string, producto: string): Datos {
  const a = alumnoPor(d, alumno)!
  const p = d.productos.find((x) => x.id === producto)!
  const no = impideVender(d, a, p)
  if (no) falla(no)
  return consumir(d, alumno, p.t, p.m)
}
export function permitir(d: Datos, alumno: string, producto: string, si: boolean): Datos {
  const l = (d.bloqueos[alumno] ?? []).filter((x) => x !== producto)
  return { ...d, bloqueos: { ...d.bloqueos, [alumno]: si ? l : [...l, producto] } }
}
export const ponerLimite = (d: Datos, alumno: string, n: number): Datos => { const limites = { ...d.limites }; if (n) limites[alumno] = n; else delete limites[alumno]; return { ...d, limites } }
/** Código del carné: identifica al alumno en el mostrador. */
export const codigoCarne = (id: string) => String(100000 + (semilla(`carne${id}`) % 900000))
export const porCarne = (d: Datos, c: string) => memo(d, 'carnes', () => new Map(alumnosDelAnio(d).map((a) => [codigoCarne(a.id), a]))).get(c.replace(/\D/g, ''))

// ---------- Supervisión de la concesión ----------
/** Lo que pide revisar la UGEL 06 en quioscos, cafeterías y comedores. */
export const REVISION = [
  { id: 'agua', t: 'Agua segura, luz y desagüe' }, { id: 'lugar', t: 'Lejos de los baños y sin plagas' }, { id: 'manos', t: 'Punto de lavado de manos con instrucciones' }, { id: 'lavado', t: 'Frutas y verduras lavadas y desinfectadas' },
  { id: 'octogonos', t: 'Ningún producto con octógonos' }, { id: 'registro', t: 'Registro sanitario y fechas vigentes' }, { id: 'sanidad', t: 'Personal con carné de sanidad y capacitación' }, { id: 'cobro', t: 'Quien cobra no toca los alimentos' },
  { id: 'tachos', t: 'Tachos para cada residuo' }, { id: 'extintor', t: 'Extintor y equipos de seguridad' }, { id: 'mensajes', t: 'Mensajes de alimentación saludable a la vista' },
] as const
export const DOCS_CONCESION = [['contrato', 'Contrato, por un año'], ['sanidad', 'Carné de sanidad'], ['manipulacion', 'Capacitación en manipulación de alimentos'], ['fumigacion', 'Fumigación']] as const
export type DocConcesion = (typeof DOCS_CONCESION)[number][0]
export const docsConcesion = (d: Datos) => DOCS_CONCESION.map(([id, t]) => ({ id, t, vence: d.concesion[id], mal: d.concesion[id] < d.hoy, pronto: d.concesion[id] >= d.hoy && diasEntre(d.hoy, d.concesion[id]) <= 30 }))
export function renovarDoc(d: Datos, id: DocConcesion, vence: string): Datos {
  if (!vence || vence <= d.hoy) falla('La nueva fecha debe ser futura')
  if (id === 'contrato' && diasEntre(d.hoy, vence) > 366) falla('El contrato del quiosco es por un año')
  return { ...d, concesion: { ...d.concesion, [id]: vence } }
}
const semestre = (f: string) => (f.slice(5) < '08-01' ? 1 : 2)
/** Dos visitas programadas al año, una por semestre. */
export const tocaSupervisar = (d: Datos) => !d.supervisiones.some((s) => s.tipo === 'programada' && s.fecha.slice(0, 4) === d.hoy.slice(0, 4) && semestre(s.fecha) === semestre(d.hoy))
export function supervisar(d: Datos, f: { tipo: Supervision['tipo']; con: string; faltan: string[]; obs: string; plazo: string }, por: string): Datos {
  if (f.con.trim().length < 3) falla('Escribe quién acompaña: CONEI o APAFA')
  if (f.faltan.length && f.obs.trim().length < 10) falla('Explica qué hay que corregir')
  if (f.faltan.length && (!f.plazo || f.plazo <= d.hoy)) falla('Pon hasta cuándo se corrige')
  const s: Supervision = { id: nuevoId('sv'), fecha: d.hoy, tipo: f.tipo, con: f.con.trim(), por, faltan: f.faltan, obs: f.obs.trim(), ...(f.faltan.length ? { plazo: f.plazo } : { cierra: d.hoy }) }
  const r: Datos = { ...d, supervisiones: [s, ...d.supervisiones], quejasComida: f.tipo === 'por una queja' ? d.quejasComida.map((q) => (q.atendida ? q : { ...q, atendida: d.hoy })) : d.quejasComida }
  return avisar(r, COMEDOR, f.faltan.length ? 'Supervisión con observaciones' : 'Supervisión conforme', f.faltan.length ? `${f.faltan.length} por corregir hasta el ${fechaMedia(f.plazo)}` : 'Todo en orden', { ruta: 'comedor' })
}
export function corregir(d: Datos, id: string, texto: string, archivo: string): Datos {
  const s = d.supervisiones.find((x) => x.id === id)!
  if (s.cierra) falla('Ya está cerrada')
  if (texto.trim().length < 10) falla('Cuenta qué corregiste')
  if (!archivo) falla('Adjunta una foto o documento')
  return avisar({ ...d, supervisiones: d.supervisiones.map((x) => (x.id === id ? { ...x, respuesta: { fecha: d.hoy, texto: texto.trim(), archivo } } : x)) }, DIRECCION, 'El comedor corrigió las observaciones', texto.trim(), { ruta: 'comedor' })
}
export function cerrarSupervision(d: Datos, id: string): Datos {
  const s = d.supervisiones.find((x) => x.id === id)!
  if (!s.respuesta) falla('El comedor todavía no responde')
  return avisar({ ...d, supervisiones: d.supervisiones.map((x) => (x.id === id ? { ...x, cierra: d.hoy } : x)) }, COMEDOR, 'Observaciones levantadas', 'Dirección cerró la supervisión', { ruta: 'comedor' })
}
export function quejarse(d: Datos, alumno: string, texto: string, dni: string): Datos {
  if (texto.trim().length < 10) falla('Cuenta qué pasó')
  return avisar({ ...d, quejasComida: [{ id: nuevoId('qc'), alumno, fecha: d.hoy, texto: texto.trim(), de: dni }, ...d.quejasComida] }, DIRECCION, 'Queja sobre la comida', texto.trim(), { ruta: 'comedor' })
}
export const quejas = (d: Datos) => d.quejasComida.filter((q) => !q.atendida)

// ---------- Programa de Alimentación Escolar (público) ----------
/** Niveles que atiende en la prueba. En el sistema real lo define el programa para cada colegio. */
export const NIVELES_PAE: Nivel[] = ['inicial', 'primaria']
export const HORA_PAE = '7:30 a. m.'
export const TARDE_PAE = 60
export const RACIONES: { t: string; alergenos: Alergeno[] }[] = [
  { t: 'Leche con avena y pan con pollo', alergenos: ['leche', 'gluten'] }, { t: 'Quinua con leche y pan con huevo', alergenos: ['leche', 'gluten', 'huevo'] }, { t: 'Leche con kiwicha y pan con queso', alergenos: ['leche', 'gluten'] },
  { t: 'Avena con manzana y huevo sancochado', alergenos: ['gluten', 'huevo'] }, { t: 'Leche con cañihua y pan con palta', alergenos: ['leche', 'gluten'] },
]
export const racionDe = (f: string) => (esLectivo(f) ? RACIONES[diaSemana(f) - 1] : null)
export const seccionesPae = (d: Datos, n: Nivel) => todasSecciones(d).filter((s) => s.sede === d.config.sedes[0].id && GRADO[s.grado].nivel === n)
export const nivelesPae = (d: Datos) => NIVELES_PAE.filter((n) => d.config.niveles[n] && seccionesPae(d, n).length)
/** Una ración por cada matriculado, como figura en SIAGIE. */
export const necesitaPae = (d: Datos, n: Nivel) => seccionesPae(d, n).reduce((t, s) => t + lista(d, s.id).filter((a) => a.ingreso <= d.hoy).length, 0)
export const caeDe = (d: Datos, nivel: Nivel, anio = d.anio as number) => d.caes.find((c) => c.anio === anio && c.nivel === nivel)
/** El año del comité que toca: desde octubre, el siguiente. */
export const anioCae = (d: Datos) => +d.hoy.slice(0, 4) + (+d.hoy.slice(5, 7) >= 10 ? 1 : 0)
export const integra = (d: Datos, nivel: Nivel, quien: string) => !!caeDe(d, nivel)?.miembros.some((x) => x.nombre === quien)
/** Quien ya está en el comité de otro nivel no puede entrar, salvo dirección. */
export function conformarCae(d: Datos, nivel: Nivel, f: { secretario: string; administrativo: string; familias: string[]; declara: boolean }): Datos {
  const anio = anioCae(d)
  if (!f.secretario.trim() || !f.administrativo.trim()) falla('Falta la secretaría o la vocalía administrativa')
  const fam = f.familias.map((x) => x.trim()).filter(Boolean)
  if (!fam.length) falla('Elige al menos a un representante de las familias')
  if (new Set([f.secretario, f.administrativo, ...fam].map((x) => sinTildes(x.trim()))).size < fam.length + 2) falla('Una persona ocupa un solo cargo')
  const otros = d.caes.filter((c) => c.anio === anio && c.nivel !== nivel).flatMap((c) => c.miembros.filter((x) => x.cargo !== 'Presidenta').map((x) => sinTildes(x.nombre)))
  const rep = [f.secretario, f.administrativo, ...fam].find((x) => otros.includes(sinTildes(x.trim())))
  if (rep) falla(`${rep.trim()} ya está en el comité de otro nivel`)
  if (!f.declara) falla('Confirma que nadie tiene relación con los proveedores del programa')
  const c: Cae = { anio, nivel, acta: d.hoy, miembros: [{ cargo: 'Presidenta', nombre: 'Patricia Salazar' }, { cargo: 'Secretaría', nombre: f.secretario.trim() }, { cargo: 'Vocal administrativo', nombre: f.administrativo.trim() }, ...fam.map((nombre) => ({ cargo: 'Vocal, familias', nombre }))] }
  return { ...d, caes: [c, ...d.caes.filter((x) => x.anio !== anio || x.nivel !== nivel)] }
}
export interface FormEntrega { hora: string; raciones: string; lote: string; vence: string; envases: boolean; estado: boolean; testigo: string }
/** Dos integrantes del comité del nivel revisan: firma el de mayor cargo, en presencia del otro. Con una hora o más de retraso, vencido o en mal estado, no se recibe. */
export function recibirPae(d: Datos, nivel: Nivel, f: FormEntrega, por: string): [Datos, EntregaPae] {
  if (!publica(d)) falla('El colegio privado no recibe el programa')
  if (!racionDe(d.hoy)) falla('Hoy no hay clases')
  if (entregaHoy(d, nivel)) falla('La entrega de hoy ya se registró')
  const cae = caeDe(d, nivel)
  if (!cae) return falla(`Primero conforma el comité de ${nivel} de ${d.anio}`)
  if (!integra(d, nivel, por)) falla(`La recibe alguien del comité de ${nivel}`)
  const n = Number(f.raciones)
  if (!f.hora) falla('Anota a qué hora llegó')
  if (!Number.isInteger(n) || n < 1) falla('Cuenta las raciones')
  if (f.lote.trim().length < 3) falla('Anota el lote')
  if (!f.vence) falla('Anota la fecha de vencimiento')
  if (!cae.miembros.some((x) => x.nombre === f.testigo) || f.testigo === por) falla('Firma también otro integrante del comité')
  const tarde = minutos(f.hora) - minutos(HORA_PAE)
  const no = [tarde >= TARDE_PAE ? `Llegó ${tarde} minutos tarde` : '', f.vence < d.hoy ? 'Está vencido' : '', !f.envases ? 'Envases dañados' : '', !f.estado ? 'Olor, color o textura fuera de lo normal' : ''].filter(Boolean)
  const faltan = necesitaPae(d, nivel) - n
  const e: EntregaPae = { hora: f.hora, raciones: n, lote: f.lote.trim(), vence: f.vence, testigo: f.testigo, por, estado: no.length ? 'rechazada' : faltan !== 0 ? 'con observación' : 'conforme', motivos: no.length ? no : faltan > 0 ? [`Faltan ${faltan} raciones`] : faltan < 0 ? [`Sobran ${-faltan} raciones`] : [] }
  let r: Datos = { ...d, entregasPae: { ...d.entregasPae, [`${d.hoy}|${nivel}`]: e } }
  if (e.estado === 'rechazada') {
    r = avisar(r, DIRECCION, `No se recibieron las raciones de ${nivel}`, `${no.join('. ')}. Coordina la contingencia con el programa.`, { ruta: 'comedor' })
    for (const a of hijosDe(r, ROSA.dni)) if (gradoDe(r, a).nivel === nivel) { r = avisar(r, ROSA.dni, 'Hoy no hay ración del programa', 'El comité no la recibió por seguridad. Si puedes, acerca un refrigerio.', { ruta: 'comedor', alumno: a.id }); break }
  } else if (faltan > 0) r = avisar(r, DIRECCION, `Faltan ${faltan} raciones de ${nivel}`, 'Quedó en el acta. Comunícalo a la unidad territorial del programa.', { ruta: 'comedor' })
  return [r, e]
}
export const entregaHoy = (d: Datos, nivel: Nivel, f = d.hoy): EntregaPae | undefined => d.entregasPae[`${f}|${nivel}`]
/** Presidencia, secretaría y vocales, en ese orden: el primero que esté presente firma la conformidad. */
export function firmasPae(d: Datos, nivel: Nivel, f: string) {
  const e = entregaHoy(d, nivel, f)!
  const l = caeDe(d, nivel, +f.slice(0, 4))?.miembros ?? []
  return [e.por, e.testigo].map((nombre) => ({ nombre, cargo: l.find((x) => x.nombre === nombre)?.cargo ?? '', n: l.findIndex((x) => x.nombre === nombre) })).sort((a, b) => a.n - b.n)
}
const nivelDe = (d: Datos, seccion: string) => GRADO[seccionPor(d, seccion)!.grado].nivel
/** Cuántos comieron en cada sección. Los docentes sin cuenta lo anotan apenas se reparte. */
export const consumoDe = (d: Datos, seccion: string, f = d.hoy) => {
  const e = entregaHoy(d, nivelDe(d, seccion), f)
  if (!e || e.estado === 'rechazada') return null
  const x = d.consumoPae[`${f}|${seccion}`]
  if (x) return x
  const s = seccionPor(d, seccion)!
  if (CUENTAS_DOCENTE.includes(s.tutor)) return null
  const v = lista(d, seccion).filter((a) => asistio(marcaDe(d, a, f))).length
  return { n: Math.max(0, v - Math.floor(azar(`pae${f}${seccion}`) * 3)), por: nombreCorto(empleado(s.tutor)!) }
}
export function anotarConsumo(d: Datos, seccion: string, n: string, dni: string): Datos {
  const s = seccionPor(d, seccion)!
  const x = Number(n)
  if (s.tutor !== dni) falla('Lo anota quien tiene la tutoría')
  const e = entregaHoy(d, nivelDe(d, seccion))
  if (!e || e.estado === 'rechazada') falla('Hoy no hay raciones para repartir')
  const max = lista(d, seccion).filter((a) => a.ingreso <= d.hoy && !['falta', 'justificada'].includes(marcaDe(d, a, d.hoy)?.e ?? '')).length
  if (!Number.isInteger(x) || x < 0 || x > max) falla(`Hoy hay ${max} alumnos: escribe de 0 a ${max}`)
  return { ...d, consumoPae: { ...d.consumoPae, [`${d.hoy}|${seccion}`]: { n: x, por: nombreCorto(empleado(dni)!) } } }
}
export function resumenPae(d: Datos, nivel: Nivel) {
  const l = seccionesPae(d, nivel).map((s) => ({ s, c: consumoDe(d, s.id) }))
  const comieron = l.reduce((n, x) => n + (x.c?.n ?? 0), 0)
  return { l, comieron, faltan: l.filter((x) => !x.c), sobran: Math.max(0, (entregaHoy(d, nivel)?.raciones ?? 0) - comieron) }
}
/** Quienes no deben recibir la ración de un día, para que su docente lo sepa. */
export const noPuedenPae = (d: Datos, seccion: string, f = d.hoy) => { const r = racionDe(f); return r ? lista(d, seccion).flatMap((a) => { const x = chocan(d, a, r.alergenos); return x.length ? [{ a, x }] : [] }) : [] }
/** Varios se sienten mal después de comer: se detiene el reparto y el programa retira el lote en siete días. */
export function reportarMalestar(d: Datos, alumnos: string[], texto: string): Datos {
  if (!alumnos.length) falla('Marca quiénes se sienten mal')
  if (texto.trim().length < 10) falla('Describe los síntomas')
  const niveles = [...new Set(alumnos.map((id) => gradoDe(d, alumnoPor(d, id)!).nivel))]
  let r = d
  for (const n of niveles) {
    const e = entregaHoy(d, n)
    if (!e || e.estado === 'rechazada') return falla(`Hoy no se repartieron raciones en ${n}`)
    const k = alumnos.filter((id) => gradoDe(d, alumnoPor(d, id)!).nivel === n).length
    r = { ...r, entregasPae: { ...r.entregasPae, [`${d.hoy}|${n}`]: { ...e, motivos: [...e.motivos, `Malestar en ${k} ${k === 1 ? 'alumno' : 'alumnos'}: ${texto.trim()}`], retiran: sumarDias(d.hoy, 7) } } }
  }
  const lotes = [...new Set(niveles.map((n) => entregaHoy(d, n)!.lote))].join(' y ')
  r = avisar(avisar(r, TOPICO, 'Malestar después de comer', `${alumnos.length} ${alumnos.length === 1 ? 'alumno' : 'alumnos'}: ${texto.trim()}`, { ruta: 'topico' }), DIRECCION, 'Detén el reparto de raciones', `Posible afectación por el lote ${lotes}. Avisa al programa y al centro de salud.`, { ruta: 'comedor' })
  for (const id of alumnos) { const a = alumnoPor(d, id)!; if (propio(d, a)) r = avisar(r, a.apoderado, `${a.nombres} no se siente bien`, 'Está en tópico. Te llamaremos para contarte cómo sigue.', { ruta: 'ficha', alumno: id }) }
  return r
}
