// Acompañamiento docente: dirección planifica, observa, valora y conversa; el docente mira su clase, cumple compromisos y aprende de sus colegas.
import { useState, type ReactNode } from 'react'
import { Button, Chip } from '@heroui/react'
import { BookOpenCheck, CalendarPlus, ChevronDown, ChevronRight, ClipboardPen, Eye, FileText, Handshake, Lightbulb, MessagesSquare, Minus, Plus, Send, TriangleAlert, Users, WandSparkles, X } from 'lucide-react'
import { useApp } from '../store'
import * as C from '../dominio/acompana'
import { esLectivo, fechaCorta, fechaLarga, fechaMedia, lectivosEntre, mayus, minutos, sinTildes, sumarDias, sumarHabiles } from '../dominio/base'
import { empleado } from '../dominio/catalogo'
import { lista, nombreCorto, nombreLista, plantel, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { NivelRubrica, Observacion, RubricaId } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
const ESTADO: Record<Observacion['estado'], { t: string; c: 'warning' | 'danger' | 'accent' | 'success' | 'default' }> = { programada: { t: 'Programada', c: 'accent' }, 'en curso': { t: 'En curso', c: 'warning' }, observada: { t: 'Por valorar', c: 'warning' }, valorada: { t: 'Por conversar', c: 'warning' }, conversada: { t: 'Por firmar', c: 'warning' }, cerrada: { t: 'Cerrada', c: 'success' }, suspendida: { t: 'Suspendida', c: 'default' } }
const useDonde = () => { const { d } = useApp(); return (o: Observacion) => `${seccionPor(d, o.seccion)?.nombre} · ${o.area}` }
/** Cuatro pasos, del I al IV. */
const Nivel = ({ n, sub }: { n?: NivelRubrica; sub?: string }) => <span className="flex shrink-0 items-center gap-2"><span className="flex gap-1" aria-hidden="true">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-2.5 w-4 rounded-full ${n && i <= n ? (n >= 3 ? 'bg-accent' : 'bg-peach-400') : 'bg-lav-100'}`} />)}</span><b className="w-6 text-right text-sm tabular">{n ? C.NIVEL[n].r : '—'}</b>{sub && <span className="sr-only">{sub}</span>}</span>

export function Acompanamiento() {
  const { d, param, rol, dni } = useApp()
  const o = param ? C.visitaPor(d, param) : undefined
  const mia = o && (rol === 'direccion' || o.docente === dni || o.observa === dni)
  if (o && mia) return <Detalle key={o.id} o={o} />
  return rol === 'direccion' ? <Direccion /> : <Docente />
}

// ---------- Dirección ----------
type Vista = 'hacer' | 'plan' | 'docentes' | 'mirada'
function Direccion() {
  const { d, param, multiSede } = useApp()
  const [vista, setVista] = useState<Vista>((['plan', 'docentes', 'mirada'].includes(param) ? param : 'hacer') as Vista)
  const n = C.tareas(d).length + C.porVerificar(d).length
  return (
    <Pantalla encabezado={<Encabezado titulo="Acompañamiento" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hacer', t: n ? `Por hacer (${n})` : 'Por hacer' }, { id: 'plan', t: 'Plan' }, { id: 'docentes', t: 'Docentes' }, { id: 'mirada', t: 'Mirada' }]} />
      <div className="mt-3">{vista === 'hacer' ? <PorHacer plan={() => setVista('plan')} /> : vista === 'plan' ? <Plan /> : vista === 'docentes' ? <Docentes /> : <Mirada />}</div>
    </Pantalla>
  )
}
const ICONO = { reprogramar: CalendarPlus, observar: Eye, valorar: ClipboardPen, conversar: MessagesSquare, simon: Send }
function PorHacer({ plan }: { plan: () => void }) {
  const { d, ir, hacer } = useApp()
  const donde = useDonde()
  const l = C.tareas(d).sort((a, b) => Number(b.urge) - Number(a.urge))
  const ver = C.porVerificar(d)
  const prox = C.programadas(d)
  const col = d.colegiados.filter((c) => !c.acuerdos)
  return (
    <>
      {!l.length && !ver.length && <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-[24px] font-extrabold leading-tight">Nada pendiente</p><p className="mt-1 text-sm text-muted">{C.porVisitar(d, d.config.sedes[0].id).length} docentes de la {d.config.sedes[0].nombre} esperan su {C.momentoDe(d.hoy).t.toLowerCase()}.</p><Button fullWidth size="lg" className="mt-4" onPress={plan}><CalendarPlus className="size-5" /> Programar visitas</Button></div>}
      <div className="flex flex-col gap-2">{l.map(({ o, que, t, urge }) => { const I = ICONO[que]; return <Fila key={o.id + que} icono={<I className="size-5" />} color={urge ? 'bg-coral-100 text-coral-700' : 'bg-peach-100 text-peach-700'} titulo={`${{ reprogramar: 'Reprogramar', observar: 'Observar', valorar: 'Valorar', conversar: 'Conversar con', simon: 'Registrar' }[que]} ${que === 'observar' || que === 'valorar' ? 'a ' : ''}${quien(o.docente)}`} detalle={<>{donde(o)}<span className="block font-semibold">{t}</span></>} derecha={que === 'simon' ? <Button size="sm" onPress={() => hacer((x) => C.registrarSimon(x, o.id), 'Registrada en SIMON')}>Listo</Button> : <ChevronRight className="size-5 text-muted" />} onPress={que === 'simon' ? undefined : () => ir('acompanamiento', o.id)} /> })}</div>
      {ver.length > 0 && <><Titulo>Compromisos por verificar</Titulo><div className="flex flex-col gap-2">{ver.map(({ o, c }) => <Fila key={c.id} icono={<Handshake className="size-5" />} color="bg-mint-100 text-mint-700" titulo={quien(o.docente)} detalle={c.texto} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('acompanamiento', o.id)} />)}</div></>}
      {prox.length > 0 && <><Titulo>Próximas visitas</Titulo><div className="flex flex-col gap-2">{prox.map((o) => <Fila key={o.id} icono={<span className="text-center text-xs leading-tight">{fechaCorta(o.fecha)}</span>} titulo={quien(o.docente)} detalle={`${mayus(fechaMedia(o.fecha))}, ${o.inicio} · ${donde(o)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('acompanamiento', o.id)} />)}</div></>}
      {col.length > 0 && <><Titulo>Trabajo colegiado</Titulo><div className="flex flex-col gap-2">{col.map((c) => <Colegiado key={c.id} id={c.id} />)}</div></>}
    </>
  )
}
function Colegiado({ id }: { id: string }) {
  const { d, hacer } = useApp()
  const c = d.colegiados.find((x) => x.id === id)!
  const [abre, setAbre] = useState(false)
  const [txt, setTxt] = useState('')
  return (
    <div className={caja}>
      <p className="font-semibold">{C.rubrica(c.tema).corto}</p><p className="text-sm text-muted">{mayus(fechaMedia(c.fecha))}, {c.hora} · {c.asisten.length} docentes</p><p className="mt-1 text-sm">{c.que}</p>
      {c.acuerdos ? <p className="mt-2 rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><b>Acuerdo:</b> {c.acuerdos}. Asistieron {c.vinieron?.length}.</p> : c.fecha <= d.hoy && <Button size="sm" className="mt-3" onPress={() => setAbre(true)}>Registrar acuerdos</Button>}
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="Acuerdos de la reunión" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.cerrarColegiado(x, id, txt), 'Reunión registrada')) setAbre(false) }}>Guardar</Button>}><Campo id="cl-a" label="Qué harán todos desde mañana" area valor={txt} onChange={setTxt} /></Hoja>
    </div>
  )
}

function Plan() {
  const { d, sede: elegida, hacer } = useApp()
  const s = d.config.sedes.find((x) => x.id === elegida) ?? d.config.sedes[0]
  const m = C.mirada(d, s.id)
  const mo = C.momentoDe(d.hoy)
  const faltan = C.porVisitar(d, s.id)
  const [dni, setDni] = useState('')
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mo.t} · hasta el {fechaMedia(`${d.anio}-${mo.hasta}`)}</p>
        <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{m.visitados} de {m.docentes}</p>
        <p className="mt-1.5 text-sm text-muted">docentes con visita en la {s.nombre}</p>
        <span className="mt-3 block h-3 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-accent" style={{ width: `${(m.visitados / Math.max(1, m.docentes)) * 100}%` }} /></span>
        {faltan.length > 0 && <Button fullWidth size="lg" className="mt-4" onPress={() => hacer((x) => C.proponerSemana(x, s.id), (n) => (n ? `${n} visitas programadas` : 'No hay horas libres esta semana'), 'Cada docente recibió el aviso con dos días hábiles.')}><WandSparkles className="size-5" /> Proponer la semana</Button>}
      </div>
      <Titulo>Por visitar ({faltan.length})</Titulo>
      <div className="flex flex-col gap-2">{!faltan.length && <Vacio dibujo>Todos tienen su visita.</Vacio>}{faltan.slice(0, 30).map((e) => { const foco = C.focoDe(d, e.dni); return <Fila key={e.dni} icono={<Users className="size-5" />} titulo={nombreLista(e)} detalle={<>{e.cargo}{foco && <span className="block">Mirar: {C.rubrica(foco).corto.toLowerCase()}</span>}</>} derecha={<CalendarPlus className="size-5 text-lav-600" />} onPress={() => setDni(e.dni)} /> })}{faltan.length > 30 && <p className="text-center text-sm text-muted">y {faltan.length - 30} más</p>}</div>
      <p className="mt-3 text-xs text-muted">Hasta {C.REGLA.porDia} visitas por día. Se avisa con {C.REGLA.aviso} días hábiles.</p>
      {dni && <Programar dni={dni} cerrar={() => setDni('')} />}
    </>
  )
}
/** Elige fecha y clase, o cambia las de una visita ya programada. */
function Programar({ dni, o, cerrar }: { dni: string; o?: Observacion; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const min = C.minimaFecha(d)
  const dias = lectivosEntre(min, sumarDias(min, 21)).filter((f) => C.clasesPara(d, dni, f).length).slice(0, 10)
  const [fecha, setFecha] = useState(dias[0] ?? min)
  const op = C.clasesPara(d, dni, fecha)
  const [cual, setCual] = useState('')
  const x = op.find((y) => `${y.c.seccion}|${y.c.hora}` === cual) ?? op[0]
  const guardar = () => { if (!x) return; const f = { fecha, seccion: x.c.seccion, hora: x.c.hora }; if (hacer((y) => (o ? C.reprogramar(y, o.id, f) : C.programar(y, { docente: dni, ...f })), o ? 'Visita reprogramada' : 'Visita programada', `${empleado(dni)!.nombres} recibió el aviso.`)) cerrar() }
  return (
    <Hoja abierta cerrar={cerrar} titulo={o ? 'Reprogramar la visita' : 'Programar visita'} detalle={quien(dni)} pie={<Button fullWidth size="lg" isDisabled={!x} onPress={guardar}>{o ? 'Cambiar' : 'Programar y avisar'}</Button>}>
      {!dias.length ? <Vacio>No tiene clases de 45 a 90 minutos en estos días.</Vacio> : <>
        <Elegir label="Día" valor={fecha} onChange={(v) => { setFecha(v); setCual('') }} opciones={dias.map((f) => ({ id: f, t: mayus(fechaLarga(f)) }))} />
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Clase">{op.map((y) => { const si = y === x; return <button key={`${y.c.seccion}|${y.c.hora}`} type="button" role="radio" aria-checked={si} onClick={() => setCual(`${y.c.seccion}|${y.c.hora}`)} className={`rounded-2xl px-4 py-3 text-left text-sm ${si ? 'bg-accent text-white' : 'bg-lav-50'}`}><b className="block">{y.nombre} · {y.c.area}</b>{y.c.inicio} a {y.c.fin}, {minutos(y.c.fin) - minutos(y.c.inicio)} minutos</button> })}</div></>}
      {C.focoDe(d, dni) && <p className="text-sm text-muted">Conviene mirar: {C.rubrica(C.focoDe(d, dni)!).corto.toLowerCase()}, lo que acordaron mejorar.</p>}
    </Hoja>
  )
}
function Docentes() {
  const { d, sede } = useApp()
  const [q, setQ] = useState('')
  const [dni, setDni] = useState('')
  const l = d.config.sedes.filter((s) => sede === 'todas' || s.id === sede).flatMap((s) => plantel(d, s.id)).filter((e) => seccionesDocente(d, e.dni).length && (!q.trim() || sinTildes(`${e.nombres} ${e.apellidos} ${e.cargo}`).includes(sinTildes(q)))).sort((a, b) => a.apellidos.localeCompare(b.apellidos, 'es'))
  return (
    <>
      <Campo id="ac-q" label="Buscar" valor={q} onChange={setQ} placeholder="Nombre o cargo" />
      <div className="mt-3 flex flex-col gap-2">{l.slice(0, 40).map((e) => { const h = C.historial(d, e.dni); return <Fila key={e.dni} icono={<Users className="size-5" />} color={h.length ? undefined : 'bg-lav-50 text-muted'} titulo={nombreLista(e)} detalle={<>{e.cargo}<span className="block">{h.length ? `${h.length} ${h.length === 1 ? 'visita' : 'visitas'} · última el ${fechaMedia(h[0].fecha)}` : 'Sin visitas'}</span></>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setDni(e.dni)} /> })}{l.length > 40 && <p className="text-center text-sm text-muted">Hay {l.length - 40} más: búscalos por nombre.</p>}</div>
      {dni && <Hoja abierta cerrar={() => setDni('')} titulo={quien(dni)} detalle={empleado(dni)!.cargo}><Avance dni={dni} /><Historial dni={dni} /></Hoja>}
    </>
  )
}
/** Cómo cambió cada desempeño entre la primera y la última visita. */
function Avance({ dni }: { dni: string }) {
  const { d } = useApp()
  const h = C.historial(d, dni).filter((o) => o.niveles && C.veNiveles(o, dni))
  if (!h.length) return <p className="text-sm text-muted">Todavía no hay visitas conversadas.</p>
  const [ult, pri] = [h[0], h.at(-1)!]
  return (
    <div>
      <ul className="flex flex-col">{C.RUBRICAS.map((r, i) => { const [a, b] = [pri.niveles![r.id], ult.niveles![r.id]]; return <li key={r.id} className={`flex min-h-12 items-center gap-3 py-2 ${i ? 'border-t border-separator' : ''}`}><span className="min-w-0 flex-1 text-sm font-semibold">{r.corto}{h.length > 1 && a !== b && <span className={`block text-xs font-normal ${b > a ? 'text-mint-700' : 'text-coral-700'}`}>Antes: {C.NIVEL[a].r}</span>}</span><Nivel n={b} sub={C.NIVEL[b].t} /></li> })}</ul>
      <p className="mt-2 text-sm text-muted">{h.length > 1 ? `Promedio: ${C.promedio(pri.niveles).toFixed(1)} en la primera visita y ${C.promedio(ult.niveles).toFixed(1)} en la última.` : `Promedio: ${C.promedio(ult.niveles).toFixed(1)} de 4.`}</p>
    </div>
  )
}
function Historial({ dni }: { dni: string }) {
  const { d, ir } = useApp()
  const donde = useDonde()
  const h = C.historial(d, dni)
  return <div className="flex flex-col gap-2">{h.map((o) => <Fila key={o.id} titulo={mayus(fechaMedia(o.fecha))} detalle={donde(o)} derecha={<Chip size="sm" variant="soft" color={ESTADO[o.estado].c}>{ESTADO[o.estado].t}</Chip>} onPress={() => ir('acompanamiento', o.id)} />)}</div>
}

// ---------- Mirada del colegio ----------
const COLOR = ['#b45309', '#ffb36b', '#b3a7f7', '#5b4bd6']
function Mirada() {
  const { d, sede, hacer } = useApp()
  const m = C.mirada(d, sede)
  const [tabla, setTabla] = useState(false)
  const [activo, setActivo] = useState<RubricaId | ''>('')
  const [col, setCol] = useState(false)
  const s = d.config.sedes.find((x) => x.id === sede) ?? d.config.sedes[0]
  const [f, setF] = useState({ que: '', fecha: C.minimaFecha(d), hora: '2:45 p. m.' })
  const pct = (n: number) => Math.round((n / Math.max(1, m.valorados)) * 100)
  // La mitad de la barra es el paso de «en proceso» a «suficiente»
  const izq = Math.max(...C.IDS.map((r) => pct(m.reparto[r][0] + m.reparto[r][1])), 10)
  const der = Math.max(...C.IDS.map((r) => pct(m.reparto[r][2] + m.reparto[r][3])), 10)
  const esc = 100 / (izq + der)
  if (m.valorados < C.MINIMO) return <Vacio dibujo>La mirada aparece cuando haya al menos {C.MINIMO} docentes valorados, para no señalar a nadie.</Vacio>
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[22px] bg-white p-3.5 shadow-sm"><p className="text-2xl font-extrabold tabular">{m.visitados} de {m.docentes}</p><p className="text-xs leading-tight text-muted">docentes con {C.momentoDe(d.hoy).t.toLowerCase()}</p></div>
        <div className="rounded-[22px] bg-white p-3.5 shadow-sm"><p className="text-2xl font-extrabold tabular">{m.compromisos ? Math.round((m.cumplidos / m.compromisos) * 100) : 0}%</p><p className="text-xs leading-tight text-muted">compromisos cumplidos, de {m.compromisos}</p></div>
      </div>
      <div className={`mt-3 ${caja}`}>
        <div className="flex items-start justify-between gap-2"><div><h2 className="font-bold">Qué muestran las clases</h2><p className="text-sm text-muted">Docentes en nivel III o IV, en su última visita</p></div><button type="button" className="shrink-0 text-sm font-semibold text-lav-600" onClick={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</button></div>
        {tabla ? (
          <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs text-muted"><th className="py-1 font-semibold">Desempeño</th>{['I', 'II', 'III', 'IV'].map((x) => <th key={x} className="w-9 text-right font-semibold">{x}</th>)}<th className="w-14 text-right font-semibold">III y IV</th></tr></thead><tbody>{C.RUBRICAS.map((r) => <tr key={r.id} className="border-t border-separator"><td className="py-2">{r.corto}</td>{m.reparto[r.id].map((n, i) => <td key={i} className="text-right tabular">{n}</td>)}<td className="text-right font-bold tabular">{m.bien[r.id]}%</td></tr>)}</tbody></table>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{([1, 2, 3, 4] as NivelRubrica[]).map((n) => <span key={n} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: COLOR[n - 1] }} />{C.NIVEL[n].r} {C.NIVEL[n].t.toLowerCase()}</span>)}</div>
            <div className="mt-3 flex flex-col gap-3">{C.RUBRICAS.map((r) => {
              const v = m.reparto[r.id]; const on = activo === r.id
              return (
                <button key={r.id} type="button" onClick={(e) => setActivo(on && (e.nativeEvent as PointerEvent).pointerType !== 'mouse' ? '' : r.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setActivo(r.id)} onPointerLeave={(e) => e.pointerType === 'mouse' && setActivo('')} aria-label={`${r.corto}: ${m.bien[r.id]}% en nivel III o IV`} className="text-left">
                  <span className="flex items-baseline justify-between text-sm"><span className="font-semibold">{r.corto}</span><b className="tabular">{m.bien[r.id]}%</b></span>
                  <span className="relative mt-1 block h-5">
                    <span className="absolute inset-y-0 flex justify-end gap-0.5" style={{ left: 0, width: `${izq * esc}%`, paddingRight: 1 }}>{[0, 1].map((i) => v[i] > 0 && <span key={i} className={`h-full ${i === 0 || !v[0] ? 'rounded-l' : ''}`} style={{ width: `${(pct(v[i]) / izq) * 100}%`, background: COLOR[i] }} />)}</span>
                    <span className="absolute inset-y-0 flex gap-0.5" style={{ left: `${izq * esc}%`, width: `${der * esc}%`, paddingLeft: 1 }}>{[2, 3].map((i) => v[i] > 0 && <span key={i} className={`h-full ${i === 3 || !v[3] ? 'rounded-r' : ''}`} style={{ width: `${(pct(v[i]) / der) * 100}%`, background: COLOR[i] }} />)}</span>
                    <span className="absolute -inset-y-1 w-px bg-foreground/40" style={{ left: `${izq * esc}%` }} aria-hidden="true" />
                  </span>
                  {on && <span className="mt-1.5 block rounded-xl bg-foreground px-3 py-2 text-xs text-white">{([1, 2, 3, 4] as NivelRubrica[]).map((n) => `Nivel ${C.NIVEL[n].r}: ${v[n - 1]}`).join(' · ')} docentes</span>}
                </button>
              )
            })}</div>
          </>
        )}
        <p className="mt-3 text-xs text-muted">{m.valorados} docentes valorados. No se muestran nombres.</p>
      </div>
      {m.cambio && <div className={`mt-3 ${caja}`}><p className="text-sm text-muted">Promedio de quienes ya tienen dos visitas o más</p><p className="mt-1 text-[26px] font-extrabold tabular">{m.cambio.antes.toFixed(1)} → {m.cambio.ahora.toFixed(1)}</p><p className="text-sm text-muted">De la primera a la última, en {m.cambio.n} docentes</p></div>}
      <div className="mt-3 rounded-[24px] bg-peach-100 p-4"><p className="flex items-center gap-2 font-bold"><Lightbulb className="size-5 text-peach-700" /> Trabajen juntos: {C.rubrica(m.tema).corto.toLowerCase()}</p><p className="mt-1 text-sm text-peach-700">Es el desempeño con menos docentes en nivel III o IV.</p><Button fullWidth className="mt-3" onPress={() => { setF({ ...f, que: `Compartir ejemplos y practicar: ${C.rubrica(m.tema).ideas[0].charAt(0).toLowerCase()}${C.rubrica(m.tema).ideas[0].slice(1)}` }); setCol(true) }}>Convocar trabajo colegiado</Button></div>
      {d.colegiados.length > 0 && <><Titulo>Reuniones</Titulo><div className="flex flex-col gap-2">{d.colegiados.map((c) => <Colegiado key={c.id} id={c.id} />)}</div></>}
      <Hoja abierta={col} cerrar={() => setCol(false)} titulo="Trabajo colegiado" detalle={`${C.rubrica(m.tema).corto} · ${s.nombre}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.crearColegiado(x, { ...f, tema: m.tema, sede: s.id }), 'Reunión convocada', 'Los docentes recibieron el aviso.')) setCol(false) }}>Convocar</Button>}>
        <Campo id="cg-q" label="Qué harán" area valor={f.que} onChange={(v) => setF({ ...f, que: v })} />
        <Campo id="cg-f" label="Fecha" tipo="date" min={C.minimaFecha(d)} valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} />
        <Elegir label="Hora" valor={f.hora} onChange={(v) => setF({ ...f, hora: v })} opciones={['2:45 p. m.', '3:00 p. m.', '3:30 p. m.'].map((x) => ({ id: x, t: x }))} />
      </Hoja>
    </>
  )
}

// ---------- Una visita ----------
function Detalle({ o }: { o: Observacion }) {
  const { d, dni, ir, rol } = useApp()
  const donde = useDonde()
  const [doc, setDoc] = useState<Doc | null>(null)
  const observa = o.observa === dni
  const paso = observa && !o.par
  const activa = paso && ['programada', 'en curso'].includes(o.estado) && o.fecha === d.hoy && !C.noEsta(d, o)
  return (
    <Pantalla encabezado={<Encabezado titulo={o.par ? 'Visita entre colegas' : 'Visita al aula'} atras={() => ir('acompanamiento')} />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(o.fecha))}, {o.inicio}</p><Chip size="sm" variant="soft" color={ESTADO[o.estado].c}>{o.par && o.estado === 'cerrada' ? 'Realizada' : ESTADO[o.estado].t}</Chip></div>
        <p className="mt-1 text-[24px] font-extrabold leading-tight">{rol === 'docente' && !observa ? donde(o) : quien(o.docente)}</p>
        <p className="mt-1 text-sm text-muted">{rol === 'docente' && !observa ? `Te visita ${C.nombreObserva(o.observa)}` : `${donde(o)} · ${lista(d, o.seccion).length} alumnos`}</p>
        {o.foco && !['cerrada', 'suspendida'].includes(o.estado) && <p className="mt-2 text-sm"><b>Mirar en especial:</b> {C.rubrica(o.foco).corto.toLowerCase()}</p>}
      </div>
      {o.par ? <Par o={o} /> : activa ? <Observar o={o} /> : paso && o.estado === 'observada' ? <Valorar o={o} /> : paso && o.estado === 'valorada' ? <Conversar o={o} /> : <Resumen o={o} />}
      {!o.par && o.conversa && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'ficha-observacion', id: o.id })}><FileText className="size-4" /> Ficha de la visita</Button>}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
const Notas = ({ l, quitar }: { l: Observacion['notas']; quitar?: (id: string) => void }) => <ul className="flex flex-col gap-2">{l.map((n) => <li key={n.id} className="flex gap-3 rounded-2xl bg-lav-50 p-3 text-sm"><span className="w-12 shrink-0 font-semibold tabular text-muted">{n.hora.replace(/ [ap]\. m\./, '')}</span><span className="min-w-0 flex-1">{n.texto}{n.rubricas.length > 0 && <span className="mt-1 block text-xs font-semibold text-lav-600">{n.rubricas.map((r) => C.rubrica(r).corto).join(' · ')}</span>}</span>{quitar && <button type="button" aria-label="Borrar nota" onClick={() => quitar(n.id)} className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted"><X className="size-4" /></button>}</li>)}</ul>
const Marcables = ({ valor, onChange }: { valor: RubricaId[]; onChange: (v: RubricaId[]) => void }) => <div className="flex flex-wrap gap-2" role="group" aria-label="Sirve para">{C.RUBRICAS.map((r) => { const si = valor.includes(r.id); return <button key={r.id} type="button" role="checkbox" aria-checked={si} onClick={() => onChange(si ? valor.filter((x) => x !== r.id) : [...valor, r.id])} className={`h-10 rounded-full px-3.5 text-sm font-semibold ${si ? 'bg-accent text-white' : 'bg-lav-50'}`}>{r.corto}</button> })}</div>
const Cuenta = ({ t, n, set, max }: { t: string; n: number; set: (n: number) => void; max: number }) => <div className="flex items-center gap-3"><span className="flex-1 text-sm font-semibold">{t}</span><Button isIconOnly size="sm" variant="secondary" aria-label={`Quitar uno: ${t}`} onPress={() => set(Math.max(0, n - 1))}><Minus className="size-4" /></Button><span className="w-9 text-center text-xl font-extrabold tabular">{n}</span><Button isIconOnly size="sm" variant="secondary" aria-label={`Agregar uno: ${t}`} onPress={() => set(Math.min(max, n + 1))}><Plus className="size-4" /></Button></div>

function Observar({ o }: { o: Observacion }) {
  const { d, hacer } = useApp()
  const [txt, setTxt] = useState('')
  const [rub, setRub] = useState<RubricaId[]>(o.foco && !o.notas.length ? [o.foco] : [])
  const [guia, setGuia] = useState(false)
  const [fin, setFin] = useState(false)
  const total = lista(d, o.seccion).length
  const [f, setF] = useState({ minutos: String(minutos(o.fin) - minutos(o.inicio)), presentes: total, involucrados: Math.round(total * 0.8), apoyos: lista(d, o.seccion).some((a) => a.nee), marca: '' as '' | 'respeto' | 'regula', hecho: '' })
  const faltan = C.sinEvidencia(o)
  const guardar = () => { if (hacer((x) => C.anotar(x, o.id, txt, rub), 'Anotado')) { setTxt(''); setRub([]) } }
  return (
    <>
      <div className={`mt-3 ${caja}`}>
        <Campo id="ob-t" label="Qué ves y escuchas" area valor={txt} onChange={setTxt} placeholder="Ej.: 12 de 15 discuten en parejas; dos juegan con una pelota" />
        {C.pareceJuicio(txt) && <p className="mt-2 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Parece una conclusión. Escribe el hecho: qué hizo o dijo, cuántos y cuándo.</p>}
        <p className="mb-2 mt-3 text-sm font-medium">Sirve para</p><Marcables valor={rub} onChange={setRub} />
        <Button fullWidth size="lg" className="mt-4" onPress={guardar}><ClipboardPen className="size-5" /> Anotar</Button>
        <button type="button" onClick={() => setGuia(true)} className="mt-1 h-10 w-full text-sm font-semibold text-lav-600">Qué mirar en cada rúbrica</button>
      </div>
      {o.notas.length > 0 && <><Titulo>Notas ({o.notas.length})</Titulo><Notas l={o.notas} quitar={(id) => hacer((x) => C.quitarNota(x, o.id, id), 'Nota borrada')} /></>}
      {o.notas.length > 0 && <div className="mt-3">{faltan.length > 0 && <p className="mb-2 text-sm text-muted">Falta evidencia de: {faltan.map((r) => C.rubrica(r).corto.toLowerCase()).join(', ')}.</p>}<Button fullWidth size="lg" variant={faltan.length ? 'secondary' : 'primary'} onPress={() => setFin(true)}>Terminar la observación</Button></div>}
      <p className="mt-3 text-xs text-muted">Durante la clase solo se anota. Los niveles se eligen después, con las notas a la vista.</p>
      <Hoja abierta={guia} cerrar={() => setGuia(false)} titulo="Qué mirar">{C.RUBRICAS.map((r) => <div key={r.id} className="text-sm"><p className="font-bold">{r.t}</p><ul className="mt-1 list-inside list-disc text-muted">{r.mira.map((m) => <li key={m}>{m}</li>)}</ul></div>)}</Hoja>
      <Hoja abierta={fin} cerrar={() => setFin(false)} titulo="Terminar la observación" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.terminar(x, o.id, { minutos: Number(f.minutos), presentes: f.presentes, involucrados: f.involucrados, apoyos: f.apoyos, marca: f.marca ? { rubrica: f.marca, texto: f.hecho } : undefined }), 'Observación terminada', `${empleado(o.docente)!.nombres} ya puede mirar su clase.`)) setFin(false) }}>Terminar</Button>}>
        <Campo id="ob-m" label="Minutos observados" modo="numeric" valor={f.minutos} onChange={(v) => setF({ ...f, minutos: v.replace(/\D/g, '').slice(0, 3) })} />
        <Cuenta t="Estudiantes presentes" n={f.presentes} set={(n) => setF({ ...f, presentes: n, involucrados: Math.min(n, f.involucrados) })} max={40} />
        <Cuenta t="Participan o están atentos" n={f.involucrados} set={(n) => setF({ ...f, involucrados: n })} max={f.presentes} />
        <Interruptor titulo="Hay estudiantes con discapacidad" descripcion="Baja el porcentaje que pide cada nivel" isSelected={f.apoyos} onChange={(v) => setF({ ...f, apoyos: v })} />
        <Interruptor titulo="Hubo maltrato o falta de respeto" descripcion="De parte del docente hacia un estudiante" isSelected={!!f.marca} onChange={(v) => setF({ ...f, marca: v ? 'regula' : '' })} />
        {f.marca && <><Elegir label="Qué fue" valor={f.marca} onChange={(v) => setF({ ...f, marca: v as 'regula' })} opciones={[{ id: 'regula', t: 'Un castigo o una amenaza para controlar' }, { id: 'respeto', t: 'Una ofensa, burla o discriminación' }]} /><Campo id="ob-h" label="Qué pasó" area valor={f.hecho} onChange={(v) => setF({ ...f, hecho: v })} /><p className="text-sm text-coral-700">Esa rúbrica queda en el nivel I y se sigue el protocolo de Convivencia.</p></>}
      </Hoja>
    </>
  )
}

/** Elige el nivel leyendo del IV al I, como pide el manual. */
function ElegirNivel({ r, valor, onChange, tope = 4 }: { r: RubricaId; valor?: NivelRubrica; onChange: (n: NivelRubrica) => void; tope?: NivelRubrica }) {
  return <div className="flex flex-col gap-1.5" role="radiogroup" aria-label={C.rubrica(r).corto}>{([4, 3, 2, 1] as NivelRubrica[]).map((n) => <button key={n} type="button" role="radio" aria-checked={valor === n} disabled={n > tope} onClick={() => onChange(n)} className={`flex gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm disabled:opacity-40 ${valor === n ? 'bg-accent text-white' : 'bg-lav-50'}`}><b className="w-6 shrink-0">{C.NIVEL[n].r}</b><span>{C.rubrica(r).niveles[n - 1]}</span></button>)}</div>
}
function Tarjeta({ r, n, abierto, abrir, children }: { r: RubricaId; n?: NivelRubrica; abierto: boolean; abrir: () => void; children: ReactNode }) {
  return <section className={caja}><button type="button" aria-expanded={abierto} onClick={abrir} className="flex w-full items-center gap-2 text-left"><span className="min-w-0 flex-1 font-semibold">{C.rubrica(r).corto}</span><Nivel n={n} /><ChevronDown className={`size-5 shrink-0 text-muted ${abierto ? 'rotate-180' : ''}`} /></button>{abierto && <div className="mt-3">{children}</div>}</section>
}
function Valorar({ o }: { o: Observacion }) {
  const { hacer, ir } = useApp()
  const [n, setN] = useState<Partial<Record<RubricaId, NivelRubrica>>>(o.marca ? { [o.marca.rubrica]: 1 } : {})
  const [p, setP] = useState<Record<string, NivelRubrica>>({})
  const [ab, setAb] = useState<RubricaId | 'plan' | ''>('involucra')
  const sig = (r: RubricaId, v: NivelRubrica) => { const x = { ...n, [r]: v }; setN(x); setAb(C.IDS.find((i) => !x[i]) ?? 'plan') }
  return (
    <>
      {o.marca && <div className="mt-3 rounded-[24px] bg-coral-100 p-4 text-sm"><p className="flex items-center gap-2 font-bold text-coral-700"><TriangleAlert className="size-5" /> Hecho grave</p><p className="mt-1">{o.marca.texto}</p><Button size="sm" className="mt-3" onPress={() => ir('convivencia', 'nuevo')}>Registrar en Convivencia</Button></div>}
      <Titulo>Valora con tus notas</Titulo>
      <p className="-mt-1.5 mb-2.5 text-sm text-muted">Lee del nivel IV al I. Deben cumplirse todas sus condiciones; si no, corresponde el anterior.</p>
      <div className="flex flex-col gap-2">
        {C.RUBRICAS.map((r) => <Tarjeta key={r.id} r={r.id} n={n[r.id]} abierto={ab === r.id} abrir={() => setAb(ab === r.id ? '' : r.id)}><div className="flex flex-col gap-3"><Notas l={o.notas.filter((x) => x.rubricas.includes(r.id))} />{r.id === 'involucra' && <p className="text-sm">Participaron {o.involucrados} de {o.presentes}: {Math.round((o.involucrados! / o.presentes!) * 100)}%. Llega como máximo al nivel {C.NIVEL[C.topeInvolucra(o)].r}.</p>}<ElegirNivel r={r.id} valor={n[r.id]} tope={C.topeNivel(o, r.id)} onChange={(v) => sig(r.id, v)} /></div></Tarjeta>)}
        <section className={caja}><button type="button" aria-expanded={ab === 'plan'} onClick={() => setAb(ab === 'plan' ? '' : 'plan')} className="flex w-full items-center gap-2 text-left"><span className="flex-1 font-semibold">Planificación</span><span className="text-sm text-muted">{Object.keys(p).length} de {C.PLANIFICACION.length}</span><ChevronDown className={`size-5 text-muted ${ab === 'plan' ? 'rotate-180' : ''}`} /></button>{ab === 'plan' && <div className="mt-3 flex flex-col gap-4"><p className="text-sm text-muted">{o.sesion ? `Revisa ${o.sesion} y su carpeta.` : 'No envió su sesión: pídele la carpeta.'} Es opcional.</p>{C.PLANIFICACION.map((x) => <div key={x.id}><p className="text-sm">{x.t}</p><div className="mt-1.5 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={x.t}>{([1, 2, 3, 4] as NivelRubrica[]).map((v) => <button key={v} type="button" role="radio" aria-checked={p[x.id] === v} onClick={() => setP({ ...p, [x.id]: v })} className={`h-10 rounded-xl text-sm font-bold ${p[x.id] === v ? 'bg-accent text-white' : 'bg-lav-50'}`}>{C.NIVEL[v].r}</button>)}</div></div>)}</div>}</section>
      </div>
      <Button fullWidth size="lg" className="mt-3" onPress={() => hacer((x) => C.valorar(x, o.id, n, p), 'Valoración guardada', 'Ahora conversa con el docente.')}>Guardar valoración</Button>
    </>
  )
}
function Compara({ o }: { o: Observacion }) {
  return (
    <div className={caja}>
      <div className="flex items-center justify-between text-xs font-semibold text-muted"><span>Desempeño</span><span className="flex gap-5"><span>Docente</span><span className="mr-1.5">Visita</span></span></div>
      <ul>{C.RUBRICAS.map((r, i) => { const [a, b] = [o.auto?.niveles[r.id], o.niveles?.[r.id]]; return <li key={r.id} className={`flex min-h-11 items-center gap-3 text-sm ${i ? 'border-t border-separator' : ''}`}><span className="flex-1 font-semibold">{r.corto}</span><span className="w-10 text-center tabular text-muted">{a ? C.NIVEL[a].r : '—'}</span><span className={`w-12 rounded-lg py-1 text-center font-bold tabular ${!b ? '' : b >= 3 ? 'bg-lav-100 text-lav-600' : 'bg-peach-100 text-peach-700'}`}>{b ? C.NIVEL[b].r : '—'}</span></li> })}</ul>
      {o.auto && <p className="mt-2 rounded-2xl bg-lav-50 p-3 text-sm">«{o.auto.texto}»</p>}
    </div>
  )
}
function Conversar({ o }: { o: Observacion }) {
  const { d, hacer } = useApp()
  const bajo = [...C.IDS].sort((a, b) => o.niveles![a] - o.niveles![b])[0]
  const [abre, setAbre] = useState(false)
  const V = { rubrica: bajo, texto: '', plazo: '' }
  let plazo = sumarHabiles(d.hoy, 15); while (!esLectivo(plazo)) plazo = sumarDias(plazo, 1)
  const [f, setF] = useState({ minutos: '45', fortaleza: '', mejora: bajo, compromisos: [{ ...V, plazo }] })
  const comp = (i: number, x: Partial<typeof V>) => setF({ ...f, compromisos: f.compromisos.map((c, j) => (j === i ? { ...c, ...x } : c)) })
  const mejora = (r: RubricaId) => setF({ ...f, mejora: r, compromisos: f.compromisos.map((c) => (c.texto ? c : { ...c, rubrica: r })) })
  const opciones = C.RUBRICAS.map((r) => ({ id: r.id, t: r.corto }))
  return (
    <>
      <Titulo>Prepara la conversación</Titulo>
      {!o.auto && <p className="-mt-1.5 mb-2.5 text-sm text-muted">{empleado(o.docente)!.nombres} aún no mira su clase con las rúbricas. Pueden hacerlo juntos.</p>}
      <Compara o={o} />
      <div className={`mt-3 ${caja}`}><p className="font-bold">Preguntas para abrir</p><ul className="mt-1.5 list-inside list-disc text-sm">{C.rubrica(bajo).preguntas.map((q) => <li key={q}>{q}</li>)}</ul><p className="mb-1.5 mt-3 text-sm font-bold">Hechos de la clase</p><Notas l={o.notas} /></div>
      <Button fullWidth size="lg" className="mt-3" onPress={() => setAbre(true)}><MessagesSquare className="size-5" /> Registrar la conversación</Button>
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="Lo que acordaron" detalle={quien(o.docente)} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.conversar(x, o.id, { ...f, minutos: Number(f.minutos) }), 'Conversación registrada', `${empleado(o.docente)!.nombres} dará su conformidad.`)) setAbre(false) }}>Guardar</Button>}>
        <Campo id="cv-m" label="Minutos que conversaron" modo="numeric" valor={f.minutos} onChange={(v) => setF({ ...f, minutos: v.replace(/\D/g, '').slice(0, 3) })} ayuda={`Al menos ${C.REGLA.charla}`} />
        <Campo id="cv-f" label="Una fortaleza, con un hecho" area valor={f.fortaleza} onChange={(v) => setF({ ...f, fortaleza: v })} />
        <Elegir label="Qué mejorar primero" valor={f.mejora} onChange={(v) => mejora(v as RubricaId)} opciones={opciones} />
        {f.compromisos.map((c, i) => <div key={i} className="flex flex-col gap-3 rounded-2xl bg-lav-50 p-3.5"><p className="text-sm font-bold">Compromiso {i + 1}</p><Campo id={`cv-c${i}`} label="Qué hará" area valor={c.texto} onChange={(v) => comp(i, { texto: v })} />{!c.texto && <div className="flex flex-col gap-1.5">{C.rubrica(c.rubrica).ideas.map((t) => <button key={t} type="button" onClick={() => comp(i, { texto: t })} className="flex gap-2 rounded-xl bg-white px-3 py-2 text-left text-sm"><Lightbulb className="mt-0.5 size-4 shrink-0 text-peach-700" />{t}</button>)}</div>}<div className="flex flex-col gap-3"><Elegir label="Para mejorar" valor={c.rubrica} onChange={(v) => comp(i, { rubrica: v as RubricaId })} opciones={opciones} /><Campo id={`cv-p${i}`} label="Hasta" tipo="date" min={sumarDias(d.hoy, 1)} valor={c.plazo} onChange={(v) => comp(i, { plazo: v })} /></div></div>)}
        {f.compromisos.length < 3 && <Button variant="secondary" size="sm" className="shrink-0 self-start" onPress={() => setF({ ...f, compromisos: [...f.compromisos, { ...V, rubrica: f.mejora, plazo }] })}><Plus className="size-4" /> Otro compromiso</Button>}
      </Hoja>
    </>
  )
}

/** Lo que se ve según el momento: programada, en espera o ya conversada. */
function Resumen({ o }: { o: Observacion }) {
  const { d, dni, rol, hacer } = useApp()
  const [hoja, setHoja] = useState<'' | 'mover' | 'suspender' | 'firma' | 'auto'>('')
  const [txt, setTxt] = useState('')
  const suya = o.docente === dni
  const dir = rol === 'direccion' && o.observa === dni
  const ve = C.veNiveles(o, dni)
  return (
    <>
      {o.estado === 'programada' && (
        <>
          {dir && (o.fecha < d.hoy || C.noEsta(d, o)) && <div className="mt-3 rounded-[24px] bg-peach-100 p-4"><p className="font-bold">{o.fecha < d.hoy ? 'La visita no se hizo' : `${empleado(o.docente)!.nombres} no estará en esa clase`}</p><Button fullWidth className="mt-3" onPress={() => setHoja('mover')}>Elegir otra fecha</Button></div>}
          <div className={`mt-3 ${caja}`}><p className="font-bold">{suya ? 'Antes de la visita' : 'Sesión de la clase'}</p>{suya ? <><p className="mb-3 mt-0.5 text-sm text-muted">Envía tu sesión. La visita dura toda la clase y nadie interviene.</p><Archivo nombre="Sesión de aprendizaje" ayuda="La verá quien te visita" valor={o.sesion ?? ''} onChange={(v) => v && hacer((x) => C.subirSesion(x, o.id, v), 'Sesión enviada')} /></> : <p className="mt-0.5 text-sm text-muted">{o.sesion ?? 'Todavía no la envía.'}</p>}</div>
          {suya && <Guia />}
          {dir && <div className="mt-3 flex gap-2"><Button variant="secondary" className="flex-1 bg-white shadow-sm" onPress={() => setHoja('mover')}>Cambiar fecha</Button><Button variant="ghost" className="flex-1" onPress={() => { setTxt(''); setHoja('suspender') }}>Suspender</Button></div>}
        </>
      )}
      {o.estado === 'suspendida' && <p className={`mt-3 text-sm ${caja}`}>Se suspendió: {o.motivo}</p>}
      {suya && ['observada', 'valorada'].includes(o.estado) && <div className={`mt-3 ${caja}`}><p className="font-bold">{o.auto ? 'Ya miraste tu clase' : 'Mira tu clase antes de conversar'}</p><p className="mt-0.5 text-sm text-muted">{o.auto ? `Conversarán hasta el ${fechaMedia(C.limiteConversar(o))}. Ahí verás la valoración.` : 'Usa las mismas rúbricas. Nadie la usa para calificarte.'}</p>{!o.auto && <Button fullWidth className="mt-3" onPress={() => setHoja('auto')}>Mirar mi clase</Button>}</div>}
      {suya && o.estado === 'conversada' && <div className="mt-3 rounded-[24px] bg-peach-100 p-4"><p className="font-bold">Revisa lo que acordaron</p><Button fullWidth className="mt-3" onPress={() => { setTxt(''); setHoja('firma') }}>Dar mi conformidad</Button></div>}
      {ve && o.niveles && <><Titulo>Valoración</Titulo><Compara o={o} /></>}
      {o.conversa && (
        <>
          <div className={`mt-3 text-sm ${caja}`}><p><b>Fortaleza:</b> {o.conversa.fortaleza}</p><p className="mt-1.5"><b>Para mejorar:</b> {C.rubrica(o.conversa.mejora).corto.toLowerCase()}</p><p className="mt-1.5 text-muted">Conversaron {o.conversa.minutos} minutos el {fechaMedia(o.conversa.fecha)}.{o.firma?.comentario ? ` «${o.firma.comentario}»` : ''}</p></div>
          <Titulo>Compromisos</Titulo><div className="flex flex-col gap-2">{o.compromisos.map((c) => <Compromiso key={c.id} o={o} id={c.id} />)}</div>
        </>
      )}
      {ve && o.notas.length > 0 && ['conversada', 'cerrada'].includes(o.estado) && <><Titulo>Hechos de la clase</Titulo><Notas l={o.notas} /></>}
      {hoja === 'mover' && <Programar dni={o.docente} o={o} cerrar={() => setHoja('')} />}
      {hoja === 'auto' && <Auto o={o} cerrar={() => setHoja('')} />}
      <Hoja abierta={hoja === 'suspender' || hoja === 'firma'} cerrar={() => setHoja('')} titulo={hoja === 'firma' ? 'Dar mi conformidad' : 'Suspender la visita'} pie={<Button fullWidth size="lg" onPress={() => { if (hoja === 'firma' ? hacer((x) => C.firmar(x, o.id, txt), 'Conformidad registrada') : hacer((x) => C.suspender(x, o.id, txt), 'Visita suspendida', 'El docente recibió el aviso.')) setHoja('') }}>{hoja === 'firma' ? 'Confirmar' : 'Suspender'}</Button>}><Campo id="ac-x" label={hoja === 'firma' ? 'Comentario' : 'Motivo'} opcional={hoja === 'firma'} area valor={txt} onChange={setTxt} /></Hoja>
    </>
  )
}
function Auto({ o, cerrar }: { o: Observacion; cerrar: () => void }) {
  const { hacer } = useApp()
  const [n, setN] = useState<Partial<Record<RubricaId, NivelRubrica>>>({})
  const [i, setI] = useState(0)
  const [txt, setTxt] = useState('')
  const r = C.RUBRICAS[i]
  return (
    <Hoja abierta cerrar={cerrar} titulo="Mirar mi clase" detalle={i < 5 ? `${i + 1} de 5 · ${r.corto}` : 'Para terminar'} pie={i === 5 ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.autoevaluar(x, o.id, n, txt), 'Listo', 'Lo conversarán juntos.')) cerrar() }}>Enviar</Button> : undefined}>
      {i < 5 ? <><p className="text-sm">{r.que}</p><ElegirNivel r={r.id} valor={n[r.id]} onChange={(v) => { setN({ ...n, [r.id]: v }); setI(i + 1) }} /></> : <Campo id="au-t" label="Qué salió bien y qué cambiarías" area valor={txt} onChange={setTxt} />}
      {i > 0 && <Button variant="ghost" size="sm" onPress={() => setI(i - 1)}>Anterior</Button>}
    </Hoja>
  )
}
const ESTADO_C: Record<C.EstadoComp, { t: string; c: 'warning' | 'danger' | 'accent' | 'success' }> = { pendiente: { t: 'En marcha', c: 'accent' }, vencido: { t: 'Vencido', c: 'danger' }, 'por verificar': { t: 'Por verificar', c: 'warning' }, cumplido: { t: 'Cumplido', c: 'success' } }
function Compromiso({ o, id }: { o: Observacion; id: string }) {
  const { d, dni, rol, yo, hacer } = useApp()
  const c = o.compromisos.find((x) => x.id === id)!
  const e = C.estadoComp(d, o, c)
  const ev = C.evidenciaDe(d, o, c)
  const [hoja, setHoja] = useState<'' | 'evidencia' | 'falta'>('')
  const [f, setF] = useState({ texto: '', archivo: '' })
  const real = d.observaciones.some((x) => x.id === o.id)
  return (
    <div className={caja}>
      <div className="flex items-start justify-between gap-2"><p className="font-semibold">{c.texto}</p><Chip size="sm" variant="soft" color={ESTADO_C[e].c}>{ESTADO_C[e].t}</Chip></div>
      <p className="mt-1 text-sm text-muted">{C.rubrica(c.rubrica).corto} · hasta el {fechaMedia(c.plazo)}</p>
      {c.falta && <p className="mt-2 text-sm text-coral-700">Falta: {c.falta}</p>}
      {ev && <p className="mt-2 rounded-2xl bg-lav-50 p-3 text-sm">{ev.texto}{ev.archivo && <span className="mt-1 block font-semibold text-lav-600">{ev.archivo}</span>}</p>}
      {o.docente === dni && ['pendiente', 'vencido'].includes(e) && <Button size="sm" fullWidth className="mt-3" onPress={() => { setF({ texto: '', archivo: '' }); setHoja('evidencia') }}>Contar qué hice</Button>}
      {rol === 'direccion' && real && e === 'por verificar' && <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setF({ texto: '', archivo: '' }); setHoja('falta') }}>Falta algo</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => C.verificar(x, o.id, id, true, '', nombreCorto(yo)), 'Compromiso cumplido', `${empleado(o.docente)!.nombres} recibió el aviso.`)}>Cumplido</Button></div>}
      <Hoja abierta={!!hoja} cerrar={() => setHoja('')} titulo={hoja === 'falta' ? 'Qué falta' : 'Contar qué hice'} detalle={c.texto} pie={<Button fullWidth size="lg" onPress={() => { if (hoja === 'falta' ? hacer((x) => C.verificar(x, o.id, id, false, f.texto, nombreCorto(yo)), 'Se avisó al docente', 'Tiene diez días hábiles más.') : hacer((x) => C.evidenciar(x, o.id, id, f.texto, f.archivo), 'Evidencia enviada')) setHoja('') }}>Enviar</Button>}><Campo id="cp-t" label={hoja === 'falta' ? 'Qué necesitas ver' : 'Qué hiciste y qué cambió'} area valor={f.texto} onChange={(v) => setF({ ...f, texto: v })} />{hoja === 'evidencia' && <Archivo nombre="Evidencia" ayuda="Opcional: fichas, fotos sin rostros o lista de cotejo" valor={f.archivo} onChange={(v) => setF({ ...f, archivo: v })} />}</Hoja>
    </div>
  )
}
function Guia() {
  const [ab, setAb] = useState<RubricaId | ''>('')
  return <><Titulo>Qué se mira</Titulo><div className="flex flex-col gap-2">{C.RUBRICAS.map((r) => <section key={r.id} className={caja}><button type="button" aria-expanded={ab === r.id} onClick={() => setAb(ab === r.id ? '' : r.id)} className="flex w-full items-center gap-2 text-left"><span className="flex-1 text-sm font-semibold">{r.t}</span><ChevronDown className={`size-5 shrink-0 text-muted ${ab === r.id ? 'rotate-180' : ''}`} /></button>{ab === r.id && <div className="mt-2 text-sm"><p className="text-muted">{r.que}</p><ol className="mt-2 flex flex-col gap-1.5">{r.niveles.map((t, i) => <li key={i} className="flex gap-2"><b className="w-6 shrink-0">{C.NIVEL[(i + 1) as NivelRubrica].r}</b><span>{t}</span></li>)}</ol></div>}</section>)}</div><p className="mt-3 text-xs text-muted">Rúbricas de observación de aula del Minedu. Esta visita no reemplaza su Evaluación del Desempeño.</p></>
}

// ---------- Entre colegas ----------
function Par({ o }: { o: Observacion }) {
  const { d, dni, hacer } = useApp()
  const [txt, setTxt] = useState('')
  const [ap, setAp] = useState('')
  const voy = o.observa === dni
  const hoy = o.fecha === d.hoy && o.estado !== 'cerrada'
  return (
    <>
      <p className="mt-3 rounded-2xl bg-lav-50 p-3 text-sm">{voy ? 'Vas a aprender, no a evaluar: no hay niveles ni ficha.' : `${quien(o.observa)} viene a aprender de tu clase. No hay niveles ni ficha.`}</p>
      {voy && hoy && <div className={`mt-3 ${caja}`}><Campo id="pa-t" label="Qué viste que te sirve" area valor={txt} onChange={setTxt} /><Button fullWidth className="mt-3" onPress={() => { if (hacer((x) => C.anotar(x, o.id, txt, []), 'Anotado')) setTxt('') }}>Anotar</Button></div>}
      {voy && o.notas.length > 0 && <><Titulo>Tus notas</Titulo><Notas l={o.notas} /></>}
      {voy && hoy && o.notas.length > 0 && <div className={`mt-3 ${caja}`}><Campo id="pa-a" label="Qué probarás en tu clase" area valor={ap} onChange={setAp} /><Button fullWidth className="mt-3" onPress={() => hacer((x) => C.cerrarPar(x, o.id, ap), 'Visita cerrada', `${empleado(o.docente)!.nombres} recibió tu agradecimiento.`)}>Terminar</Button></div>}
      {o.aprendi && <div className="mt-3 rounded-[24px] bg-mint-100 p-4 text-sm"><b>{voy ? 'Probarás:' : `${quien(o.observa)} probará:`}</b> {o.aprendi}</div>}
    </>
  )
}

// ---------- Docente ----------
function Docente() {
  const { d, dni, ir, hacer } = useApp()
  const donde = useDonde()
  const [vista, setVista] = useState<'mio' | 'colegas' | 'rubricas'>('mio')
  const h = C.historial(d, dni)
  const ab = h.find((o) => o.estado !== 'cerrada')
  const comp = C.misCompromisos(d, dni)
  const pend = comp.filter((x) => x.e !== 'cumplido')
  const [r, setR] = useState<RubricaId>(C.focoDe(d, dni) ?? 'retro')
  const colegas = vista === 'colegas' ? C.colegasPara(d, dni, r) : []
  const pares = C.deColegas(d, dni)
  const col = d.colegiados.filter((c) => c.asisten.includes(dni))
  return (
    <Pantalla encabezado={<Encabezado titulo="Acompañamiento" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'mio', t: 'Mis visitas' }, { id: 'colegas', t: 'Entre colegas' }, { id: 'rubricas', t: 'Rúbricas' }]} />
      {vista === 'rubricas' ? <Guia /> : vista === 'mio' ? (
        <>
          {ab ? <button type="button" onClick={() => ir('acompanamiento', ab.id)} className="mt-3 w-full rounded-[28px] bg-lav-100 p-5 text-left"><p className="text-sm font-semibold text-lav-600">{ab.estado === 'programada' ? 'Tu próxima visita' : ESTADO[ab.estado].t}</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{ab.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(ab.fecha))}, {ab.inicio}</p><p className="mt-1 text-sm text-muted">{donde(ab)} · con {C.nombreObserva(ab.observa)}</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-lav-600">{ab.estado === 'programada' ? (ab.sesion ? 'Ver detalles' : 'Enviar mi sesión') : ab.estado === 'conversada' ? 'Dar mi conformidad' : ab.auto ? 'Ver detalles' : 'Mirar mi clase'} <ChevronRight className="size-4" /></span></button> : <div className="mt-3 rounded-[28px] bg-lav-100 p-5"><p className="text-[22px] font-extrabold">Sin visitas programadas</p><p className="mt-1 text-sm text-muted">Te avisamos con dos días hábiles.</p></div>}
          {pend.length > 0 && <><Titulo>Mis compromisos</Titulo><div className="flex flex-col gap-2">{pend.map(({ o, c }) => <Compromiso key={c.id} o={o} id={c.id} />)}</div></>}
          {h.some((o) => o.niveles && C.veNiveles(o, dni)) && <><Titulo>Cómo voy</Titulo><div className={caja}><Avance dni={dni} /></div></>}
          {col.length > 0 && <><Titulo>Trabajo colegiado</Titulo><div className="flex flex-col gap-2">{col.map((c) => <Fila key={c.id} icono={<Users className="size-5" />} titulo={C.rubrica(c.tema).corto} detalle={<>{mayus(fechaMedia(c.fecha))}, {c.hora}<span className="block">{c.acuerdos ? `Acuerdo: ${c.acuerdos}` : c.que}</span></>} />)}</div></>}
          <Titulo>Anteriores</Titulo><Historial dni={dni} />
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">Ve a la clase de un colega para aprender algo concreto. No hay niveles ni ficha.</p>
          {pares.length > 0 && <div className="mt-3 flex flex-col gap-2">{pares.map((o) => <Fila key={o.id} icono={<BookOpenCheck className="size-5" />} titulo={o.observa === dni ? `Visitas a ${quien(o.docente)}` : `Te visita ${quien(o.observa)}`} detalle={`${mayus(fechaMedia(o.fecha))}, ${o.inicio} · ${donde(o)}`} derecha={<Chip size="sm" variant="soft" color={o.estado === 'cerrada' ? 'success' : 'accent'}>{o.estado === 'cerrada' ? 'Realizada' : 'Programada'}</Chip>} onPress={() => ir('acompanamiento', o.id)} />)}</div>}
          <div className="mt-3"><Elegir label="Qué quieres mejorar" valor={r} onChange={(v) => setR(v as RubricaId)} opciones={C.RUBRICAS.map((x) => ({ id: x.id, t: x.corto }))} /></div>
          <Titulo>Clases a las que puedes ir</Titulo>
          <div className="flex flex-col gap-2">{!colegas.length && <Vacio>No hay clases que coincidan con tus horas libres en estos días.</Vacio>}{colegas.map((x) => <Fila key={x.e.dni} icono={<Users className="size-5" />} titulo={quien(x.e.dni)} detalle={`${mayus(fechaMedia(x.fecha))}, ${x.c.inicio} · ${x.nombre}, ${x.c.area}`} derecha={<Button size="sm" onPress={() => hacer((y) => C.visitarColega(y, dni, x.e.dni, x, r), 'Visita acordada', `${x.e.nombres} recibió el aviso.`)}>Ir</Button>} />)}</div>
        </>
      )}
    </Pantalla>
  )
}

/** Lo que espera a cada quien, en su inicio. */
export function AvisoAcompana() {
  const { d, dni, rol, ir } = useApp()
  const f = <ChevronRight className="size-5 text-muted" />
  if (rol === 'direccion') {
    const l = C.tareas(d); const hoy = l.filter((x) => x.que === 'observar')
    const otras = l.length - hoy.length + C.porVerificar(d).length
    return <>{hoy.map(({ o }) => <Fila key={o.id} icono={<Eye className="size-5" />} color="bg-lav-100 text-lav-600" titulo={`Hoy visitas a ${quien(o.docente)}`} detalle={`${o.inicio} · ${seccionPor(d, o.seccion)?.nombre}, ${o.area}`} derecha={f} onPress={() => ir('acompanamiento', o.id)} />)}{otras > 0 && <Fila icono={otras} color="bg-lav-100 text-lav-600" titulo="Acompañamiento por atender" detalle="Conversaciones y compromisos" derecha={f} onPress={() => ir('acompanamiento')} />}</>
  }
  const o = C.historial(d, dni).find((x) => x.estado !== 'cerrada')
  const que = !o ? '' : o.estado === 'programada' && o.fecha >= d.hoy ? `${o.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(o.fecha))} te visita ${C.nombreObserva(o.observa)}` : o.estado === 'conversada' ? 'Da tu conformidad a lo acordado' : ['observada', 'valorada'].includes(o.estado) && !o.auto ? 'Mira tu clase antes de conversar' : ''
  return o && que ? <Fila icono={<Eye className="size-5" />} color="bg-lav-100 text-lav-600" titulo={que} detalle={o.estado === 'programada' && !o.sesion ? 'Envía tu sesión' : `${seccionPor(d, o.seccion)?.nombre}, ${o.area}`} derecha={f} onPress={() => ir('acompanamiento', o.id)} /> : null
}
