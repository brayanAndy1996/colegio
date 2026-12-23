// Reportes de dirección: tablero por compromiso, detalle de cada indicador, informe para cada público, metas y Censo Educativo.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button, Checkbox, Chip, Spinner, toast } from '@heroui/react'
import { Check, ChevronLeft, ChevronRight, ClipboardCheck, Copy, FileText, MonitorPlay, Plus, Send, Target, Trash2, TriangleAlert, WandSparkles, X } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import * as R from '../dominio/reportes'
import { estadisticas } from '../dominio/comunicados'
import { fechaCorta, fechaDoc, fechaMedia, lectivosEntre, mayus, miles, sumarHabiles } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import { nombreCorto, seccionPor } from '../dominio/reglas'
import type { EstadoMeta, IndicadorId, Mejora, Nivel, Publico, Reporte } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const TONO: Record<EstadoMeta, { c: string; barra: string; I: typeof Check; chip: 'success' | 'warning' | 'danger' }> = {
  cumple: { c: 'bg-mint-100 text-mint-700', barra: 'bg-mint-400', I: Check, chip: 'success' }, cerca: { c: 'bg-peach-100 text-peach-700', barra: 'bg-peach-400', I: Target, chip: 'warning' }, lejos: { c: 'bg-coral-100 text-coral-700', barra: 'bg-coral-400', I: TriangleAlert, chip: 'danger' },
}
const Estado = ({ e }: { e: EstadoMeta }) => { const { I, c } = TONO[e]; return <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${c}`} role="img" aria-label={R.ESTADO_META[e]}><I className="size-4.5" aria-hidden="true" /></span> }
const CHIP_MEJORA: Record<R.EstadoMejora, { t: string; c: 'success' | 'accent' | 'danger' }> = { hecha: { t: 'Hecha', c: 'success' }, 'en curso': { t: 'En curso', c: 'accent' }, vencida: { t: 'Venció', c: 'danger' } }
/** «mejoró 1.6 puntos»: así no hay que pensar si conviene que suba o que baje. */
const movio = (c: { id: IndicadorId; v: number | null; antes?: number }) => { const x = R.cambio(c); return !x ? '' : !x.n ? 'sin cambios' : `${x.bueno ? 'mejoró' : 'empeoró'} ${R.puntos(x.n)}` }

interface Formulario { para: Publico; mensaje: string; motivo: string; quita: IndicadorId[]; reunion: boolean; fecha: string; hora: string; lugar: string }
type Vista = 'tablero' | 'informe' | 'metas' | 'censo'

export function Reportes() {
  const { d, sede, multiSede, param, ver } = useApp()
  const [per, setPer] = useState(() => R.porDefecto(d))
  const [f, setF] = useState<Formulario>({ para: 'familias', mensaje: '', motivo: '', quita: [], reunion: false, fecha: sumarHabiles(d.hoy, 5), hora: '18:00', lugar: 'Auditorio' })
  const lista = R.rangos(d)
  const p = lista.includes(per) ? per : lista.at(-1)!
  const vista: Vista = (['informe', 'metas', 'censo'] as const).find((x) => x === param) ?? 'tablero'
  const ind = R.INDICADORES.find((x) => x.id === param)
  // Sumar un periodo toma un momento en un celular modesto: primero se pinta la pantalla
  const [listo, setListo] = useState(() => R.calculado(d))
  useEffect(() => { let t = 0; const r = requestAnimationFrame(() => { t = window.setTimeout(() => setListo(true), 0) }); return () => { cancelAnimationFrame(r); clearTimeout(t) } }, [])
  const suma = <div data-calculando className="flex flex-col items-center gap-3 py-16 text-sm text-muted" role="status"><Spinner /> Sumando asistencias, notas y pagos</div>
  if (ind && !listo) return <Pantalla encabezado={<Encabezado titulo="Indicador" />}>{suma}</Pantalla>
  if (ind) return <Detalle key={ind.id} id={ind.id} per={p} />
  return (
    <Pantalla encabezado={<Encabezado titulo="Reportes" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={(v) => ver({ param: v === 'tablero' ? '' : v })} opciones={[{ id: 'tablero', t: 'Tablero' }, { id: 'informe', t: 'Informe' }, { id: 'metas', t: 'Metas' }, { id: 'censo', t: 'Censo' }]} />
      {(vista === 'tablero' || vista === 'informe') && (
        <div className="mt-3 flex gap-2">
          <Elegir compacto className="min-w-0 flex-1" label="Periodo" valor={String(p)} onChange={(v) => setPer(+v)} opciones={lista.map((x) => ({ id: String(x), t: mayus(R.nombreRango(d, x)), d: d.hoy <= R.rango(d, x).hasta ? 'En curso' : undefined }))} />
          {multiSede && <SelectorSede compacto />}
        </div>
      )}
      <div className="mt-3">{!listo && (vista === 'tablero' || vista === 'informe') ? suma : vista === 'tablero' ? <Tablero per={p} sede={sede} /> : vista === 'informe' ? <Informe per={p} f={f} set={(x) => setF((y) => ({ ...y, ...x }))} /> : vista === 'metas' ? <Metas /> : <Censo />}</div>
    </Pantalla>
  )
}

// ---------- Tablero ----------
function Tablero({ per, sede }: { per: number; sede: string }) {
  const { d, ir, ver } = useApp()
  const l = useMemo(() => R.cifras(d, per, sede), [d, per, sede])
  const con = l.filter((c) => c.estado)
  const n = (e: EstadoMeta) => con.filter((c) => c.estado === e).length
  const { faltan } = R.cerradas(d, per, sede)
  const curso = d.hoy <= R.rango(d, per).hasta
  const pend = R.mejorasDe(d).filter((m) => !m.hecha)
  const copiar = async () => {
    const filas = [['Compromiso', 'Indicador', 'Resultado', 'Meta', 'Antes', 'Comparado con', 'Cuenta', 'Total'], ...con.map((c) => [R.COMPROMISOS[R.indicador(c.id).c - 1].t, R.indicador(c.id).t, c.v, c.meta, c.antes ?? '', c.contra ?? '', Math.round(c.num), Math.round(c.den)])]
    try { await navigator.clipboard.writeText(filas.map((x) => x.join('\t')).join('\n')); toast.success('Reporte copiado', { description: 'Pégalo en Excel.' }) } catch { toast.warning('El navegador no permitió copiar') }
  }
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mayus(R.nombreRango(d, per))}{curso ? ', en curso' : ''}</p>
        <p className="mt-1 text-[32px] font-extrabold leading-tight tracking-tight">{n('cumple')} de {con.length} metas</p>
        <div className="mt-3 flex h-2 gap-0.5" aria-hidden="true">{(['cumple', 'cerca', 'lejos'] as const).map((e) => n(e) > 0 && <span key={e} className={`rounded-full ${TONO[e].barra}`} style={{ flex: n(e) }} />)}</div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">{([['cumple', 'cumplen'], ['cerca', 'cerca'], ['lejos', 'lejos']] as const).map(([e, t]) => <li key={e} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${TONO[e].barra}`} aria-hidden="true" /><b className="tabular">{n(e)}</b> {t}</li>)}</ul>
      </div>
      {curso ? <p className="mt-3 text-sm text-muted">Con datos hasta hoy. El periodo termina el {fechaMedia(R.rango(d, per).hasta)}.</p>
        : faltan > 0 && <button type="button" onClick={() => ir('cierre')} className="mt-3 w-full rounded-[22px] bg-peach-100 p-3.5 text-left text-sm text-peach-700"><b>Falta cerrar {faltan} {faltan === 1 ? 'sección' : 'secciones'}.</b> Las notas todavía pueden cambiar.</button>}
      {R.COMPROMISOS.map((c) => {
        const suyas = l.filter((x) => R.indicador(x.id).c === c.id)
        return (
          <section key={c.id} aria-label={c.t}>
            <Titulo>{c.t}</Titulo>
            <div className="flex flex-col gap-2">{suyas.map((x) => {
              const i = R.indicador(x.id)
              const m = R.otraEscala(d, x.id, x.contra) ? '' : movio(x)
              return (
                <button key={x.id} type="button" onClick={() => ver({ param: x.id })} className="flex w-full items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
                  {x.estado ? <Estado e={x.estado} /> : <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lav-50 text-muted" aria-hidden="true">–</span>}
                  <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{i.t}</span><span className="block text-sm text-muted">{x.v === null ? (x.id === 'ausentismo' && curso ? `Se mide desde los ${R.DIAS_MINIMOS} días de clase` : 'Sin datos en este periodo') : `Meta ${i.ritmo ? 'a la fecha ' : ''}${R.conPct(x.meta)}${m ? ` · ${m.replace(/ puntos?$/, '')}` : ''}`}</span></span>
                  {x.v !== null && <span className="text-lg font-extrabold">{R.conPct(x.v)}</span>}
                  <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
                </button>
              )
            })}</div>
          </section>
        )
      })}
      <Titulo>Acciones de mejora</Titulo>
      {pend.length ? <div className="flex flex-col gap-2">{pend.map((m) => <Accion key={m.id} m={m} />)}</div> : <Vacio>Ninguna en curso. Se agregan desde cada indicador.</Vacio>}
      <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={copiar}><Copy className="size-4" /> Copiar para Excel</Button>
      {sede === 'todas' && l.some((x) => x.contra === '2026') && <p className="mt-4 text-sm text-muted">Los resultados de 2026 los cargó el colegio al empezar a usar el sistema. En esta prueba son inventados.</p>}
    </>
  )
}

function Accion({ m }: { m: Mejora }) {
  const { d, dni, rol, hacer } = useApp()
  const [abre, setAbre] = useState(false)
  const [nota, setNota] = useState('')
  const e = R.estadoMejora(d, m)
  const mia = m.quien === dni
  return (
    <div className={caja}>
      <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-lav-600">{R.indicador(m.indicador).t}</p><Chip size="sm" variant="soft" color={CHIP_MEJORA[e].c} className="shrink-0">{CHIP_MEJORA[e].t}</Chip></div>
      <p className="mt-1 font-semibold leading-snug">{m.que}</p>
      <p className="mt-0.5 text-sm text-muted">{mia ? 'A tu cargo' : R.nombreResponsable(m.quien)} · hasta el {fechaMedia(m.hasta)}</p>
      {m.hecha && <p className="mt-2 rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><b>{mayus(fechaMedia(m.hecha.fecha))}:</b> {m.hecha.nota}</p>}
      {!m.hecha && (mia || rol === 'direccion') && <div className="mt-3 flex gap-2"><Button size="sm" onPress={() => setAbre(true)}><Check className="size-4" /> Ya se hizo</Button>{rol === 'direccion' && <Button size="sm" variant="ghost" onPress={() => hacer((x) => R.quitarMejora(x, m.id), 'Acción quitada')}><Trash2 className="size-4" /> Quitar</Button>}</div>}
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="¿Qué se logró?" detalle={m.que} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => R.cumplirMejora(x, m.id, nota, dni), 'Acción cumplida')) setAbre(false) }}>Guardar</Button>}>
        <Campo id="mj-n" area label="Resultado" valor={nota} onChange={setNota} placeholder="Fueron 14 de 16 alumnos y 9 subieron su nota" />
      </Hoja>
    </div>
  )
}
function NuevaAccion({ id, abierta, cerrar }: { id: IndicadorId; abierta: boolean; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const vacio = { que: '', quien: 'coordinacion', hasta: sumarHabiles(d.hoy, 20) }
  const [f, setF] = useState(vacio)
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Acción de mejora" detalle={R.indicador(id).t} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => R.crearMejora(x, { indicador: id, ...f }), 'Acción agregada', `A cargo de ${R.nombreResponsable(f.quien)}`)) { setF(vacio); cerrar() } }}>Agregar</Button>}>
      <Campo id="mj-q" area label="Qué se hará" valor={f.que} onChange={(que) => setF({ ...f, que })} placeholder="Una acción concreta, que se pueda comprobar" />
      <Elegir label="Quién se hace cargo" valor={f.quien} onChange={(quien) => setF({ ...f, quien })} opciones={R.RESPONSABLES.map((x) => ({ id: x, t: R.nombreResponsable(x) }))} />
      <Campo id="mj-h" label="Hasta cuándo" tipo="date" valor={f.hasta} onChange={(hasta) => setF({ ...f, hasta })} min={sumarHabiles(d.hoy, 1)} />
    </Hoja>
  )
}

// ---------- Gráficos ----------
function useAncho() {
  const ref = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(320)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setAncho(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, ancho] as const
}
/** Límites redondos para un eje de porcentajes. */
function eje(vs: number[]) {
  const [lo, hi] = [Math.min(...vs), Math.max(...vs)]
  const paso = [0.5, 1, 2, 5, 10, 20].find((p) => (hi - lo) / p <= 3) ?? 25
  const min = Math.max(0, Math.floor((lo - paso * 0.4) / paso) * paso)
  let max = Math.min(100, Math.ceil((hi + paso * 0.4) / paso) * paso)
  if (max - min < paso * 2) max = min + paso * 2 > 100 ? 100 : min + paso * 2
  const marcas: number[] = []
  for (let v = min; v <= max + 0.001; v += paso) marcas.push(Math.round(v * 10) / 10)
  return { min, max, marcas }
}
/** Un punto por periodo, con la meta como referencia. El del año pasado va aparte, sin unir. */
function Evolucion({ datos, meta }: { datos: ReturnType<typeof R.serie>; meta: number }) {
  const [ref, ancho] = useAncho()
  const alto = 190
  const m = { t: 24, r: 20, b: 28, l: 36 }
  const { min, max, marcas } = eje([...datos.map((x) => x.v), meta])
  const x = (i: number) => m.l + 26 + (i * (ancho - m.l - m.r - 46)) / Math.max(1, datos.length - 1)
  const y = (v: number) => m.t + ((max - v) * (alto - m.t - m.b)) / (max - min)
  const linea = datos.map((p, i) => ({ ...p, i })).filter((p) => !p.previo)
  return (
    <div ref={ref}>
      <svg width={ancho} height={alto} role="img" aria-label={`${datos.map((p) => `${p.t} ${R.conPct(p.v)}`).join(', ')}. Meta ${R.conPct(meta)}`}>
        {marcas.map((v) => <g key={v}><line x1={m.l} x2={ancho - m.r} y1={y(v)} y2={y(v)} stroke="#eeecf6" /><text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b6880">{v}</text></g>)}
        <line x1={m.l} x2={ancho - m.r} y1={y(meta)} y2={y(meta)} stroke="#6b6880" strokeWidth="1.5" strokeDasharray="6 4" />
        <polyline fill="none" stroke="#6c5ce7" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={linea.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} />
        {datos.map((p, i) => {
          // La cifra se aparta de la línea de la meta
          const abajo = p.v < meta && y(p.v) - y(meta) < 26
          return (
            <g key={p.t + i}>
              <circle cx={x(i)} cy={y(p.v)} r="5" fill={p.previo ? '#8f8ba6' : p.curso ? '#fff' : '#6c5ce7'} stroke={p.curso ? '#6c5ce7' : '#fff'} strokeWidth="2" />
              <text x={x(i)} y={y(p.v) + (abajo ? 20 : -11)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e1b39">{R.conPct(p.v)}</text>
              <text x={x(i)} y={alto - 8} textAnchor="middle" fontSize="12" fill="#6b6880">{p.t}{p.curso ? ' (hoy)' : ''}</text>
            </g>
          )
        })}
      </svg>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted"><svg width="20" height="4" aria-hidden="true"><line x1="0" x2="20" y1="2" y2="2" stroke="#6b6880" strokeWidth="1.5" strokeDasharray="6 4" /></svg>Meta {R.conPct(meta)}</p>
    </div>
  )
}
const COLOR_NIVEL: Record<Nivel, string> = { inicial: '#e5671f', primaria: '#6c5ce7', secundaria: '#00a888' }
function Semanas({ per, sede }: { per: number; sede: string }) {
  const { d } = useApp()
  const { niveles, filas } = useMemo(() => R.semanas(d, per, sede), [d, per, sede])
  const [ref, ancho] = useAncho()
  const [activo, setActivo] = useState<number | null>(null)
  const [tabla, setTabla] = useState(false)
  if (filas.length < 2) return null
  const alto = 190
  const m = { t: 12, r: 12, b: 28, l: 36 }
  const { min, max, marcas } = eje(filas.flatMap((x) => niveles.map((n) => x.v[n])))
  const x = (i: number) => m.l + (i * (ancho - m.l - m.r)) / Math.max(1, filas.length - 1)
  const y = (v: number) => m.t + ((max - v) * (alto - m.t - m.b)) / (max - min)
  const cada = Math.ceil(filas.length / Math.max(2, Math.floor((ancho - m.l) / 62)))
  const elegir = (cx: number) => { const r = ref.current?.getBoundingClientRect(); if (r) setActivo(filas.reduce((b, _, i) => (Math.abs(x(i) - cx + r.left) < Math.abs(x(b) - cx + r.left) ? i : b), 0)) }
  return (
    <div className={`mt-3 ${caja}`}>
      <div className="flex items-start justify-between gap-2"><div><p className="font-bold">Semana a semana</p><p className="text-sm text-muted">Porcentaje de asistencia por nivel</p></div><Button size="sm" variant="ghost" onPress={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</Button></div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{niveles.map((n) => <li key={n} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: COLOR_NIVEL[n] }} aria-hidden="true" />{NIVEL_NOMBRE[n]}</li>)}</ul>
      {tabla ? (
        <table className="mt-3 w-full text-sm tabular"><thead><tr className="text-left text-muted"><th className="py-1.5 font-semibold">Semana del</th>{niveles.map((n) => <th key={n} className="py-1.5 text-right font-semibold">{NIVEL_NOMBRE[n]}</th>)}</tr></thead><tbody>{filas.map((s) => <tr key={s.f} className="border-t border-separator"><td className="py-1.5">{fechaCorta(s.f)}</td>{niveles.map((n) => <td key={n} className="py-1.5 text-right">{s.v[n]}</td>)}</tr>)}</tbody></table>
      ) : (
        <div ref={ref} className="relative mt-2 touch-pan-y" onPointerMove={(e) => elegir(e.clientX)} onPointerDown={(e) => elegir(e.clientX)} onPointerLeave={() => setActivo(null)}>
          <svg width={ancho} height={alto} role="img" aria-label={`Asistencia por semana. ${niveles.map((n) => `${NIVEL_NOMBRE[n]}: de ${filas[0].v[n]}% a ${filas.at(-1)!.v[n]}%`).join('; ')}`}>
            {marcas.map((v) => <g key={v}><line x1={m.l} x2={ancho - m.r} y1={y(v)} y2={y(v)} stroke="#eeecf6" /><text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b6880">{v}</text></g>)}
            {filas.map((s, i) => i % cada === 0 && <text key={s.f} x={x(i)} y={alto - 8} textAnchor={i ? 'middle' : 'start'} fontSize="11" fill="#6b6880">{fechaCorta(s.f)}</text>)}
            {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={m.t} y2={alto - m.b} stroke="#c3baff" />}
            {niveles.map((n) => <g key={n}><polyline fill="none" stroke={COLOR_NIVEL[n]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={filas.map((s, i) => `${x(i)},${y(s.v[n])}`).join(' ')} />{activo !== null && <circle cx={x(activo)} cy={y(filas[activo].v[n])} r="4.5" fill={COLOR_NIVEL[n]} stroke="#fff" strokeWidth="2" />}</g>)}
          </svg>
          {activo !== null && <div className="pointer-events-none absolute top-0 rounded-xl bg-white px-3 py-2 text-xs shadow-lg" style={{ left: Math.min(Math.max(x(activo) - 65, 0), ancho - 140) }}><p className="font-bold">Semana del {fechaCorta(filas[activo].f)}</p>{niveles.map((n) => <p key={n} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: COLOR_NIVEL[n] }} />{NIVEL_NOMBRE[n]}<b className="ml-auto pl-2 tabular">{filas[activo].v[n]}%</b></p>)}</div>}
        </div>
      )}
    </div>
  )
}
/** Barras desde cero en una sola escala, con la marca de la meta. */
function Barras({ l, meta, dinero }: { l: R.Parte[]; meta: number; dinero?: boolean }) {
  const [todas, setTodas] = useState(false)
  const tope = Math.min(100, Math.max(...l.map((x) => x.v), meta) * 1.08)
  const n = (v: number) => miles(Math.round(v))
  const ve = todas ? l : l.slice(0, 8)
  return (
    <>
      <ul className="flex flex-col gap-3">{ve.map((x) => (
        <li key={x.id}>
          <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 text-sm font-semibold">{x.t}</span><span className="shrink-0 text-sm text-muted">{dinero ? `S/ ${n(x.num)} de ${n(x.den)}` : `${n(x.num)} de ${n(x.den)}`}</span></div>
          <div className="mt-1 flex items-center gap-2">
            <span className="relative h-2.5 flex-1 bg-lav-50"><span className="absolute inset-y-0 left-0 rounded-r bg-accent" style={{ width: `${(x.v / tope) * 100}%` }} /><span className="absolute -inset-y-1 w-0 border-l-[1.5px] border-dashed border-ink/60" style={{ left: `${(meta / tope) * 100}%` }} aria-hidden="true" /></span>
            <b className="w-12 text-right text-sm tabular">{R.conPct(x.v)}</b>
          </div>
        </li>
      ))}</ul>
      <p className="mt-3 text-sm text-muted">La línea punteada marca la meta: {R.conPct(meta)}.</p>
      {l.length > 8 && <Button size="sm" variant="ghost" className="mt-1" onPress={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver las ${l.length}`}</Button>}
    </>
  )
}

// ---------- Detalle ----------
function Detalle({ id, per }: { id: IndicadorId; per: number }) {
  const { d, sede, multiSede, ver, ir } = useApp()
  const i = R.indicador(id)
  const x = useMemo(() => {
    // Si la sede elegida no tiene este indicador, se muestra el colegio completo
    const s = i.corte === 'colegio' ? 'todas' : sede
    return { s, c: R.cifra(d, id, per, s), serie: R.serie(d, id, s), dims: R.dimensiones(d, id, s) }
  }, [d, id, per, sede, i.corte])
  const [dim, setDim] = useState<R.Dimension>(id === 'logro' || id === 'inicio' ? 'area' : x.dims[0]?.id ?? 'nivel')
  const [nueva, setNueva] = useState(false)
  const dd = x.dims.some((y) => y.id === dim) ? dim : x.dims[0]?.id
  const partes = useMemo(() => (dd ? R.partes(d, id, per, x.s, dd) : []), [d, id, per, x.s, dd])
  const c = x.c
  const m = movio(c)
  const faltan = id === 'ausentismo' ? R.quienesFaltan(d, per, x.s) : []
  const suyas = R.mejorasDe(d, id)
  const destino: [Ruta, string] = [i.ruta as Ruta, id === 'ausentismo' || id === 'interrumpen' ? 'ausencias' : '']
  return (
    <Pantalla encabezado={<Encabezado titulo="Indicador" atras={() => ver({ param: '' })} />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mayus(R.nombreRango(d, per))}{x.s !== 'todas' ? ` · ${d.config.sedes.find((s) => s.id === x.s)!.nombre}` : multiSede ? ' · Todas las sedes' : ''}</p>
        <p className="mt-1 text-lg font-bold leading-snug">{i.t}</p>
        <p className="mt-1 text-[44px] font-extrabold leading-none tracking-tight">{c.v === null ? '—' : R.conPct(c.v)}</p>
        {c.estado ? <Chip size="sm" color={TONO[c.estado].chip} variant="soft" className="mt-3 bg-white">{R.ESTADO_META[c.estado]} de {R.conPct(c.meta)}</Chip> : <p className="mt-2 text-sm text-muted">Sin datos en este periodo</p>}
        {i.ritmo && c.meta !== R.metaDe(d, id) && <p className="mt-2 text-sm">La meta es {R.conPct(R.metaDe(d, id))} al terminar el año. A esta fecha tocan {R.conPct(c.meta)}.</p>}
        {m && c.contra && <p className="mt-2 text-sm">{mayus(m)} desde {c.contra.length > 4 ? `el ${c.contra}` : c.contra}.</p>}
        {R.otraEscala(d, id, c.contra) && <p className="mt-1 text-sm text-muted">En 2026 se calificaba con letras; la comparación solo orienta.</p>}
      </div>
      {x.serie.length > 1 && <div className={`mt-3 ${caja}`}><p className="mb-1 font-bold">Cómo va el año</p><Evolucion datos={x.serie} meta={R.metaDe(d, id)} /></div>}
      {id === 'asistencia' && <Semanas per={per} sede={x.s} />}
      {partes.length > 0 && (
        <div className={`mt-3 ${caja}`}>
          <p className="mb-3 font-bold">Dónde mirar</p>
          {x.dims.length > 1 && <div className="mb-4 [&_[role=radiogroup]]:mx-0 [&_[role=radiogroup]]:px-0 [&_button:not([aria-checked=true])]:bg-lav-50 [&_button:not([aria-checked=true])]:shadow-none"><Pastillas etiqueta="Ver por" valor={dd!} onChange={setDim} opciones={x.dims} /></div>}
          <Barras key={dd} l={partes} meta={c.meta} dinero={id === 'cobrado'} />
        </div>
      )}
      {faltan.length > 0 && <><Titulo>Quiénes faltan más ({faltan.length})</Titulo><div className="flex flex-col gap-2">{faltan.slice(0, 5).map(({ a, n, de }) => <Fila key={a.id} icono={n} color="bg-peach-100 text-peach-700" titulo={nombreCorto(a)} detalle={`${R.nombreSeccion(d, a.seccion)} · ${n} de ${de} días`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => ir('alumnos', a.id)} />)}</div></>}
      <Titulo>Acciones de mejora</Titulo>
      <div className="flex flex-col gap-2">{suyas.map((y) => <Accion key={y.id} m={y} />)}</div>
      <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => setNueva(true)}><Plus className="size-4" /> Agregar acción</Button>
      <div className={`mt-4 ${caja}`}>
        <p className="font-bold">Cómo se calcula</p>
        <p className="mt-1 text-sm">{i.calculo}</p>
        <p className="mt-2 text-sm text-muted">{c.den ? (id === 'cobrado' ? `S/ ${miles(Math.round(c.num))} de S/ ${miles(Math.round(c.den))}. ` : `${miles(c.num)} de ${miles(c.den)} ${i.de}. `) : ''}{i.oficial ? 'Es un indicador oficial de los Compromisos de Gestión Escolar.' : 'Es una medida del colegio.'}</p>
        <Button size="sm" variant="secondary" className="mt-3" onPress={() => ir(...destino)}>Ir a {i.ir}</Button>
      </div>
      <NuevaAccion id={id} abierta={nueva} cerrar={() => setNueva(false)} />
    </Pantalla>
  )
}

// ---------- Informe ----------
function Informe({ per, f, set }: { per: number; f: Formulario; set: (x: Partial<Formulario>) => void }) {
  const { d, sede, hacer, ir } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const [pase, setPase] = useState<Reporte | null>(null)
  const [accion, setAccion] = useState<IndicadorId | null>(null)
  const form: R.FormInforme = { para: f.para, per, sede, quita: f.quita, mensaje: f.mensaje, motivo: f.motivo, ...(f.reunion && f.para !== 'promotoria' ? { reunion: { fecha: f.fecha, hora: hora(f.hora), lugar: f.lugar } } : {}) }
  const x = useMemo(() => ({ dest: R.principal(d, per, sede, f.para), sin: R.sinAccion(d, per, sede, f.para), b: R.borrador(d, { ...form, mensaje: '' }) }), [d, per, sede, f.para, f.quita]) // eslint-disable-line react-hooks/exhaustive-deps
  const b = { ...x.b, mensaje: f.mensaje.trim() }
  const antes = R.versiones(d, f.para, per, sede)
  const { hasta } = R.rango(d, per)
  const curso = d.hoy <= hasta
  const nombre = R.nombrePublico(d, f.para)
  const proponer = () => {
    const [bien, mal] = [x.dest.find((y) => y.bien), x.dest.find((y) => !y.bien)]
    const limpio = (t: string) => t.replace(/ La meta (?:es|a esta fecha es)[a-z ]*[\d.]+%\.$/, '')
    set({ mensaje: `Terminó el ${R.nombreRango(d, per)}. ${bien ? `Un avance que compartimos: ${limpio(bien.texto).replace(/^[A-Z]/, (y) => y.toLowerCase())} ` : ''}${mal ? `Todavía tenemos un reto: ${limpio(mal.texto).replace(/^[A-Z]/, (y) => y.toLowerCase())} ` : ''}Gracias por acompañar a los estudiantes.` })
  }
  const enviar = () => {
    const r = hacer((y) => R.enviarInforme(y, form), f.para === 'promotoria' ? 'Informe entregado' : 'Informe enviado', (y) => `${y.codigo} · ${nombre}`)
    if (r) set({ mensaje: '', motivo: '', quita: [], reunion: false })
  }
  return (
    <>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Para quién es">{R.PUBLICOS(d).map((p) => (
        <button key={p.id} type="button" role="radio" aria-checked={f.para === p.id} onClick={() => set({ para: p.id, quita: [] })} className={`flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm outline-2 ${f.para === p.id ? 'outline outline-accent' : 'outline-transparent'}`}>
          <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${f.para === p.id ? 'border-accent bg-accent text-white' : 'border-lav-300'}`} aria-hidden="true">{f.para === p.id && <Check className="size-3" />}</span>
          <span className="min-w-0"><span className="block font-semibold">{p.t}</span><span className="block text-sm text-muted">{p.que}</span></span>
        </button>
      ))}</div>
      {b.preliminar && <p className="mt-3 rounded-[22px] bg-peach-100 p-3.5 text-sm text-peach-700">{curso ? `El periodo termina el ${fechaMedia(hasta)}. Por ahora solo puedes ver el borrador.` : f.para === 'familias' ? 'A las familias se les envía cuando todas las secciones cierren sus notas.' : 'Todavía hay secciones sin cerrar. El informe saldrá como preliminar.'}</p>}
      <Titulo>Lo principal</Titulo>
      <div className={`flex flex-col gap-3 ${caja}`}>
        {x.dest.map((y) => <Checkbox key={y.id} isSelected={!f.quita.includes(y.id)} onChange={(v) => set({ quita: v ? f.quita.filter((z) => z !== y.id) : [...f.quita, y.id] })} className="items-start"><Checkbox.Content className="items-start text-sm leading-snug"><Checkbox.Control className="mt-0.5"><Checkbox.Indicator /></Checkbox.Control><span><b>{y.bien ? 'Va bien. ' : 'Por mejorar. '}</b>{y.texto}</span></Checkbox.Content></Checkbox>)}
        {!x.dest.length && <p className="text-sm text-muted">Todavía no hay datos de este periodo.</p>}
        <p className="text-sm text-muted">Sale de los datos. Desmarca lo que no quieras destacar.</p>
      </div>
      {(x.sin.length > 0 || b.mejoras.length > 0) && <Titulo>Qué haremos</Titulo>}
      <div className="flex flex-col gap-2">
        {x.sin.map((y) => <div key={y.id} className="rounded-[22px] bg-coral-100 p-3.5 text-coral-700"><p className="text-sm"><b>{y.t}</b> está lejos de la meta y no tiene una acción.</p><Button size="sm" className="mt-2" onPress={() => setAccion(y.id)}><Plus className="size-4" /> Agregar acción</Button></div>)}
        {b.mejoras.map((y) => <div key={y.que} className={caja}><p className="font-semibold leading-snug">{y.que}</p><p className="mt-0.5 text-sm text-muted">{y.quien} · {y.estado === 'hecha' ? 'hecha' : `hasta el ${fechaMedia(y.hasta)}`}</p></div>)}
      </div>
      <Titulo>Mensaje de dirección</Titulo>
      <div className={`flex flex-col gap-4 ${caja}`}>
        <div><Campo id="inf-m" area label="Mensaje" valor={f.mensaje} onChange={(mensaje) => set({ mensaje })} ayuda={f.para === 'promotoria' ? undefined : 'No nombres a ningún alumno'} /><Button size="sm" variant="ghost" className="mt-1" onPress={proponer} isDisabled={!x.dest.length}><WandSparkles className="size-4" /> Proponer un texto</Button></div>
        {antes.length > 0 && <Campo id="inf-v" area label={`Qué cambia en la versión ${b.version}`} valor={f.motivo} onChange={(motivo) => set({ motivo })} placeholder="Se corrigió la nota de una sección" />}
        {f.para !== 'promotoria' && <Interruptor titulo="Presentarlo en una reunión" descripcion={f.para === 'familias' ? 'Las familias confirman si asistirán' : 'Se cita a los docentes'} isSelected={f.reunion} onChange={(reunion) => set({ reunion })} />}
        {f.reunion && f.para !== 'promotoria' && <><div className="grid grid-cols-2 gap-3"><Campo id="inf-f" label="Fecha" tipo="date" valor={f.fecha} onChange={(fecha) => set({ fecha })} min={sumarHabiles(d.hoy, 2)} /><Campo id="inf-h" label="Hora" tipo="time" valor={f.hora} onChange={(v) => set({ hora: v })} /></div><Campo id="inf-l" label="Lugar" valor={f.lugar} onChange={(lugar) => set({ lugar })} /></>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'informe', r: b })}><FileText className="size-4" /> Ver informe</Button><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setPase(b)}><MonitorPlay className="size-4" /> Presentar</Button></div>
      <Button fullWidth size="lg" className="mt-2" isDisabled={curso} onPress={enviar}><Send className="size-5" /> {f.para === 'promotoria' ? `Entregar a la ${nombre}` : `Enviar a ${nombre.toLowerCase().replace('conei', 'CONEI')}`}</Button>
      {d.reportes.length > 0 && <Titulo>Enviados</Titulo>}
      <div className="flex flex-col gap-2">{d.reportes.map((r) => {
        const c = d.comunicados.find((y) => y.informe === r.id)
        const e = c && r.para === 'familias' ? estadisticas(d, c) : null
        const dif = R.yaNoCoincide(d, r)
        return (
          <div key={r.id} className={caja}>
            <div className="flex items-start justify-between gap-2"><p className="font-semibold leading-snug">{mayus(R.nombreRango(d, r.per))} · {R.nombrePublico(d, r.para)}</p><Chip size="sm" variant="soft" color={r.reemplazado ? 'default' : r.preliminar ? 'warning' : 'success'} className="shrink-0">{r.reemplazado ? 'Reemplazado' : r.preliminar ? 'Preliminar' : 'Vigente'}</Chip></div>
            <p className="text-sm text-muted">{r.codigo}{r.version > 1 ? `, versión ${r.version}` : ''} · {fechaMedia(r.fecha)}{r.sede !== 'todas' ? ` · ${d.config.sedes.find((s) => s.id === r.sede)?.nombre}` : ''}</p>
            {e && <p className="mt-1 text-sm">Lo leyeron {e.leidos} de {miles(e.n)} familias.</p>}
            {dif.length > 0 && <p className="mt-2 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Cambió desde que se envió.</b> {dif.map((y) => `${R.indicador(y.id).t}: de ${R.conPct(y.de)} a ${R.conPct(y.a)}`).join('. ')}. Envía otra versión si hace falta.</p>}
            <div className="mt-2 flex gap-2"><Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'informe', r })}><FileText className="size-4" /> Ver</Button><Button size="sm" variant="secondary" onPress={() => setPase(r)}><MonitorPlay className="size-4" /> Presentar</Button>{c && <Button size="sm" variant="ghost" onPress={() => ir('comunicados', c.id)}>Comunicado</Button>}</div>
          </div>
        )
      })}</div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
      {pase && <Presentacion r={pase} cerrar={() => setPase(null)} />}
      <NuevaAccion key={accion} id={accion ?? 'visitas'} abierta={!!accion} cerrar={() => setAccion(null)} />
    </>
  )
}
const hora = (h: string) => { const [a, b] = h.split(':').map(Number); return Number.isFinite(a) ? `${a % 12 || 12}:${String(b).padStart(2, '0')} ${a < 12 ? 'a. m.' : 'p. m.'}` : '' }

/** Una cifra del informe. Lo que toca a muy pocos alumnos no se detalla. */
export const cifraTexto = (c: Reporte['cifras'][number]) => (c.num < 0 ? 'Menos de 5' : R.conPct(c.v))
const contraTexto = (c: Reporte['cifras'][number]) => (c.antes === undefined || c.num < 0 ? '' : `${R.conPct(c.antes)} en ${c.contra!.length > 4 ? `el ${c.contra}` : c.contra}`)

// ---------- Presentación ----------
/** Una idea por lámina, para proyectar en la reunión. Avanza con los botones, las flechas o deslizando. */
function Presentacion({ r, cerrar }: { r: Reporte; cerrar: () => void }) {
  const { d, nombreColegio } = useApp()
  const [n, setN] = useState(0)
  const marco = useRef<HTMLDivElement>(null)
  const toque = useRef<number | null>(null)
  const partes = R.COMPROMISOS.map((c) => ({ c, l: r.cifras.filter((x) => R.indicador(x.id).c === c.id) })).filter((x) => x.l.length)
  const laminas: { t: string; n: ReactNode }[] = [
    { t: 'Portada', n: <div><p className="text-lg font-semibold text-white/80">{nombreColegio}</p><h2 className="mt-3 text-4xl font-extrabold leading-tight sm:text-6xl">Informe del {R.nombreRango(d, r.per)}{R.esAnio(d, r.per) ? '' : ` ${d.anio}`}</h2><p className="mt-4 text-white/80">{r.sede === 'todas' ? 'Todo el colegio' : d.config.sedes.find((s) => s.id === r.sede)?.nombre} · Datos al {fechaDoc(r.corte)}{r.preliminar ? ' · Preliminar' : ''}</p></div> },
    { t: 'Lo principal', n: <><h2 className="text-3xl font-extrabold sm:text-5xl">Lo principal</h2><ul className="mt-6 flex flex-col gap-4">{r.principal.map((x) => <li key={x.texto} className="flex items-start gap-3 text-lg leading-snug sm:text-2xl"><span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${x.bien ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'}`} role="img" aria-label={x.bien ? 'Va bien' : 'Por mejorar'}>{x.bien ? <Check className="size-4" /> : <Target className="size-4" />}</span>{x.texto}</li>)}</ul></> },
    ...partes.map(({ c, l }) => ({ t: c.t, n: <><h2 className="text-3xl font-extrabold sm:text-5xl">{c.t}</h2><div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">{l.map((x) => <div key={x.id}><p className="text-base font-semibold sm:text-xl">{R.indicador(x.id).t}</p><p className="text-4xl font-extrabold tracking-tight sm:text-6xl">{cifraTexto(x)}</p>{x.num >= 0 && <p className="mt-1 text-sm text-muted sm:text-lg"><b className="text-ink">{R.ESTADO_META[x.estado]}</b> de {R.conPct(x.meta)}{contraTexto(x) && ` · ${contraTexto(x)}`}</p>}</div>)}</div></> })),
    ...(r.mejoras.length ? [{ t: 'Qué haremos', n: <><h2 className="text-3xl font-extrabold sm:text-5xl">Qué haremos</h2><ul className="mt-6 flex flex-col gap-4">{r.mejoras.slice(0, 5).map((x) => <li key={x.que} className="text-lg leading-snug sm:text-2xl"><b>{x.que}</b><span className="block text-base text-muted sm:text-xl">{x.quien} · {x.estado === 'hecha' ? 'Hecho' : `hasta el ${fechaMedia(x.hasta)}`}</span></li>)}</ul></> }] : []),
    ...(r.mensaje ? [{ t: 'Mensaje', n: <p className="whitespace-pre-line text-xl font-semibold leading-relaxed sm:text-3xl">{r.mensaje}</p> }] : []),
  ]
  const mover = (k: number) => setN((x) => Math.min(laminas.length - 1, Math.max(0, x + k)))
  useEffect(() => {
    marco.current?.focus()
    const t = (e: KeyboardEvent) => { if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); mover(1) } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); mover(-1) } else if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', t)
    return () => window.removeEventListener('keydown', t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Fuera del marco del celular: en una computadora o un proyector ocupa toda la pantalla
  return createPortal(
    <div ref={marco} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Presentación: ${laminas[n].t}`} className={`fixed inset-0 z-50 flex flex-col outline-none ${n ? 'bg-white' : 'bg-lav-700 text-white'}`} onPointerDown={(e) => { toque.current = e.clientX }} onPointerUp={(e) => { const x = toque.current === null ? 0 : e.clientX - toque.current; toque.current = null; if (Math.abs(x) > 60) mover(x < 0 ? 1 : -1) }}>
      <div className="flex items-center justify-between px-5 pt-5"><p className={`text-sm font-semibold ${n ? 'text-muted' : 'text-white/80'}`}>{n + 1} de {laminas.length} · Prueba con datos inventados</p><Button isIconOnly variant="ghost" aria-label="Cerrar presentación" onPress={cerrar} className={n ? '' : 'text-white'}><X className="size-5" /></Button></div>
      <div className="mx-auto flex w-full max-w-5xl flex-1 select-none flex-col justify-center overflow-y-auto px-6 py-6" aria-live="polite">{laminas[n].n}</div>
      <div className="flex items-center justify-between px-5 pb-6"><Button isIconOnly size="lg" variant="secondary" aria-label="Lámina anterior" isDisabled={!n} onPress={() => mover(-1)}><ChevronLeft className="size-6" /></Button><Button isIconOnly size="lg" aria-label="Lámina siguiente" isDisabled={n === laminas.length - 1} onPress={() => mover(1)} className={n ? '' : 'bg-white text-lav-700'}><ChevronRight className="size-6" /></Button></div>
    </div>,
    document.body,
  )
}

// ---------- Metas ----------
function Metas() {
  const { d, hacer } = useApp()
  const [id, setId] = useState<IndicadorId | null>(null)
  const [f, setF] = useState({ v: '', base: '', motivo: '' })
  const abrir = (x: IndicadorId) => { setId(x); setF({ v: String(R.metaDe(d, x)), base: String(R.baseDe(d, x)), motivo: '' }) }
  const h = id ? d.metas[id]?.cambios ?? [] : []
  return (
    <>
      <p className="text-[15px] text-muted">Se acuerdan al empezar el año, en el Plan Anual de Trabajo. Valen para todas las sedes.</p>
      {R.COMPROMISOS.map((c) => {
        const l = R.indicadoresDe(d).filter((x) => x.c === c.id)
        return (
          <section key={c.id} aria-label={c.t}>
            <Titulo>{c.t}</Titulo>
            <p className="-mt-1 mb-2 text-sm text-muted">{c.oficial}</p>
            <div className="flex flex-col gap-2">{l.map((x) => <Fila key={x.id} titulo={x.t} detalle={`${x.sube ? 'Al menos' : 'Como máximo'}${x.ritmo ? ', al terminar el año' : ''}${d.anio === 2027 ? ` · en 2026: ${R.conPct(R.baseDe(d, x.id))}` : ''}`} derecha={<span className="text-lg font-extrabold">{R.conPct(R.metaDe(d, x.id))}</span>} onPress={() => abrir(x.id)} etiqueta={`Cambiar la meta: ${x.t}`} />)}</div>
          </section>
        )
      })}
      <Hoja abierta={!!id} cerrar={() => setId(null)} titulo={id ? R.indicador(id).t : ''} detalle={id ? R.indicador(id).calculo : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => R.ponerMeta(x, id!, { v: f.v, motivo: f.motivo, ...(d.anio === 2027 ? { base: f.base } : {}) }), 'Meta guardada')) setId(null) }}>Guardar</Button>}>
        <div className="grid grid-cols-2 gap-3"><Campo id="mt-v" label={`Meta ${d.anio} (%)`} modo="decimal" valor={f.v} onChange={(v) => setF({ ...f, v })} />{d.anio === 2027 && <Campo id="mt-b" label="Resultado 2026 (%)" modo="decimal" valor={f.base} onChange={(base) => setF({ ...f, base })} />}</div>
        <Campo id="mt-m" area label="Por qué cambia" valor={f.motivo} onChange={(motivo) => setF({ ...f, motivo })} placeholder="Lo acordó el equipo directivo" />
        {h.length > 0 && <div className="rounded-2xl bg-lav-50 p-3.5 text-sm"><p className="font-semibold">Cambios</p>{h.map((x, i) => <p key={i} className="mt-1">{mayus(fechaMedia(x.fecha))}: era {R.conPct(x.de)}. {x.motivo}</p>)}</div>}
      </Hoja>
    </>
  )
}

// ---------- Censo ----------
function Censo() {
  const { d, yo, hacer } = useApp()
  const niveles = NIVELES.filter((n) => d.config.niveles[n])
  const [parte, setParte] = useState<R.ParteCenso>(d.hoy >= R.ABRE_CENSO(d).resultado ? 'resultado' : 'matricula')
  const [nivel, setNivel] = useState<Nivel>(niveles.includes('primaria') ? 'primaria' : niveles[0])
  const [sede, setSede] = useState(d.config.sedes[0].id)
  const abre = R.ABRE_CENSO(d)[parte]
  const enviado = d.censos[parte]
  const c = useMemo(() => (parte === 'matricula' ? R.cedula(d, nivel, sede) : null), [d, nivel, sede, parte])
  const r = useMemo(() => (parte === 'resultado' && d.hoy >= R.ABRE_CENSO(d).resultado ? R.resultadoEjercicio(d, nivel, sede) : null), [d, nivel, sede, parte])
  const ret = parte === 'resultado' ? R.retirados(d) : []
  const tot = (k: 'h' | 'm' | 'secciones' | 'neeH' | 'neeM') => c!.filas.reduce((n, x) => n + x[k], 0)
  const copiar = async () => {
    const filas = c ? [['Grado', 'Hombres', 'Mujeres', 'Total', 'Secciones', 'Con discapacidad H', 'Con discapacidad M'], ...c.filas.map((x) => [GRADO[x.g].nombre, x.h, x.m, x.h + x.m, x.secciones, x.neeH, x.neeM])]
      : [['Situación', ...r!.grados.flatMap((g) => [`${g.nombre} H`, `${g.nombre} M`])], ...r!.filas.map((x) => [x.t, ...x.celdas.flatMap((y) => [y.h, y.m])])]
    try { await navigator.clipboard.writeText(filas.map((x) => x.join('\t')).join('\n')); toast.success('Tabla copiada', { description: 'Pégala en Excel.' }) } catch { toast.warning('El navegador no permitió copiar') }
  }
  const th = 'py-1.5 pl-2 text-right font-semibold'
  const td = 'py-1.5 pl-2 text-right'
  return (
    <>
      <p className="text-[15px] text-muted">Cada nivel de cada local llena su cédula en ESCALE. Aquí salen los datos que ya tiene el sistema.</p>
      <div className="mt-3"><Pastillas etiqueta="Parte del censo" valor={parte} onChange={setParte} opciones={[{ id: 'matricula', t: 'Matrícula y personal' }, { id: 'resultado', t: 'Fin de año' }]} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Elegir compacto label="Nivel" className="w-full" valor={nivel} onChange={(v) => setNivel(v as Nivel)} opciones={niveles.map((n) => ({ id: n, t: NIVEL_NOMBRE[n] }))} />{d.config.sedes.length > 1 && <Elegir compacto label="Local" className="w-full" valor={sede} onChange={setSede} opciones={d.config.sedes.map((s) => ({ id: s.id, t: s.nombre }))} />}</div>
      {c && (
        <>
          <div className={`mt-3 ${caja}`}>
            <p className="font-bold">Matrícula por grado y sexo</p>
            <table className="mt-2 w-full text-sm tabular"><thead><tr className="text-muted"><th className="py-1.5 text-left font-semibold">Grado</th><th className={th}>H</th><th className={th}>M</th><th className={th}>Total</th><th className={th}>Secciones</th></tr></thead>
              <tbody>{c.filas.map((x) => <tr key={x.g} className="border-t border-separator"><td className="py-1.5">{GRADO[x.g].corto}</td><td className={td}>{x.h}</td><td className={td}>{x.m}</td><td className={`${td} font-bold`}>{x.h + x.m}</td><td className={td}>{x.secciones}</td></tr>)}<tr className="border-t-2 border-ink font-bold"><td className="py-1.5">Total</td><td className={td}>{tot('h')}</td><td className={td}>{tot('m')}</td><td className={td}>{tot('h') + tot('m')}</td><td className={td}>{tot('secciones')}</td></tr></tbody></table>
            <p className="mt-2 text-sm">Con discapacidad: {tot('neeH') + tot('neeM') ? `${tot('neeH')} hombres y ${tot('neeM')} mujeres. El tipo se completa a mano.` : 'ninguno registrado.'}</p>
          </div>
          <div className="mt-3"><Datos2 filas={[
            ['Docentes que dictan en el nivel', c.docentes], ['De ellos, por horas', c.porHoras], ['Con licencia hoy, no se cuentan', c.licencia || ''], ['Auxiliares del local', c.auxiliares], ['Administrativos del local', c.administrativos],
            ['Pensión, escala única', c.pension ? `S/ ${miles(c.pension)}` : ''], ['Empezaron las clases', fechaDoc(c.empieza)], ['Terminan las clases', fechaDoc(c.termina)], ['Días de clase del año', lectivosEntre(c.empieza, c.termina).length],
          ]} /></div>
          <div className={`mt-3 ${caja}`}>
            <p className="font-bold">Equipos del local</p>
            <table className="mt-2 w-full text-sm tabular"><thead><tr className="text-muted"><th className="py-1.5 text-left font-semibold">Equipo</th><th className={th}>Hay</th><th className={th}>Funcionan</th></tr></thead><tbody>{c.equipos.map((x) => <tr key={x.t} className="border-t border-separator"><td className="py-1.5">{x.t}</td><td className={td}>{x.hay}</td><td className={td}>{x.sirven}</td></tr>)}</tbody></table>
            <p className="mt-2 text-sm">Biblioteca: {miles(c.libros)} libros.</p>
          </div>
          {c.materiales.length > 0 && <div className={`mt-3 overflow-x-auto ${caja}`}>
            <p className="font-bold">Textos y cuadernillos del Minedu</p>
            <table className="mt-2 w-full text-sm tabular"><thead><tr className="text-muted"><th className="py-1.5 text-left font-semibold">Material</th><th className={th}>Recibido</th><th className={th}>Sobra</th><th className={th}>Falta</th></tr></thead><tbody>{c.materiales.map((x) => <tr key={x.t} className="border-t border-separator"><td className="py-1.5">{x.t}</td><td className={td}>{x.recibido}</td><td className={td}>{x.sobra}</td><td className={td}>{x.falta}</td></tr>)}</tbody></table>
          </div>}
          <p className="mt-3 text-sm text-muted">Se completa a mano: código modular, tipo de discapacidad, servicios del local y capacitación de cada docente.</p>
        </>
      )}
      {parte === 'resultado' && !r && <div className="mt-3"><Vacio>Estará listo al terminar las clases, desde el {fechaDoc(abre)}: promovidos, trasladados y retirados por grado y sexo.</Vacio></div>}
      {r && (
        <div className={`mt-3 ${caja}`}>
          <p className="font-bold">Situación al terminar {d.anio}</p>
          <div className="mt-2 overflow-x-auto"><table className="w-full text-sm tabular"><thead><tr className="text-muted"><th className="sticky left-0 bg-white py-1.5 pr-2 text-left font-semibold">Estudiantes</th>{r.grados.map((g) => <th key={g.id} colSpan={2} className="px-2 text-center font-semibold">{g.corto}</th>)}</tr><tr className="text-xs text-muted"><th className="sticky left-0 bg-white" />{r.grados.map((g) => [<th key={g.id + 'h'} className="px-1.5 text-right font-normal">H</th>, <th key={g.id + 'm'} className="px-1.5 text-right font-normal">M</th>])}</tr></thead>
            <tbody>{r.filas.map((x) => <tr key={x.t} className="border-t border-separator"><td className="sticky left-0 min-w-32 bg-white py-1.5 pr-2">{x.t}</td>{x.celdas.map((y, i) => [<td key={`${i}h`} className="px-1.5 text-right">{y.h}</td>, <td key={`${i}m`} className="px-1.5 text-right">{y.m}</td>])}</tr>)}</tbody></table></div>
        </div>
      )}
      {ret.length > 0 && <><Titulo>Por qué se retiraron</Titulo><div className="flex flex-col gap-2">{ret.map((a) => <div key={a.id} className={caja}><p className="mb-2 font-semibold">{nombreCorto(a)}<span className="block text-sm font-normal text-muted">{seccionPor(d, a.seccion)!.nombre}{a.baja ? ` · ${fechaMedia(a.baja)}` : ''}</span></p><Elegir label="Motivo" valor={d.motivosRetiro[a.id] ?? ''} onChange={(v) => hacer((x) => R.ponerMotivo(x, a.id, v), 'Motivo guardado')} opciones={R.MOTIVOS_RETIRO.map((m) => ({ id: m, t: m }))} /></div>)}</div></>}
      <div className="mt-4 flex flex-col gap-2">
        {(c || r) && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={copiar}><Copy className="size-4" /> Copiar para Excel</Button>}
        {enviado ? <p className="rounded-[22px] bg-mint-100 p-3.5 text-sm text-mint-700"><b>Enviado el {fechaMedia(enviado.fecha)}</b> por {enviado.por}.</p>
          : d.hoy < abre ? <p className="rounded-[22px] bg-lav-100 p-3.5 text-sm">{parte === 'matricula' ? `Se envía desde el ${fechaDoc(abre)}, si se repite la fecha de 2026. La UGEL avisa el plazo de cada año.` : 'Se envía entre diciembre y enero.'}</p>
            : <Button fullWidth size="lg" onPress={() => hacer((x) => R.enviarCenso(x, parte, nombreCorto(yo)), 'Censo marcado como enviado', 'En la prueba no se conecta con ESCALE')}><ClipboardCheck className="size-5" /> Marcar como enviado</Button>}
      </div>
    </>
  )
}

// ---------- Quien recibe el informe ----------
export function Informes() {
  const { d, dni, rol, param, ver, ir } = useApp()
  const l = R.informesPara(d, dni, rol)
  const mias = R.mejorasDe(d).filter((m) => m.quien === dni)
  const [doc, setDoc] = useState<Doc | null>(null)
  const r = l.find((x) => x.id === param)
  if (!r) return (
    <Pantalla encabezado={<Encabezado titulo="Informes del colegio" />}>
      {mias.length > 0 && <><Titulo>Acciones a tu cargo</Titulo><div className="flex flex-col gap-2">{mias.map((m) => <Accion key={m.id} m={m} />)}</div><Titulo>Informes</Titulo></>}
      <div className="flex flex-col gap-2">{l.map((x) => <Fila key={x.id} icono={<FileText className="size-5" />} titulo={`Informe del ${R.nombreRango(d, x.per)}`} detalle={`${mayus(fechaMedia(x.fecha))}${x.version > 1 ? ` · versión ${x.version}` : ''}${x.reemplazado ? ' · reemplazado' : ''}`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => ver({ param: x.id })} />)}{!l.length && <Vacio>Dirección todavía no comparte ningún informe este año.</Vacio>}</div>
    </Pantalla>
  )
  const nueva = r.reemplazado && l.find((x) => x.per === r.per && x.sede === r.sede && !x.reemplazado)
  return (
    <Pantalla encabezado={<Encabezado titulo="Informe del colegio" atras={() => (rol === 'direccion' ? ir('reportes', 'informe') : ver({ param: '' }))} />}>
      {nueva && <button type="button" onClick={() => ver({ param: nueva.id })} className="mb-3 w-full rounded-[22px] bg-peach-100 p-3.5 text-left text-sm text-peach-700"><b>Hay una versión nueva.</b> {nueva.motivo}</button>}
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{r.sede === 'todas' ? 'Todo el colegio' : d.config.sedes.find((s) => s.id === r.sede)?.nombre}</p><p className="mt-1 text-[26px] font-extrabold leading-tight">{mayus(R.nombreRango(d, r.per))}{R.esAnio(d, r.per) ? '' : ` ${d.anio}`}</p><p className="mt-1 text-sm text-muted">Datos al {fechaDoc(r.corte)}{r.preliminar ? '. Preliminar: las notas todavía pueden cambiar' : ''}</p></div>
      <div className={`mt-3 ${caja}`}><p className="whitespace-pre-line text-[15px] leading-relaxed">{r.mensaje}</p><p className="mt-2 text-sm text-muted">Patricia Salazar, dirección</p></div>
      <Titulo>Lo principal</Titulo>
      <ul className={`flex flex-col gap-3 ${caja}`}>{r.principal.map((x) => <li key={x.texto} className="flex items-start gap-3 text-[15px] leading-snug"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${x.bien ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'}`} role="img" aria-label={x.bien ? 'Va bien' : 'Por mejorar'}>{x.bien ? <Check className="size-4" /> : <Target className="size-4" />}</span><span className="pt-0.5">{x.texto}</span></li>)}</ul>
      {R.COMPROMISOS.map((c) => { const cs = r.cifras.filter((x) => R.indicador(x.id).c === c.id); return cs.length > 0 && <section key={c.id} aria-label={c.t}><Titulo>{c.t}</Titulo><div className={`flex flex-col gap-3 ${caja}`}>{cs.map((x) => <div key={x.id} className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="font-semibold leading-snug">{R.indicador(x.id).t}</p><p className="text-sm text-muted">{x.num < 0 ? 'No se detalla para cuidar a los estudiantes' : `${R.ESTADO_META[x.estado]} de ${R.conPct(x.meta)}${contraTexto(x) ? `. Fue ${contraTexto(x)}` : ''}`}</p></div><b className="shrink-0 text-lg">{cifraTexto(x)}</b></div>)}</div></section> })}
      {r.mejoras.length > 0 && <><Titulo>Qué haremos</Titulo><div className="flex flex-col gap-2">{r.mejoras.map((x) => <div key={x.que} className={caja}><p className="font-semibold leading-snug">{x.que}</p><p className="mt-0.5 text-sm text-muted">{x.quien} · {x.estado === 'hecha' ? 'hecho' : `hasta el ${fechaMedia(x.hasta)}`}</p></div>)}</div></>}
      <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'informe', r })}><FileText className="size-4" /> Ver para imprimir</Button>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

/** En el inicio: el informe que toca enviar o la acción que tiene cada quien. */
export function AvisoReportes() {
  const { d, dni, rol, ir } = useApp()
  const per = rol === 'direccion' ? R.porInformar(d) : null
  const m = R.misMejoras(d, dni)[0]
  return (
    <>
      {per !== null && <Fila icono={<FileText className="size-5" />} titulo={`Informe del ${R.nombreRango(d, per)} por enviar`} detalle="Las notas ya están cerradas" derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => ir('reportes', 'informe')} />}
      {m && <Fila icono={<Target className="size-5" />} color={m.hasta < d.hoy ? 'bg-coral-100 text-coral-700' : undefined} titulo="Acción a tu cargo" detalle={`${m.que}. Hasta el ${fechaMedia(m.hasta)}`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => ir(rol === 'direccion' ? 'reportes' : 'informes')} />}
    </>
  )
}
