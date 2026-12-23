// Comunicados con respuesta y mensajes entre la familia y el docente.
import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, Label, ProgressBar } from '@heroui/react'
import { Bell, CalendarClock, Check, ChevronRight, FileSignature, FileText, ListChecks, Megaphone, MessageCircle, Paperclip, PenLine, Plus, Send, Trash2, Users } from 'lucide-react'
import { useApp } from '../store'
import * as C from '../dominio/comunicados'
import * as M from '../dominio/mensajes'
import { enumerar, esHabil, fechaCorta, fechaMedia, mayus, relativa, sumarDias, sumarHabiles } from '../dominio/base'
import { GRADO, GRADOS, NIVELES, empleado } from '../dominio/catalogo'
import { alumnoPor, apoderadoPor, dondeEstudia, lista, nombreCorto, nombreLista, seccionesDocente } from '../dominio/reglas'
import type { Alumno, Audiencia, Comunicado, Hilo } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Botonera, BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, Vacio } from '../components/ui'

const ASPECTO: Record<Comunicado['tipo'], { I: typeof Megaphone; c: string; chip: 'default' | 'danger' | 'warning' | 'accent' }> = {
  general: { I: Megaphone, c: 'bg-sky-100 text-sky-700', chip: 'default' }, importante: { I: Megaphone, c: 'bg-coral-100 text-coral-700', chip: 'danger' }, autorizacion: { I: FileSignature, c: 'bg-peach-100 text-peach-700', chip: 'warning' },
  reunion: { I: Users, c: 'bg-mint-100 text-mint-700', chip: 'accent' }, encuesta: { I: ListChecks, c: 'bg-lav-100 text-lav-600', chip: 'accent' },
}
export const IconoComunicado = ({ c }: { c: Comunicado }) => { const { I } = ASPECTO[c.tipo]; return <I className="size-5" aria-hidden="true" /> }
export const colorComunicado = (c: Comunicado) => ASPECTO[c.tipo].c

export function Comunicados() {
  const { d, dni, rol, hacer, param, ver } = useApp()
  const envia = rol !== 'apoderado' && rol !== 'alumno'
  const conMensajes = rol === 'apoderado' || rol === 'docente'
  const [orden, dato = ''] = param.split(/:(.*)/)
  const escribe = orden === 'escribir' || orden === 'nuevo'
  const [vista, setVista] = useState<'todos' | 'responder' | 'programados' | 'mensajes'>(escribe || orden === 'mensajes' ? 'mensajes' : 'todos')
  const [id, setId] = useState(escribe || orden === 'mensajes' ? '' : param)
  const [nuevo, setNuevo] = useState(false)
  const todos = d.comunicados.filter((c) => C.meLlega(d, c, dni, rol))
  const programados = todos.filter((c) => c.fecha > d.hoy && (rol !== 'docente' || c.de === dni))
  const enviados = todos.filter((c) => c.fecha <= d.hoy).sort((x, y) => y.fecha.localeCompare(x.fecha))
  const responder = rol === 'apoderado' ? enviados.filter((c) => C.porResponder(d, c, dni)) : []
  const nuevosM = conMensajes ? M.mensajesNuevos(d, dni) : 0
  const sinLeer = (c: Comunicado) => !envia && !C.leyo(d, c, dni)
  const l = vista === 'responder' ? responder : vista === 'programados' ? programados : enviados
  const c = d.comunicados.find((x) => x.id === id)
  useEffect(() => { if (id && !envia && dni && d.comunicados.some((x) => x.id === id)) hacer((x) => C.leer(x, id, dni)) }, [id, envia, dni, hacer, d.comunicados])
  const cerrar = () => { setId(''); ver({ param: '' }) }
  return (
    <Pantalla encabezado={<Encabezado titulo="Comunicados" derecha={envia && vista !== 'mensajes' ? <Button isIconOnly aria-label="Nuevo comunicado" onPress={() => setNuevo(true)}><Plus className="size-5" /></Button> : undefined} />}>
      {(rol !== 'alumno') && <Pastillas etiqueta="Ver" valor={vista} onChange={(v) => { setVista(v); if (param) ver({ param: '' }) }} opciones={[{ id: 'todos', t: envia ? 'Comunicados' : 'Todos' }, ...(rol === 'apoderado' ? [{ id: 'responder' as const, t: `Por responder (${responder.length})` }] : [{ id: 'programados' as const, t: `Programados (${programados.length})` }]), ...(conMensajes ? [{ id: 'mensajes' as const, t: `Mensajes${nuevosM ? ` (${nuevosM})` : ''}` }] : [])]} />}
      {vista === 'mensajes' ? <Mensajes inicio={escribe ? { que: orden as 'escribir', dato } : undefined} /> : (
        <div className="mt-3 flex flex-col gap-2.5">
          {!l.length && <Vacio>{vista === 'responder' ? 'No tienes nada por responder.' : vista === 'programados' ? 'No hay envíos programados.' : 'Aún no hay comunicados.'}</Vacio>}
          {l.map((x) => <Tarjeta key={x.id} c={x} abrir={() => setId(x.id)} sinLeer={sinLeer(x)} envia={envia} />)}
        </div>
      )}
      {c && (envia ? <DetalleEnvio key={c.id} c={c} cerrar={cerrar} /> : <DetalleFamilia key={c.id} c={c} cerrar={cerrar} />)}
      {envia && <NuevoComunicado abierta={nuevo} cerrar={() => setNuevo(false)} />}
    </Pantalla>
  )
}

function Tarjeta({ c, abrir, sinLeer, envia }: { c: Comunicado; abrir: () => void; sinLeer: boolean; envia: boolean }) {
  const { d, dni, rol } = useApp()
  const e = useMemo(() => (envia && c.para.tipo !== 'docentes' && c.fecha <= d.hoy ? C.estadisticas(d, c) : null), [d, c, envia])
  const falta = rol === 'apoderado' && C.porResponder(d, c, dni)
  return (
    <button type="button" onClick={abrir} className="flex w-full gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${colorComunicado(c)}`}><IconoComunicado c={c} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">{c.anulado ? <Chip size="sm" variant="soft" color="default">Anulado</Chip> : c.corregido ? <Chip size="sm" variant="soft" color="warning">Corregido</Chip> : <Chip size="sm" variant="soft" color={ASPECTO[c.tipo].chip}>{C.TIPOS[c.tipo].t}</Chip>}<span className="ml-auto text-xs text-muted">{c.fecha > d.hoy ? `Sale el ${fechaCorta(c.fecha)}` : relativa(c.fecha, d.hoy)}</span></span>
        <span className={`mt-1.5 block leading-snug ${sinLeer ? 'font-extrabold' : 'font-semibold'} ${c.anulado ? 'line-through opacity-60' : ''}`}>{c.titulo}</span>
        <span className="mt-0.5 block text-sm text-muted">{envia ? `${C.audienciaTexto(d, c)}${e ? ` · leído por ${e.leidos} de ${e.n}` : ''}` : c.cargo}</span>
        {falta && <span className="mt-1.5 block text-sm font-semibold text-peach-700">{c.limite ? `Responde hasta el ${fechaMedia(c.limite)}` : c.tipo === 'reunion' ? 'Confirma si asistirás' : 'Falta tu confirmación'}</span>}
      </span>
      {sinLeer && <span className="mt-1 size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Sin leer" />}
    </button>
  )
}
/** Texto, adjunto, fecha de reunión y avisos de corrección, igual para todos. */
function Cuerpo({ c }: { c: Comunicado }) {
  const { ir } = useApp()
  return (
    <>
      {c.anulado && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700"><b>Anulado.</b> {c.anulado.motivo}</p>}
      {c.corregido && !c.anulado && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Corregido el {fechaMedia(c.corregido.fecha)}:</b> {c.corregido.motivo}</p>}
      <p className={`whitespace-pre-line text-[15px] leading-relaxed ${c.anulado ? 'opacity-60' : ''}`}>{c.cuerpo}</p>
      {c.evento && <p className="flex items-center gap-3 rounded-2xl bg-mint-100 p-3.5 text-sm"><CalendarClock className="size-5 shrink-0 text-mint-700" aria-hidden="true" /><span><b>{mayus(fechaMedia(c.evento.fecha))}, {c.evento.hora}</b><span className="block text-mint-700">{c.evento.lugar}</span></span></p>}
      {c.informe && !c.anulado && <Button variant="secondary" onPress={() => ir('informes', c.informe)}><FileText className="size-4" /> Ver el informe</Button>}
      {c.archivo && <p className="flex items-center gap-2 text-sm font-semibold text-lav-600"><Paperclip className="size-4" /> {c.archivo}</p>}
      {c.acta && <div className="rounded-2xl bg-lav-50 p-3.5 text-sm"><p className="font-semibold">Acuerdos de la reunión</p><p className="mt-1 whitespace-pre-line">{c.acta.acuerdos}</p></div>}
    </>
  )
}

// ---------- Familia ----------
function DetalleFamilia({ c, cerrar }: { c: Comunicado; cerrar: () => void }) {
  const { d, dni, rol, hacer } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const r = C.respuestaDe(d, c, dni, dni)
  const abierto = C.porResponder(d, c, dni) || (!C.vencio(d, c) && !c.anulado && (!c.evento || c.evento.fecha >= d.hoy))
  const enviar = (x: string, ok: string) => hacer((y) => C.responder(y, c.id, dni, x, dni), ok)
  return (
    <>
      <Hoja abierta={!doc} cerrar={cerrar} titulo={c.titulo} detalle={`${c.cargo} · ${fechaMedia(c.fecha)}, ${c.hora}`}
        pie={rol === 'apoderado' && !c.anulado && c.tipo === 'importante' && !r ? <Button fullWidth size="lg" onPress={() => { if (enviar('enterado', 'Gracias por confirmar')) cerrar() }}><Check className="size-5" /> Enterado</Button> : undefined}>
        <Cuerpo c={c} />
        {rol === 'apoderado' && c.tipo === 'importante' && r && <p className="flex items-center gap-1.5 text-sm font-semibold text-mint-700"><Check className="size-4" /> Confirmaste que lo leíste</p>}
        {rol === 'apoderado' && c.tipo === 'reunion' && !c.acta && (abierto
          ? <div><p className="mb-2 text-sm font-medium">¿Asistirás?</p><div className="flex gap-2"><Button className="flex-1" variant={r === 'no' ? 'primary' : 'secondary'} onPress={() => enviar('no', 'Respuesta registrada')}>No puedo</Button><Button className="flex-1" variant={r === 'no' ? 'secondary' : 'primary'} onPress={() => enviar('si', 'Te esperamos')}>{r === 'si' ? 'Asistiré ✓' : 'Asistiré'}</Button></div></div>
          : <p className="text-sm text-muted">La reunión ya pasó. Los acuerdos aparecerán aquí.</p>)}
        {rol === 'apoderado' && c.tipo === 'encuesta' && <div><div className="flex flex-col gap-2" role="radiogroup" aria-label="Opciones">{c.opciones!.map((o, i) => <button key={o} type="button" role="radio" aria-checked={r === String(i)} disabled={!abierto} onClick={() => enviar(String(i), 'Respuesta registrada')} className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-semibold ${r === String(i) ? 'bg-accent text-white' : 'bg-lav-50'}`}><span className={`size-4 shrink-0 rounded-full border-2 ${r === String(i) ? 'border-white bg-white' : 'border-lav-300'}`} />{o}</button>)}</div><p className="mt-2 text-sm text-muted">{abierto ? `Puedes cambiar tu respuesta hasta el ${fechaMedia(c.limite!)}.` : 'El plazo terminó.'}</p></div>}
        {rol === 'apoderado' && c.tipo === 'autorizacion' && C.hijosEn(d, c, dni).map((a) => <PermisoHijo key={a.id} c={c} a={a} verDoc={() => setDoc({ tipo: 'permiso-visita', comunicado: c.id, alumno: a.id })} />)}
        {rol === 'alumno' && c.tipo === 'autorizacion' && <p className="text-sm text-muted">Lo responde tu familia.</p>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function PermisoHijo({ c, a, verDoc }: { c: Comunicado; a: Alumno; verDoc: () => void }) {
  const { d, dni, hacer } = useApp()
  const v = d.visitas.find((x) => x.id === c.visita)
  const r = C.respuestaDe(d, c, a.id, dni)
  const f = d.firmas[`${c.id}|${a.id}`]
  const [sin, setSin] = useState<string[]>(f?.sin ?? [])
  const cerro = C.vencio(d, c)
  const enviar = (x: 'si' | 'no') => hacer((y) => C.responder(y, c.id, a.id, x, dni, sin), x === 'si' ? 'Permiso firmado' : 'Respuesta registrada', x === 'si' ? `${a.nombres} · queda con tu nombre, fecha y hora.` : `${a.nombres} se queda en el colegio.`)
  return (
    <div className="rounded-2xl bg-lav-50 p-3.5">
      <p className="text-sm"><b>{a.nombres}</b> · {r ? (r === 'si' ? 'autorizaste' : 'no autorizaste') : cerro ? 'el plazo terminó' : `responde hasta el ${fechaMedia(c.limite!)}`}</p>
      {f && <p className="mt-0.5 text-xs text-muted">{f.papel ? 'Firmado en papel' : 'Firmado'} por {f.por}, {fechaCorta(f.fecha)}, {f.hora}</p>}
      {v && !cerro && v.actividades.length > 1 && <div className="mt-2.5"><p className="text-xs font-semibold text-muted">Participa en</p><div className="mt-1.5 flex flex-col gap-1.5">{v.actividades.map((x) => { const si = !sin.includes(x); return <button key={x} type="button" role="checkbox" aria-checked={si} onClick={() => setSin(si ? [...sin, x] : sin.filter((y) => y !== x))} className="flex items-center gap-2.5 text-left text-sm"><span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${si ? 'bg-mint-400 text-white' : 'border-2 border-lav-300'}`}>{si && <Check className="size-3" />}</span>{x}</button> })}</div></div>}
      {!cerro && <div className="mt-3 flex gap-2"><Button size="sm" className="flex-1" variant={r === 'no' ? 'primary' : 'secondary'} onPress={() => enviar('no')}>No autorizo</Button><Button size="sm" className="flex-1" variant={r === 'no' ? 'secondary' : 'primary'} isDisabled={!!v && sin.length === v.actividades.length} onPress={() => enviar('si')}>{r === 'si' ? 'Firmar otra vez' : 'Autorizo'}</Button></div>}
      {r === 'si' && v && <button type="button" onClick={verDoc} className="mt-2 flex h-9 items-center gap-1.5 text-sm font-semibold text-lav-600"><FileText className="size-4" /> Ver el permiso</button>}
    </div>
  )
}

// ---------- Quien envía ----------
const RESPUESTA: Record<string, string> = { si: 'Sí', no: 'No', enterado: 'Enterados' }
function DetalleEnvio({ c, cerrar }: { c: Comunicado; cerrar: () => void }) {
  const { d, dni, rol, yo, hacer, ir } = useApp()
  const [modo, setModo] = useState<'' | 'corregir' | 'anular' | 'reunion'>('')
  const [f, setF] = useState({ titulo: c.titulo, cuerpo: c.cuerpo, motivo: '' })
  const [van, setVan] = useState<string[] | null>(null)
  const [acuerdos, setAcuerdos] = useState('')
  const e = useMemo(() => C.estadisticas(d, c), [d, c])
  const programado = c.fecha > d.hoy
  const puede = (c.de === dni || rol === 'direccion') && !c.anulado
  const familias = c.para.tipo !== 'docentes'
  const permisos = c.tipo === 'autorizacion' && ['seccion', 'alumnos'].includes(c.para.tipo) ? C.alumnosEn(d, c.para).map((a) => ({ a, r: C.respuestaAlumno(d, c, a), papel: d.firmas[`${c.id}|${a.id}`]?.papel })) : []
  if (modo === 'corregir') return <Hoja abierta cerrar={() => setModo('')} titulo={programado ? 'Editar envío' : 'Corregir'} detalle={programado ? undefined : 'Todas las familias lo vuelven a recibir'} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.corregirComunicado(x, c.id, dni, f), programado ? 'Guardado' : 'Corrección enviada')) setModo('') }}>{programado ? 'Guardar' : 'Enviar corrección'}</Button>}><Campo id="cc-t" label="Asunto" valor={f.titulo} onChange={(v) => setF({ ...f, titulo: v })} /><Campo id="cc-c" label="Mensaje" area valor={f.cuerpo} onChange={(v) => setF({ ...f, cuerpo: v })} />{!programado && <Campo id="cc-m" label="Qué corriges" valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} placeholder="Ej.: cambió la hora" />}</Hoja>
  if (modo === 'anular') return <Hoja abierta cerrar={() => setModo('')} titulo={programado ? '¿Cancelar el envío?' : '¿Anular el comunicado?'} pie={<Button fullWidth size="lg" variant="danger" onPress={() => { if (hacer((x) => C.anularComunicado(x, c.id, dni, f.motivo), programado ? 'Envío cancelado' : 'Comunicado anulado')) cerrar() }}>{programado ? 'Cancelar envío' : 'Anular'}</Button>}>{programado ? <p className="text-sm">Todavía no salió: ninguna familia lo verá.</p> : <><p className="text-sm">No se borra: las familias lo verán tachado, con el motivo.</p><Campo id="cc-m" label="Motivo" valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} /></>}</Hoja>
  if (modo === 'reunion') {
    const l = C.destinatarios(d, c).map((x) => ({ x, p: apoderadoPor(d, x)!, a: C.alumnosEn(d, c.para).find((y) => y.apoderado === x)! })).sort((x, y) => nombreLista(x.a).localeCompare(nombreLista(y.a), 'es'))
    const si = van ?? C.asistenciaPrevista(d, c)
    return (
      <Hoja abierta cerrar={() => setModo('')} titulo="Registrar la reunión" detalle={`${si.length} de ${l.length} familias`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.registrarReunion(x, c.id, si, acuerdos), 'Reunión registrada', 'Los acuerdos llegaron a todas las familias.')) setModo('') }}>Guardar y enviar acuerdos</Button>}>
        <Campo id="ac-t" label="Acuerdos" area valor={acuerdos} onChange={setAcuerdos} placeholder="Los reciben todos, también quien no pudo ir" />
        <div className="flex flex-col gap-1.5">{l.map(({ x, p, a }) => { const y = si.includes(x); return <button key={x} type="button" role="checkbox" aria-checked={y} onClick={() => setVan(y ? si.filter((z) => z !== x) : [...si, x])} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm ${y ? 'bg-mint-100' : 'bg-lav-50'}`}><span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${y ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{y && <Check className="size-3" />}</span><span><b className="block">{nombreLista(a)}</b><span className="text-muted">{p.nombres} {p.apellidos}</span></span></button> })}</div>
      </Hoja>
    )
  }
  const recordable = familias && !programado && !c.anulado && !c.acta && !C.vencio(d, c) && (e.leidos < e.n || e.sin > 0)
  return (
    <Hoja abierta cerrar={cerrar} titulo={c.titulo} detalle={`${c.cargo} · ${programado ? `sale el ${fechaMedia(c.fecha)}` : `${fechaMedia(c.fecha)}, ${c.hora}`}`}>
      <Cuerpo c={c} />
      {familias && !programado && (
        <div className="rounded-2xl bg-lav-50 p-3.5 text-sm">
          <ProgressBar aria-label="Leído" value={e.leidos} maxValue={Math.max(1, e.n)} size="sm"><Label className="font-semibold">{C.audienciaTexto(d, c)}</Label><ProgressBar.Output>Leído por {e.leidos} de {e.n}</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
          {e.sinApp > 0 && <p className="mt-2 text-peach-700">{e.sinApp} {e.sinApp === 1 ? 'familia no usa' : 'familias no usan'} la aplicación: entrégales el papel.</p>}
        </div>
      )}
      {familias && !programado && c.tipo !== 'general' && (
        <div className="flex flex-col gap-2 text-sm">
          {(c.opciones ? c.opciones.map((o, i) => [String(i), o] as const) : (c.tipo === 'importante' ? ['enterado'] : ['si', 'no']).map((x) => [x, c.tipo === 'autorizacion' ? { si: 'Autorizan', no: 'No autorizan' }[x]! : c.tipo === 'reunion' ? { si: 'Asistirán', no: 'No podrán' }[x]! : RESPUESTA[x]] as const)).map(([k, t]) => { const n = e.conteo[k] ?? 0; return <div key={k}><p className="flex justify-between"><span className="font-semibold">{t}</span><span className="tabular text-muted">{n}</span></p><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-lav-50"><div className={`h-full rounded-full ${k === 'no' ? 'bg-coral-400' : 'bg-accent'}`} style={{ width: `${(n / Math.max(1, e.total)) * 100}%` }} /></div></div> })}
          <p className="text-muted">{e.sin} sin responder{c.limite ? ` · hasta el ${fechaMedia(c.limite)}` : ''}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {c.visita && (rol === 'direccion' || rol === 'docente') && <Button size="sm" variant="secondary" onPress={() => ir('visitas', c.visita)}>Ver la visita <ChevronRight className="size-4" /></Button>}
        {c.evento && !c.acta && puede && c.evento.fecha <= d.hoy && <Button size="sm" onPress={() => setModo('reunion')}><Users className="size-4" /> Registrar la reunión</Button>}
        {recordable && <Button size="sm" variant="secondary" onPress={() => hacer((x) => C.recordarComunicado(x, c.id), 'Recordatorio enviado', (n) => `A ${n} ${n === 1 ? 'familia' : 'familias'}, por la app y por correo.`)}><Bell className="size-4" /> Recordar</Button>}
        {puede && !c.visita && <Button size="sm" variant="secondary" onPress={() => setModo('corregir')}><PenLine className="size-4" /> {programado ? 'Editar' : 'Corregir'}</Button>}
        {puede && !c.visita && <Button size="sm" variant="secondary" onPress={() => setModo('anular')}><Trash2 className="size-4" /> {programado ? 'Cancelar' : 'Anular'}</Button>}
      </div>
      {c.acta && <p className="text-sm text-muted">Asistieron {c.acta.asistieron.length} de {e.n} familias.</p>}
      {permisos.length > 0 && !programado && (
        <div className="text-sm">
          {permisos.sort((x, y) => (x.r ? 1 : 0) - (y.r ? 1 : 0)).map(({ a, r, papel }) => <div key={a.id} className="flex min-h-10 items-center justify-between gap-2 border-b border-separator py-1.5"><span>{nombreLista(a)}</span>{r ? <span className={r === 'si' ? 'text-mint-700' : 'text-coral-700'}>{r === 'si' ? 'Autoriza' : 'No autoriza'}{papel ? ' · papel' : ''}</span> : c.anulado || C.vencio(d, c) ? <span className="text-muted">Falta</span> : <Button size="sm" variant="secondary" onPress={() => hacer((x) => C.firmaEnPapel(x, c.id, a.id, 'si', nombreCorto(yo)), 'Permiso en papel registrado', nombreCorto(a))}>Firmó en papel</Button>}</div>)}
        </div>
      )}
    </Hoja>
  )
}

function NuevoComunicado({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const { d, dni, rol, hacer, secciones, multiSede, ir } = useApp()
  const mias = rol === 'docente' ? seccionesDocente(d, dni) : secciones
  const VACIO = { para: rol === 'docente' ? `s:${mias[0]?.id}` : 'colegio', ids: [] as string[], tipo: 'general' as Comunicado['tipo'], titulo: '', cuerpo: '', limite: '', opciones: '', ev: { fecha: '', hora: '6:00 p. m.', lugar: '' }, fecha: '', archivo: '', fotos: false }
  const [f, setF] = useState(VACIO)
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const grados = GRADOS.filter((g) => d.config.niveles[g.nivel])
  const audiencia: Audiencia = f.para === 'colegio' || f.para === 'docentes' ? { tipo: f.para } : f.para === 'algunos' ? { tipo: 'alumnos', ids: f.ids } : f.para.startsWith('n:') ? { tipo: 'nivel', id: f.para.slice(2) as 'primaria' } : f.para.startsWith('g:') ? { tipo: 'grado', id: f.para.slice(2) as 'P1' } : f.para.startsWith('e:') ? { tipo: 'sede', id: f.para.slice(2) } : { tipo: 'seccion', id: f.para.slice(2) }
  const llega = abierta ? C.destinatarios(d, { para: audiencia }).length : 0
  const universo = rol === 'docente' ? mias.flatMap((s) => lista(d, s.id)) : secciones.flatMap((s) => lista(d, s.id))
  const sinFoto = f.fotos && audiencia.tipo !== 'docentes' ? C.sinPermisoImagen(d, C.alumnosEn(d, audiencia), 'web') : []
  const enviar = () => {
    const n = hacer((x) => C.publicarComunicado(x, dni, { para: audiencia, tipo: f.tipo, titulo: f.titulo, cuerpo: f.cuerpo, fecha: f.fecha || undefined, limite: f.limite, archivo: f.archivo, opciones: f.opciones.split('\n'), evento: f.ev }), f.fecha ? 'Envío programado' : 'Comunicado enviado', (k) => `${f.fecha ? `Saldrá el ${fechaMedia(f.fecha)} para` : 'Llegó a'} ${k} ${f.para === 'docentes' ? 'docentes' : k === 1 ? 'familia' : 'familias'}.`)
    if (n) { cerrar(); setF(VACIO) }
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Nuevo comunicado" detalle={f.para === 'docentes' ? undefined : `Llegará a ${llega} ${llega === 1 ? 'familia' : 'familias'}`} pie={<Button fullWidth size="lg" onPress={enviar}>{f.fecha ? 'Programar' : 'Enviar'}</Button>}>
      <Elegir label="Para" valor={f.para} onChange={(v) => p({ para: v })} opciones={[
        ...(rol === 'docente' ? [] : [{ id: 'colegio', t: 'Todo el colegio' }, { id: 'docentes', t: 'Solo docentes' }, ...(multiSede ? d.config.sedes.map((s) => ({ id: `e:${s.id}`, t: s.nombre })) : []), ...NIVELES.filter((n) => d.config.niveles[n]).map((n) => ({ id: `n:${n}`, t: `Familias de ${n}` })), ...grados.map((g) => ({ id: `g:${g.id}`, t: `Familias de ${g.nombre}` }))]),
        ...mias.map((s) => ({ id: `s:${s.id}`, t: `Familias de ${s.nombre}`, d: `${GRADO[s.grado].nivel} · ${d.config.sedes.find((x) => x.id === s.sede)?.nombre}` })), { id: 'algunos', t: 'Algunas familias', d: 'Eliges a los alumnos' }]} />
      {f.para === 'algunos' && <div className="flex flex-col gap-2"><BuscarAlumno key={f.ids.length} alumnos={universo.filter((a) => !f.ids.includes(a.id))} valor="" onChange={(v) => v && p({ ids: [...f.ids, v] })} etiqueta="Agregar alumno" />{f.ids.map((x) => { const a = alumnoPor(d, x)!; return <Fila key={x} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)} derecha={<Button size="sm" variant="ghost" onPress={() => p({ ids: f.ids.filter((y) => y !== x) })}>Quitar</Button>} /> })}</div>}
      <Elegir label="Tipo" valor={f.tipo} onChange={(v) => p({ tipo: v as 'general' })} opciones={(Object.keys(C.TIPOS) as Comunicado['tipo'][]).filter((k) => f.para !== 'docentes' || ['general', 'importante'].includes(k)).map((k) => ({ id: k, ...C.TIPOS[k] }))} />
      {f.tipo === 'autorizacion' && (rol === 'docente' || rol === 'direccion') && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Si van a salir del colegio, pídelo en <button type="button" className="font-semibold underline" onClick={() => ir('visitas')}>Visitas de estudio</button>: lleva documentos del transporte y aprobación de dirección.</p>}
      <Campo id="c-tit" label="Asunto" valor={f.titulo} onChange={(v) => p({ titulo: v })} placeholder="Ej.: Reunión de padres" />
      <Campo id="c-cue" label="Mensaje" area valor={f.cuerpo} onChange={(v) => p({ cuerpo: v })} />
      {f.tipo === 'reunion' && <><div className="grid grid-cols-2 gap-3"><Campo id="c-evf" label="Fecha" tipo="date" min={sumarHabiles(f.fecha || d.hoy, 2)} valor={f.ev.fecha} onChange={(v) => p({ ev: { ...f.ev, fecha: v } })} /><Campo id="c-evh" label="Hora" valor={f.ev.hora} onChange={(v) => p({ ev: { ...f.ev, hora: v } })} /></div><Campo id="c-evl" label="Lugar" valor={f.ev.lugar} onChange={(v) => p({ ev: { ...f.ev, lugar: v } })} placeholder="Aula, auditorio o enlace" /></>}
      {f.tipo === 'encuesta' && <Campo id="c-op" label="Opciones" area valor={f.opciones} onChange={(v) => p({ opciones: v })} ayuda="Una por línea" />}
      {['autorizacion', 'encuesta'].includes(f.tipo) && <Campo id="c-lim" label="Responder hasta" tipo="date" min={sumarDias(f.fecha || d.hoy, 1)} valor={f.limite} onChange={(v) => p({ limite: v })} />}
      <Archivo nombre="Adjuntar archivo" ayuda="Opcional" valor={f.archivo} onChange={(v) => p({ archivo: v })} />
      {f.para !== 'docentes' && <Interruptor titulo="Lleva fotos de alumnos" descripcion="Revisa quién no dio permiso" isSelected={f.fotos} onChange={(v) => p({ fotos: v })} />}
      {f.fotos && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">{sinFoto.length ? <><b>{sinFoto.length} sin permiso para la web:</b> {enumerar(sinFoto.slice(0, 6).map(nombreCorto))}{sinFoto.length > 6 ? ' y otros' : ''}. No los muestres.</> : 'Todos dieron permiso.'}</p>}
      <Botonera etiqueta="Cuándo sale" cols={2} valor={f.fecha ? 'luego' : 'hoy'} onChange={(v) => { let x = sumarDias(d.hoy, 1); while (!esHabil(x)) x = sumarDias(x, 1); p({ fecha: v === 'hoy' ? '' : x }) }} opciones={[{ id: 'hoy', t: 'Ahora' }, { id: 'luego', t: 'Programar' }]} />
      {f.fecha && <Campo id="c-fec" label="Fecha de envío" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.fecha} onChange={(v) => p({ fecha: v })} ayuda="Sale a las 7:00 a. m." />}
    </Hoja>
  )
}

// ---------- Mensajes ----------
function Mensajes({ inicio }: { inicio?: { que: 'escribir' | 'nuevo'; dato: string } }) {
  const { d, dni, rol, hijos, alumno, hacer } = useApp()
  const familia = rol === 'apoderado'
  const [doc0, asunto0 = ''] = inicio?.que === 'escribir' ? inicio.dato.split('|') : ['', '']
  const [id, setId] = useState('')
  const [nuevo, setNuevo] = useState(!!inicio)
  const [f, setF] = useState({ alumno: inicio?.que === 'nuevo' ? inicio.dato : (alumno?.id ?? ''), docente: doc0, asunto: asunto0, texto: '' })
  const hilos = M.hilosDe(d, dni)
  const h = hilos.find((x) => x.id === id)
  useEffect(() => { if (id) hacer((x) => M.verHilo(x, id, dni)) }, [id, dni, hacer, h?.mensajes.length])
  const con = (x: Hilo) => (familia ? nombreCorto(empleado(x.docente)!) : `Familia de ${nombreCorto(alumnoPor(d, x.alumno)!)}`)
  const al = alumnoPor(d, f.alumno)
  const docentes = al ? M.docentesDe(d, al) : []
  const enviar = () => {
    const doc = familia ? f.docente || docentes[0]?.dni : dni
    const r = hacer((x) => M.escribir(x, { alumno: f.alumno, docente: doc, asunto: f.asunto.trim() || 'Consulta general', de: dni, texto: f.texto }), 'Mensaje enviado', familia ? `Atienden de ${M.ATENCION}.` : undefined)
    if (r) { setNuevo(false); setF({ ...f, texto: '', asunto: '' }); setId(r) }
  }
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted">{familia ? `Los docentes atienden de ${M.ATENCION}.` : `Tu horario de atención: ${M.ATENCION}.`}</p><Button size="sm" className="shrink-0" onPress={() => setNuevo(true)}><PenLine className="size-4" /> Escribir</Button></div>
      <div className="mt-3 flex flex-col gap-2">
        {!hilos.length && <Vacio dibujo>{familia ? 'Escríbele a un docente de tu hijo.' : 'Aquí verás los mensajes de las familias.'}</Vacio>}
        {hilos.map((x) => { const u = x.mensajes.at(-1)!; const n = M.sinVer(d, x, dni); return <Fila key={x.id} icono={<MessageCircle className="size-5" />} color={n ? 'bg-accent text-white' : 'bg-lav-100 text-lav-600'} titulo={<span className={n ? 'font-extrabold' : ''}>{con(x)}</span>} detalle={<><span className="block">{x.asunto} · {relativa(u.fecha, d.hoy)}</span><span className="block truncate">{u.de === dni ? 'Tú: ' : ''}{u.texto}</span></>} derecha={!familia && M.esperaDocente(x) ? <Chip size="sm" variant="soft" color="warning">Responder</Chip> : undefined} onPress={() => setId(x.id)} /> })}
      </div>
      {h && <Conversacion key={h.id} h={h} titulo={con(h)} cerrar={() => setId('')} />}
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Nuevo mensaje" pie={<Button fullWidth size="lg" isDisabled={!al} onPress={enviar}><Send className="size-5" /> Enviar</Button>}>
        {familia ? (
          <>{hijos.length > 1 && <Botonera etiqueta="Sobre" valor={f.alumno} onChange={(v) => setF({ ...f, alumno: v, docente: '' })} opciones={hijos.map((x) => ({ id: x.id, t: x.nombres }))} />}<Elegir label="Para" valor={docentes.some((x) => x.dni === f.docente) ? f.docente : docentes[0]?.dni ?? ''} onChange={(v) => setF({ ...f, docente: v })} opciones={docentes.map((x) => ({ id: x.dni, t: nombreCorto(empleado(x.dni)!), d: mayus(x.que) }))} /></>
        ) : <BuscarAlumno alumnos={seccionesDocente(d, dni).flatMap((s) => lista(d, s.id))} valor={f.alumno} onChange={(v) => setF({ ...f, alumno: v })} etiqueta="A la familia de" />}
        <Campo id="m-as" label="Asunto" valor={f.asunto} onChange={(v) => setF({ ...f, asunto: v })} placeholder="Ej.: Tarea de fracciones" />
        <Campo id="m-tx" label="Mensaje" area valor={f.texto} onChange={(v) => setF({ ...f, texto: v })} />
        {familia && <p className="text-xs text-muted">Si es una urgencia, llama al colegio. Para reportar un hecho de violencia, usa Convivencia.</p>}
      </Hoja>
    </div>
  )
}
function Conversacion({ h, titulo, cerrar }: { h: Hilo; titulo: string; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const [texto, setTexto] = useState('')
  const a = alumnoPor(d, h.alumno)!
  return (
    <Hoja abierta cerrar={cerrar} titulo={titulo} detalle={<><b>{h.asunto}</b> · {nombreCorto(a)}, {dondeEstudia(d, a)}</>}>
      <ul className="flex flex-col gap-2">{h.mensajes.map((m, i) => { const mio = m.de === dni; return <li key={i} className={`max-w-[85%] rounded-[20px] px-4 py-2.5 text-[15px] ${mio ? 'self-end bg-accent text-white' : 'self-start bg-lav-50'}`}><p className="whitespace-pre-line">{m.texto}</p><p className={`mt-1 text-xs ${mio ? 'text-white/80' : 'text-muted'}`}>{mayus(relativa(m.fecha, d.hoy))}, {m.hora}</p></li> })}</ul>
      <div className="flex items-end gap-2"><div className="flex-1"><Campo id="m-re" label="Respuesta" valor={texto} onChange={setTexto} placeholder="Escribe tu mensaje" /></div><Button isIconOnly size="lg" aria-label="Enviar" onPress={() => { if (hacer((x) => M.escribir(x, { hilo: h.id, alumno: h.alumno, docente: h.docente, asunto: h.asunto, de: dni, texto }), 'Mensaje enviado')) setTexto('') }}><Send className="size-5" /></Button></div>
    </Hoja>
  )
}
