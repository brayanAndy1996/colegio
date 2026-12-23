// Tutoría: la hora de tutoría, las conversaciones personales y el apoyo de psicología, según quién entra.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { ArrowUp, CalendarPlus, Check, ChevronRight, FileText, HandHeart, Heart, MessageCircleHeart, MessagesSquare, PenLine, Phone, Plus, Siren, Target, Users } from 'lucide-react'
import { useApp } from '../store'
import * as T from '../dominio/tutoria'
import * as I from '../dominio/inclusion'
import { fechaCorta, fechaMedia, hora12, mayus, siguienteLectivo } from '../dominio/base'
import { GRADO, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { alumnoPor, dondeEstudia, gradoDe, lista, nombreCorto, seccionPor, seccionesDocente, todasSecciones } from '../dominio/reglas'
import type { Alumno, CasoPsico, Conversacion, Seccion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Botonera, BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, SelectorSede, Titulo, Vacio } from '../components/ui'
import { EstadoFirmas, ListaApoyos, Metas } from './Inclusion'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const flecha = <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
const de = (a: Alumno) => a.nombres.split(' ')[0]
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
/** Horas para citar, cada media hora. */
export const HORAS = Array.from({ length: 16 }, (_, i) => hora12(`${8 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`))

export function Tutoria() {
  const { rol } = useApp()
  return rol === 'docente' ? <DeTutor /> : rol === 'direccion' ? <DeDireccion /> : rol === 'alumno' ? <DeAlumno /> : <DeFamilia />
}
/** Líneas de ayuda. Siempre a la vista donde alguien puede necesitarlas. */
export const Lineas = () => <div className="grid grid-cols-3 gap-2">{T.LINEAS.map((x) => <a key={x.n} href={`tel:${x.n}`} className="flex flex-col items-center rounded-[22px] bg-white px-2 py-3 text-center shadow-sm"><Phone className="size-4 text-coral-700" aria-hidden="true" /><b className="mt-1 text-lg tabular">{x.n}</b><span className="text-xs font-semibold">{x.t}</span><span className="text-xs leading-tight text-muted">{x.d}</span></a>)}</div>

// ---------- Docente con tutoría ----------
type VistaT = 'hora' | 'conversar' | 'psico'
function DeTutor() {
  const { d, dni, param } = useApp()
  const s = seccionesDocente(d, dni).find((x) => x.tutor === dni)
  const [vista, setVista] = useState<VistaT>((['hora', 'conversar', 'psico'].includes(param) ? param : 'hora') as VistaT)
  if (!s) return <Pantalla encabezado={<Encabezado titulo="Tutoría" />}><Vacio dibujo>Este año no tienes una sección en tutoría.</Vacio></Pantalla>
  const p = T.pendientesTutor(d, dni)
  const n = p.pedidas.length + p.hoy.length + p.seguir.length
  return (
    <Pantalla encabezado={<Encabezado titulo={`Tutoría de ${s.nombre}`} />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hora', t: 'Hora de tutoría' }, { id: 'conversar', t: n ? `Conversar (${n})` : 'Conversar' }, { id: 'psico', t: 'Psicología' }]} />
      <div className="mt-3">{vista === 'hora' ? <Hora s={s} /> : vista === 'conversar' ? <Conversar s={s} /> : <Derivados s={s} />}</div>
    </Pantalla>
  )
}
function Hora({ s }: { s: Seccion }) {
  const { d, dni, hacer } = useApp()
  const [sem, setSem] = useState<number | null>(null)
  const [f, setF] = useState({ cambio: false, otro: '', nota: '' })
  if (GRADO[s.grado].nivel === 'inicial') return <Vacio dibujo>En inicial la tutoría va en todos los momentos del día, no en una hora aparte. Usa «Conversar» y «Psicología» cuando una niña o un niño lo necesite.</Vacio>
  const k = T.semanaActual(d)
  const t = T.temaDe(d, s, k)
  const horas = T.horasTutoria(d, s, k)
  const estado = T.estadoSemana(d, s, k)
  const faltan = T.porRegistrar(d, s).filter((i) => i !== k)
  const puede = estado !== 'hecha' && horas.length > 0 && horas[0].f <= d.hoy
  const pide = T.pedidosTema(d, s).slice(0, 5)
  const max = Math.max(1, ...pide.map((x) => x.n))
  const orden = T.ordenDe(d, s)
  const ahora = Math.floor(k / 2)
  const abrir = (i: number) => { setF({ cambio: false, otro: '', nota: '' }); setSem(i) }
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{T.semanas(d)[k] > d.hoy ? `Semana del ${fechaMedia(T.semanas(d)[k])}` : 'Esta semana'} · {T.DIMENSION[t.dim]}</p>
        <p className="mt-1 text-[24px] font-extrabold leading-tight">{t.t}</p><p className="mt-1.5 text-sm">{t.d}</p>
        <p className="mt-2 text-sm text-muted">{horas.length ? horas.map((h) => `${mayus(fechaMedia(h.f))}, ${h.inicio}`).join(' · ') : 'Esta semana no hay hora de tutoría por los feriados'}</p>
        {estado === 'hecha' ? <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-mint-700"><Check className="size-4" aria-hidden="true" /> Registrada</p> : puede && <Button fullWidth size="lg" className="mt-4" onPress={() => abrir(k)}><PenLine className="size-5" /> Registrar</Button>}
      </div>
      {faltan.length > 0 && <div className="mt-3 flex flex-col gap-2">{faltan.map((i) => <Fila key={i} icono={fechaCorta(T.semanas(d)[i]).split(' ')[0]} color="bg-peach-100 text-peach-700" titulo={T.temaDe(d, s, i).t} detalle={`Semana del ${fechaMedia(T.semanas(d)[i])}, sin registrar`} derecha={flecha} onPress={() => abrir(i)} />)}</div>}
      {pide.length > 0 && <><Titulo>De qué quieren conversar</Titulo><div className={caja}><ul className="flex flex-col gap-3">{pide.map(({ t: x, n }) => { const i = orden.indexOf(x.id); return <li key={x.id}><p className="flex items-center justify-between gap-2 text-sm"><span className="font-semibold">{x.t}</span><span className="shrink-0 tabular text-muted">{n} de {lista(d, s.id).length}</span></p><span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-lav-100"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / max) * 100}%` }} /></span>{i > ahora + 1 ? <button type="button" className="mt-1 flex h-9 items-center gap-1 text-sm font-semibold text-lav-600" onClick={() => hacer((y) => T.adelantar(y, s.id, x.id, dni), 'Será el siguiente taller')}><ArrowUp className="size-4" aria-hidden="true" /> Hacerlo antes</button> : <p className="mt-1 text-xs text-muted">{i === ahora ? 'Es el de esta semana' : i > ahora ? 'Es el siguiente' : 'Ya se trabajó'}</p>}</li> })}</ul></div><p className="mt-2 text-xs text-muted">Se cuentan los pedidos, sin nombres.</p></>}
      <Titulo>Próximos talleres</Titulo>
      <div className="flex flex-col gap-2">{[1, 2, 3].filter((x) => T.semanas(d)[(ahora + x) * 2]).map((x) => { const y = T.temaDe(d, s, (ahora + x) * 2); return <Fila key={x} icono={fechaCorta(T.semanas(d)[(ahora + x) * 2])} color="bg-lav-100 text-lav-600 !w-14 !text-xs" titulo={y.t} detalle={T.DIMENSION[y.dim]} /> })}</div>
      <p className="mt-3 text-xs text-muted">La tutoría no lleva nota. Cada taller dura dos semanas.</p>
      {sem !== null && <Hoja abierta cerrar={() => setSem(null)} titulo={T.temaDe(d, s, sem).t} detalle={`Semana del ${fechaMedia(T.semanas(d)[sem])}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.registrarSesion(x, s.id, sem, { otro: f.cambio ? f.otro : undefined, nota: f.nota }, dni), 'Tutoría registrada')) setSem(null) }}>Guardar</Button>}>
        <Interruptor titulo="Conversamos de otro tema" descripcion="Por algo que pasó en el salón" isSelected={f.cambio} onChange={(cambio) => setF({ ...f, cambio })} />
        {f.cambio && <Campo id="tu-o" label="De qué" valor={f.otro} onChange={(otro) => setF({ ...f, otro })} />}
        <Campo id="tu-n" label="Qué funcionó y qué falta" area opcional valor={f.nota} onChange={(nota) => setF({ ...f, nota })} ayuda="Sin nombres de estudiantes" />
      </Hoja>}
    </>
  )
}

function Conversar({ s }: { s: Seccion }) {
  const { d, dni } = useApp()
  const [nueva, setNueva] = useState<{ alumno: string; c?: Conversacion } | null>(null)
  const [id, setId] = useState('')
  const [psico, setPsico] = useState('')
  const p = T.pendientesTutor(d, dni)
  const todas = T.conversaciones(d).filter((c) => c.con === dni && c.estado !== 'anulada')
  const prox = todas.filter((c) => c.estado === 'acordada' && c.fecha! > d.hoy)
  const hechas = todas.filter((c) => c.estado === 'hecha').sort((x, y) => y.fecha!.localeCompare(x.fecha!))
  const mira = T.conviene(d, s.id).slice(0, 5)
  const nom = (c: Conversacion) => nombreCorto(alumnoPor(d, c.alumno)!)
  return (
    <>
      <Button fullWidth size="lg" onPress={() => setNueva({ alumno: '' })}><CalendarPlus className="size-5" /> Acordar una conversación</Button>
      {(p.pedidas.length > 0 || p.hoy.length > 0 || p.seguir.length > 0) && <div className="mt-3 flex flex-col gap-2">
        {p.pedidas.map((c) => <Fila key={c.id} icono={<MessageCircleHeart className="size-5" />} color="bg-coral-100 text-coral-700" titulo={`${nom(c)} quiere conversar`} detalle={T.MOTIVOS[c.motivo].t} derecha={flecha} onPress={() => setNueva({ alumno: c.alumno, c })} />)}
        {p.hoy.map((c) => <Fila key={c.id} icono={<MessagesSquare className="size-5" />} color="bg-peach-100 text-peach-700" titulo={nom(c)} detalle={`${c.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(c.fecha!))}, ${c.hora} · falta registrar`} derecha={flecha} onPress={() => setId(c.id)} />)}
        {p.seguir.map((c) => <Fila key={c.id} icono={<MessagesSquare className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Volver a conversar con ${nom(c)}`} detalle={c.acuerdos} derecha={flecha} onPress={() => setNueva({ alumno: c.alumno })} />)}
      </div>}
      {prox.length > 0 && <><Titulo>Acordadas</Titulo><div className="flex flex-col gap-2">{prox.map((c) => <Fila key={c.id} icono={<MessagesSquare className="size-5" />} titulo={nom(c)} detalle={`${mayus(fechaMedia(c.fecha!))}, ${c.hora} · ${c.lugar}`} derecha={flecha} onPress={() => setId(c.id)} />)}</div></>}
      {mira.length > 0 && <><Titulo>Conviene acercarse</Titulo><div className="flex flex-col gap-2">{mira.map(({ a, por }) => <Fila key={a.id} icono={<Heart className="size-5" />} color="bg-sky-100 text-sky-700" titulo={nombreCorto(a)} detalle={por.join('. ')} derecha={flecha} onPress={() => setNueva({ alumno: a.id })} />)}</div><p className="mt-2 text-xs text-muted">Son hechos del sistema, no un diagnóstico. Solo lo ves tú.</p></>}
      {hechas.length > 0 && <><Titulo>Conversaciones</Titulo><div className="flex flex-col gap-2">{hechas.map((c) => <Fila key={c.id} titulo={nom(c)} detalle={<>{mayus(fechaMedia(c.fecha!))} · {T.MOTIVOS[c.motivo].t}<span className="block text-ink">{c.acuerdos}</span></>} onPress={() => setId(c.id)} />)}</div></>}
      {nueva && <Acordar s={s} {...nueva} cerrar={() => setNueva(null)} />}
      {id && <VerConversacion id={id} cerrar={() => setId('')} cambiar={(c) => { setId(''); setNueva({ alumno: c.alumno, c }) }} derivar={(a) => { setId(''); setPsico(a) }} />}
      {psico && <Derivar s={s} id={psico} cerrar={() => setPsico('')} />}
    </>
  )
}
function Acordar({ s, alumno, c, cerrar }: { s: Seccion; alumno: string; c?: Conversacion; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const [f, setF] = useState({ alumno, motivo: c?.motivo ?? 'estudio', fecha: c?.fecha ?? siguienteLectivo(d.hoy), hora: c?.hora ?? '10:30 a. m.', lugar: c?.lugar ?? T.LUGARES[0] })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const pidio = c?.pide === 'estudiante'
  return (
    <Hoja abierta cerrar={cerrar} titulo="Acordar una conversación" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.acordar(x, dni, { ...f, id: c?.id }), 'Conversación acordada', 'Su familia recibió el aviso y dirección la ve.')) cerrar() }}>Acordar y avisar</Button>}>
      {c ? <p className="rounded-2xl bg-lav-50 p-3 text-sm"><b>{nombreCorto(alumnoPor(d, c.alumno)!)}</b>{pidio && ` pidió conversar sobre: ${T.MOTIVOS[c.motivo].yo.toLowerCase()}.`}</p> : <BuscarAlumno etiqueta="Estudiante" alumnos={lista(d, s.id)} valor={f.alumno} onChange={(v) => p({ alumno: v })} />}
      {!pidio && <Elegir label="Sobre qué" valor={f.motivo} onChange={(motivo) => p({ motivo })} opciones={Object.entries(T.MOTIVOS).map(([id, x]) => ({ id, t: x.t }))} />}
      <div className="grid grid-cols-2 gap-3"><Campo id="cv-f" label="Día" tipo="date" min={d.hoy} valor={f.fecha} onChange={(fecha) => p({ fecha })} /><Elegir label="Hora" valor={f.hora} onChange={(hora) => p({ hora })} opciones={[...new Set([f.hora, ...HORAS])].map((h) => ({ id: h, t: h }))} /></div>
      <Elegir label="Dónde" valor={f.lugar} onChange={(lugar) => p({ lugar })} opciones={T.LUGARES.map((x) => ({ id: x, t: x }))} />
      <p className="text-sm text-muted">Siempre a la vista de otras personas adultas.{pidio ? ' La familia sabrá que van a conversar, no el tema.' : ''}</p>
    </Hoja>
  )
}
function VerConversacion({ id, cerrar, cambiar, derivar }: { id: string; cerrar: () => void; cambiar: (c: Conversacion) => void; derivar: (alumno: string) => void }) {
  const { d, dni, hacer } = useApp()
  const c = T.conversaciones(d).find((x) => x.id === id)!
  const a = alumnoPor(d, c.alumno)!
  const [f, setF] = useState({ acuerdos: '', reserva: '', vuelve: '' })
  const ya = c.estado === 'hecha'
  const toca = !ya && c.fecha! <= d.hoy
  return (
    <Hoja abierta cerrar={cerrar} titulo={nombreCorto(a)} detalle={`${mayus(fechaMedia(c.fecha!))}, ${c.hora} · ${c.lugar}`} pie={toca ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.registrarConversacion(x, c.id, f, dni), 'Conversación registrada', 'La familia recibió el acuerdo.')) cerrar() }}>Guardar</Button> : ya ? (T.casoAbierto(d, a.id) ? undefined : <Button fullWidth size="lg" variant="secondary" onPress={() => derivar(a.id)}>Pedir apoyo a psicología</Button>) : <><Button size="lg" variant="secondary" className="flex-1" onPress={() => { if (hacer((x) => T.anularConversacion(x, c.id), 'Conversación anulada')) cerrar() }}>Anular</Button><Button size="lg" className="flex-1" onPress={() => cambiar(c)}>Cambiar</Button></>}>
      {ya ? <><p className="text-sm"><b className="block">Acuerdo</b>{c.acuerdos}</p>{c.reserva && <p className="rounded-2xl bg-lav-50 p-3 text-sm"><b className="block">Solo para ti y psicología</b>{c.reserva}</p>}{c.vuelve && <p className="text-sm text-muted">Quedaron en volver a conversar el {fechaMedia(c.vuelve)}.</p>}</> : !toca ? <p className="text-sm">{T.MOTIVOS[c.motivo].t}. La registras después de conversar.</p> : <>
        <Campo id="cr-a" label="Acuerdo" area valor={f.acuerdos} onChange={(acuerdos) => setF({ ...f, acuerdos })} ayuda="Lo lee su familia" />
        <Campo id="cr-r" label="Nota reservada" area opcional valor={f.reserva} onChange={(reserva) => setF({ ...f, reserva })} ayuda="Solo la ven tú y psicología" />
        <Campo id="cr-v" label="Volver a conversar" tipo="date" opcional min={d.hoy} valor={f.vuelve} onChange={(vuelve) => setF({ ...f, vuelve })} />
        <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">Si te contó que alguien le hace daño o que quiere hacerse daño, no prometas guardarlo. Quédate con {de(a)} y pide apoyo a psicología ahora.</p>
      </>}
    </Hoja>
  )
}

// ---------- Psicología, desde tutoría ----------
function Derivados({ s }: { s: Seccion }) {
  const { d, dni } = useApp()
  const [form, setForm] = useState(false)
  const [id, setId] = useState('')
  const l = T.casos(d).filter((c) => alumnoPor(d, c.alumno)!.seccion === s.id).flatMap((c) => { const x = T.verCaso(d, c, 'docente', dni); return x ? [x] : [] })
  return (
    <>
      <Button fullWidth size="lg" onPress={() => setForm(true)}><Plus className="size-5" /> Pedir apoyo a psicología</Button>
      <div className="mt-3 flex flex-col gap-2">{l.length ? l.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />) : <Vacio dibujo>Nadie de tu sección está con psicología.</Vacio>}</div>
      {form && <Derivar s={s} cerrar={() => setForm(false)} />}
      {id && <CasoColegio id={id} cerrar={() => setId('')} />}
    </>
  )
}
export function FilaCaso({ c, onPress }: { c: CasoPsico; onPress: () => void }) {
  const { d } = useApp()
  const a = alumnoPor(d, c.alumno)!
  const e = T.etiquetaCaso(c)
  return <Fila icono={T.urgente(c) ? <Siren className="size-5" /> : <HandHeart className="size-5" />} color={T.urgente(c) ? 'bg-coral-100 text-coral-700' : undefined} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)} derecha={<Chip size="sm" variant="soft" color={e.c}>{e.t}</Chip>} onPress={onPress} />
}
export function Derivar({ s, id = '', cerrar }: { s: Seccion; id?: string; cerrar: () => void }) {
  const { d, dni, hacer, ir } = useApp()
  const [f, setF] = useState<T.FormCaso>({ alumno: id, motivo: 'animo', observado: '', intento: '', riesgo: false, casa: false, violencia: false })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  return (
    <Hoja abierta cerrar={cerrar} titulo="Pedir apoyo a psicología" pie={<Button fullWidth size="lg" variant={f.riesgo ? 'danger' : 'primary'} onPress={() => { if (hacer((x) => T.derivar(x, f, dni), (n) => (f.riesgo ? 'Avisamos a psicología y dirección' : `Caso ${n} enviado`), f.riesgo ? 'Sigue los pasos ahora.' : 'La familia recibió el pedido de permiso.')) { cerrar(); if (f.riesgo) ir('tutoria', 'psico'); else if (f.violencia) ir('convivencia') } }}>{f.riesgo ? 'Avisar ahora' : 'Enviar'}</Button>}>
      <BuscarAlumno etiqueta="Estudiante" alumnos={lista(d, s.id)} valor={f.alumno} onChange={(alumno) => p({ alumno })} />
      <Interruptor titulo="Hay un riesgo para su vida o su seguridad" descripcion="No espera el permiso de la familia" isSelected={f.riesgo} onChange={(riesgo) => p({ riesgo })} />
      {f.riesgo && <><Interruptor titulo="El peligro puede venir de su casa" isSelected={f.casa} onChange={(casa) => p({ casa })} /><Lineas /></>}
      {!f.riesgo && <Elegir label="Sobre qué" valor={f.motivo} onChange={(motivo) => p({ motivo })} opciones={Object.entries(T.MOTIVOS).map(([k, x]) => ({ id: k, t: x.t }))} />}
      <Campo id="dv-o" label={f.riesgo ? 'Qué viste o qué te dijo' : 'Qué viste'} area valor={f.observado} onChange={(observado) => p({ observado })} ayuda="Hechos, cuándo y cuántas veces. Sin diagnósticos" />
      {!f.riesgo && <Campo id="dv-i" label="Qué se hizo hasta ahora" area valor={f.intento ?? ''} onChange={(intento) => p({ intento })} />}
      <Interruptor titulo="Puede haber violencia o acoso" descripcion="Además se abre el caso en Convivencia, que tiene plazos" isSelected={f.violencia} onChange={(violencia) => p({ violencia })} />
    </Hoja>
  )
}
/** Lo que ven tutoría y dirección: en qué va, qué hacer y, si hay un riesgo, los pasos. */
function CasoColegio({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { d, rol, dni } = useApp()
  const c = T.casoPor(d, id)
  const v = c && T.verCaso(d, c, rol, dni)
  if (!v) return null
  const a = alumnoPor(d, v.alumno)!
  const e = T.etiquetaCaso(v)
  return (
    <Hoja abierta cerrar={cerrar} titulo={nombreCorto(a)} detalle={`${v.codigo} · ${dondeEstudia(d, a)}`}>
      <Chip className="self-start" variant="soft" color={e.c}>{e.t}</Chip>
      {T.urgente(v) && !v.riesgo && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700"><b>Pidió ayuda para hoy.</b> Busquen a {de(a)} ahora y no le dejen sin compañía hasta que converse con psicología.</p>}
      {v.riesgo && <PasosRiesgo c={v} />}
      {v.observado && <p className="text-sm"><b className="block">Lo que se vio</b>{v.observado}</p>}
      {v.aula && <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><b className="block">En el aula</b>{v.aula.texto}</p>}
      {v.salud && <div className="text-sm"><b className="block">{v.salud.fue ? 'Se atiende en un centro de salud' : 'Su familia recibió una ficha para ir a un centro de salud'}</b>{v.salud.avances.map((x) => <p key={x.fecha + x.texto} className="mt-1"><span className="text-muted">{mayus(fechaMedia(x.fecha))}:</span> {x.texto}</p>)}</div>}
      <p className="text-xs text-muted">Lo que conversa con psicología es reservado. {rol === 'direccion' ? 'Aquí ves en qué va el caso.' : 'Aquí ves en qué va y cómo ayudar.'}</p>
    </Hoja>
  )
}
export function PasosRiesgo({ c }: { c: CasoPsico }) {
  const { yo, hacer } = useApp()
  const [paso, setPaso] = useState('')
  const [nota, setNota] = useState('')
  const l = T.pasosRiesgo(c)
  const abierto = T.riesgoAbierto(c)
  return (
    <div className={`flex flex-col gap-3 rounded-[24px] p-4 ${abierto ? 'bg-coral-100' : 'bg-lav-50'}`}>
      <p className={`font-bold ${abierto ? 'text-coral-700' : ''}`}>{abierto ? 'Haz esto ahora' : 'Pasos seguidos'}</p>
      <ol className="flex flex-col gap-2">{l.map((p, i) => { const h = c.riesgo!.pasos[p.id]; const bloqueado = p.id === 'volver' && abierto; return (
        <li key={p.id} className="rounded-2xl bg-white p-3 text-sm">
          <div className="flex items-start gap-3"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${h ? 'bg-mint-400 text-white' : 'bg-lav-100 text-lav-600'}`}>{h ? <Check className="size-4" aria-hidden="true" /> : i + 1}</span><span className="min-w-0 flex-1"><b className="block">{p.t}</b><span className="text-muted">{h ? `${fechaMedia(h.fecha)}, ${h.hora} · ${h.por}. ${h.nota}` : p.d}</span></span></div>
          {!h && !bloqueado && !c.cierra && (paso === p.id ? <div className="mt-3 flex flex-col gap-2"><Campo id={`rs-${p.id}`} label="Con quién y qué se hizo" valor={nota} onChange={setNota} /><Button onPress={() => { if (hacer((x) => T.hacerPaso(x, c.id, p.id, nota, nombreCorto(yo)), 'Paso registrado')) { setPaso(''); setNota('') } }}>Guardar</Button></div> : <Button size="sm" variant="secondary" className="mt-2" aria-label={`Marcar: ${p.t}`} onPress={() => { setPaso(p.id); setNota('') }}>Marcar</Button>)}
        </li>
      ) })}</ol>
      {abierto && <Lineas />}
    </div>
  )
}

// ---------- Dirección ----------
function DeDireccion() {
  const { d, sede, multiSede } = useApp()
  const [id, setId] = useState('')
  const secs = todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede)
  const ids = new Set(secs.map((s) => s.id))
  const l = T.casos(d).filter((c) => ids.has(alumnoPor(d, c.alumno)!.seccion)).flatMap((c) => { const x = T.verCaso(d, c, 'direccion', ''); return x ? [x] : [] })
  const abiertos = l.filter((c) => !c.cierra)
  const urge = abiertos.filter(T.urgente)
  const resto = abiertos.filter((c) => !urge.includes(c))
  const sin = secs.map((s) => ({ s, n: T.porRegistrar(d, s).length })).filter((x) => x.n)
  const temas = T.resumenTemas(d, secs).slice(0, 5)
  const max = Math.max(1, ...temas.map((x) => x.n))
  const conv = T.conversaciones(d).filter((c) => ids.has(alumnoPor(d, c.alumno)!.seccion) && c.estado === 'acordada' && c.fecha! >= d.hoy)
  return (
    <Pantalla encabezado={<Encabezado titulo="Tutoría y psicología" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      {urge.length > 0 && <div className="mb-3 flex flex-col gap-2">{urge.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />)}</div>}
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">Con apoyo de psicología</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{abiertos.length}</p><p className="mt-1.5 text-sm text-muted">{l.length - abiertos.length} {l.length - abiertos.length === 1 ? 'cerrado' : 'cerrados'} este año. Lo que se conversa es reservado.</p></div>
      {resto.length > 0 && <div className="mt-3 flex flex-col gap-2">{resto.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />)}</div>}
      {sin.length > 0 && <><Titulo>Tutorías sin registrar</Titulo><div className="flex flex-col gap-2">{sin.map(({ s, n }) => <Fila key={s.id} icono={n} color="bg-peach-100 text-peach-700" titulo={`${s.nombre} de ${NIVEL_NOMBRE[GRADO[s.grado].nivel].toLowerCase()}`} detalle={quien(s.tutor)} />)}</div></>}
      {conv.length > 0 && <><Titulo>Conversaciones acordadas</Titulo><div className="flex flex-col gap-2">{conv.map((c) => <Fila key={c.id} icono={<MessagesSquare className="size-5" />} titulo={nombreCorto(alumnoPor(d, c.alumno)!)} detalle={`${mayus(fechaMedia(c.fecha!))}, ${c.hora} con ${quien(c.con)} · ${c.lugar}`} />)}</div></>}
      <Titulo>De qué quieren conversar los estudiantes</Titulo>
      <div className={caja}><ul className="flex flex-col gap-3">{temas.map(({ t, n }) => <li key={t.id}><p className="flex justify-between gap-2 text-sm"><span className="font-semibold">{t.t}</span><span className="tabular text-muted">{n}</span></p><span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-lav-100"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / max) * 100}%` }} /></span></li>)}</ul></div>
      {id && <CasoColegio id={id} cerrar={() => setId('')} />}
    </Pantalla>
  )
}

// ---------- Estudiante ----------
function DeAlumno() {
  const { d, dni, alumno, hacer } = useApp()
  const a = alumno!
  const s = seccionPor(d, a.seccion)!
  const [f, setF] = useState<{ con: 'tutor' | 'psicologia'; motivo: string } | null>(null)
  const [hoy, setHoy] = useState(false)
  const [temas, setTemas] = useState<string[] | null>(null)
  const k = T.semanaActual(d)
  const t = T.temaDe(d, s, k)
  const h = T.horasTutoria(d, s, k)
  const cv = T.conversacionesDe(d, a.id).map((c) => T.verConversacion(c, 'alumno', dni)).slice(0, 3)
  const cs = T.casoAbierto(d, a.id)
  const c = cs && T.verCaso(d, cs, 'alumno', dni)
  const cita = c?.citas.find((x) => x.estado === 'acordada')
  const pedi = d.temasPedidos[a.id]
  return (
    <Pantalla encabezado={<Encabezado titulo="Tutoría" />}>
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">En tutoría, con {quien(s.tutor)}</p><p className="mt-1 text-[24px] font-extrabold leading-tight">{t.t}</p><p className="mt-1.5 text-sm text-muted">{h.length ? h.map((x) => `${mayus(fechaMedia(x.f))}, ${x.inicio}`).join(' · ') : 'Esta semana no hay hora de tutoría'}</p></div>
      {c && <div className={`mt-3 ${caja}`}><p className="font-bold">Tu conversación con psicología</p><p className="mt-1 text-sm">{cita ? `${mayus(fechaMedia(cita.fecha))}, ${cita.hora}, con Teresa Valdez.` : c.hoy ? 'Ya avisamos. Te buscarán hoy. Si puedes, ve ahora con un adulto de confianza.' : c.citas.some((x) => x.estado === 'hecha') && !c.permiso ? 'Pedimos permiso a tu familia para seguir conversando.' : 'Teresa Valdez te avisará el día y la hora.'}</p></div>}
      <Titulo>Quiero conversar</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => setF({ con: 'tutor', motivo: 'estudio' })} className="rounded-[22px] bg-white p-4 text-left shadow-sm"><Users className="size-5 text-lav-600" aria-hidden="true" /><b className="mt-2 block text-sm">Con mi tutor o tutora</b><span className="text-sm text-muted">{quien(s.tutor)}</span></button>
        <button type="button" onClick={() => setF({ con: 'psicologia', motivo: 'animo' })} className="rounded-[22px] bg-white p-4 text-left shadow-sm"><MessageCircleHeart className="size-5 text-lav-600" aria-hidden="true" /><b className="mt-2 block text-sm">Con la psicóloga</b><span className="text-sm text-muted">Teresa Valdez</span></button>
      </div>
      <button type="button" onClick={() => setHoy(true)} className="mt-2.5 flex w-full items-center gap-3 rounded-[22px] bg-coral-100 p-4 text-left text-coral-700"><Siren className="size-5 shrink-0" aria-hidden="true" /><span className="flex-1 font-semibold">Necesito ayuda hoy</span><ChevronRight className="size-5" aria-hidden="true" /></button>
      {cv.length > 0 && <div className="mt-3 flex flex-col gap-2">{cv.map((x) => <Fila key={x.id} icono={<MessagesSquare className="size-5" />} titulo={x.estado === 'pedida' ? 'Pediste conversar' : `${mayus(fechaMedia(x.fecha!))}, ${x.hora}`} detalle={x.estado === 'pedida' ? `${quien(x.con)} te dirá cuándo` : x.estado === 'acordada' ? `Con ${quien(x.con)} · ${x.lugar}` : <>Acordaron: {x.acuerdos}</>} />)}</div>}
      <Titulo>Temas para tutoría</Titulo>
      <div className={caja}>{pedi && !temas ? <><p className="text-sm">Pediste: <b>{pedi.map((x) => T.tema(x).t).join(', ')}</b>.</p><Button variant="secondary" className="mt-3" onPress={() => setTemas(pedi)}>Cambiar</Button></> : <><p className="text-sm text-muted">Elige hasta tres. Se cuentan los pedidos, sin tu nombre.</p><div className="mt-3 flex flex-wrap gap-2">{T.temasParaPedir(gradoDe(d, a).nivel).map((x) => { const si = (temas ?? []).includes(x.id); return <button key={x.id} type="button" role="checkbox" aria-checked={si} onClick={() => setTemas(si ? (temas ?? []).filter((y) => y !== x.id) : [...(temas ?? []), x.id])} className={`min-h-10 rounded-full px-3.5 py-1.5 text-left text-sm font-semibold ${si ? 'bg-accent text-white' : 'bg-lav-50'}`}>{x.t}</button> })}</div><Button fullWidth className="mt-3" isDisabled={!temas?.length} onPress={() => { if (hacer((x) => T.pedirTemas(x, a.id, temas!), 'Listo, lo tendrán en cuenta')) setTemas(null) }}>Enviar</Button></>}</div>
      <Titulo>Líneas de ayuda</Titulo>
      <Lineas />
      <Hoja abierta={!!f} cerrar={() => setF(null)} titulo={f?.con === 'psicologia' ? 'Conversar con la psicóloga' : `Conversar con ${quien(s.tutor)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.pedirConversar(x, a.id, { ...f!, hoy: false }), 'Pedido enviado', 'Te avisaremos el día y la hora.')) setF(null) }}>Pedir</Button>}>
        {f && <Botonera etiqueta="Sobre qué" cols={2} valor={f.motivo} onChange={(motivo) => setF({ ...f, motivo })} opciones={Object.entries(T.MOTIVOS).map(([id, x]) => ({ id, t: x.yo }))} />}
        <p className="rounded-2xl bg-lav-50 p-3 text-sm">{f?.con === 'psicologia' ? 'La primera conversación es solo contigo. Si quieren seguir, pediremos permiso a tu familia, sin contar lo que dijiste.' : 'Tu familia sabrá que vas a conversar, no de qué.'} Solo se cuenta a otra persona si tu vida o tu seguridad están en peligro.</p>
      </Hoja>
      <Hoja abierta={hoy} cerrar={() => setHoy(false)} titulo="Pedir ayuda hoy" pie={<Button fullWidth size="lg" variant="danger" onPress={() => { if (hacer((x) => T.pedirConversar(x, a.id, { con: 'psicologia', motivo: 'otro', hoy: true }), 'Ya avisamos', 'Te buscarán hoy mismo.')) setHoy(false) }}>Avisar ahora</Button>}>
        <p className="text-sm">La psicóloga y dirección reciben tu aviso en este momento y te buscan. No tienes que escribir nada.</p>
        <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">Si estás en peligro o piensas en hacerte daño, no te quedes a solas: ve ahora con un adulto de confianza o llama al 113, opción 5.</p>
        <Lineas />
        <p className="text-sm"><b>Esta es una versión de prueba:</b> el aviso no llega a personas reales. Las líneas 113, 100 y 106 sí funcionan.</p>
      </Hoja>
    </Pantalla>
  )
}

// ---------- Familia ----------
function DeFamilia() {
  const { alumno } = useApp()
  return <Pantalla encabezado={<Encabezado titulo="Tutoría y apoyo" />}><SelectorHijo /><DeUno key={alumno!.id} a={alumno!} /></Pantalla>
}
function DeUno({ a }: { a: Alumno }) {
  const { d, dni, hacer, ir } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const [pide, setPide] = useState(false)
  const [f, setF] = useState({ motivo: 'animo', texto: '' })
  const [firma, setFirma] = useState<{ que: 'informe' | 'plan'; id: string } | null>(null)
  const [nota, setNota] = useState('')
  const s = seccionPor(d, a.seccion)!
  const inicial = GRADO[s.grado].nivel === 'inicial'
  const k = T.semanaActual(d)
  const t = inicial ? null : T.temaDe(d, s, k)
  const cv = T.conversacionesDe(d, a.id).map((c) => T.verConversacion(c, 'apoderado', dni)).filter((c) => c.estado !== 'pedida').slice(0, 4)
  const cs = T.casoAbierto(d, a.id)
  const c = cs && T.verCaso(d, cs, 'apoderado', dni)
  const inf = I.pedagogicoDe(d, a.id)
  const nuevo = I.planPorFirmar(d, a.id)
  const plan = I.planDe(d, a.id)
  const cita = c?.citas.find((x) => x.estado === 'acordada')
  const firmar = () => { const x = firma!; if (hacer((y) => (x.que === 'informe' ? I.firmarPedagogico(y, x.id, 'familia', dni, nota) : I.firmarPlan(y, x.id, 'familia', dni, nota)), x.que === 'informe' ? 'Informe firmado' : 'Plan firmado', 'Gracias por revisarlo.')) { setFirma(null); setNota('') } }
  return (
    <>
      {c && !c.permiso && <div className="mt-3 rounded-[28px] bg-peach-100 p-5"><p className="text-sm font-semibold text-peach-700">Necesitamos tu permiso</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{de(a)} y la psicóloga del colegio</p><p className="mt-2 text-sm">Queremos que converse con Teresa Valdez{c.pide === 'estudiante' ? ', como pidió' : ''}. Es una orientación, no un tratamiento, y no tiene costo. Te contaremos cómo ayudar en casa. Lo que diga {de(a)} es reservado, salvo que su vida o su seguridad estén en peligro. Puedes cambiar de opinión cuando quieras.</p><div className="mt-4 flex gap-2"><Button size="lg" variant="secondary" className="flex-1 bg-white" onPress={() => hacer((x) => T.darPermiso(x, c.id, false, dni), 'Respuesta registrada', 'Su tutor seguirá atento en clase.')}>No por ahora</Button><Button size="lg" className="flex-1" onPress={() => hacer((x) => T.darPermiso(x, c.id, true, dni), 'Gracias por tu permiso', 'Te avisaremos cada cita.')}>Doy permiso</Button></div></div>}
      {inf && !inf.firmas.familia && <PorFirmar t="Informe pedagógico" d={`${quien(inf.por)} cuenta cómo aprende ${de(a)} y qué apoyos ya empezaron.`} leer={() => setDoc({ tipo: 'informe-pedagogico', id: inf.id })} firmar={() => setFirma({ que: 'informe', id: inf.id })} />}
      {nuevo && !nuevo.firmas.familia && <PorFirmar t="Plan personalizado" d={`Las metas de ${de(a)} para este año y cómo se le apoyará.`} leer={() => setDoc({ tipo: 'plan-personal', alumno: a.id, id: nuevo.id })} firmar={() => setFirma({ que: 'plan', id: nuevo.id })} />}
      <div className="mt-3 rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{inicial ? 'Su docente' : 'Su tutoría'}: {quien(s.tutor)}</p>{t ? <><p className="mt-1 text-[22px] font-extrabold leading-tight">{t.t}</p><p className="mt-1.5 text-sm">{t.d} Pregúntale qué le pareció.</p></> : <p className="mt-1 text-[22px] font-extrabold leading-tight">Acompaña cada momento del día</p>}<Button fullWidth variant="secondary" className="mt-4 bg-white" onPress={() => ir('tramites', 'cita')}>Pedir una reunión</Button></div>
      {c?.permiso && <div className={`mt-3 ${caja}`}>
        <p className="flex items-center gap-2 font-bold"><HandHeart className="size-5 text-lav-600" aria-hidden="true" /> Psicología</p>
        <p className="mt-1 text-sm">{!c.permiso.si ? 'No diste permiso. Si cambias de opinión, puedes darlo aquí.' : cita ? `Próxima cita: ${fechaMedia(cita.fecha)}, ${cita.hora}.` : c.citas.length ? 'Está en acompañamiento.' : 'Pronto te avisaremos la primera cita.'}</p>
        {c.casa && <p className="mt-2 rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><b className="block">Para la casa</b>{c.casa.texto}</p>}
        {c.salud && <div className="mt-2 rounded-2xl bg-lav-50 p-3 text-sm"><b className="block">{c.salud.centro}</b>{c.salud.fue ? `Fueron el ${fechaMedia(c.salud.fue)}.` : 'Psicología recomienda que vayan. Lleva la ficha de derivación.'}<div className="mt-2 flex gap-2"><Button size="sm" variant="secondary" className="bg-white" onPress={() => setDoc({ tipo: 'derivacion', id: c.id })}><FileText className="size-4" /> Ver ficha</Button>{!c.salud.fue && <Button size="sm" onPress={() => hacer((x) => T.fueASalud(x, c.id), 'Gracias por avisarnos')}>Ya fuimos</Button>}</div></div>}
        <button type="button" className="mt-2 h-10 text-sm font-semibold text-lav-600" onClick={() => hacer((x) => T.darPermiso(x, c.id, !c.permiso!.si, dni), c.permiso!.si ? 'Permiso retirado' : 'Gracias por tu permiso')}>{c.permiso.si ? 'Retirar el permiso' : 'Dar permiso'}</button>
      </div>}
      {(plan || inf) && <><Titulo>Cómo se le apoya en clase</Titulo><div className={caja}><ListaApoyos l={I.ajustesDe(d, a.id)} />{plan && I.estadoPlan(d, plan) !== 'por firmar' && <div className="mt-4"><p className="mb-2 flex items-center gap-2 font-bold"><Target className="size-5 text-lav-600" aria-hidden="true" /> Sus metas</p><Metas p={plan} /></div>}{plan && Object.entries(plan.revisiones).slice(-1).map(([per, r]) => <p key={per} className="mt-3 text-sm">{r.texto}</p>)}<div className="mt-4"><EstadoFirmas f={(nuevo ?? plan ?? inf)!.firmas} /></div><div className="mt-3 flex gap-2">{inf && <Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'informe-pedagogico', id: inf.id })}><FileText className="size-4" /> Informe</Button>}{plan && <Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'plan-personal', alumno: a.id })}><FileText className="size-4" /> Plan</Button>}</div></div></>}
      {cv.length > 0 && <><Titulo>Conversaciones de tutoría</Titulo><div className="flex flex-col gap-2">{cv.map((x) => <Fila key={x.id} icono={<MessagesSquare className="size-5" />} titulo={`${mayus(fechaMedia(x.fecha!))}, ${x.hora}`} detalle={x.estado === 'hecha' ? <>Acordaron: {x.acuerdos}</> : `Con ${quien(x.con)}${x.pide === 'tutor' ? `. ${T.MOTIVOS[x.motivo].t}` : ''}`} />)}</div></>}
      {!cs && <><Titulo>¿Notas algo distinto en casa?</Titulo><Button fullWidth size="lg" variant="secondary" className="bg-white shadow-sm" onPress={() => { setF({ motivo: 'animo', texto: '' }); setPide(true) }}><MessageCircleHeart className="size-5" /> Pedir apoyo a psicología</Button></>}
      <Titulo>Líneas de ayuda</Titulo>
      <Lineas />
      <Hoja abierta={pide} cerrar={() => setPide(false)} titulo="Pedir apoyo a psicología" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.pedirApoyo(x, a.id, f, dni), 'Pedido enviado', 'Teresa Valdez te avisará la primera cita.')) setPide(false) }}>Enviar</Button>}>
        <Elegir label="Sobre qué" valor={f.motivo} onChange={(motivo) => setF({ ...f, motivo })} opciones={Object.entries(T.MOTIVOS).map(([id, x]) => ({ id, t: x.t }))} />
        <Campo id="pa-t" label="Qué notas en casa" area valor={f.texto} onChange={(texto) => setF({ ...f, texto })} ayuda="Lo lee solo la psicóloga" />
        <p className="text-sm text-muted">Al enviarlo das permiso para que converse con ella. Si es una emergencia, llama al 106 o al 113, opción 5.</p>
      </Hoja>
      <Hoja abierta={!!firma} cerrar={() => setFirma(null)} titulo={firma?.que === 'informe' ? 'Firmar el informe' : 'Firmar el plan'} pie={<Button fullWidth size="lg" onPress={firmar}><PenLine className="size-5" /> Firmar</Button>}>
        <Campo id="fi-n" label="Quiero agregar algo" area opcional valor={nota} onChange={setNota} ayuda="Si algo no es así o falta, escríbelo. Queda junto a tu firma" />
        <p className="text-sm text-muted">Firmas que lo leíste y que estás de acuerdo con los apoyos.</p>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
const PorFirmar = ({ t, d, leer, firmar }: { t: string; d: string; leer: () => void; firmar: () => void }) => <div className="mt-3 rounded-[28px] bg-peach-100 p-5"><p className="text-sm font-semibold text-peach-700">Falta tu firma</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{t}</p><p className="mt-1.5 text-sm">{d}</p><div className="mt-4 flex gap-2"><Button size="lg" variant="secondary" className="flex-1 bg-white" onPress={leer}><FileText className="size-5" /> Leer</Button><Button size="lg" className="flex-1" onPress={firmar}><PenLine className="size-5" /> Firmar</Button></div></div>

// ---------- Avisos ----------
export function AvisoTutoria() {
  const { d, dni, rol, hijos, ir, ver } = useApp()
  if (rol === 'apoderado') return <>{hijos.flatMap((a) => {
    const cs = T.casoAbierto(d, a.id)
    const c = cs && T.verCaso(d, cs, 'apoderado', dni)
    const l = [c && !c.permiso && 'Psicología espera tu permiso', I.pedagogicoDe(d, a.id) && !I.pedagogicoDe(d, a.id)!.firmas.familia && 'Informe pedagógico por firmar', I.planPorFirmar(d, a.id) && !I.planPorFirmar(d, a.id)!.firmas.familia && 'Plan personalizado por firmar', c?.salud && !c.salud.fue && 'Ficha para el centro de salud'].filter((x): x is string => !!x)
    return l.map((t) => <Fila key={a.id + t} icono={<HandHeart className="size-5" />} color="bg-peach-100 text-peach-700" titulo={t} detalle={de(a)} derecha={flecha} onPress={() => { ver({ hijo: a.id }); ir('tutoria') }} />)
  })}</>
  if (rol === 'direccion') { const n = T.agenda(d).riesgo.length; return n ? <Fila icono={<Siren className="size-5" />} color="bg-coral-100 text-coral-700" titulo={n === 1 ? 'Un estudiante necesita atención ahora' : `${n} estudiantes necesitan atención ahora`} detalle="Abre el caso y sigue los pasos" derecha={flecha} onPress={() => ir('tutoria')} /> : null }
  const s = seccionesDocente(d, dni).find((x) => x.tutor === dni)
  if (!s) return null
  const p = T.pendientesTutor(d, dni)
  const urge = T.agenda(d).riesgo.find((c) => c.riesgo && alumnoPor(d, c.alumno)!.seccion === s.id)
  const n = p.pedidas.length + p.hoy.length
  const falta = T.porRegistrar(d, s).length
  return <>
    {urge && <Fila icono={<Siren className="size-5" />} color="bg-coral-100 text-coral-700" titulo={`Acompaña ahora a ${nombreCorto(alumnoPor(d, urge.alumno)!)}`} detalle="Sigue los pasos con psicología y dirección" derecha={flecha} onPress={() => ir('tutoria', 'psico')} />}
    {n > 0 && <Fila icono={<MessagesSquare className="size-5" />} color="bg-peach-100 text-peach-700" titulo={p.pedidas.length ? `${de(alumnoPor(d, p.pedidas[0].alumno)!)} quiere conversar contigo` : 'Conversaciones por registrar'} detalle={n > 1 ? `${n} pendientes en tutoría` : undefined} derecha={flecha} onPress={() => ir('tutoria', 'conversar')} />}
    {falta > 1 && <Fila icono={falta} color="bg-peach-100 text-peach-700" titulo="Semanas de tutoría sin registrar" derecha={flecha} onPress={() => ir('tutoria')} />}
  </>
}
