// Inventario de bienes: dónde está cada uno, en qué estado, averías, bajas, extintores y toma de inventario.
// El público sigue la directiva de bienes patrimoniales y nada sale sin la UGEL. En el privado decide dirección.
import { azar, enumerar, fechaMedia, semilla, sumarDias, sumarHabiles, sumarMeses } from './base.ts'
import { CUENTAS_DOCENTE, GRADO, empleado, seccionesDe } from './catalogo.ts'
import { DIRECCION, SECRETARIA, avisar, falla, nuevoId } from './acciones.ts'
import { publica } from './personal.ts'
import { memo, nombreCorto, todasSecciones } from './reglas.ts'
import type { Averia, Baja, Bien, Conteo, Datos, EstadoBien, Seccion, Toma } from './tipos.ts'

export type Grupo = 'Equipos' | 'Mobiliario' | 'Laboratorio' | 'Seguridad'
/** `raee`: aparato eléctrico o electrónico. Se da de baja aparte y no va a la basura. */
export interface TipoBien { id: string; t: string; varios: string; grupo: Grupo; sigla: string; raee?: boolean; marcas?: string[] }
export const TIPOS_BIEN: TipoBien[] = [
  { id: 'laptop', t: 'Laptop', varios: 'Laptops', grupo: 'Equipos', sigla: 'LAP', raee: true, marcas: ['Lenovo', 'HP', 'Acer'] },
  { id: 'pc', t: 'Computadora de escritorio', varios: 'Computadoras de escritorio', grupo: 'Equipos', sigla: 'CPU', raee: true, marcas: ['HP', 'Dell'] },
  { id: 'proyector', t: 'Proyector', varios: 'Proyectores', grupo: 'Equipos', sigla: 'PRY', raee: true, marcas: ['Epson', 'BenQ'] },
  { id: 'impresora', t: 'Impresora', varios: 'Impresoras', grupo: 'Equipos', sigla: 'IMP', raee: true, marcas: ['Epson', 'Brother'] },
  { id: 'digital', t: 'Pizarra digital', varios: 'Pizarras digitales', grupo: 'Equipos', sigla: 'PDI', raee: true, marcas: ['Smart', 'Promethean'] },
  { id: 'parlante', t: 'Parlante', varios: 'Parlantes', grupo: 'Equipos', sigla: 'PAR', raee: true, marcas: ['JBL', 'Yamaha'] },
  { id: 'microscopio', t: 'Microscopio', varios: 'Microscopios', grupo: 'Laboratorio', sigla: 'MIC', marcas: ['Olympus', 'AmScope'] },
  { id: 'carpetas', t: 'Juego de carpetas y sillas', varios: 'Carpetas y sillas', grupo: 'Mobiliario', sigla: 'CAR' },
  { id: 'escritorio', t: 'Escritorio del docente', varios: 'Escritorios', grupo: 'Mobiliario', sigla: 'ESC' },
  { id: 'pizarra', t: 'Pizarra acrílica', varios: 'Pizarras acrílicas', grupo: 'Mobiliario', sigla: 'PIZ' },
  { id: 'estante', t: 'Estante', varios: 'Estantes', grupo: 'Mobiliario', sigla: 'EST' },
  { id: 'extintor', t: 'Extintor', varios: 'Extintores', grupo: 'Seguridad', sigla: 'EXT' },
]
export const tipoBien = (id: string) => TIPOS_BIEN.find((x) => x.id === id)!
export const COMUNES = ['Sala de cómputo', 'Laboratorio de ciencias', 'Biblioteca', 'Auditorio', 'Secretaría', 'Dirección', 'Pasillos'] as const
export const ORIGENES = ['Compra', 'PECOSA del Minedu', 'Donación', 'Aporte de la APAFA'] as const
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }

// ---------- Bienes ----------
const HECHOS = new Map<string, Bien[]>()
/** Lo que había en cada local al empezar 2027. Siempre sale igual. */
function deInicio(sede: string, privada: boolean): Bien[] {
  const ya = HECHOS.get(sede + privada)
  if (ya) return ya
  const r: Bien[] = []
  const cuenta: Record<string, number> = {}
  const poner = (tipo: string, lugar: string, cantidad = 1, vence?: string) => {
    const t = tipoBien(tipo)
    cuenta[tipo] = (cuenta[tipo] ?? 0) + 1
    const codigo = `${sede.slice(0, 3).toUpperCase()}-${t.sigla}-${String(cuenta[tipo]).padStart(3, '0')}`
    const x = azar(`bn${codigo}`)
    r.push({ codigo, tipo, sede, lugar, cantidad, estado: tipo === 'extintor' ? 'bueno' : tipo === 'carpetas' ? (x < 0.85 ? 'bueno' : 'regular') : x < 0.9 ? 'bueno' : x < 0.965 ? 'regular' : 'malo', origen: privada ? 'Compra' : x < 0.6 ? 'PECOSA del Minedu' : x < 0.8 ? 'Aporte de la APAFA' : 'Compra', anio: 2018 + (semilla(`a${codigo}`) % 9), ...(t.marcas ? { marca: t.marcas[semilla(codigo) % t.marcas.length], serie: `${t.sigla}${(semilla(`s${codigo}`) % 900000) + 100000}` } : {}), ...(vence ? { vence } : {}) })
  }
  const central = sede === 'central'
  seccionesDe(sede).forEach((s, i) => {
    const n = GRADO[s.grado].nivel
    poner('carpetas', s.aula, s.aforo); poner('escritorio', s.aula); poner('pizarra', s.aula); poner('estante', s.aula)
    if (n !== 'inicial' && azar(`py${s.id}`) < 0.85) poner('proyector', s.aula)
    if (n === 'secundaria' && i % 3 === 0) poner('digital', s.aula)
  })
  for (let i = 0; i < (central ? 30 : 16); i++) poner('laptop', 'Sala de cómputo')
  for (let i = 0; i < (central ? 16 : 8); i++) poner('microscopio', 'Laboratorio de ciencias')
  poner('proyector', 'Sala de cómputo'); poner('proyector', 'Laboratorio de ciencias')
  if (central) { poner('proyector', 'Auditorio'); poner('parlante', 'Auditorio'); poner('parlante', 'Auditorio') }
  for (let i = 0; i < 4; i++) poner('estante', 'Biblioteca')
  poner('pc', 'Biblioteca'); poner('pc', 'Secretaría'); poner('pc', 'Secretaría'); poner('impresora', 'Secretaría'); poner('pc', 'Dirección'); poner('impresora', 'Dirección')
  for (let i = 0; i < (central ? 10 : 5); i++) poner('extintor', i === 0 ? 'Sala de cómputo' : i === 1 ? 'Laboratorio de ciencias' : 'Pasillos', 1, sumarDias('2027-05-28', i < 2 ? i * 9 + (semilla(`e${sede}`) % 8) : 60 + (semilla(`ex${sede}${i}`) % 240)))
  HECHOS.set(sede + privada, r)
  return r
}
export const bienes = (d: Datos, sede = 'todas'): Bien[] => memo(d, `bienes${sede}`, () => [...d.config.sedes.flatMap((s) => deInicio(s.id, !publica(d))), ...d.bienesNuevos].filter((b) => sede === 'todas' || b.sede === sede).map((b) => (d.bienes[b.codigo] ? { ...b, ...d.bienes[b.codigo] } : b)))
/** Los que siguen en el colegio. */
export const enUso = (d: Datos, sede = 'todas') => bienes(d, sede).filter((b) => !b.baja)
export const bienPor = (d: Datos, codigo: string) => bienes(d).find((b) => b.codigo === codigo)
export const nombreBien = (b: Bien) => `${tipoBien(b.tipo).t}${b.marca ? ` ${b.marca}` : ''}`
/** Sirve para trabajar: no está malo, perdido ni en reparación. */
export const operativo = (d: Datos, b: Bien) => !b.baja && !b.perdido && b.estado !== 'malo' && !averiaDe(d, b.codigo)
export const averiaDe = (d: Datos, codigo: string) => d.averias.find((a) => a.bien === codigo && ['reportada', 'en reparación'].includes(a.estado))
export function resumenBienes(d: Datos, sede = 'todas') {
  return TIPOS_BIEN.map((t) => { const l = enUso(d, sede).filter((b) => b.tipo === t.id); const n = (x: Bien[]) => x.reduce((s, b) => s + b.cantidad, 0); return { t, hay: n(l), sirven: n(l.filter((b) => operativo(d, b))) } }).filter((x) => x.hay)
}
/** Aulas y ambientes de un local, en orden. */
export const lugares = (d: Datos, sede: string) => { const l = new Set(enUso(d, sede).map((b) => b.lugar)); return [...COMUNES.filter((x) => l.has(x)), ...[...l].filter((x) => !(COMUNES as readonly string[]).includes(x)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))] }
const seccionEn = (d: Datos, sede: string, lugar: string): Seccion | undefined => todasSecciones(d).find((s) => s.sede === sede && s.aula === lugar)
/** Responde por un aula quien tiene la tutoría; por lo demás, secretaría. */
export const responsable = (d: Datos, sede: string, lugar: string) => seccionEn(d, sede, lugar)?.tutor ?? (lugar === 'Dirección' ? DIRECCION : SECRETARIA)
export const misLugares = (d: Datos, dni: string) => todasSecciones(d).filter((s) => s.tutor === dni).map((s) => ({ sede: s.sede, lugar: s.aula, seccion: s.nombre }))
const cambiar = (d: Datos, codigo: string, x: Partial<Bien>): Datos => ({ ...d, bienes: { ...d.bienes, [codigo]: { ...d.bienes[codigo], ...x } } })

export function altaBien(d: Datos, f: { tipo: string; sede: string; lugar: string; cantidad: string; marca: string; serie: string; origen: string; documento: string }): [Datos, string] {
  const n = Number(f.cantidad)
  const t = tipoBien(f.tipo)
  if (!t) falla('Elige qué es')
  if (!f.lugar) falla('Elige dónde estará')
  if (!Number.isInteger(n) || n < 1 || n > 200) falla('Indica la cantidad, de 1 a 200')
  if (t.raee && f.serie.trim().length < 4) falla('Escribe el número de serie')
  if (t.raee && n > 1) falla('Los equipos se registran uno por uno, con su serie')
  if (f.serie.trim() && bienes(d).some((b) => b.serie?.toLowerCase() === f.serie.trim().toLowerCase())) falla('Ya hay un bien con esa serie')
  if (!f.documento) falla(f.origen === 'Compra' ? 'Adjunta el comprobante' : f.origen === 'PECOSA del Minedu' ? 'Adjunta la PECOSA' : 'Adjunta el acta de entrega')
  const k = bienes(d, f.sede).filter((b) => b.tipo === f.tipo).length + 1
  const codigo = `${f.sede.slice(0, 3).toUpperCase()}-${t.sigla}-${String(k).padStart(3, '0')}`
  const b: Bien = { codigo, tipo: f.tipo, sede: f.sede, lugar: f.lugar, cantidad: n, estado: 'bueno', origen: f.origen, anio: +d.hoy.slice(0, 4), ...(f.marca.trim() ? { marca: f.marca.trim() } : {}), ...(f.serie.trim() ? { serie: f.serie.trim().toUpperCase() } : {}), ...(f.tipo === 'extintor' ? { vence: sumarMeses(d.hoy, 12) } : {}) }
  return [{ ...d, bienesNuevos: [...d.bienesNuevos, b] }, codigo]
}
export function moverBien(d: Datos, codigo: string, lugar: string): Datos {
  const b = bienPor(d, codigo)!
  if (b.lugar === lugar) falla('Ya está en ese lugar')
  if (b.baja) falla('Está dado de baja')
  return cambiar(d, codigo, { lugar })
}

// ---------- Averías ----------
export function reportarAveria(d: Datos, codigo: string, que: string, dni: string): Datos {
  const b = bienPor(d, codigo)!
  if (averiaDe(d, codigo)) falla('Ya está reportado')
  if (que.trim().length < 8) falla('Describe qué le pasa')
  const a: Averia = { id: nuevoId('av'), bien: codigo, que: que.trim(), por: dni, fecha: d.hoy, estado: 'reportada' }
  const r = { ...d, averias: [a, ...d.averias] }
  return dni === SECRETARIA ? r : avisar(r, SECRETARIA, `Avería en ${b.lugar}`, `${nombreBien(b)}: ${que.trim()}`, { ruta: 'inventario' })
}
const averia = (d: Datos, id: string) => d.averias.find((a) => a.id === id)!
const ponerAveria = (d: Datos, id: string, x: Partial<Averia>): Datos => ({ ...d, averias: d.averias.map((a) => (a.id === id ? { ...a, ...x } : a)) })
const avisarQuien = (d: Datos, a: Averia, t: string, x: string) => (CUENTAS_DOCENTE.includes(a.por) ? avisar(d, a.por, t, x, { ruta: 'inventario' }) : d)
export function mandarReparar(d: Datos, id: string, f: { tecnico: string; hasta: string }): Datos {
  const a = averia(d, id)
  if (a.estado !== 'reportada') falla('Ya se atendió')
  if (f.tecnico.trim().length < 3) falla('Escribe quién lo repara')
  if (!f.hasta || f.hasta < d.hoy) falla('Indica para cuándo')
  return avisarQuien(ponerAveria(d, id, { estado: 'en reparación', tecnico: f.tecnico.trim(), hasta: f.hasta }), a, 'Avería en reparación', `${nombreBien(bienPor(d, a.bien)!)}. Vuelve hacia el ${fechaMedia(f.hasta)}`)
}
export function cerrarAveria(d: Datos, id: string, ok: boolean, nota: string): Datos {
  const a = averia(d, id)
  if (!['reportada', 'en reparación'].includes(a.estado)) falla('Ya está cerrada')
  if (nota.trim().length < 5) falla(ok ? 'Escribe qué se hizo' : 'Escribe por qué no tiene arreglo')
  const r = cambiar(ponerAveria(d, id, { estado: ok ? 'resuelta' : 'sin arreglo', nota: nota.trim(), cierra: d.hoy }), a.bien, { estado: ok ? 'bueno' : 'malo' })
  return avisarQuien(r, a, ok ? 'Avería resuelta' : 'No tiene arreglo', `${nombreBien(bienPor(d, a.bien)!)}: ${nota.trim()}`)
}
export const averiasAbiertas = (d: Datos, sede = 'todas') => d.averias.filter((a) => ['reportada', 'en reparación'].includes(a.estado) && (sede === 'todas' || bienPor(d, a.bien)?.sede === sede))

// ---------- Bajas ----------
/** Causales de la directiva de bienes patrimoniales que ocurren en un colegio. El privado las usa como guía. */
export const CAUSALES = [
  { id: 'raee', t: 'Aparato electrónico que ya no sirve (RAEE)', solo: 'raee', pide: 'Informe técnico' }, { id: 'reparacion', t: 'Repararlo cuesta demasiado', pide: 'Informe técnico' }, { id: 'obsoleto', t: 'Quedó desfasado', solo: 'raee', pide: 'Informe técnico' },
  { id: 'dano', t: 'Daño por un accidente', pide: '' }, { id: 'chatarra', t: 'Muy deteriorado, sin arreglo', solo: 'mueble', pide: '' }, { id: 'sustraccion', t: 'Robo, hurto o pérdida', pide: 'Denuncia policial' }, { id: 'excedente', t: 'Funciona, pero no se usa', pide: '' },
] as const
export const causalesDe = (b: Bien) => CAUSALES.filter((c) => !('solo' in c) || (c.solo === 'raee') === !!tipoBien(b.tipo).raee)
export const causal = (id: string) => CAUSALES.find((c) => c.id === id)!
export function pedirBaja(d: Datos, codigo: string, f: { causal: string; sustento: string; informe: string }, dni: string): Datos {
  const b = bienPor(d, codigo)!
  const c = causalesDe(b).find((x) => x.id === f.causal)
  if (!c) falla('Elige el motivo')
  if (d.bajas.some((x) => x.bien === codigo && !['rechazada'].includes(x.estado))) falla('Ya se pidió su baja')
  if (f.sustento.trim().length < 10) falla('Explica el motivo')
  if (c!.pide && !f.informe) falla(`Adjunta: ${c!.pide.toLowerCase()}`)
  const x: Baja = { id: nuevoId('bj'), bien: codigo, causal: f.causal, sustento: f.sustento.trim(), ...(f.informe ? { informe: f.informe } : {}), por: dni, fecha: d.hoy, estado: 'pedida' }
  const r = { ...d, bajas: [x, ...d.bajas] }
  return dni === DIRECCION ? r : avisar(r, DIRECCION, 'Baja de un bien por revisar', `${nombreBien(b)}, ${codigo}`, { ruta: 'inventario' })
}
/** En el público dirección envía el pedido y la UGEL responde en diez días hábiles. */
export const bajaAlDia = (d: Datos, x: Baja): Baja => (x.estado === 'ugel' && d.hoy >= sumarHabiles(x.resuelta!, 10) ? { ...x, estado: 'aprobada', resuelta: sumarHabiles(x.resuelta!, 10), respuesta: 'Resolución de la UGEL' } : x)
export const bajas = (d: Datos) => memo(d, 'bajas', () => d.bajas.map((x) => bajaAlDia(d, x)))
export function resolverBaja(d: Datos, id: string, ok: boolean, respuesta = ''): Datos {
  const x = d.bajas.find((y) => y.id === id)!
  const b = bienPor(d, x.bien)!
  if (x.estado !== 'pedida') falla('Ya se resolvió')
  if (!ok && respuesta.trim().length < 5) falla('Escribe por qué no')
  const a = ok ? (publica(d) ? 'ugel' : 'aprobada') : 'rechazada'
  let r: Datos = { ...d, bajas: d.bajas.map((y) => (y.id === id ? { ...y, estado: a, resuelta: d.hoy, ...(respuesta.trim() ? { respuesta: respuesta.trim() } : {}) } : y)) }
  if (a === 'aprobada') r = cambiar(r, x.bien, { baja: d.hoy })
  return x.por === DIRECCION ? r : avisar(r, x.por, a === 'rechazada' ? 'Baja no aprobada' : a === 'ugel' ? 'Baja enviada a la UGEL' : 'Baja aprobada', `${nombreBien(b)}, ${x.bien}${respuesta.trim() ? `: ${respuesta.trim()}` : ''}`, { ruta: 'inventario' })
}
/** La UGEL ya aprobó: el bien sale del inventario. Hasta su recojo no se entrega a nadie. */
export function asentarBajas(d: Datos): Datos {
  const l = d.bajas.filter((x) => x.estado === 'ugel' && bajaAlDia(d, x).estado === 'aprobada')
  return l.reduce((r, x) => avisar(cambiar({ ...r, bajas: r.bajas.map((y) => (y.id === x.id ? bajaAlDia(d, x) : y)) }, x.bien, { baja: d.hoy }), DIRECCION, 'La UGEL aprobó una baja', `${x.bien}. Espera su recojo: no se entrega a terceros.`, { ruta: 'inventario' }), d)
}

// ---------- Extintores ----------
export const AVISO_EXTINTOR = 30
export const extintores = (d: Datos, sede = 'todas') => enUso(d, sede).filter((b) => b.vence).sort((a, b) => a.vence!.localeCompare(b.vence!))
export const porRecargar = (d: Datos, sede = 'todas') => extintores(d, sede).filter((b) => b.vence! <= sumarDias(d.hoy, AVISO_EXTINTOR))
export function recargar(d: Datos, codigos: string[], certificado: string): Datos {
  if (!codigos.length) falla('Elige los extintores')
  if (!certificado) falla('Adjunta el certificado de recarga')
  return codigos.reduce((r, c) => cambiar(r, c, { vence: sumarMeses(d.hoy, 12) }), d)
}

// ---------- Toma de inventario ----------
export const tomaAbierta = (d: Datos, sede: string) => d.inventarios.find((t) => t.sede === sede && !t.cierra)
export const enLugar = (d: Datos, sede: string, lugar: string) => enUso(d, sede).filter((b) => b.lugar === lugar)
/** Los docentes sin cuenta cuentan su aula a los dos días hábiles. */
export function conteoDe(d: Datos, t: Toma, lugar: string): Conteo | null {
  if (t.lugares[lugar]) return t.lugares[lugar]
  const r = responsable(d, t.sede, lugar)
  if ([SECRETARIA, DIRECCION, ...CUENTAS_DOCENTE].includes(r) || d.hoy < sumarHabiles(t.abre, 2)) return null
  const l = enLugar(d, t.sede, lugar).filter((b) => b.cantidad === 1)
  return { fecha: sumarHabiles(t.abre, 2), por: quien(r), faltan: l.filter((b) => azar(`inv${t.id}${b.codigo}`) < 0.012).map((b) => b.codigo), malos: l.filter((b) => b.estado !== 'malo' && azar(`mal${t.id}${b.codigo}`) < 0.02).map((b) => b.codigo) }
}
export const avanceToma = (d: Datos, t: Toma) => { const l = lugares(d, t.sede); const hechos = l.filter((x) => conteoDe(d, t, x)); return { total: l.length, hechos: hechos.length, faltan: l.filter((x) => !conteoDe(d, t, x)) } }
export function abrirToma(d: Datos, sede: string): Datos {
  if (tomaAbierta(d, sede)) falla('Ya hay una toma de inventario en curso')
  const t: Toma = { id: nuevoId('ti'), sede, abre: d.hoy, por: DIRECCION, lugares: {} }
  let r: Datos = avisar({ ...d, inventarios: [t, ...d.inventarios] }, SECRETARIA, 'Empezó la toma de inventario', 'Cuenta la sala de cómputo, el laboratorio y los demás ambientes comunes.', { ruta: 'inventario' })
  for (const dni of CUENTAS_DOCENTE) if (misLugares(d, dni).some((x) => x.sede === sede)) r = avisar(r, dni, 'Cuenta los bienes de tu aula', 'Revisa que esté todo y marca lo que falta o no funciona.', { ruta: 'inventario' })
  return r
}
export function contar(d: Datos, id: string, lugar: string, f: { faltan: string[]; malos: string[]; sobra: string }, dni: string): Datos {
  const t = d.inventarios.find((x) => x.id === id)!
  if (t.cierra) falla('La toma ya se cerró')
  if (![DIRECCION, SECRETARIA].includes(dni) && responsable(d, t.sede, lugar) !== dni) falla('Cada docente cuenta su aula')
  return { ...d, inventarios: d.inventarios.map((x) => (x.id === id ? { ...x, lugares: { ...x.lugares, [lugar]: { fecha: d.hoy, por: quien(dni), faltan: f.faltan, malos: f.malos.filter((c) => !f.faltan.includes(c)), ...(f.sobra.trim() ? { sobra: f.sobra.trim() } : {}) } } } : x)) }
}
/** Lo que se encontró, comparado con el registro. */
export function resultadoToma(d: Datos, t: Toma) {
  const c = Object.entries(t.cierra ? t.lugares : Object.fromEntries(lugares(d, t.sede).flatMap((l) => { const x = conteoDe(d, t, l); return x ? [[l, x]] : [] })))
  return { faltan: c.flatMap(([, x]) => x.faltan), malos: c.flatMap(([, x]) => x.malos), sobran: c.flatMap(([l, x]) => (x.sobra ? [{ lugar: l, que: x.sobra }] : [])) }
}
export function cerrarToma(d: Datos, id: string): Datos {
  const t = d.inventarios.find((x) => x.id === id)!
  const a = avanceToma(d, t)
  if (a.faltan.length) falla(`Falta contar: ${enumerar(a.faltan.slice(0, 3))}${a.faltan.length > 3 ? ` y ${a.faltan.length - 3} más` : ''}`)
  const todos = Object.fromEntries(lugares(d, t.sede).map((l) => [l, conteoDe(d, t, l)!]))
  let r: Datos = { ...d, inventarios: d.inventarios.map((x) => (x.id === id ? { ...x, lugares: todos, cierra: d.hoy, cierraPor: DIRECCION } : x)) }
  for (const x of Object.values(todos)) { for (const c of x.faltan) r = cambiar(r, c, { perdido: true }); for (const c of x.malos) r = cambiar(r, c, { estado: 'malo' as EstadoBien }) }
  return r
}
export const perdidosBienes = (d: Datos, sede = 'todas') => enUso(d, sede).filter((b) => b.perdido)
export const aparecio = (d: Datos, codigo: string): Datos => cambiar(d, codigo, { perdido: false })
/** El inventario del Estado se cierra cada 31 de diciembre; la UGEL avisa hasta cuándo se le entrega. */
export const tocaInventario = (d: Datos, sede: string) => d.hoy.slice(5) >= '12-01' && !d.inventarios.some((t) => t.sede === sede && t.abre.slice(0, 4) === d.hoy.slice(0, 4) && t.abre.slice(5) >= '11-01')
/** Equipos que pide el Censo Educativo: cuántos hay y cuántos funcionan. */
export const equiposCenso = (d: Datos, sede: string) => resumenBienes(d, sede).filter((x) => x.t.grupo === 'Equipos')
