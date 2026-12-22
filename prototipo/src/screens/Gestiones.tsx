import { useEffect, useState } from 'react'
import { Alert, Button, Chip, ProgressBar, Label, Tabs } from '@heroui/react'
import { CalendarDays, CheckCheck, CircleCheck, FileText, Mail, Megaphone, Paperclip, Plus, ShieldCheck } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import * as A from '../dominio/acciones'
import { diaSemana, fechaCorta, fechaLarga, fechaMedia, partes, relativa, semilla, soles, sumarDias, sumarHabiles } from '../dominio/base'
import { AREAS, GRADO, NIVELES, SECCIONES_DOCENTE, empleado, horarioDe, type Bloque } from '../dominio/catalogo'
import {
  audienciaTexto, cuotas, destinatarios, entregaDe, estadoTarea, gradoDe, hijosDe, leyo, lista, meLlega, nombreCorto, nombreLista, respuestaDe, seccionPor, tareasDe, type EstadoTarea,
} from '../dominio/reglas'
import type { Audiencia, Comunicado, Tarea } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusAlcancia } from '../components/Ilustraciones'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, Campo, Elegir, Encabezado, Fila, Hoja, Nota, Pantalla, Pastillas, SelectorHijo, TONO, Titulo, Vacio } from '../components/ui'

const areaDe = (d: Parameters<typeof seccionPor>[0], t: Tarea) => AREAS[GRADO[seccionPor(d, t.seccion)?.grado ?? 'P1'].nivel].find((x) => x.nombre === t.area)

// ---------- Tareas ----------
export function Tareas() {
  const { rol } = useApp()
  return rol === 'docente' ? <TareasDocente /> : <TareasFamilia />
}

function TareasFamilia() {
  const { d, alumno, hacer } = useApp()
  const a = alumno!
  const [filtro, setFiltro] = useState<'hacer' | 'entregada' | 'revisada'>('hacer')
  const [id, setId] = useState('')
  const [archivo, setArchivo] = useState('')
  const [texto, setTexto] = useState('')
  const todas = tareasDe(d, a).map((t) => ({ t, e: estadoTarea(d, t, a) }))
  const va = (e: EstadoTarea) => (e === 'pendiente' || e === 'vencida' ? 'hacer' : e)
  const ver = todas.filter((x) => va(x.e) === filtro).sort((x, y) => (filtro === 'hacer' ? x.t.vence.localeCompare(y.t.vence) : y.t.vence.localeCompare(x.t.vence)))
  const n = (f: string) => todas.filter((x) => va(x.e) === f).length
  const sel = todas.find((x) => x.t.id === id)
  const ent = sel ? entregaDe(d, sel.t, a) : null
  const abrir = (t: Tarea) => { setId(t.id); setArchivo(''); setTexto('') }
  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" />}>
      <SelectorHijo />
      <Tabs className="mt-3" selectedKey={filtro} onSelectionChange={(k) => setFiltro(k as typeof filtro)}>
        <Tabs.ListContainer>
          <Tabs.List aria-label="Filtrar tareas" className="w-full">
            {([['hacer', 'Por hacer'], ['entregada', 'Entregadas'], ['revisada', 'Revisadas']] as const).map(([k, t]) => <Tabs.Tab key={k} id={k} className="flex-1 whitespace-nowrap px-2">{t} ({n(k)})<Tabs.Indicator /></Tabs.Tab>)}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <div className="mt-4 flex flex-col gap-2.5">
        {!ver.length && <Vacio dibujo>{filtro === 'hacer' ? 'No hay tareas por hacer.' : 'No hay tareas en esta lista.'}</Vacio>}
        {ver.map(({ t, e }) => {
          const ar = areaDe(d, t)
          const c = TONO[ar?.color ?? 'lav']
          const en = entregaDe(d, t, a)
          return (
            <button key={t.id} type="button" onClick={() => abrir(t)} className="flex w-full items-start gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${c.suave} ${c.texto} text-sm font-extrabold`}>{ar?.corto}</span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-muted">{t.area}</span><span className="mt-0.5 block font-bold leading-snug">{t.titulo}</span>
                <span className="mt-2 flex">{e === 'pendiente' ? <Chip size="sm" variant="soft" color={relativa(t.vence, d.hoy) === 'mañana' || t.vence === d.hoy ? 'warning' : 'default'}><CalendarDays className="size-3.5" /> Entrega {relativa(t.vence, d.hoy)}</Chip> : e === 'vencida' ? <Chip size="sm" variant="soft" color="danger">Venció {relativa(t.vence, d.hoy)}</Chip> : e === 'entregada' ? <Chip size="sm" variant="soft" color="accent">Entregada {relativa(en!.fecha, d.hoy)}{en!.tarde ? ', con retraso' : ''}</Chip> : <Chip size="sm" variant="soft" color="success">Revisada</Chip>}</span>
              </span>
              {e === 'revisada' && <Nota valor={en!.nota!} />}
            </button>
          )
        })}
      </div>
      <Hoja abierta={!!sel} cerrar={() => setId('')} titulo={sel?.t.titulo} detalle={sel && `${sel.t.area} · ${nombreCorto(empleado(sel.t.docente)!)}`}
        pie={sel && va(sel.e) === 'hacer' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.entregarTarea(x, sel.t.id, a.id, archivo, texto), 'Tarea entregada', 'El docente ya la puede revisar.')) setId('') }}>Entregar{sel.e === 'vencida' ? ' con retraso' : ''}</Button> : undefined}>
        {sel && (
          <>
            <p className="text-[15px] leading-relaxed">{sel.t.detalle}</p>
            {sel.t.archivo && <p className="flex items-center gap-2 text-sm font-semibold text-lav-600"><Paperclip className="size-4" /> {sel.t.archivo}</p>}
            <p className="flex items-center gap-2 rounded-2xl bg-lav-50 p-3 text-sm"><CalendarDays className="size-4 text-lav-600" aria-hidden="true" /> <span>Entrega: <b>{fechaLarga(sel.t.vence)}</b></span></p>
            {va(sel.e) === 'hacer' ? (
              <><Archivo nombre="Foto o archivo de la tarea" valor={archivo} onChange={setArchivo} /><Campo id="t-com" label="Comentario" opcional area valor={texto} onChange={setTexto} placeholder="Escribe tu respuesta o un mensaje" /></>
            ) : (
              <div className="rounded-2xl bg-mint-100 p-3.5 text-sm">
                {ent?.archivo && <p className="flex items-center gap-2 font-semibold"><Paperclip className="size-4" /> {ent.archivo}</p>}
                {ent?.comentario && <p className="mt-1">{ent.comentario}</p>}
                {ent?.nota !== undefined ? <p className="mt-2 flex items-center gap-3"><Nota valor={ent.nota} /><span>{ent.retro || 'Sin comentarios del docente.'}</span></p> : <p className="mt-1 text-mint-700">Esperando la revisión del docente.</p>}
              </div>
            )}
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}

function TareasDocente() {
  const { d, dni, hacer } = useApp()
  const secs = (SECCIONES_DOCENTE[dni] ?? []).map((x) => seccionPor(d, x.seccion)).filter((x) => !!x)
  const area = empleado(dni)?.area
  const mias = d.tareas.filter((t) => t.docente === dni && secs.some((s) => s.id === t.seccion)).sort((a, b) => b.vence.localeCompare(a.vence))
  const [nueva, setNueva] = useState(false)
  const [f, setF] = useState({ titulo: '', detalle: '', seccion: secs[0]?.id ?? '', area: area ?? 'Comunicación', vence: sumarHabiles(d.hoy, 3), archivo: '' })
  const [id, setId] = useState('')
  const [quien, setQuien] = useState('')
  const [nota, setNota] = useState('')
  const [retro, setRetro] = useState('')
  const t = mias.find((x) => x.id === id)
  const alumnos = t ? lista(d, t.seccion) : []
  const orden: Record<EstadoTarea, number> = { entregada: 0, vencida: 1, pendiente: 2, revisada: 3 }
  const sel = alumnos.find((x) => x.id === quien)
  const e = t && sel ? entregaDe(d, t, sel) : null
  const literal = sel ? gradoDe(d, sel).escala === 'literal' : false
  const cerrar = () => (quien ? setQuien('') : setId(''))
  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" derecha={<Button size="sm" onPress={() => setNueva(true)}><Plus className="size-4" /> Nueva</Button>} />}>
      <div className="flex flex-col gap-2.5">
        {!mias.length && <Vacio dibujo>Aún no has publicado tareas.</Vacio>}
        {mias.map((x) => {
          const al = lista(d, x.seccion)
          const es = al.map((a) => estadoTarea(d, x, a))
          const env = es.filter((s) => s === 'entregada' || s === 'revisada').length
          const rev = es.filter((s) => s === 'entregada').length
          return (
            <button key={x.id} type="button" onClick={() => setId(x.id)} className="rounded-[22px] bg-white p-4 text-left shadow-sm">
              <span className="flex items-start justify-between gap-3"><span><span className="block text-xs font-semibold text-muted">{x.area} · {seccionPor(d, x.seccion)!.nombre}</span><span className="mt-0.5 block font-bold">{x.titulo}</span></span><Chip size="sm" variant="soft" color={x.vence < d.hoy ? 'default' : 'warning'}>{x.vence < d.hoy ? 'Cerrada' : `Entrega ${relativa(x.vence, d.hoy)}`}</Chip></span>
              <ProgressBar aria-label="Entregas" value={env} maxValue={al.length} className="mt-3" size="sm"><Label className="text-sm text-muted">{env} de {al.length} entregas</Label><ProgressBar.Output>{rev ? `${rev} por revisar` : 'Al día'}</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
            </button>
          )
        })}
      </div>
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Nueva tarea" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.crearTarea(x, { ...f, archivo: f.archivo || undefined, docente: dni }), 'Tarea publicada', `Se avisó a las familias de ${seccionPor(d, f.seccion)?.nombre}.`)) { setNueva(false); setF({ ...f, titulo: '', detalle: '', archivo: '' }) } }}>Publicar tarea</Button>}>
        <Elegir label="Sección" valor={f.seccion} onChange={(v) => setF({ ...f, seccion: v })} opciones={secs.map((s) => ({ id: s.id, t: s.nombre, d: `${lista(d, s.id).length} alumnos` }))} />
        {!area && <Elegir label="Área" valor={f.area} onChange={(v) => setF({ ...f, area: v })} opciones={AREAS.inicial.map((x) => ({ id: x.nombre, t: x.nombre }))} />}
        <Campo id="nt-tit" label="Título" valor={f.titulo} onChange={(v) => setF({ ...f, titulo: v })} placeholder="Ej.: Fracciones heterogéneas" />
        <Campo id="nt-det" label="Indicaciones" area valor={f.detalle} onChange={(v) => setF({ ...f, detalle: v })} placeholder="Qué deben hacer y cómo entregarlo" />
        <Campo id="nt-fec" label="Fecha de entrega" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.vence} onChange={(v) => setF({ ...f, vence: v })} />
        <Archivo nombre="Adjuntar ficha" ayuda="Opcional" valor={f.archivo} onChange={(v) => setF({ ...f, archivo: v })} />
      </Hoja>
      <Hoja abierta={!!t} cerrar={cerrar} titulo={sel ? nombreCorto(sel) : t?.titulo} detalle={sel ? t?.titulo : t && `${seccionPor(d, t.seccion)!.nombre} · entrega ${fechaMedia(t.vence)}`}
        pie={sel && e ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.calificarTarea(x, t!.id, sel.id, literal ? nota : nota === '' ? NaN : Number(nota), retro), 'Revisión enviada', `La familia de ${sel.nombres} ya la puede ver.`)) setQuien('') }}>Enviar revisión</Button> : undefined}>
        {t && !sel && [...alumnos].sort((x, y) => orden[estadoTarea(d, t, x)] - orden[estadoTarea(d, t, y)]).map((x) => {
          const s = estadoTarea(d, t, x)
          const en = entregaDe(d, t, x)
          return (
            <button key={x.id} type="button" disabled={!en} onClick={() => { setQuien(x.id); setNota(en?.nota !== undefined ? String(en.nota) : ''); setRetro(en?.retro ?? '') }} className="-my-1.5 flex items-center gap-3 rounded-2xl bg-lav-50 px-3 py-2.5 text-left text-sm disabled:opacity-60">
              <span className="min-w-0 flex-1 truncate font-semibold">{nombreLista(x)}</span>{s === 'revisada' ? <Nota valor={en!.nota!} /> : <Chip size="sm" variant="soft" color={s === 'entregada' ? 'accent' : s === 'vencida' ? 'danger' : 'default'}>{s === 'entregada' ? 'Por revisar' : s === 'vencida' ? 'No entregó' : 'Pendiente'}</Chip>}
            </button>
          )
        })}
        {sel && e && (
          <>
            <div className="rounded-2xl bg-lav-50 p-3.5 text-sm">{e.archivo && <p className="flex items-center gap-2 font-semibold"><Paperclip className="size-4" /> {e.archivo}</p>}{e.comentario && <p className="mt-1">“{e.comentario}”</p>}<p className="mt-1 text-muted">Entregó {relativa(e.fecha, d.hoy)}{e.tarde ? ', con retraso' : ''}</p></div>
            {literal ? <Botonera etiqueta="Nivel de logro" cols={4} valor={nota} onChange={setNota} opciones={['AD', 'A', 'B', 'C'].map((l) => ({ id: l, t: l }))} /> : <Campo id="cal-nota" label="Nota (0 a 20)" modo="numeric" valor={nota} onChange={(v) => setNota(v.replace(/\D/g, '').slice(0, 2))} error={nota !== '' && Number(nota) > 20 ? 'La nota va de 0 a 20' : ''} />}
            <Campo id="cal-retro" label="Comentario para la familia" area valor={retro} onChange={setRetro} placeholder="Qué hizo bien y qué puede mejorar" />
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Pagos (familia) ----------
export function Pagos() {
  const { d, alumno, esPrivada, hacer, ir } = useApp()
  const a = alumno!
  const [sel, setSel] = useState<string[]>([])
  const [pagar, setPagar] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!esPrivada) return <Pantalla encabezado={<Encabezado titulo="Pagos" />}><div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm"><IlusAlcancia className="h-28" /><p className="mt-4 text-lg font-bold">Educación pública y gratuita</p><p className="mt-1 text-sm text-muted">Este colegio no cobra pensiones.</p></div></Pantalla>
  const cs = cuotas(d, a)
  const pend = cs.filter((c) => !c.pago)
  const vencidas = pend.filter((c) => c.estado === 'vencido')
  const base = vencidas.length ? vencidas : pend.slice(0, 1)
  const elegidas = pend.filter((c, i) => (sel.length ? sel.includes(c.id) : i < base.length))
  const total = elegidas.reduce((n, c) => n + c.monto, 0)
  const pagado = cs.filter((c) => c.pago).reduce((n, c) => n + c.monto, 0)
  // Se paga en orden: para adelantar un mes hay que incluir los anteriores
  const marcar = (id: string) => { const i = pend.findIndex((c) => c.id === id); const ya = elegidas.some((c) => c.id === id); setSel(pend.slice(0, ya ? Math.max(1, i) : i + 1).map((c) => c.id)) }
  return (
    <Pantalla encabezado={<Encabezado titulo="Pagos" />}>
      <SelectorHijo />
      {pend.length ? (
        <div className={`mt-4 rounded-[28px] p-5 ${vencidas.length ? 'bg-coral-100' : 'bg-lav-100'}`}>
          <div className="flex items-start gap-2">
            <div className="flex-1"><p className={`text-sm font-semibold ${vencidas.length ? 'text-coral-700' : 'text-lav-600'}`}>{vencidas.length ? `Tienes ${vencidas.length === 1 ? 'una pensión vencida' : `${vencidas.length} pensiones vencidas`}` : 'Próximo pago'}</p><p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(total)}</p><p className="mt-2 text-sm text-muted">{elegidas.map((c) => c.concepto.replace('Pensión de ', '')).join(', ')} · {elegidas[0].estado === 'vencido' ? 'venció' : 'vence'} el {fechaCorta(elegidas[0].vence)}</p></div>
            <IlusAlcancia className="h-20 w-24 shrink-0" />
          </div>
          <Button fullWidth size="lg" className="mt-4" onPress={() => setPagar(true)}>Pagar {elegidas.length > 1 ? `${elegidas.length} cuotas` : 'ahora'}</Button>
        </div>
      ) : <div className="mt-4 flex items-center gap-3 rounded-[28px] bg-mint-100 p-5"><CircleCheck className="size-8 text-mint-700" aria-hidden="true" /><p className="font-bold">Pagaste todo el año. ¡Gracias!</p></div>}
      <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <ProgressBar aria-label="Avance de pagos" value={pagado} maxValue={cs.reduce((n, c) => n + c.monto, 0)} color="success"><Label className="font-semibold">Pagado en el año</Label><ProgressBar.Output>{soles(pagado)}</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      </div>
      <Titulo>Cronograma</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">
        {cs.map((c, i) => {
          const on = elegidas.some((x) => x.id === c.id)
          return (
            <div key={c.id} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
              {!c.pago && <button type="button" role="checkbox" aria-checked={on} aria-label={`Incluir ${c.concepto}`} onClick={() => marcar(c.id)} className="-m-2 flex size-10 shrink-0 items-center justify-center"><span className={`flex size-6 items-center justify-center rounded-full ${on ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{on && <CheckCheck className="size-3.5" />}</span></button>}
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.concepto}</p><p className="text-sm text-muted tabular">{soles(c.monto)} · {c.pago ? `pagado el ${fechaCorta(c.pago.fecha)}` : `vence ${fechaCorta(c.vence)}`}</p></div>
              {c.pago ? <Button size="sm" variant="ghost" className="text-mint-700" aria-label={`Ver boleta de ${c.concepto}`} onPress={() => setDoc({ tipo: 'boleta', alumno: a.id, cuota: c.id })}><FileText className="size-4" /> Boleta</Button> : c.estado === 'vencido' ? <Chip size="sm" variant="soft" color="danger">Vencido</Chip> : c.estado === 'pendiente' ? <Chip size="sm" variant="soft" color="warning">Este mes</Chip> : null}
            </div>
          )
        })}
      </div>
      <Alert className="mt-4"><Alert.Indicator><ShieldCheck className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Una deuda nunca bloquea evaluaciones, notas ni el ingreso al colegio. Si algo no está bien, usa el <button type="button" className="font-semibold text-lav-600" onClick={() => ir('tramites', 'libro')}>Libro de Reclamaciones</button>.</Alert.Description></Alert.Content></Alert>
      {pend.length > 0 && <HojaPago abierta={pagar} cerrar={() => setPagar(false)} titulo={elegidas.length > 1 ? `Pagar ${elegidas.length} cuotas` : elegidas[0].concepto} detalle={nombreCorto(a)} total={total} codigo={String(10000000 + (semilla(a.id) % 89999999))} pagar={(m) => { if (hacer((x) => A.pagarCuotas(x, a.id, elegidas.map((c) => c.id), m), 'Pago realizado', (b) => `Boleta ${b.join(', ')}`)) { setPagar(false); setSel([]) } }} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

// ---------- Comunicados ----------
const TIPO = { general: { t: 'General', c: 'default' }, importante: { t: 'Importante', c: 'danger' }, autorizacion: { t: 'Autorización', c: 'warning' } } as const
export function Comunicados() {
  const { d, dni, rol, hacer, param, secciones, ver } = useApp()
  const envia = rol !== 'apoderado' && rol !== 'alumno'
  const [filtro, setFiltro] = useState<'todos' | 'sinleer' | 'autorizacion'>('todos')
  const [id, setId] = useState(param)
  const [nuevo, setNuevo] = useState(false)
  const mias = rol === 'docente' ? secciones.filter((s) => (SECCIONES_DOCENTE[dni] ?? []).some((x) => x.seccion === s.id)) : secciones
  const [f, setF] = useState({ para: rol === 'docente' ? `s:${mias[0]?.id}` : 'colegio', tipo: 'general' as Comunicado['tipo'], titulo: '', cuerpo: '', limite: '' })
  const todos = d.comunicados.filter((c) => meLlega(d, c, dni, rol))
  const sinLeer = (c: Comunicado) => !envia && !leyo(d, c, dni)
  const ver2 = todos.filter((c) => (filtro === 'todos' ? true : filtro === 'sinleer' ? sinLeer(c) : c.tipo === 'autorizacion'))
  const c = d.comunicados.find((x) => x.id === id)
  useEffect(() => { if (id && !envia && dni) hacer((x) => A.leer(x, id, dni)) }, [id, envia, dni, hacer])
  const cerrar = () => { setId(''); ver({ param: '' }) }
  const misHijos = c && rol === 'apoderado' ? hijosDe(d, dni).filter((a) => a.ingreso <= d.hoy && (c.para.tipo === 'colegio' || (c.para.tipo === 'nivel' ? gradoDe(d, a).nivel === c.para.id : c.para.tipo === 'seccion' && c.para.id === a.seccion))) : []
  const audiencia = (v: string): Audiencia => (v === 'colegio' ? { tipo: 'colegio' } : v === 'docentes' ? { tipo: 'docentes' } : v.startsWith('n:') ? { tipo: 'nivel', id: v.slice(2) as 'primaria' } : { tipo: 'seccion', id: v.slice(2) })
  const est = (x: Comunicado) => { const ds = destinatarios(d, x); return { n: ds.length, leidos: ds.filter((y) => leyo(d, x, y)).length } }
  const resp = c?.tipo === 'autorizacion' && c.para.tipo === 'seccion' ? lista(d, c.para.id).map((a) => ({ a, r: respuestaDe(d, c, a) })) : []

  return (
    <Pantalla encabezado={<Encabezado titulo="Comunicados" derecha={envia ? <Button size="sm" onPress={() => setNuevo(true)}><Plus className="size-4" /> Nuevo</Button> : undefined} />}>
      {!envia && <Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'todos', t: 'Todos' }, { id: 'sinleer', t: `Sin leer (${todos.filter(sinLeer).length})` }, { id: 'autorizacion', t: 'Autorizaciones' }]} />}
      <div className="mt-3 flex flex-col gap-2.5">
        {!ver2.length && <Vacio>No hay comunicados en esta lista.</Vacio>}
        {ver2.map((x) => {
          const e = envia && x.para.tipo !== 'docentes' ? est(x) : null
          return (
            <button key={x.id} type="button" onClick={() => setId(x.id)} className="flex w-full gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${x.tipo === 'importante' ? 'bg-coral-100 text-coral-700' : x.tipo === 'autorizacion' ? 'bg-peach-100 text-peach-700' : 'bg-sky-100 text-sky-700'}`}><Megaphone className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><Chip size="sm" variant="soft" color={TIPO[x.tipo].c}>{TIPO[x.tipo].t}</Chip><span className="ml-auto text-xs text-muted">{relativa(x.fecha, d.hoy)}</span></span>
                <span className={`mt-1.5 block leading-snug ${sinLeer(x) ? 'font-extrabold' : 'font-semibold'}`}>{x.titulo}</span>
                <span className="mt-0.5 block text-sm text-muted">{envia ? `${audienciaTexto(d, x)}${e ? ` · leído por ${e.leidos} de ${e.n}` : ''}` : x.cargo}</span>
              </span>
              {sinLeer(x) && <span className="mt-1 size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Sin leer" />}
            </button>
          )
        })}
      </div>
      <Hoja abierta={!!c} cerrar={cerrar} titulo={c?.titulo} detalle={c && `${c.cargo} · ${fechaMedia(c.fecha)}, ${c.hora}`}>
        {c && (
          <>
            <p className="whitespace-pre-line text-[15px] leading-relaxed">{c.cuerpo}</p>
            {c.tipo === 'autorizacion' && misHijos.map((a) => {
              const r = respuestaDe(d, c, a)
              const cerro = !!c.limite && d.hoy > c.limite
              return (
                <div key={a.id} className="rounded-2xl bg-lav-50 p-3.5">
                  <p className="text-sm"><b>{a.nombres}</b> · {r ? (r === 'si' ? 'autorizaste' : 'no autorizaste') : cerro ? 'el plazo terminó' : `responde hasta el ${fechaMedia(c.limite!)}`}</p>
                  {!cerro && <div className="mt-2.5 flex gap-2"><Button size="sm" className="flex-1" variant={r === 'no' ? 'primary' : 'secondary'} onPress={() => hacer((x) => A.responder(x, c.id, a.id, 'no'), 'Respuesta registrada', `No autorizas a ${a.nombres}.`)}>No autorizo</Button><Button size="sm" className="flex-1" variant={r === 'no' ? 'secondary' : 'primary'} onPress={() => hacer((x) => A.responder(x, c.id, a.id, 'si'), 'Autorización firmada', `${a.nombres} · queda con fecha y hora.`)}>{r === 'si' ? 'Autorizado' : 'Autorizo'}</Button></div>}
                </div>
              )
            })}
            {envia && c.para.tipo !== 'docentes' && <div className="rounded-2xl bg-lav-50 p-3.5 text-sm"><p><b>{audienciaTexto(d, c)}</b></p><p className="text-muted">Leído por {est(c).leidos} de {est(c).n} familias</p></div>}
            {envia && resp.length > 0 && (
              <div className="text-sm">
                <p className="mb-2 font-bold">{resp.filter((x) => x.r === 'si').length} autorizan · {resp.filter((x) => x.r === 'no').length} no · {resp.filter((x) => !x.r).length} sin responder</p>
                {resp.sort((x, y) => (x.r ? 1 : 0) - (y.r ? 1 : 0)).map(({ a, r }) => <p key={a.id} className="flex justify-between border-b border-separator py-1.5"><span>{nombreLista(a)}</span><span className={r === 'si' ? 'text-mint-700' : r === 'no' ? 'text-coral-700' : 'text-muted'}>{r === 'si' ? 'Autoriza' : r === 'no' ? 'No autoriza' : 'Falta'}</span></p>)}
              </div>
            )}
          </>
        )}
      </Hoja>
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Nuevo comunicado" pie={<Button fullWidth size="lg" onPress={() => { const n = hacer((x) => A.publicarComunicado(x, dni, { para: audiencia(f.para), tipo: f.tipo, titulo: f.titulo, cuerpo: f.cuerpo, limite: f.tipo === 'autorizacion' ? f.limite : undefined }), 'Comunicado enviado', (k) => `Llegó a ${k} ${f.para === 'docentes' ? 'docentes' : 'familias'}.`); if (n) { setNuevo(false); setF({ ...f, titulo: '', cuerpo: '' }) } }}>Enviar</Button>}>
        <Elegir label="Para" valor={f.para} onChange={(v) => setF({ ...f, para: v })} opciones={[...(rol === 'docente' ? [] : [{ id: 'colegio', t: 'Todo el colegio' }, { id: 'docentes', t: 'Solo docentes' }, ...NIVELES.filter((n) => d.config.niveles[n]).map((n) => ({ id: `n:${n}`, t: `Familias de ${n}` }))]), ...mias.map((s) => ({ id: `s:${s.id}`, t: `Familias de ${s.nombre}`, d: `${GRADO[s.grado].nivel} · ${d.config.sedes.find((x) => x.id === s.sede)?.nombre}` }))]} />
        <Botonera etiqueta="Tipo" valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} opciones={[{ id: 'general', t: 'General' }, { id: 'importante', t: 'Importante' }, { id: 'autorizacion', t: 'Pide permiso' }]} />
        <Campo id="c-tit" label="Asunto" valor={f.titulo} onChange={(v) => setF({ ...f, titulo: v })} placeholder="Ej.: Reunión de padres" />
        <Campo id="c-cue" label="Mensaje" area valor={f.cuerpo} onChange={(v) => setF({ ...f, cuerpo: v })} />
        {f.tipo === 'autorizacion' && <Campo id="c-lim" label="Responder hasta" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.limite} onChange={(v) => setF({ ...f, limite: v })} />}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Avisos ----------
export function Avisos() {
  const { d, avisos, dni, hacer, ir, ver } = useApp()
  // Se marcan como leídos al salir de la pantalla
  const deSeccion = avisos.filter((a) => a.para !== dni && !a.leido).map((a) => a.id).join()
  useEffect(() => () => {
    hacer((x) => {
      const lecturas = deSeccion ? { ...x.lecturas, ...Object.fromEntries(deSeccion.split(',').map((id) => [`${id}|${dni}`, x.hoy])) } : x.lecturas
      return lecturas !== x.lecturas || x.avisos.some((a) => a.para === dni && !a.leido) ? { ...x, lecturas, avisos: x.avisos.map((a) => (a.para === dni ? { ...a, leido: true } : a)) } : x
    })
  }, [dni, hacer, deSeccion])
  return (
    <Pantalla encabezado={<Encabezado titulo="Avisos" />}>
      <div className="flex flex-col gap-2">
        {!avisos.length && <Vacio dibujo>Aquí aparecen los avisos de asistencia, notas, pagos y trámites.</Vacio>}
        {avisos.map((a) => (
          <Fila key={a.id} icono={a.canal === 'correo' ? <Mail className="size-5" /> : <Megaphone className="size-5" />} color={a.leido ? 'bg-lav-50 text-muted' : 'bg-lav-100 text-lav-600'} titulo={<span className={a.leido ? '' : 'font-extrabold'}>{a.titulo}</span>} detalle={<>{a.detalle}<span className="block text-xs">{relativa(a.fecha, d.hoy)}, {a.hora}</span></>}
            onPress={a.ruta ? () => { if (a.alumno) ver({ hijo: a.alumno }); ir(a.ruta as Ruta) } : undefined} derecha={!a.leido && <span className="size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Sin leer" />} />
        ))}
      </div>
    </Pantalla>
  )
}

// ---------- Horario ----------
export function Horario() {
  const { d, rol, dni, alumno } = useApp()
  const hoy = diaSemana(d.hoy)
  const [dia, setDia] = useState(String(hoy >= 1 && hoy <= 5 ? hoy : 1))
  const lunes = sumarDias(d.hoy, 1 - (hoy || 7))
  const n = Number(dia)
  let bloques: (Bloque & { extra?: string })[]
  if (rol === 'docente') {
    const secs = SECCIONES_DOCENTE[dni] ?? []
    const yo = nombreCorto(empleado(dni)!)
    bloques = secs.flatMap(({ seccion }) => { const s = seccionPor(d, seccion); return s ? horarioDe(s, n).filter((b) => b.docente === yo).map((b) => ({ ...b, area: `${b.area} · ${s.nombre}`, docente: `${lista(d, s.id).length} alumnos` })) : [] }).sort((x, y) => Number(x.inicio.replace(':', '')) - Number(y.inicio.replace(':', '')))
  } else bloques = horarioDe(seccionPor(d, alumno!.seccion)!, n)
  return (
    <Pantalla encabezado={<Encabezado titulo={rol === 'docente' ? 'Mi horario' : 'Horario'} />}>
      <SelectorHijo />
      <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map((t, i) => {
          const on = n === i + 1
          return <button key={t} type="button" role="radio" aria-checked={on} onClick={() => setDia(String(i + 1))} className={`flex flex-col items-center gap-1 rounded-[20px] py-3 ${on ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}><span className={`text-xs font-semibold ${on ? 'text-white/80' : 'text-muted'}`}>{t}</span><span className="text-lg font-extrabold tabular">{partes(sumarDias(lunes, i)).d}</span></button>
        })}
      </div>
      <div className="mt-5 flex flex-col gap-2.5">
        {!bloques.length && <Vacio>No tienes clases este día.</Vacio>}
        {bloques.map((b) => (
          <div key={b.inicio + b.area} className="flex gap-3">
            <div className="w-12 shrink-0 pt-3 text-right text-sm font-semibold tabular text-muted">{b.inicio}</div>
            {b.color === 'gris' ? <div className="flex flex-1 items-center rounded-[18px] border-2 border-dashed border-border px-4 py-2.5 text-sm font-semibold text-muted">{b.area}</div> : (
              <div className={`flex-1 rounded-[20px] ${TONO[b.color].suave} p-4`}><p className={`font-bold ${TONO[b.color].texto}`}>{b.area}</p><p className="mt-0.5 text-sm text-foreground/75">{b.inicio} – {b.fin} · {b.aula}</p><p className="text-sm text-foreground/75">{b.docente}</p></div>
            )}
          </div>
        ))}
      </div>
    </Pantalla>
  )
}
