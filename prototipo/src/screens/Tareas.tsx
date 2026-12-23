// Tareas, evaluaciones y materiales. Familia y alumno: qué toca y entregar. Docente: enviar y revisar. Tutor y dirección: carga y cumplimiento.
import { useMemo, useState } from 'react'
import { Button, Chip, Label, ProgressBar } from '@heroui/react'
import { Bell, CalendarDays, CalendarPlus, Check, ChevronLeft, ChevronRight, ClipboardList, Heart, ListChecks, MessageCircle, Package, Paperclip, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useApp } from '../store'
import * as T from '../dominio/tareas'
import { diaSemana, fechaCorta, fechaLarga, fechaMedia, mayus, relativa, sumarDias } from '../dominio/base'
import { AREAS, GRADO, empleado } from '../dominio/catalogo'
import { lista, nombreCorto, nombreLista, seccionPor, seccionesDocente, todasSecciones } from '../dominio/reglas'
import type { Alumno, ClaseTarea, Datos, Seccion, Tarea } from '../dominio/tipos'
import { Archivo, Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Nota, Pantalla, Pastillas, SelectorHijo, SelectorSede, TONO, Titulo, Vacio } from '../components/ui'

const areaDe = (d: Datos, t: Tarea) => AREAS[GRADO[seccionPor(d, t.seccion)?.grado ?? 'P1'].nivel].find((x) => x.nombre === t.area)
const ICONO: Partial<Record<ClaseTarea, typeof Package>> = { evaluacion: ClipboardList, materiales: Package, familia: Heart }
const lunesDe = (f: string) => sumarDias(f, 1 - (diaSemana(f) || 7))

export function Tareas() {
  const { rol } = useApp()
  return rol === 'docente' ? <TareasDocente /> : rol === 'direccion' ? <TareasColegio /> : <TareasFamilia />
}
function Insignia({ d, t }: { d: Datos; t: Tarea }) {
  const ar = areaDe(d, t)
  const c = TONO[ar?.color ?? 'lav']
  const I = ICONO[T.claseDe(t)]
  return <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${c.suave} ${c.texto} text-sm font-extrabold`}>{I ? <I className="size-5" aria-hidden="true" /> : ar?.corto}</span>
}
function Estado({ d, t, a }: { d: Datos; t: Tarea; a: Alumno }) {
  const e = T.estadoTarea(d, t, a)
  const { vence } = T.plazoDe(d, t, a)
  const cerca = vence === d.hoy || relativa(vence, d.hoy) === 'mañana'
  const en = T.entregaDe(d, t, a)
  if (e === 'aviso') return <Chip size="sm" variant="soft" color={cerca ? 'warning' : 'default'}><CalendarDays className="size-3.5" /> {T.claseDe(t) === 'evaluacion' ? 'Evaluación' : 'Llevar'} {relativa(t.vence, d.hoy)}</Chip>
  if (e === 'libre') return <Chip size="sm" variant="soft" color="success">Voluntaria</Chip>
  if (e === 'pendiente') return <Chip size="sm" variant="soft" color={cerca ? 'warning' : 'default'}><CalendarDays className="size-3.5" /> Entrega {relativa(vence, d.hoy)}</Chip>
  if (e === 'vencida') return <Chip size="sm" variant="soft" color="danger">Venció {relativa(vence, d.hoy)} · se recibe hasta el {fechaCorta(T.cierraDe(d, t, a))}</Chip>
  if (e === 'devuelta') return <Chip size="sm" variant="soft" color="warning"><RotateCcw className="size-3.5" /> Corregir hasta el {fechaCorta(T.cierraDe(d, t, a))}</Chip>
  if (e === 'cerrada') return <Chip size="sm" variant="soft" color="danger">No se entregó</Chip>
  if (e === 'entregada') return <Chip size="sm" variant="soft" color="accent">Entregada {relativa(en!.fecha, d.hoy)}{en!.tarde ? ', con retraso' : ''}</Chip>
  return <Chip size="sm" variant="soft" color="success">Revisada</Chip>
}
/** Semana a semana: qué vence cada día. */
function Agenda({ d, tareas, abrir, limite }: { d: Datos; tareas: Tarea[]; abrir?: (t: Tarea) => void; limite?: number }) {
  const [lunes, setLunes] = useState(lunesDe(d.hoy))
  const dias = T.agenda(tareas, lunes, 7)
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between rounded-[22px] bg-white p-1.5 shadow-sm">
        <Button isIconOnly variant="ghost" aria-label="Semana anterior" onPress={() => setLunes(sumarDias(lunes, -7))}><ChevronLeft className="size-5" /></Button>
        <p className="text-sm font-bold">{fechaCorta(lunes)} al {fechaCorta(sumarDias(lunes, 4))}</p>
        <Button isIconOnly variant="ghost" aria-label="Semana siguiente" onPress={() => setLunes(sumarDias(lunes, 7))}><ChevronRight className="size-5" /></Button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {!dias.length && <Vacio>No hay clases esa semana.</Vacio>}
        {dias.map(({ f, l }) => {
          const n = l.filter((t) => ['tarea', 'evaluacion'].includes(T.claseDe(t))).length
          return (
            <section key={f} className="rounded-[24px] bg-white p-4 shadow-sm">
              <p className="flex items-center justify-between gap-2"><b className={f === d.hoy ? 'text-lav-600' : ''}>{mayus(f === d.hoy ? 'hoy' : fechaMedia(f))}</b>{limite !== undefined && n > 0 && <span className={`text-sm font-semibold ${n >= limite ? 'text-peach-700' : 'text-muted'}`}>{n} de {limite}</span>}</p>
              {!l.length && <p className="mt-1 text-sm text-muted">Nada que entregar.</p>}
              <ul className="mt-2 flex flex-col gap-2">{l.map((t) => { const c = TONO[areaDe(d, t)?.color ?? 'lav']; const x = <><span className={`h-9 w-1.5 shrink-0 rounded-full ${c.solido}`} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-snug">{t.titulo}</span><span className="block text-xs text-muted">{T.CLASES[T.claseDe(t)].t} · {t.area}{t.alumnos ? ' · solo algunos' : ''}</span></span></>; return <li key={t.id}>{abrir ? <button type="button" onClick={() => abrir(t)} className="flex w-full items-center gap-3 text-left">{x}</button> : <div className="flex items-center gap-3">{x}</div>}</li> })}</ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Familia y alumno ----------
function TareasFamilia() {
  const { d, alumno, rol, hacer, ir } = useApp()
  const a = alumno!
  const [vista, setVista] = useState<'hacer' | 'agenda' | 'entregada' | 'revisada'>('hacer')
  const [id, setId] = useState('')
  const [archivo, setArchivo] = useState('')
  const [texto, setTexto] = useState('')
  const todas = useMemo(() => T.tareasDe(d, a).map((t) => ({ t, e: T.estadoTarea(d, t, a), vence: T.plazoDe(d, t, a).vence })), [d, a])
  const va = (e: T.EstadoTarea) => (T.porHacer(e) ? 'hacer' : e === 'entregada' ? 'entregada' : e === 'pasada' ? '' : 'revisada')
  const ver = todas.filter((x) => va(x.e) === vista).sort((x, y) => (vista === 'hacer' ? x.vence.localeCompare(y.vence) : y.t.vence.localeCompare(x.t.vence)))
  const n = (f: string) => todas.filter((x) => va(x.e) === f).length
  const sel = todas.find((x) => x.t.id === id)
  const ent = sel ? T.entregaDe(d, sel.t, a) : null
  const abrir = (t: Tarea) => { setId(t.id); setArchivo(''); setTexto('') }
  const ajena = rol === 'apoderado' && T.entregaElAlumno(d, a)
  const puede = !!sel && ['pendiente', 'vencida', 'devuelta', 'libre'].includes(sel.e) && !ajena
  const clase = sel && T.claseDe(sel.t)
  const comp = sel?.t.comp !== undefined ? areaDe(d, sel.t)?.competencias[sel.t.comp] : undefined
  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" />}>
      <SelectorHijo />
      <div className="mt-3"><Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hacer', t: `Por hacer (${n('hacer')})` }, { id: 'agenda', t: 'Agenda' }, { id: 'entregada', t: `Entregadas (${n('entregada')})` }, { id: 'revisada', t: `Revisadas (${n('revisada')})` }]} /></div>
      {vista === 'agenda' ? <Agenda d={d} tareas={todas.map((x) => x.t)} abrir={abrir} /> : (
        <div className="mt-3 flex flex-col gap-2.5">
          {!ver.length && <Vacio dibujo>{vista === 'hacer' ? 'No hay nada por hacer.' : 'No hay tareas en esta lista.'}</Vacio>}
          {ver.map(({ t, e }) => (
            <button key={t.id} type="button" onClick={() => abrir(t)} className="flex w-full items-start gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
              <Insignia d={d} t={t} />
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-muted">{t.area}{T.claseDe(t) !== 'tarea' ? ` · ${T.CLASES[T.claseDe(t)].t}` : ''}</span><span className="mt-0.5 block font-bold leading-snug">{t.titulo}</span><span className="mt-2 flex"><Estado d={d} t={t} a={a} /></span></span>
              {e === 'revisada' && T.entregaDe(d, t, a)!.nota !== undefined && <Nota valor={T.entregaDe(d, t, a)!.nota!} />}
            </button>
          ))}
          {vista === 'revisada' && ver.length > 0 && <p className="px-1 text-xs text-muted">Se muestran las últimas cuatro semanas.</p>}
        </div>
      )}
      <Hoja abierta={!!sel} cerrar={() => setId('')} titulo={sel?.t.titulo} detalle={sel && `${sel.t.area} · ${nombreCorto(empleado(sel.t.docente)!)}`}
        pie={puede ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.entregarTarea(x, sel.t.id, a.id, archivo, texto, rol), clase === 'familia' ? 'Gracias por compartirlo' : 'Tarea entregada', 'El docente ya la puede ver.')) setId('') }}>{clase === 'familia' ? 'Compartir' : sel.e === 'devuelta' ? 'Entregar corregida' : `Entregar${sel.e === 'vencida' ? ' con retraso' : ''}`}</Button> : undefined}>
        {sel && (
          <>
            <p className="text-[15px] leading-relaxed">{sel.t.detalle}</p>
            {sel.t.archivo && <p className="flex items-center gap-2 text-sm font-semibold text-lav-600"><Paperclip className="size-4" /> {sel.t.archivo}</p>}
            {clase === 'familia' ? <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">Es voluntaria y no lleva nota. Háganla cuando puedan, sin apuro.</p> : <p className="flex items-center gap-2 rounded-2xl bg-lav-50 p-3 text-sm"><CalendarDays className="size-4 shrink-0 text-lav-600" aria-hidden="true" /> <span>{clase === 'evaluacion' ? 'Es' : clase === 'materiales' ? 'Llevar' : 'Entrega:'} <b>{clase === 'materiales' && 'el '}{clase === 'evaluacion' && 'el '}{fechaLarga(sel.vence)}</b>{T.plazoDe(d, sel.t, a).apoyo ? '. Tiene un día más, como parte de sus apoyos' : T.plazoDe(d, sel.t, a).extra ? '. Tiene un día más por su falta justificada' : sel.t.antes ? `. Antes era el ${fechaMedia(sel.t.antes)}` : ''}</span></p>}
            {(comp || sel.t.criterios) && clase !== 'familia' && (
              <div className="text-sm">
                {comp && <p className="text-muted">Competencia: {comp}</p>}
                {sel.t.criterios && <><p className="mt-2 font-semibold">Qué se valora</p><ul className="mt-1 flex flex-col gap-1">{sel.t.criterios.map((c, i) => <li key={c} className="flex items-start gap-2"><Check className={`mt-0.5 size-4 shrink-0 ${ent?.criterios ? (ent.criterios[i] ? 'text-mint-700' : 'text-coral-700') : 'text-lav-300'}`} aria-hidden="true" /><span>{c}{ent?.criterios && !ent.criterios[i] && <span className="font-semibold text-coral-700"> · por mejorar</span>}</span></li>)}</ul></>}
              </div>
            )}
            {sel.e === 'devuelta' && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Para corregir:</b> {ent?.retro}</p>}
            {ajena && ['pendiente', 'vencida', 'devuelta'].includes(sel.e) && <p className="rounded-2xl bg-lav-50 p-3 text-sm">{a.nombres} la entrega desde su cuenta. Aquí verás la revisión.</p>}
            {puede && <><Archivo nombre={clase === 'familia' ? 'Foto o dibujo' : 'Foto o archivo de la tarea'} ayuda={clase === 'familia' ? 'Opcional si escribes algo' : undefined} valor={archivo} onChange={setArchivo} /><Campo id="t-com" label="Comentario" opcional area valor={texto} onChange={setTexto} placeholder="Escribe tu respuesta o un mensaje" /></>}
            {ent && ['entregada', 'revisada'].includes(sel.e) && (
              <div className="rounded-2xl bg-mint-100 p-3.5 text-sm">
                {ent.archivo && <p className="flex items-center gap-2 font-semibold"><Paperclip className="size-4" /> {ent.archivo}</p>}
                {ent.comentario && <p className="mt-1">{ent.comentario}</p>}
                {sel.e === 'revisada' ? <p className="mt-2 flex items-center gap-3">{ent.nota !== undefined && <Nota valor={ent.nota} />}<span>{ent.retro || 'Sin comentarios del docente.'}</span></p> : <p className="mt-1 text-mint-700">Esperando la revisión del docente.</p>}
              </div>
            )}
            {sel.e === 'cerrada' && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">Ya no se recibe. Si hubo un problema, escríbele al docente.</p>}
            {rol === 'apoderado' && <button type="button" onClick={() => ir('comunicados', `escribir:${sel.t.docente}|${sel.t.titulo}`)} className="flex h-11 items-center justify-center gap-2 text-sm font-semibold text-lav-600"><MessageCircle className="size-4" /> Preguntar al docente</button>}
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Docente ----------
const COMENTARIOS = ['Buen trabajo. Explica un poco más tus pasos.', 'Muy completo. Sigue así.', 'Revisa los ejemplos de clase y vuelve a intentarlo.']
function TareasDocente() {
  const { d, dni, ir } = useApp()
  const secs = seccionesDocente(d, dni)
  const tutoria = secs.find((s) => s.tutor === dni && T.porDia(d, s) > 0)
  const mias = d.tareas.filter((t) => t.docente === dni && secs.some((s) => s.id === t.seccion)).sort((a, b) => b.vence.localeCompare(a.vence))
  const cola = T.porRevisar(d, dni)
  const [vista, setVista] = useState<'mias' | 'revisar' | 'tutoria'>('mias')
  const [nueva, setNueva] = useState(false)
  const [id, setId] = useState('')
  const conCola = mias.filter((t) => cola.some((x) => x.t.id === t.id))
  const verlas = vista === 'revisar' ? conCola : mias
  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" derecha={<Button size="sm" onPress={() => setNueva(true)}><Plus className="size-4" /> Nueva</Button>} />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'mias', t: 'Mis tareas' }, { id: 'revisar', t: `Por revisar (${cola.length})` }, ...(tutoria ? [{ id: 'tutoria' as const, t: `Tutoría ${tutoria.nombre}` }] : [])]} />
      {vista === 'tutoria' && tutoria ? <VistaSeccion s={tutoria} escribir={(a) => ir('comunicados', `nuevo:${a}`)} /> : (
        <div className="mt-3 flex flex-col gap-2.5">
          {vista === 'revisar' && cola.some((x) => x.atrasada) && <p className="rounded-[22px] bg-peach-100 p-3.5 text-sm text-peach-700">{cola.filter((x) => x.atrasada).length} esperan hace más de {T.DIAS_REVISION} días hábiles.</p>}
          {!verlas.length && <Vacio dibujo>{vista === 'revisar' ? 'Todo está revisado.' : 'Aún no has publicado tareas.'}</Vacio>}
          {verlas.map((x) => {
            const al = T.alumnosDe(d, x)
            const env = T.seEntrega(x) ? al.filter((a) => T.entregaDe(d, x, a)).length : 0
            const rev = cola.filter((y) => y.t.id === x.id).length
            return (
              <button key={x.id} type="button" onClick={() => setId(x.id)} className="rounded-[22px] bg-white p-4 text-left shadow-sm">
                <span className="flex items-start gap-3"><Insignia d={d} t={x} /><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-muted">{seccionPor(d, x.seccion)!.nombre} · {T.claseDe(x) === 'tarea' ? x.area : T.CLASES[T.claseDe(x)].t}{x.alumnos ? ` · ${x.alumnos.length} alumnos` : ''}</span><span className="mt-0.5 block font-bold leading-snug">{x.titulo}</span></span><Chip size="sm" variant="soft" color={x.vence < d.hoy ? 'default' : 'warning'}>{x.vence < d.hoy ? fechaCorta(x.vence) : mayus(relativa(x.vence, d.hoy))}</Chip></span>
                {T.seEntrega(x) && <ProgressBar aria-label="Entregas" value={env} maxValue={Math.max(1, al.length)} className="mt-3" size="sm"><Label className="text-sm text-muted">{env} de {al.length} {T.claseDe(x) === 'familia' ? 'compartieron' : 'entregas'}</Label><ProgressBar.Output>{rev ? `${rev} por revisar` : 'Al día'}</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>}
              </button>
            )
          })}
        </div>
      )}
      <NuevaTarea abierta={nueva} cerrar={() => setNueva(false)} secs={secs} />
      {id && <DetalleTarea key={id} id={id} cerrar={() => setId('')} />}
    </Pantalla>
  )
}

function NuevaTarea({ abierta, cerrar, secs }: { abierta: boolean; cerrar: () => void; secs: Seccion[] }) {
  const { d, dni, hacer } = useApp()
  const inicial = secs.length > 0 && GRADO[secs[0].grado].nivel === 'inicial'
  const area0 = empleado(dni)?.area ?? AREAS[secs[0] ? GRADO[secs[0].grado].nivel : 'primaria'][0].nombre
  const [f, setF] = useState({ clase: (inicial ? 'familia' : 'tarea') as ClaseTarea, secciones: secs[0] ? [secs[0].id] : [], area: area0, comp: '0', titulo: '', detalle: '', criterios: '', vence: '', archivo: '', conNota: true, algunos: false, alumnos: [] as string[] })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const una = secs.find((s) => s.id === f.secciones[0]) ?? secs[0]
  const posibles = T.seccionesPara(d, dni, f.area)
  const fechas = useMemo(() => (una && abierta ? T.fechasPara(d, una, f.area, 6) : []), [d, una, f.area, abierta])
  // Propone la primera clase con espacio que deje al menos dos días
  const vence = f.vence || (fechas.find((x) => !x.lleno && x.f >= sumarDias(d.hoy, 2)) ?? fechas.find((x) => !x.lleno))?.f || ''
  if (!una) return null
  const ar = AREAS[GRADO[una.grado].nivel].find((x) => x.nombre === f.area)
  const enviar = () => {
    const ok = hacer((x) => T.crearTarea(x, { secciones: f.secciones, area: f.area, docente: dni, clase: f.clase, titulo: f.titulo, detalle: f.detalle, vence, comp: f.clase === 'materiales' ? undefined : Number(f.comp), criterios: f.clase === 'tarea' ? f.criterios.split('\n') : undefined, alumnos: f.algunos ? f.alumnos : undefined, archivo: f.archivo, conNota: f.conNota }), f.clase === 'tarea' ? 'Tarea publicada' : `${T.CLASES[f.clase].t}: aviso enviado`, `Se avisó a las familias de ${f.secciones.map((s) => seccionPor(d, s)?.nombre).join(' y ')}.`)
    if (ok) { cerrar(); setF({ ...f, titulo: '', detalle: '', criterios: '', vence: '', archivo: '', algunos: false, alumnos: [] }) }
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={inicial ? 'Nueva actividad en familia' : 'Nueva'} pie={<Button fullWidth size="lg" isDisabled={!vence} onPress={enviar}>{f.clase === 'tarea' ? 'Publicar tarea' : 'Avisar a las familias'}</Button>}>
      {inicial ? <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">En inicial no hay tareas para la casa. Propón algo breve y voluntario para compartir en familia.</p>
        : <Botonera etiqueta="Qué envías" valor={f.clase} onChange={(v) => p({ clase: v })} opciones={[{ id: 'tarea', t: 'Tarea' }, { id: 'evaluacion', t: 'Evaluación' }, { id: 'materiales', t: 'Materiales' }]} />}
      {inicial && <Elegir label="Área" valor={f.area} onChange={(v) => p({ area: v, comp: '0' })} opciones={AREAS.inicial.map((x) => ({ id: x.nombre, t: x.nombre }))} />}
      <div>
        <p className="mb-2 text-sm font-medium">{posibles.length > 1 ? 'Secciones' : 'Sección'}</p>
        <div className="grid grid-cols-2 gap-2">{posibles.map((s) => { const si = f.secciones.includes(s.id); return <button key={s.id} type="button" role="checkbox" aria-checked={si} onClick={() => p({ secciones: si ? f.secciones.filter((x) => x !== s.id) : [...f.secciones, s.id], vence: '', alumnos: [] })} className={`min-h-11 rounded-2xl px-2 py-1.5 text-sm font-semibold leading-tight ${si ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}>{s.nombre}<span className={`block text-xs font-normal ${si ? 'text-white/85' : 'text-muted'}`}>{lista(d, s.id).length} alumnos</span></button> })}</div>
      </div>
      {f.clase !== 'materiales' && ar && <Elegir label="Competencia" valor={f.comp} onChange={(v) => p({ comp: v })} opciones={ar.competencias.map((c, i) => ({ id: String(i), t: c }))} />}
      <Campo id="nt-tit" label="Título" valor={f.titulo} onChange={(v) => p({ titulo: v })} placeholder={inicial ? 'Ej.: Cocinamos juntos' : f.clase === 'evaluacion' ? 'Ej.: Práctica calificada' : f.clase === 'materiales' ? 'Ej.: Materiales para el mural' : 'Ej.: Fracciones heterogéneas'} />
      <Campo id="nt-det" label={f.clase === 'evaluacion' ? 'Qué entra' : f.clase === 'materiales' ? 'Qué deben traer' : 'Indicaciones'} area valor={f.detalle} onChange={(v) => p({ detalle: v })} placeholder={f.clase === 'tarea' ? 'Qué deben hacer y cómo entregarlo' : ''} />
      {f.clase === 'tarea' && <Campo id="nt-cri" label="Qué se valora" opcional area valor={f.criterios} onChange={(v) => p({ criterios: v })} ayuda="Un criterio por línea. La familia los ve antes de empezar" />}
      <div>
        <p className="mb-2 text-sm font-medium">{f.clase === 'evaluacion' ? 'Fecha' : f.clase === 'materiales' ? 'Traer el' : 'Entrega'} <span className="font-normal text-muted">· próximas clases de {f.area}</span></p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Fecha">{fechas.map((x) => { const lleno = x.lleno && f.clase !== 'materiales' && !f.algunos; return <button key={x.f} type="button" role="radio" aria-checked={vence === x.f} disabled={lleno} onClick={() => p({ vence: x.f })} className={`min-h-14 rounded-2xl px-1 py-1.5 text-sm font-semibold leading-tight disabled:opacity-45 ${vence === x.f ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}>{mayus(fechaMedia(x.f))}<span className={`block text-xs font-normal ${vence === x.f ? 'text-white/85' : 'text-muted'}`}>{inicial ? 'sin apuro' : lleno ? 'día lleno' : x.carga ? `${x.carga} ese día` : 'libre'}</span></button> })}</div>
        {!inicial && <p className="mt-1.5 text-xs text-muted">Máximo {T.porDia(d, una)} entregas por día en cada sección, entre todas las áreas.</p>}
      </div>
      {!inicial && f.secciones.length === 1 && <Interruptor titulo="Solo para algunos alumnos" descripcion="Refuerzo o adaptación. No cuenta en el máximo del día" isSelected={f.algunos} onChange={(v) => p({ algunos: v })} />}
      {f.algunos && f.secciones.length === 1 && (
        <div className="flex flex-col gap-2">
          <BuscarAlumno key={f.alumnos.length} alumnos={lista(d, una.id).filter((a) => !f.alumnos.includes(a.id))} valor="" onChange={(v) => v && p({ alumnos: [...f.alumnos, v] })} etiqueta="Agregar alumno" />
          {f.alumnos.map((x) => <Fila key={x} titulo={nombreCorto(lista(d, una.id).find((a) => a.id === x)!)} derecha={<Button size="sm" variant="ghost" onPress={() => p({ alumnos: f.alumnos.filter((y) => y !== x) })}>Quitar</Button>} />)}
        </div>
      )}
      {f.clase === 'tarea' && <Interruptor titulo="Lleva nota" descripcion="Sin nota, solo devuelves un comentario" isSelected={f.conNota} onChange={(v) => p({ conNota: v })} />}
      <Archivo nombre="Adjuntar ficha" ayuda="Opcional" valor={f.archivo} onChange={(v) => p({ archivo: v })} />
    </Hoja>
  )
}

function DetalleTarea({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const t = d.tareas.find((x) => x.id === id)
  const [quien, setQuien] = useState('')
  const [grupo, setGrupo] = useState(false)
  const [plazo, setPlazo] = useState(false)
  const [nota, setNota] = useState('')
  const [retro, setRetro] = useState('')
  const [cri, setCri] = useState<boolean[]>([])
  const [elegidos, setElegidos] = useState<string[]>([])
  if (!t) return null
  const s = seccionPor(d, t.seccion)!
  const alumnos = T.alumnosDe(d, t)
  const orden: Partial<Record<T.EstadoTarea, number>> = { entregada: 0, devuelta: 1, vencida: 2, pendiente: 3, cerrada: 4, libre: 4, revisada: 5 }
  const filas = T.seEntrega(t) ? alumnos.map((a) => ({ a, e: T.estadoTarea(d, t, a) })).sort((x, y) => (orden[x.e] ?? 9) - (orden[y.e] ?? 9)) : []
  const cola = filas.filter((x) => x.e === 'entregada')
  const sel = alumnos.find((x) => x.id === quien)
  const e = sel ? T.entregaDe(d, t, sel) : null
  const literal = GRADO[s.grado].escala === 'literal'
  const conNota = T.claseDe(t) === 'tarea' && t.conNota !== false
  const faltan = T.seEntrega(t) && T.claseDe(t) === 'tarea' ? T.sinEntregar(d, t).length : 0
  const abrir = (a: Alumno) => { const x = T.entregaDe(d, t, a); setQuien(a.id); setNota(x?.nota !== undefined ? String(x.nota) : ''); setRetro(x?.retro ?? ''); setCri(x?.criterios ?? (t.criterios ?? []).map(() => true)) }
  const valor = () => (!conNota ? undefined : literal ? nota : nota === '' ? NaN : Number(nota))
  const seguir = () => { const otro = cola.find((x) => x.a.id !== quien); if (otro) abrir(otro.a); else setQuien('') }
  const CampoNota = () => !conNota ? null : literal ? <Botonera etiqueta="Nivel de logro" cols={4} valor={nota} onChange={setNota} opciones={['AD', 'A', 'B', 'C'].map((l) => ({ id: l, t: l }))} /> : <Campo id="cal-nota" label="Nota (0 a 20)" modo="numeric" valor={nota} onChange={(v) => setNota(v.replace(/\D/g, '').slice(0, 2))} error={nota !== '' && Number(nota) > 20 ? 'La nota va de 0 a 20' : ''} />
  const comentario = (
    <div>
      <Campo id="cal-retro" label="Comentario" area valor={retro} onChange={setRetro} placeholder="Qué hizo bien y qué puede mejorar" />
      <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1">{COMENTARIOS.map((x) => <button key={x} type="button" onClick={() => setRetro(x)} className="h-8 shrink-0 rounded-full bg-lav-50 px-3 text-xs font-semibold text-lav-600">{x.split('.')[0]}</button>)}</div>
    </div>
  )
  if (sel && e) return (
    <Hoja abierta cerrar={() => setQuien('')} titulo={nombreCorto(sel)} detalle={t.titulo}
      pie={<>{T.claseDe(t) === 'tarea' && <Button size="lg" variant="secondary" className="flex-1" onPress={() => { if (hacer((x) => T.devolverTarea(x, t.id, sel.id, retro), 'Devuelta para corregir', `${sel.nombres} tiene plazo otra vez.`)) seguir() }}><RotateCcw className="size-4" /> Devolver</Button>}<Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => T.calificarTarea(x, t.id, sel.id, valor(), retro, t.criterios ? cri : undefined), 'Revisión enviada', `La familia de ${sel.nombres} ya la puede ver.`)) seguir() }}>Enviar revisión</Button></>}>
      <div className="rounded-2xl bg-lav-50 p-3.5 text-sm">{e.archivo && <p className="flex items-center gap-2 font-semibold"><Paperclip className="size-4" /> {e.archivo}</p>}{e.comentario && <p className="mt-1">“{e.comentario}”</p>}<p className="mt-1 text-muted">Entregó {relativa(e.fecha, d.hoy)}{e.tarde ? ', con retraso' : ''}{(e.veces ?? 1) > 1 ? ` · ${e.veces}.ª versión` : ''}</p></div>
      {t.criterios && <div><p className="mb-2 text-sm font-medium">Qué se valora</p><div className="flex flex-col gap-2">{t.criterios.map((c, i) => <button key={c} type="button" role="checkbox" aria-checked={!!cri[i]} onClick={() => setCri(cri.map((x, k) => (k === i ? !x : x)))} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-3 text-left text-sm"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${cri[i] ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{cri[i] && <Check className="size-3.5" />}</span><span className="flex-1">{c}</span><span className={`text-xs font-semibold ${cri[i] ? 'text-mint-700' : 'text-coral-700'}`}>{cri[i] ? 'Logrado' : 'Por mejorar'}</span></button>)}</div></div>}
      {CampoNota()}
      {comentario}
    </Hoja>
  )
  if (grupo) return (
    <Hoja abierta cerrar={() => setGrupo(false)} titulo="Revisar en grupo" detalle="La misma revisión para los que elijas" pie={<Button fullWidth size="lg" isDisabled={!elegidos.length} onPress={() => { if (hacer((x) => T.calificarVarias(x, t.id, elegidos, valor(), retro), `${elegidos.length} revisadas`)) { setGrupo(false); setElegidos([]) } }}>Enviar a {elegidos.length}</Button>}>
      {CampoNota()}
      {comentario}
      <div>
        <p className="mb-2 flex items-center justify-between text-sm font-medium">Entregas por revisar<button type="button" className="font-semibold text-lav-600" onClick={() => setElegidos(elegidos.length === cola.length ? [] : cola.map((x) => x.a.id))}>{elegidos.length === cola.length ? 'Ninguna' : 'Todas'}</button></p>
        <div className="flex flex-col gap-1.5">{cola.map(({ a }) => { const si = elegidos.includes(a.id); return <button key={a.id} type="button" role="checkbox" aria-checked={si} onClick={() => setElegidos(si ? elegidos.filter((x) => x !== a.id) : [...elegidos, a.id])} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold ${si ? 'bg-lav-100' : 'bg-lav-50'}`}><span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${si ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{si && <Check className="size-3" />}</span>{nombreLista(a)}</button> })}</div>
      </div>
    </Hoja>
  )
  if (plazo) return (
    <Hoja abierta cerrar={() => setPlazo(false)} titulo="Alargar el plazo" detalle={`Ahora vence el ${fechaMedia(t.vence)}`}>
      <div className="grid grid-cols-3 gap-2">{T.fechasPara(d, s, t.area, 9).filter((x) => x.f > t.vence).map((x) => <button key={x.f} type="button" disabled={x.lleno} onClick={() => { if (hacer((y) => T.alargarPlazo(y, t.id, x.f), 'Plazo actualizado', 'Se avisó a las familias.')) setPlazo(false) }} className="min-h-14 rounded-2xl border border-lav-200 bg-white px-1 text-sm font-semibold leading-tight disabled:opacity-45">{mayus(fechaMedia(x.f))}<span className="block text-xs font-normal text-muted">{x.lleno ? 'día lleno' : x.carga ? `${x.carga} ese día` : 'libre'}</span></button>)}</div>
    </Hoja>
  )
  return (
    <Hoja abierta cerrar={cerrar} titulo={t.titulo} detalle={`${s.nombre} · ${T.CLASES[T.claseDe(t)].t.toLowerCase()} para el ${fechaMedia(t.vence)}`}>
      <p className="text-sm">{t.detalle}</p>
      <div className="flex flex-wrap gap-2">
        {cola.length > 1 && <Button size="sm" onPress={() => { setNota(''); setRetro(''); setElegidos([]); setGrupo(true) }}><ListChecks className="size-4" /> Revisar en grupo</Button>}
        {faltan > 0 && <Button size="sm" variant="secondary" onPress={() => hacer((x) => T.recordarTarea(x, t.id), 'Recordatorio enviado', (n) => `A ${n} ${n === 1 ? 'familia' : 'familias'}`)}><Bell className="size-4" /> Recordar a {faltan}</Button>}
        {T.claseDe(t) !== 'familia' && t.vence >= d.hoy && <Button size="sm" variant="secondary" onPress={() => setPlazo(true)}><CalendarPlus className="size-4" /> Más plazo</Button>}
        {!filas.some((x) => ['entregada', 'revisada', 'devuelta'].includes(x.e)) && t.vence >= d.hoy && <Button size="sm" variant="secondary" onPress={() => { if (hacer((x) => T.anularTarea(x, t.id), 'Se anuló', 'Se avisó a las familias.')) cerrar() }}><Trash2 className="size-4" /> Anular</Button>}
      </div>
      <div className="flex flex-col gap-1.5">
        {filas.map(({ a, e: x }) => {
          const en = T.entregaDe(d, t, a)
          return (
            <button key={a.id} type="button" disabled={!en} onClick={() => abrir(a)} className="flex items-center gap-3 rounded-2xl bg-lav-50 px-3 py-2.5 text-left text-sm disabled:opacity-70">
              <span className="min-w-0 flex-1 truncate font-semibold">{nombreLista(a)}</span>{x === 'revisada' ? (en!.nota !== undefined ? <Nota valor={en!.nota} /> : <Check className="size-5 text-mint-700" aria-label="Revisada" />) : <Chip size="sm" variant="soft" color={x === 'entregada' ? 'accent' : x === 'devuelta' ? 'warning' : ['vencida', 'cerrada'].includes(x) ? 'danger' : 'default'}>{x === 'entregada' ? 'Por revisar' : x === 'devuelta' ? 'Corrigiendo' : x === 'cerrada' ? 'No entregó' : x === 'vencida' ? 'Atrasada' : x === 'libre' ? 'Voluntaria' : 'Pendiente'}</Chip>}
            </button>
          )
        })}
      </div>
    </Hoja>
  )
}

// ---------- Tutor y dirección ----------
function VistaSeccion({ s, escribir }: { s: Seccion; escribir?: (alumno: string) => void }) {
  const { d } = useApp()
  const r = T.resumenSeccion(d, s)
  const sin = T.sinCumplir(d, s.id)
  return (
    <div className="mt-3">
      <Datos2 filas={[['Entregas esta semana', `${r.semana}, máximo ${T.porDia(d, s)} por día`], ['Cumplimiento, últimas 2 semanas', r.pct === null ? '—' : `${r.pct}%`]]} />
      {sin.length > 0 && <><Titulo>Dejaron varias sin entregar</Titulo><div className="flex flex-col gap-2">{sin.map(({ a, l }) => <Fila key={a.id} icono={l.length} color="bg-peach-100 text-peach-700" titulo={nombreCorto(a)} detalle={[...new Set(l.map((t) => t.area))].join(', ')} derecha={escribir ? <Button size="sm" variant="secondary" onPress={() => escribir(a.id)}>Escribir</Button> : undefined} />)}</div></>}
      <Titulo>Agenda de {s.nombre}</Titulo>
      <Agenda d={d} tareas={T.deSeccion(d, s.id).filter((t) => !t.alumnos)} limite={T.porDia(d, s)} />
    </div>
  )
}
function TareasColegio() {
  const { d, sede, multiSede } = useApp()
  const [orden, setOrden] = useState<'carga' | 'cumple' | 'riesgo'>('carga')
  const [id, setId] = useState('')
  const l = useMemo(() => T.conTareas(d, sede).map((s) => ({ s, r: T.resumenSeccion(d, s) })), [d, sede])
  const [hechas, total] = l.reduce(([x, y], { r }) => [x + r.hechas, y + r.total], [0, 0])
  const atrasados = T.revisionesAtrasadas(d)
  const ver = [...l].sort((x, y) => (orden === 'carga' ? y.r.semana - x.r.semana : orden === 'cumple' ? (x.r.pct ?? 101) - (y.r.pct ?? 101) : y.r.sin - x.r.sin)).slice(0, 12)
  const s = todasSecciones(d).find((x) => x.id === id)
  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">Tareas entregadas</p><p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{total ? `${Math.round((hechas / total) * 100)}%` : '—'}</p><p className="mt-1.5 text-sm text-muted">En las últimas dos semanas. Inicial no lleva tareas.</p></div>
      {atrasados.length > 0 && <><Titulo>Revisiones atrasadas</Titulo><div className="flex flex-col gap-2">{atrasados.map((x) => <Fila key={x.dni} icono={x.n} color="bg-peach-100 text-peach-700" titulo={nombreCorto(x.e)} detalle={`Esperan hace más de ${T.DIAS_REVISION} días hábiles`} />)}</div></>}
      <Titulo>Secciones</Titulo>
      <Pastillas etiqueta="Ordenar" valor={orden} onChange={setOrden} opciones={[{ id: 'carga', t: 'Más carga' }, { id: 'cumple', t: 'Menos entregas' }, { id: 'riesgo', t: 'Alumnos por apoyar' }]} />
      <div className="mt-3 flex flex-col gap-2">{ver.map(({ s: x, r }) => <Fila key={x.id} titulo={`${x.nombre} · ${GRADO[x.grado].nivel}`} detalle={`${multiSede ? `${d.config.sedes.find((y) => y.id === x.sede)?.nombre.replace('Sede ', '')} · ` : ''}${r.semana} esta semana${r.sin ? ` · ${r.sin} por apoyar` : ''}`} derecha={<span className="flex items-center gap-1 text-sm font-bold tabular">{r.pct === null ? '—' : `${r.pct}%`}<ChevronRight className="size-5 text-muted" /></span>} onPress={() => setId(x.id)} />)}</div>
      <p className="mt-3 text-xs text-muted">El máximo por día se cambia en Configuración: {d.config.tareas.primaria} en primaria y {d.config.tareas.secundaria} en secundaria.</p>
      <Hoja abierta={!!s} cerrar={() => setId('')} titulo={s && `${s.nombre} · ${GRADO[s.grado].nivel}`} detalle={s && `Tutoría: ${nombreCorto(empleado(s.tutor)!)}`}>{s && <VistaSeccion s={s} />}</Hoja>
    </Pantalla>
  )
}
