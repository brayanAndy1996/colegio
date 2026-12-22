import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Chip, Label, ProgressBar, Tabs, toast } from '@heroui/react'
import { CalendarClock, Clock3, Copy, Fingerprint, HeartPulse, Plus, TriangleAlert, Wrench } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { fechaLarga, fechaMedia, iso, lectivosEntre, mayus, miles, nombreMes, partes, relativa, sumarDias, sumarHabiles, ultimoDia, esHabil } from '../dominio/base'
import { AREAS, GRADO, NIVELES, NIVEL_NOMBRE, SECCIONES_DOCENTE, horarioDe, revisarHorario } from '../dominio/catalogo'
import { alumnoPor, alumnosDe2027, apoderadoPor, areasEnRiesgo, asistenciaGrupo, dondeEstudia, gradoDe, nombreCorto, notaArea, periodoActual, periodos, saludDe, seccionPor } from '../dominio/reglas'
import { AMBIENTES, BLOQUES_DIA, INVENTARIO } from '../dominio/servicios'
import type { Nivel } from '../dominio/tipos'
import { IlusSede } from '../components/Ilustraciones'
import { BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, SelectorSede, TONO, Titulo, Vacio } from '../components/ui'

// ---------- Tópico ----------
const MOTIVOS = ['Dolor de cabeza', 'Golpe o caída', 'Malestar estomacal', 'Fiebre', 'Dificultad para respirar', 'Otro']
export function Topico() {
  const { d, hacer } = useApp()
  const [nueva, setNueva] = useState(false)
  const V = { alumno: '', motivo: MOTIVOS[0], accion: '', familia: true }
  const [f, setF] = useState(V)
  const alumnos = alumnosDe2027(d)
  const hoy = d.atenciones.filter((x) => x.fecha === d.hoy)
  const antes = d.atenciones.filter((x) => x.fecha !== d.hoy)
  const a = f.alumno ? alumnoPor(d, f.alumno) : undefined
  const s = a ? saludDe(d, a) : undefined
  const fila = (x: (typeof d.atenciones)[number]) => { const y = alumnoPor(d, x.alumno); return y && <div key={x.id} className="rounded-[22px] bg-white p-4 shadow-sm"><div className="flex items-center gap-2 text-sm"><b className="tabular">{x.fecha === d.hoy ? x.hora : `${mayus(relativa(x.fecha, d.hoy))}, ${x.hora}`}</b>{x.familia && <Chip size="sm" variant="soft" color="success" className="ml-auto">Familia avisada</Chip>}</div><p className="mt-1.5 font-semibold">{nombreCorto(y)} <span className="font-normal text-muted">· {dondeEstudia(d, y)}</span></p><p className="text-sm text-muted">{x.motivo}. {x.accion}</p></div> }
  return (
    <Pantalla encabezado={<Encabezado titulo="Tópico" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">Atenciones de hoy</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{hoy.length}</p><p className="mt-1.5 text-sm text-muted">Enfermera de turno: Rocío Valdivia</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700"><HeartPulse className="size-7" aria-hidden="true" /></span></div>
        <Button fullWidth size="lg" className="mt-4" onPress={() => setNueva(true)}><Plus className="size-5" /> Registrar atención</Button>
      </div>
      {hoy.length > 0 && <><Titulo>Hoy</Titulo><div className="flex flex-col gap-2">{hoy.map(fila)}</div></>}
      <Titulo>Días anteriores</Titulo>
      <div className="flex flex-col gap-2">{antes.length ? antes.map(fila) : <Vacio>Sin atenciones.</Vacio>}</div>
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Registrar atención" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.registrarAtencion(x, f), 'Atención registrada', f.familia ? 'La familia recibió el aviso.' : 'Queda en la ficha del alumno.')) { setNueva(false); setF(V) } }}>Registrar</Button>}>
        <BuscarAlumno alumnos={alumnos} valor={f.alumno} onChange={(v) => setF({ ...f, alumno: v })} />
        {a && s && <p className={`flex gap-2 rounded-2xl p-3 text-sm ${s.alergias || s.condiciones ? 'bg-coral-100 text-coral-700' : 'bg-mint-100 text-mint-700'}`}>{(s.alergias || s.condiciones) && <TriangleAlert className="mt-0.5 size-4" />}<span>{s.alergias ? `Alergia: ${s.alergias}. ` : ''}{s.condiciones ? `${s.condiciones}. ` : ''}{!s.alergias && !s.condiciones ? 'Sin alergias ni condiciones registradas. ' : ''}Emergencia: {s.emergencia || apoderadoPor(d, a.apoderado)?.celular}</span></p>}
        <Elegir label="Motivo" valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} opciones={MOTIVOS.map((m) => ({ id: m, t: m }))} />
        <Campo id="to-a" label="Qué se hizo" area valor={f.accion} onChange={(v) => setF({ ...f, accion: v })} placeholder="Ej.: reposo y agua, volvió a clase" />
        <p className="text-sm text-muted">El tópico no da medicamentos sin autorización escrita de la familia.</p>
        <Interruptor titulo="Avisar a la familia" descripcion="Llega a la app al registrar" isSelected={f.familia} onChange={(v) => setF({ ...f, familia: v })} />
      </Hoja>
    </Pantalla>
  )
}

// ---------- Personal ----------
export function Personal() {
  const { rol } = useApp()
  return rol === 'direccion' ? <PersonalDireccion /> : <MiAsistencia />
}
function MiAsistencia() {
  const { d, dni, yo, hacer } = useApp()
  const [nuevo, setNuevo] = useState(false)
  const V = { tipo: 'Personal', fecha: sumarHabiles(d.hoy, 3), horario: 'Todo el día', detalle: '' }
  const [f, setF] = useState(V)
  const k = (x: string) => `${dni}|${x}`
  const hoy = d.marcaciones[k(d.hoy)]
  const dias = [...lectivosEntre(sumarDias(d.hoy, -9), sumarDias(d.hoy, -1))].reverse()
  const ej = (x: string) => d.marcaciones[k(x)] ?? { entrada: x.endsWith('13') ? '7:46 a. m.' : `7:${18 + (Number(x.slice(-2)) % 7)} a. m.`, salida: '2:41 p. m.' }
  const marcar = (que: 'entrada' | 'salida') => hacer((x) => ({ ...x, marcaciones: { ...x.marcaciones, [k(d.hoy)]: { ...x.marcaciones[k(d.hoy)], [que]: A.horaActual() } } }), que === 'entrada' ? 'Entrada registrada' : 'Salida registrada')
  const pedir = () => {
    const e = f.fecha <= d.hoy ? 'Pide el permiso con al menos un día de anticipación' : !esHabil(f.fecha) ? 'Elige un día laborable' : f.detalle.trim().length < 5 ? 'Explica el motivo' : ''
    if (e) return void toast.warning(e)
    hacer((x) => A.avisar({ ...x, permisos: [{ id: A.nuevoId('pm'), dni, persona: nombreCorto(yo), cargo: yo.cargo, estado: 'pendiente', ...f, detalle: f.detalle.trim() }, ...x.permisos] }, '99300002', 'Permiso por aprobar', `${nombreCorto(yo)} · ${fechaMedia(f.fecha)}`, { ruta: 'personal' }), 'Permiso solicitado', 'Dirección lo revisará.')
    setNuevo(false); setF(V)
  }
  const mios = d.permisos.filter((p) => p.dni === dni)
  return (
    <Pantalla encabezado={<Encabezado titulo="Mi asistencia" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">{([['Entrada', hoy?.entrada], ['Salida', hoy?.salida]] as const).map(([t, v]) => <div key={t} className="rounded-2xl bg-white p-3"><p className="text-xs font-semibold text-muted">{t}</p><p className="text-xl font-extrabold tabular">{v ?? '—'}</p></div>)}</div>
        <Button fullWidth size="lg" className="mt-3" isDisabled={!!hoy?.salida} onPress={() => marcar(hoy?.entrada ? 'salida' : 'entrada')}><Fingerprint className="size-5" /> {hoy?.salida ? 'Jornada registrada' : hoy?.entrada ? 'Marcar salida' : 'Marcar entrada'}</Button>
      </div>
      <Titulo>Días anteriores</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">{dias.map((x, i) => { const m = ej(x); const t = /^(7:(3[1-9]|[45])|8|9|1)/.test(m.entrada ?? ''); return <div key={x} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}><span className="w-24 text-sm font-bold">{mayus(fechaMedia(x))}</span><span className="flex-1 text-sm tabular text-muted">{m.entrada?.slice(0, 4)} a {m.salida?.slice(0, 4) ?? '—'}</span><Chip size="sm" variant="soft" color={t ? 'warning' : 'success'}>{t ? 'Tardanza' : 'A tiempo'}</Chip></div> })}</div>
      <div className="mb-3 mt-6 flex items-center justify-between"><h2 className="text-[17px] font-bold">Mis permisos</h2><Button size="sm" onPress={() => setNuevo(true)}><Plus className="size-4" /> Solicitar</Button></div>
      <div className="flex flex-col gap-2">{!mios.length && <Vacio>No has pedido permisos.</Vacio>}{mios.map((p) => <Fila key={p.id} titulo={`${p.tipo} · ${fechaMedia(p.fecha)}`} detalle={`${p.horario} · ${p.detalle}`} derecha={<Chip size="sm" variant="soft" color={p.estado === 'aprobado' ? 'success' : p.estado === 'rechazado' ? 'danger' : 'warning'}>{mayus(p.estado)}</Chip>} />)}</div>
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Solicitar permiso" pie={<Button fullWidth size="lg" onPress={pedir}>Enviar solicitud</Button>}>
        <Elegir label="Tipo" valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} opciones={['Personal', 'Salud', 'Capacitación', 'Licencia'].map((x) => ({ id: x, t: x }))} />
        <Campo id="pe-f" label="Fecha" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} />
        <Elegir label="Horario" valor={f.horario} onChange={(v) => setF({ ...f, horario: v })} opciones={['Todo el día', '8:00 a 10:15', '10:35 a 13:35'].map((x) => ({ id: x, t: x }))} />
        <Campo id="pe-d" label="Motivo" area valor={f.detalle} onChange={(v) => setF({ ...f, detalle: v })} />
      </Hoja>
    </Pantalla>
  )
}
function PersonalDireccion() {
  const { d, hacer, secciones } = useApp()
  const total = useMemo(() => new Set(secciones.flatMap((s) => [1, 2, 3, 4, 5].flatMap((x) => horarioDe(s, x).map((b) => `${s.sede}${b.docente}`)).filter((x) => x !== s.sede))).size, [secciones])
  const pend = d.permisos.filter((p) => p.estado === 'pendiente')
  const hoy = d.permisos.filter((p) => p.estado === 'aprobado' && p.fecha === d.hoy)
  const marcaron = Object.entries(d.marcaciones).filter(([k, v]) => k.endsWith(d.hoy) && v.entrada)
  const prox = d.permisos.filter((p) => p.estado === 'aprobado' && p.fecha > d.hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))
  return (
    <Pantalla encabezado={<Encabezado titulo="Personal" />}>
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">Docentes del colegio</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{total}</p><p className="mt-1.5 text-sm text-muted">{hoy.length} con permiso hoy · {pend.length} permisos por aprobar</p></div>
      <Titulo>Permisos por aprobar</Titulo>
      <div className="flex flex-col gap-2">{!pend.length && <Vacio>No hay permisos pendientes.</Vacio>}
        {pend.map((p) => <div key={p.id} className="rounded-[22px] bg-white p-4 shadow-sm"><div className="flex items-center gap-2"><Chip size="sm" variant="soft" color="accent">{p.tipo}</Chip><span className="text-sm text-muted">{fechaMedia(p.fecha)} · {p.horario}</span></div><p className="mt-1.5 font-semibold">{p.persona}</p><p className="text-sm text-muted">{p.cargo} · {p.detalle}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => A.resolverPermiso(x, p.id, 'rechazado'), 'Permiso rechazado')}>Rechazar</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.resolverPermiso(x, p.id, 'aprobado'), 'Permiso aprobado', `${p.persona} recibió la respuesta.`)}>Aprobar</Button></div></div>)}
      </div>
      <Titulo>Marcaciones de hoy en la prueba</Titulo>
      <div className="flex flex-col gap-2">{!marcaron.length && <Vacio>Cuando un docente de prueba marque su entrada, aparece aquí.</Vacio>}{marcaron.map(([k, v]) => <Fila key={k} icono={<Clock3 className="size-5" />} titulo={k.split('|')[0] === '99200002' ? 'Milagros Soto' : 'Carlos Mendoza'} detalle={`Entrada ${v.entrada}${v.salida ? ` · salida ${v.salida}` : ''}`} />)}</div>
      {prox.length > 0 && <><Titulo>Próximas ausencias</Titulo><div className="flex flex-col gap-2">{prox.map((p) => <Fila key={p.id} titulo={p.persona} detalle={`${fechaMedia(p.fecha)} · ${p.horario} · ${p.tipo.toLowerCase()}`} />)}</div></>}
    </Pantalla>
  )
}

// ---------- Ambientes e inventario ----------
export function Ambientes() {
  const { d, rol, dni, yo, hacer } = useApp()
  const dir = rol === 'direccion'
  const [vista, setVista] = useState<'reservas' | 'inventario'>('reservas')
  const [amb, setAmb] = useState<string>('lab')
  const dias = [0, 1, 2, 3, 4].map((n) => (n ? sumarHabiles(d.hoy, n) : d.hoy))
  const [dia, setDia] = useState(dias[1])
  const [pide, setPide] = useState('')
  const [sec, setSec] = useState(SECCIONES_DOCENTE[dni]?.[0]?.seccion ?? '')
  const a = AMBIENTES.find((x) => x.id === amb)!
  const actual = dias.includes(dia) ? dia : dias[1]
  return (
    <Pantalla encabezado={<Encabezado titulo={dir ? 'Ambientes' : 'Reservar ambientes'} />}>
      {dir && <Tabs selectedKey={vista} onSelectionChange={(k) => setVista(k as typeof vista)} className="mb-4"><Tabs.ListContainer><Tabs.List aria-label="Vista" className="w-full"><Tabs.Tab id="reservas" className="flex-1">Reservas<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="inventario" className="flex-1">Inventario<Tabs.Indicator /></Tabs.Tab></Tabs.List></Tabs.ListContainer></Tabs>}
      {vista === 'inventario' && dir ? (
        <div className="flex flex-col gap-2">{INVENTARIO.map((b) => { const n = b.total - b.operativos; return <div key={b.bien} className="rounded-[22px] bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{b.bien}</p><p className="text-sm text-muted">{b.ubicacion}</p></div><Chip size="sm" variant="soft" color={n ? 'warning' : 'success'}>{n ? <><Wrench className="size-3.5" /> {n} en reparación</> : 'Todo operativo'}</Chip></div><ProgressBar aria-label={`${b.bien} operativos`} value={b.operativos} maxValue={b.total} size="sm" className="mt-3" color={n ? 'warning' : 'success'}><Label className="text-sm text-muted">{b.operativos} de {b.total} operativos</Label><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar></div> })}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 p-0.5" role="radiogroup" aria-label="Ambiente">{AMBIENTES.map((x) => <button key={x.id} type="button" role="radio" aria-checked={amb === x.id} onClick={() => setAmb(x.id)} className={`flex items-center gap-2 rounded-[20px] bg-white p-2.5 text-left shadow-sm outline-2 ${amb === x.id ? 'outline outline-accent' : 'outline-transparent'}`}><IlusSede color={x.color} className="h-9 w-10 shrink-0" /><span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{x.nombre}</span><span className="block text-xs text-muted">{x.capacidad} personas</span></span></button>)}</div>
          <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">{dias.map((x) => <button key={x} type="button" role="radio" aria-checked={actual === x} onClick={() => setDia(x)} className={`flex flex-col items-center rounded-[18px] py-2.5 ${actual === x ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}><span className={`text-xs font-semibold ${actual === x ? 'text-white/80' : 'text-muted'}`}>{mayus(fechaMedia(x).slice(0, 3))}</span><span className="text-lg font-extrabold tabular">{partes(x).d}</span></button>)}</div>
          <Titulo>{a.nombre}</Titulo>
          <div className="flex flex-col gap-2">{BLOQUES_DIA.map((b) => { const r = d.reservas.find((x) => x.ambiente === amb && x.fecha === actual && x.bloque === b); return <div key={b} className={`flex items-center gap-3 rounded-[20px] p-3.5 ${r ? 'bg-lav-100' : 'bg-white shadow-sm'}`}><span className="w-12 text-sm font-bold tabular">{b}</span><span className="min-w-0 flex-1 text-sm">{r ? <b>{r.quien}</b> : <span className="text-muted">Libre</span>}</span>{!r && !dir && <Button size="sm" onPress={() => setPide(b)}>Reservar</Button>}{r && (dir || r.dni === dni) && <Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((x) => ({ ...x, reservas: x.reservas.filter((y) => y.id !== r.id) }), 'Reserva cancelada')}>Cancelar</Button>}</div> })}</div>
        </>
      )}
      <Hoja abierta={!!pide} cerrar={() => setPide('')} titulo={`Reservar ${a.nombre.toLowerCase()}`} detalle={`${mayus(fechaMedia(actual))}, ${pide}`} pie={<Button fullWidth size="lg" onPress={() => { hacer((x) => ({ ...x, reservas: [...x.reservas, { id: A.nuevoId('rv'), ambiente: amb, fecha: actual, bloque: pide, dni, quien: `${nombreCorto(yo)} · ${seccionPor(x, sec)?.nombre ?? ''}` }] }), 'Ambiente reservado', `${a.nombre} · ${fechaMedia(actual)}, ${pide}`); setPide('') }}>Reservar</Button>}>
        <Elegir label="Para la sección" valor={sec} onChange={setSec} opciones={(SECCIONES_DOCENTE[dni] ?? []).flatMap((x) => { const s = seccionPor(d, x.seccion); return s ? [{ id: s.id, t: s.nombre }] : [] })} />
      </Hoja>
    </Pantalla>
  )
}

// ---------- Horarios ----------
export function Horarios() {
  const { d, secciones, sede, multiSede } = useApp()
  const secs = secciones.filter((s) => sede === 'todas' || s.sede === sede)
  const [sid, setSid] = useState('central-P4-A')
  const s = secs.find((x) => x.id === sid) ?? secs[0]
  const [dia, setDia] = useState(1)
  const r = useMemo(() => revisarHorario(secciones.filter((x) => sede === 'todas' || x.sede === sede)), [secciones, sede])
  const carga = Object.entries(r.horas).filter(([, h]) => h.secciones.has(s?.id ?? '')).sort((a, b) => b[1].horas - a[1].horas)
  if (!s) return <Pantalla encabezado={<Encabezado titulo="Horarios" />}><Vacio>No hay secciones en esta sede.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo="Horarios" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="flex items-start gap-3 rounded-[28px] bg-lav-100 p-5"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">Horario vigente 2027</p><p className="mt-1 text-[24px] font-extrabold leading-tight">{r.cruces.length ? `${r.cruces.length} cruces de docentes` : 'Sin cruces de docentes'}</p><p className="mt-1 text-sm text-muted">{secs.length} secciones · {Object.keys(r.horas).length} docentes revisados</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600"><CalendarClock className="size-7" aria-hidden="true" /></span></div>
      <div className="mt-4"><Elegir label="Sección" valor={s.id} onChange={setSid} opciones={secs.map((x) => ({ id: x.id, t: `${x.nombre} · ${GRADO[x.grado].nivel}`, d: d.config.sedes.find((y) => y.id === x.sede)?.nombre }))} /></div>
      <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">{['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map((x, i) => <button key={x} type="button" role="radio" aria-checked={dia === i + 1} onClick={() => setDia(i + 1)} className={`h-11 rounded-2xl text-sm font-bold ${dia === i + 1 ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}>{x}</button>)}</div>
      <div className="mt-3 flex flex-col gap-1.5">{horarioDe(s, dia).map((b) => <div key={b.inicio} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${b.color === 'gris' ? 'border-2 border-dashed border-border' : TONO[b.color].suave}`}><span className="w-11 text-xs font-bold tabular text-muted">{b.inicio}</span><span className={`min-w-0 flex-1 text-sm font-semibold ${TONO[b.color].texto}`}>{b.area}</span><span className="text-right text-xs text-muted">{b.docente}</span></div>)}</div>
      <Titulo>Carga de sus docentes</Titulo>
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-4 shadow-sm">{carga.map(([n, h]) => <ProgressBar key={n} aria-label={`Horas de ${n}`} value={h.horas} maxValue={30} size="sm" color={h.horas > 30 ? 'warning' : 'accent'}><Label className="text-sm font-semibold">{n} <span className="font-normal text-muted">· {h.secciones.size} {h.secciones.size === 1 ? 'sección' : 'secciones'}</span></Label><ProgressBar.Output>{Math.round(h.horas)} h</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>)}<p className="text-xs text-muted">Horas pedagógicas de 45 minutos por semana, sobre 30.</p></div>
    </Pantalla>
  )
}

// ---------- Reportes ----------
type Mes = { mes: string } & Record<Nivel, number>
const COLOR_NIVEL: Record<Nivel, string> = { inicial: '#e5671f', primaria: '#6c5ce7', secundaria: '#00a888' }

function GraficoAsistencia({ niveles, datos }: { niveles: Nivel[]; datos: Mes[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(320)
  const [activo, setActivo] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setAncho(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const alto = 200
  const m = { t: 16, r: 82, b: 28, l: 32 }
  const vs = datos.flatMap((x) => niveles.map((n) => x[n]))
  const min = Math.floor((Math.min(...vs) - 1) / 2) * 2
  const max = Math.min(100, Math.ceil((Math.max(...vs) + 1) / 2) * 2)
  const x = (i: number) => m.l + (i * (ancho - m.l - m.r)) / Math.max(1, datos.length - 1)
  const y = (v: number) => m.t + ((max - v) * (alto - m.t - m.b)) / (max - min)
  const marcas = [min, (min + max) / 2, max]
  // etiquetas al final de cada línea sin chocar
  const finales = niveles.map((n) => ({ n, v: datos[datos.length - 1][n] })).sort((a, b) => b.v - a.v)
  const posY: Record<string, number> = {}
  finales.forEach((f, i) => {
    let yy = y(f.v)
    if (i > 0) yy = Math.max(yy, posY[finales[i - 1].n] + 16)
    posY[f.n] = yy
  })
  const elegir = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const px = clientX - r.left
    let mejor = 0
    datos.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(mejor) - px)) mejor = i })
    setActivo(mejor)
  }
  return (
    <div ref={ref} className="relative" onPointerMove={(e) => elegir(e.clientX)} onPointerDown={(e) => elegir(e.clientX)} onPointerLeave={() => setActivo(null)}>
      <svg width={ancho} height={alto} role="img" aria-label={`Asistencia por mes: ${niveles.map((n) => `${NIVEL_NOMBRE[n]} ${datos.map((d) => `${d.mes} ${d[n]}%`).join(', ')}`).join('; ')}`}>
        {marcas.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={ancho - m.r} y1={y(v)} y2={y(v)} stroke="#eeecf6" strokeWidth="1" />
            <text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b6880">{v}</text>
          </g>
        ))}
        {datos.map((d, i) => (
          <text key={d.mes} x={x(i)} y={alto - 8} textAnchor="middle" fontSize="12" fill="#6b6880">{d.mes}</text>
        ))}
        {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={m.t} y2={alto - m.b} stroke="#c3baff" strokeWidth="1" />}
        {niveles.map((n) => (
          <g key={n}>
            <polyline fill="none" stroke={COLOR_NIVEL[n]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={datos.map((d, i) => `${x(i)},${y(d[n])}`).join(' ')} />
            {datos.map((d, i) => (
              <circle key={i} cx={x(i)} cy={y(d[n])} r={activo === i ? 5 : 4} fill={COLOR_NIVEL[n]} stroke="#fff" strokeWidth="2" />
            ))}
            <text x={ancho - m.r + 10} y={posY[n] + 4} fontSize="12" fontWeight="600" fill="#1e1b39">{NIVEL_NOMBRE[n]}</text>
          </g>
        ))}
      </svg>
      {activo !== null && (
        <div className="pointer-events-none absolute top-0 rounded-xl bg-white px-3 py-2 text-xs shadow-lg" style={{ left: Math.min(Math.max(x(activo) - 60, 0), ancho - 130) }}>
          <p className="font-bold">{datos[activo].mes} 2027</p>
          {niveles.map((n) => (
            <p key={n} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: COLOR_NIVEL[n] }} />
              {NIVEL_NOMBRE[n]} <b className="ml-auto pl-2 tabular">{datos[activo][n]}%</b>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function Reportes() {
  const { d, sede, multiSede } = useApp()
  const [tabla, setTabla] = useState(false)
  const niveles = NIVELES.filter((n) => d.config.niveles[n])
  const x = useMemo(() => {
    const al = alumnosDe2027(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)
    const por = (n: Nivel) => al.filter((a) => gradoDe(d, a).nivel === n)
    const grupos = { inicial: por('inicial'), primaria: por('primaria'), secundaria: por('secundaria') }
    const meses: Mes[] = []
    for (let m = 3; m <= partes(d.hoy).m; m++) {
      const dias = lectivosEntre(iso(2027, m, 1), d.hoy < iso(2027, m, ultimoDia(2027, m)) ? d.hoy : iso(2027, m, ultimoDia(2027, m)))
      if (!dias.length) continue
      // Se toma un día de cada tres: basta para la tendencia y mantiene ágil la pantalla
      const muestra = dias.filter((_, i) => i % 3 === 0)
      const v = (g: typeof al) => Math.round((muestra.reduce((t, f) => t + asistenciaGrupo(d, g, f).pct, 0) / muestra.length) * 10) / 10
      meses.push({ mes: mayus(nombreMes(m).slice(0, 3)), inicial: grupos.inicial.length ? v(grupos.inicial) : 100, primaria: grupos.primaria.length ? v(grupos.primaria) : 100, secundaria: grupos.secundaria.length ? v(grupos.secundaria) : 100 })
    }
    const per = Math.max(0, periodoActual(d) - 1)
    const num = al.filter((a) => gradoDe(d, a).escala === 'vigesimal')
    const areas = [...new Set([...AREAS.primaria, ...AREAS.secundaria].map((y) => y.nombre))].map((n) => {
      const ns = num.map((a) => { const ar = AREAS[gradoDe(d, a).nivel].find((y) => y.nombre === n); return ar ? notaArea(d, a, per, ar) : null }).filter((y): y is number => typeof y === 'number')
      return { n, v: ns.length ? ns.reduce((p, q) => p + q, 0) / ns.length : 0, bajo: ns.filter((y) => y < 11).length }
    }).filter((y) => y.v).sort((p, q) => q.v - p.v)
    const bien = num.filter((a) => !areasEnRiesgo(d, a, per).length).length
    return { meses, areas, per, total: num.length, bien }
  }, [d, sede])
  const copiar = async () => {
    const filas = [['Mes', ...niveles.map((n) => NIVEL_NOMBRE[n])], ...x.meses.map((m) => [m.mes, ...niveles.map((n) => String(m[n]))]), [], ['Área', 'Promedio', 'Alumnos bajo 11'], ...x.areas.map((a) => [a.n, a.v.toFixed(1), String(a.bajo)])]
    try { await navigator.clipboard.writeText(filas.map((f) => f.join('\t')).join('\n')); toast.success('Reporte copiado', { description: 'Pégalo en Excel.' }) } catch { toast.warning('El navegador no permitió copiar') }
  }
  const p = periodos(d)[x.per]
  const peor = [...x.areas].sort((a, b) => b.bajo - a.bajo)[0]
  return (
    <Pantalla encabezado={<Encabezado titulo="Reportes" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      {x.total > 0 && <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{p.n} {d.config.periodo} 2027</p><p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{Math.round((x.bien / x.total) * 100)}%</p><p className="mt-1.5 text-sm text-muted">aprobó todas las áreas: {miles(x.bien)} de {miles(x.total)} alumnos con notas de 0 a 20</p></div>}
      <div className="mt-3 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2"><div><p className="font-bold">Asistencia por nivel</p><p className="text-sm text-muted">Porcentaje mensual. Toca un mes para ver el detalle.</p></div><Button size="sm" variant="ghost" onPress={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</Button></div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted" aria-hidden="true">{niveles.map((n) => <span key={n} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: COLOR_NIVEL[n] }} />{NIVEL_NOMBRE[n]}</span>)}</div>
        {tabla ? <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-muted"><th className="py-1.5 font-semibold">Mes</th>{niveles.map((n) => <th key={n} className="py-1.5 text-right font-semibold">{NIVEL_NOMBRE[n]}</th>)}</tr></thead><tbody>{x.meses.map((m) => <tr key={m.mes} className="border-t border-separator"><td className="py-1.5 font-semibold">{m.mes}</td>{niveles.map((n) => <td key={n} className="py-1.5 text-right tabular">{m[n]}%</td>)}</tr>)}</tbody></table> : <div className="mt-2"><GraficoAsistencia niveles={niveles} datos={x.meses} /></div>}
      </div>
      {x.areas.length > 0 && (
        <><Titulo>Promedio por área</Titulo><div className="rounded-[24px] bg-white p-4 shadow-sm"><p className="mb-3 text-sm text-muted">Desde 2.° de primaria, de 0 a 20</p><div className="flex flex-col gap-2.5" role="list">{x.areas.map((a) => <div key={a.n} role="listitem" className="grid grid-cols-[minmax(0,8.5rem)_1fr_2.5rem] items-center gap-2"><span className="text-sm font-semibold leading-tight">{a.n}</span><span className="h-3 overflow-hidden rounded-full bg-lav-50"><span className="block h-full rounded-full bg-accent" style={{ width: `${(a.v / 20) * 100}%` }} /></span><span className="text-right text-sm font-bold tabular">{a.v.toFixed(1)}</span></div>)}</div>{peor && <p className="mt-3 text-sm text-muted">{peor.n} tiene más alumnos por debajo de 11: {miles(peor.bajo)}.</p>}</div></>
      )}
      <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={copiar}><Copy className="size-4" /> Copiar para Excel</Button>
    </Pantalla>
  )
}
