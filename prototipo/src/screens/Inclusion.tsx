// Educación inclusiva: cómo apoyar a cada estudiante, informe pedagógico, plan personalizado y equipo de apoyo del colegio.
import { useState, type ReactNode } from 'react'
import { Button, Chip, toast } from '@heroui/react'
import { Check, ChevronRight, ClipboardPen, FileText, HandHeart, PenLine, Plus, RefreshCw, Send, Target, Trash2, UserPlus, Users, WandSparkles } from 'lucide-react'
import { useApp } from '../store'
import * as I from '../dominio/inclusion'
import { fechaMedia, mayus } from '../dominio/base'
import { AREAS, CUENTAS_DOCENTE, GRADO, PERSONAL, empleado } from '../dominio/catalogo'
import { CONDICION } from '../dominio/poblacion'
import { alumnoPor, areasDe, dondeEstudia, lista, nombreCorto, nombrePeriodo, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { Alumno, AvanceMeta, Firmas, MetaPersonal, Observado, PlanPersonal, QuienFirma, Saei, TipoBarrera } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const flecha = <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
const de = (a: Alumno) => a.nombres.split(' ')[0]
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
const ESTADO: Record<I.EstadoPlan, { t: string; c: 'success' | 'warning' }> = { vigente: { t: 'Plan vigente', c: 'success' }, 'por firmar': { t: 'Por firmar', c: 'warning' }, 'por actualizar': { t: 'Por actualizar', c: 'warning' } }
const AVANCE: Record<AvanceMeta, { t: string; c: 'success' | 'accent' | 'warning' }> = { lograda: { t: 'Lograda', c: 'success' }, avanza: { t: 'Avanza', c: 'accent' }, cambiar: { t: 'Hay que cambiarla', c: 'warning' } }

/** Los apoyos de un estudiante, ordenados como en el informe. */
export function ListaApoyos({ l }: { l: string[] }) {
  return <div className="flex flex-col gap-2 text-sm">{(Object.keys(I.GRUPO_AJUSTE) as I.GrupoAjuste[]).map((g) => { const x = l.filter((y) => I.ajuste(y).g === g); return x.length > 0 && <div key={g}><p className="text-xs font-semibold text-muted">{I.GRUPO_AJUSTE[g]}</p><ul className="mt-0.5 flex flex-col gap-0.5">{x.map((y) => <li key={y} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-lav-600" aria-hidden="true" />{I.ajuste(y).t}</li>)}</ul></div> })}</div>
}
/** En la ficha del estudiante: cómo apoyar, sin el diagnóstico. */
export function ComoApoyar({ a }: { a: Alumno }) {
  const { d } = useApp()
  const l = I.ajustesDe(d, a.id)
  return l.length ? <div className="rounded-2xl bg-lav-50 p-3"><p className="mb-1.5 flex items-center gap-2 text-sm font-bold"><HandHeart className="size-4 text-lav-600" aria-hidden="true" /> Cómo apoyarle</p><ListaApoyos l={l} /></div> : null
}
export const EstadoFirmas = ({ f }: { f: Firmas }) => (
  <div className="flex flex-col gap-1.5 text-sm">{(Object.keys(I.FIRMA) as QuienFirma[]).map((q) => <div key={q} className="flex items-start gap-2"><span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${f[q] ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{f[q] && <Check className="size-3" aria-hidden="true" />}</span><span className="min-w-0"><b>{I.FIRMA[q]}</b><span className="text-muted">{f[q] ? ` · ${f[q]!.por}, ${fechaMedia(f[q]!.fecha)}` : ' · falta'}</span>{f[q]?.nota && <span className="block">«{f[q]!.nota}»</span>}</span></div>)}</div>
)
export const Metas = ({ p, per }: { p: PlanPersonal; per?: number }) => {
  const ult = per ?? Math.max(-1, ...Object.keys(p.revisiones).map(Number))
  const r = p.revisiones[ult]
  return <div className="flex flex-col gap-2">{p.metas.map((m, i) => <div key={i} className="rounded-2xl bg-lav-50 p-3 text-sm"><p className="flex items-start justify-between gap-2"><span className="text-xs font-semibold text-muted">{m.area}</span>{r?.avance[i] && <Chip size="sm" variant="soft" color={AVANCE[r.avance[i]].c}>{AVANCE[r.avance[i]].t}</Chip>}</p><p className="mt-0.5 font-semibold">{m.meta}</p><p className="mt-0.5 text-muted">Se verá así: {m.como.charAt(0).toLowerCase() + m.como.slice(1)}</p></div>)}</div>
}

export function Inclusion() {
  const { rol } = useApp()
  return rol === 'docente' ? <DeDocente /> : <DelColegio />
}

// ---------- Docente ----------
function DeDocente() {
  const { d, dni, param } = useApp()
  const [ver, setVer] = useState(alumnoPor(d, param) ? param : '')
  const [form, setForm] = useState<{ que: 'informe' | 'plan'; a: string } | null>(null)
  const [rev, setRev] = useState<{ p: PlanPersonal; per: number } | null>(null)
  const p = I.pendientes(d, dni, 'docente')
  const l = I.conAjustes(d, dni)
  const secs = seccionesDocente(d, dni)
  const tutor = secs.some((s) => s.tutor === dni)
  const hay = p.evaluar.length + p.preparar.length + p.actualizar.length + p.revisar.length
  return (
    <Pantalla encabezado={<Encabezado titulo="Apoyos e inclusión" />}>
      {hay > 0 && <div className="mb-4 flex flex-col gap-2">
        {p.evaluar.map((a) => <Fila key={a.id} icono={<ClipboardPen className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Informe de ${nombreCorto(a)}`} detalle="Llegó con un certificado y todavía no tiene apoyos" derecha={flecha} onPress={() => setForm({ que: 'informe', a: a.id })} />)}
        {p.preparar.map((a) => <Fila key={a.id} icono={<Target className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Plan de ${nombreCorto(a)}`} detalle="Su familia ya firmó el informe" derecha={flecha} onPress={() => setForm({ que: 'plan', a: a.id })} />)}
        {p.actualizar.map((x) => <Fila key={x.id} icono={<RefreshCw className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Actualizar el plan de ${nombreCorto(alumnoPor(d, x.alumno)!)}`} detalle="Es del año pasado. Sus apoyos siguen mientras tanto" derecha={flecha} onPress={() => setForm({ que: 'plan', a: x.alumno })} />)}
        {p.revisar.map((x) => <Fila key={`${x.p.id}${x.per}`} icono={<PenLine className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Revisar el plan de ${nombreCorto(alumnoPor(d, x.p.alumno)!)}`} detalle={`${mayus(nombrePeriodo(d, x.per))}: va en su libreta`} derecha={flecha} onPress={() => setRev(x)} />)}
      </div>}
      {l.length ? <><p className="mb-3 text-sm text-muted">{l.length === 1 ? 'Un estudiante de tus clases tiene' : `${l.length} estudiantes de tus clases tienen`} apoyos acordados.</p>
        <div className="flex flex-col gap-2">{l.map(({ a, l: x }) => <button key={a.id} type="button" onClick={() => setVer(a.id)} className={`${caja} text-left`}><span className="flex items-center justify-between gap-2"><b>{nombreCorto(a)}</b><span className="shrink-0 text-sm text-muted">{seccionPor(d, a.seccion)!.nombre}</span></span><span className="mt-1.5 block text-sm">{x.map((y) => I.ajuste(y).t).join(' · ')}</span></button>)}</div></>
        : <Vacio dibujo>Nadie en tus clases tiene apoyos acordados.</Vacio>}
      {tutor && <Button fullWidth size="lg" className="mt-4" onPress={() => setForm({ que: 'informe', a: '' })}><Plus className="size-5" /> Nuevo informe pedagógico</Button>}
      {tutor && <p className="mt-2 text-sm text-muted">Úsalo si notas señales de alerta en el aprendizaje. No hace falta un diagnóstico para empezar a apoyar.</p>}
      {ver && !form && !rev && <Detalle a={alumnoPor(d, ver)!} cerrar={() => setVer('')} plan={() => setForm({ que: 'plan', a: ver })} revisar={(x) => setRev(x)} />}
      {form?.que === 'informe' && <FormInforme id={form.a} cerrar={() => setForm(null)} />}
      {form?.que === 'plan' && <FormPlan a={alumnoPor(d, form.a)!} cerrar={() => setForm(null)} />}
      {rev && <Revisar {...rev} cerrar={() => setRev(null)} />}
    </Pantalla>
  )
}

/** Todo sobre los apoyos de un estudiante. Quien no es su tutor ve solo cómo apoyarle. */
function Detalle({ a, cerrar, plan, revisar }: { a: Alumno; cerrar: () => void; plan?: () => void; revisar?: (x: { p: PlanPersonal; per: number }) => void }) {
  const { d, rol, dni } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const p = I.planDe(d, a.id)
  const nuevo = I.planPorFirmar(d, a.id)
  const x = I.pedagogicoDe(d, a.id)
  const todo = I.veInforme(d, a, rol, dni)
  const mio = seccionPor(d, a.seccion)!.tutor === dni
  const toca = p && mio ? I.porRevisar(d, p) : []
  const puede = mio && plan && !nuevo && ((p && I.estadoPlan(d, p) !== 'por firmar') || (x?.pep && x.firmas.familia))
  return (
    <>
      <Hoja abierta={!doc} cerrar={cerrar} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)} pie={toca.length && revisar ? <Button fullWidth size="lg" onPress={() => revisar({ p: p!, per: toca[0] })}>Revisar el {nombrePeriodo(d, toca[0])}</Button> : puede ? <Button fullWidth size="lg" variant={p ? 'secondary' : 'primary'} onPress={plan}>{p ? 'Cambiar el plan' : 'Preparar el plan'}</Button> : undefined}>
        <ComoApoyar a={a} />
        {!todo && <p className="text-sm text-muted">Su informe lo ven su familia, su tutor, psicología y dirección. Si algo no funciona en tu clase, coméntalo con su tutor.</p>}
        {todo && <>
          {(p || CONDICION[a.id] || x) && <Datos2 filas={[['Condición', x?.cual || (CONDICION[a.id] === 'otra' ? 'Dificultad en la lectura' : CONDICION[a.id]) || (x?.diagnostico === 'proceso' ? 'En evaluación' : 'Sin diagnóstico')], ['Plan', p ? ESTADO[I.estadoPlan(d, p)].t.replace('Plan v', 'V') : 'Todavía no tiene'], ['Desde', p ? fechaMedia(p.desde) : '']]} />}
          {p && <><p className="font-bold">Metas</p><Metas p={p} /></>}
          {p && Object.keys(p.revisiones).length > 0 && <div className="flex flex-col gap-2 text-sm">{Object.entries(p.revisiones).reverse().map(([per, r]) => <p key={per}><b>{mayus(nombrePeriodo(d, Number(per)))}:</b> {r.texto}</p>)}</div>}
          {(nuevo ?? p) && <><p className="font-bold">{nuevo && nuevo !== p ? 'Firmas del plan nuevo' : 'Firmas del plan'}</p><EstadoFirmas f={(nuevo ?? p)!.firmas} /></>}
          {x && !p && <><p className="font-bold">Firmas del informe</p><EstadoFirmas f={x.firmas} /></>}
          <div className="flex gap-2">{x && <Button variant="secondary" className="flex-1" onPress={() => setDoc({ tipo: 'informe-pedagogico', id: x.id })}><FileText className="size-4" /> Informe</Button>}{p && <Button variant="secondary" className="flex-1" onPress={() => setDoc({ tipo: 'plan-personal', alumno: a.id })}><FileText className="size-4" /> Plan</Button>}</div>
        </>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

// ---------- Informe pedagógico ----------
const Marcar = ({ si, onChange, children }: { si: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
  <button type="button" role="checkbox" aria-checked={si} onClick={() => onChange(!si)} className="flex min-h-11 w-full items-center gap-3 rounded-2xl bg-lav-50 px-3.5 py-2 text-left text-sm"><span className={`flex size-6 shrink-0 items-center justify-center rounded-lg ${si ? 'bg-accent text-white' : 'border-2 border-lav-200 bg-white'}`}>{si && <Check className="size-4" aria-hidden="true" />}</span>{children}</button>
)
export function ElegirApoyos({ l, onChange }: { l: string[]; onChange: (l: string[]) => void }) {
  return <>{(Object.keys(I.GRUPO_AJUSTE) as I.GrupoAjuste[]).map((g) => <div key={g}><p className="mb-1.5 text-sm font-medium">{I.GRUPO_AJUSTE[g]}</p><div className="flex flex-col gap-1.5">{I.AJUSTES.filter((x) => x.g === g).map((x) => <Marcar key={x.id} si={l.includes(x.id)} onChange={(v) => onChange(v ? [...l, x.id] : l.filter((y) => y !== x.id))}>{x.t}</Marcar>)}</div></div>)}</>
}
const PASOS = ['Quién es y qué hace bien', 'Qué observas en clase', 'Qué le dificulta aprender', 'Qué haremos']
function FormInforme({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const [alumno, setAlumno] = useState(id)
  const [paso, setPaso] = useState(0)
  const [f, setF] = useState(I.vacio)
  const p = (x: Partial<typeof f>) => setF((y) => ({ ...y, ...x }))
  const a = alumno ? alumnoPor(d, alumno) : undefined
  const mios = seccionesDocente(d, dni).filter((s) => s.tutor === dni).flatMap((s) => lista(d, s.id))
  const areas = a ? areasDe(d, a) : []
  const sigue = () => {
    if (!a) return void toast.warning('Elige al estudiante')
    const falta = I.faltaPedagogico(d, f).find((x) => x.paso === paso)
    if (falta) return void toast.warning(falta.t)
    if (paso < 3) { setPaso(paso + 1); document.querySelector('[role=dialog] .modal__body')?.scrollTo({ top: 0 }); return }
    if (hacer((x) => I.enviarPedagogico(x, a.id, f, dni), 'Informe enviado', 'Los apoyos empiezan hoy. Su familia, dirección y el equipo de apoyo lo recibieron para firmar.')) cerrar()
  }
  const desafio = (i: number, x: Partial<(typeof f.desafios)[number]>) => p({ desafios: f.desafios.map((y, k) => (k === i ? { ...y, ...x } : y)) })
  return (
    <Hoja abierta cerrar={cerrar} titulo="Informe pedagógico" detalle={`${paso + 1} de 4 · ${PASOS[paso]}`} pie={<>{paso > 0 && <Button size="lg" variant="secondary" className="flex-1" onPress={() => setPaso(paso - 1)}>Atrás</Button>}<Button size="lg" className="flex-1" onPress={sigue}>{paso < 3 ? 'Siguiente' : 'Enviar a firmar'}</Button></>}>
      <div className="flex shrink-0 gap-1.5" aria-hidden="true">{PASOS.map((x, i) => <span key={x} className={`h-1.5 flex-1 rounded-full ${i <= paso ? 'bg-accent' : 'bg-lav-100'}`} />)}</div>
      {paso === 0 && <>
        {id ? null : <BuscarAlumno etiqueta="Estudiante" alumnos={mios} valor={alumno} onChange={setAlumno} />}
        {a && !f.fortalezas && <Button variant="secondary" className="shrink-0" onPress={() => setF(I.ejemploPedagogico(d, a))}><WandSparkles className="size-4" /> Llenar con un ejemplo</Button>}
        <Botonera etiqueta="Motivo" cols={2} valor={f.motivo} onChange={(motivo) => p({ motivo })} opciones={[{ id: 'alerta', t: 'Noté señales de alerta' }, { id: 'seguimiento', t: 'Ya tiene diagnóstico' }]} />
        <Botonera etiqueta="¿Tiene diagnóstico o certificado?" cols={3} valor={f.diagnostico} onChange={(diagnostico) => p({ diagnostico })} opciones={[{ id: 'no', t: 'No' }, { id: 'proceso', t: 'En proceso' }, { id: 'si', t: 'Sí' }]} />
        {f.diagnostico === 'si' && <Campo id="ip-c" label="Qué dice" valor={f.cual ?? ''} onChange={(cual) => p({ cual })} ayuda="Copia lo que entregó la familia" />}
        <Campo id="ip-f" label="Qué hace bien y qué le interesa" area valor={f.fortalezas} onChange={(fortalezas) => p({ fortalezas })} placeholder="Capacidades, gustos y cómo aprende mejor" />
        <Campo id="ip-fa" label="Cómo participa su familia" area opcional valor={f.familia} onChange={(familia) => p({ familia })} />
      </>}
      {paso === 1 && <>
        <p className="text-sm text-muted">Marca lo que ves de manera persistente. Si no es «Sí», cuenta qué hace.</p>
        {I.OBSERVA.map((x, i) => { const v = f.observa[x.id]; const pon = (y: { v: Observado; nota?: string }) => p({ observa: { ...f.observa, [x.id]: y } }); return (
          <div key={x.id}>
            {I.OBSERVA[i - 1]?.dim !== x.dim && <p className="mb-2 text-xs font-bold text-lav-600">{x.dim}</p>}
            <Botonera etiqueta={x.t} valor={v?.v ?? ('' as Observado)} onChange={(y) => pon({ v: y, nota: v?.nota })} opciones={[{ id: 'si', t: 'Sí' }, { id: 'a veces', t: 'A veces' }, { id: 'no', t: 'No' }]} />
            {v && v.v !== 'si' && <div className="mt-2"><Campo id={`ip-o-${x.id}`} label="Qué hace y cómo" valor={v.nota ?? ''} onChange={(nota) => pon({ ...v, nota })} /></div>}
          </div>
        ) })}
      </>}
      {paso === 2 && <>
        <p className="text-sm text-muted">Una barrera está en el entorno: en el aula, los materiales o el tiempo. Describe solo las que encuentres.</p>
        {(Object.keys(I.BARRERA) as TipoBarrera[]).map((b) => <Campo key={b} id={`ip-b-${b}`} label={I.BARRERA[b].t} opcional area valor={f.barreras[b] ?? ''} onChange={(v) => p({ barreras: { ...f.barreras, [b]: v } })} ayuda={I.BARRERA[b].d} />)}
        <p className="font-bold">Áreas donde necesita apoyo</p>
        {f.desafios.map((x, i) => <div key={i} className="flex flex-col gap-3 rounded-2xl bg-lav-50 p-3"><div className="flex items-end gap-2"><Elegir label="Área" className="min-w-0 flex-1" valor={x.area} onChange={(area) => desafio(i, { area })} opciones={areas.map((y) => ({ id: y.nombre, t: y.nombre }))} /><Button isIconOnly variant="ghost" aria-label="Quitar área" onPress={() => p({ desafios: f.desafios.filter((_, k) => k !== i) })}><Trash2 className="size-5" /></Button></div><Campo id={`ip-l-${i}`} label="Qué logra hoy" valor={x.logra} onChange={(logra) => desafio(i, { logra })} /><Campo id={`ip-a-${i}`} label="En qué necesita apoyo" valor={x.apoyo} onChange={(apoyo) => desafio(i, { apoyo })} /></div>)}
        {f.desafios.length < 4 && <Button variant="secondary" className="shrink-0" onPress={() => p({ desafios: [...f.desafios, { area: areas.find((y) => !f.desafios.some((z) => z.area === y.nombre))?.nombre ?? '', logra: '', apoyo: '' }] })}><Plus className="size-4" /> Agregar un área</Button>}
      </>}
      {paso === 3 && <>
        <Campo id="ip-con" label="Conclusión" area valor={f.conclusiones} onChange={(conclusiones) => p({ conclusiones })} ayuda="Sus fortalezas y las barreras que hay que quitar primero" />
        <div><p className="font-bold">Apoyos desde hoy</p><p className="text-sm text-muted">Los ven todos sus docentes, sin el informe.</p></div>
        <ElegirApoyos l={f.ajustes} onChange={(ajustes) => p({ ajustes })} />
        <Interruptor titulo="Necesita un plan personalizado" descripcion="Si no, se sigue con estos apoyos y se vuelve a mirar" isSelected={f.pep} onChange={(pep) => p({ pep, inicia: pep ? f.inicia || I.ejemploPedagogico(d, a!).inicia : '' })} />
        {f.pep && <Campo id="ip-i" label="Empieza" tipo="date" min={d.hoy} valor={f.inicia ?? ''} onChange={(inicia) => p({ inicia })} />}
        <div><p className="mb-1.5 text-sm font-medium">Se orienta a la familia hacia <span className="font-normal text-muted">(opcional)</span></p><div className="flex flex-col gap-1.5">{I.EXTERNOS.map((x) => <Marcar key={x} si={f.externo.includes(x)} onChange={(v) => p({ externo: v ? [...f.externo, x] : f.externo.filter((y) => y !== x) })}>{x}</Marcar>)}</div></div>
        <Campo id="ip-com" label="Acuerdos con la familia" area opcional valor={f.compromisos} onChange={(compromisos) => p({ compromisos })} />
      </>}
    </Hoja>
  )
}

// ---------- Plan ----------
function FormPlan({ a, cerrar }: { a: Alumno; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const [f, setF] = useState(() => I.proponerPlan(d, a))
  const areas = AREAS[GRADO[seccionPor(d, a.seccion)!.grado].nivel]
  const meta = (i: number, x: Partial<MetaPersonal>) => setF({ ...f, metas: f.metas.map((m, k) => (k === i ? { ...m, ...x } : m)) })
  return (
    <Hoja abierta cerrar={cerrar} titulo={`Plan de ${de(a)}`} detalle="Hasta el fin del año. Se revisa en cada libreta" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => I.crearPlan(x, a.id, f, dni), 'Plan enviado a firmar', 'Vale cuando firmen la familia y dirección.')) cerrar() }}>Enviar a firmar</Button>}>
      <p className="font-bold">Metas</p>
      {f.metas.map((m, i) => <div key={i} className="flex flex-col gap-3 rounded-2xl bg-lav-50 p-3"><div className="flex items-end gap-2"><Elegir label="Área" className="min-w-0 flex-1" valor={m.area} onChange={(area) => meta(i, { area })} opciones={areas.map((x) => ({ id: x.nombre, t: x.nombre }))} /><Button isIconOnly variant="ghost" aria-label="Quitar meta" onPress={() => setF({ ...f, metas: f.metas.filter((_, k) => k !== i) })}><Trash2 className="size-5" /></Button></div><Campo id={`pl-m-${i}`} label="Qué logrará" area valor={m.meta} onChange={(v) => meta(i, { meta: v })} /><Campo id={`pl-c-${i}`} label="Cómo se verá que avanza" valor={m.como} onChange={(v) => meta(i, { como: v })} /></div>)}
      {f.metas.length < 4 && <Button variant="secondary" className="shrink-0" onPress={() => setF({ ...f, metas: [...f.metas, { area: areas.find((x) => !f.metas.some((m) => m.area === x.nombre))?.nombre ?? '', meta: '', como: '' }] })}><Plus className="size-4" /> Agregar una meta</Button>}
      <p className="font-bold">Apoyos</p>
      <ElegirApoyos l={f.ajustes} onChange={(ajustes) => setF({ ...f, ajustes })} />
    </Hoja>
  )
}
function Revisar({ p, per, cerrar }: { p: PlanPersonal; per: number; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const a = alumnoPor(d, p.alumno)!
  const [av, setAv] = useState<AvanceMeta[]>(p.metas.map(() => 'avanza'))
  const [txt, setTxt] = useState('')
  return (
    <Hoja abierta cerrar={cerrar} titulo={`Cómo va ${de(a)}`} detalle={mayus(nombrePeriodo(d, per))} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => I.revisarPlan(x, a.id, per, { texto: txt, avance: av }, dni), 'Plan revisado', 'Su familia lo recibió y saldrá en la libreta.')) cerrar() }}>Guardar y avisar</Button>}>
      {p.metas.map((m, i) => <Botonera key={i} etiqueta={`${m.area}: ${m.meta}`} valor={av[i]} onChange={(v) => setAv(av.map((x, k) => (k === i ? v : x)))} opciones={[{ id: 'lograda', t: 'Lograda' }, { id: 'avanza', t: 'Avanza' }, { id: 'cambiar', t: 'Hay que cambiarla' }]} />)}
      <Campo id="rv-t" label="Para la familia" area valor={txt} onChange={setTxt} placeholder="Qué logró y con qué apoyo" />
      {av.includes('cambiar') && <p className="text-sm text-muted">Después de guardar, cambia la meta en su plan.</p>}
    </Hoja>
  )
}

// ---------- Dirección y psicología ----------
type Vista = 'firmar' | 'planes' | 'equipo'
const Firmar = ({ a, t, abre, firmar }: { a: Alumno; t: string; abre: () => void; firmar: () => void }) => {
  const { d } = useApp()
  return <div className={caja}><p className="text-xs font-semibold text-muted">{t}</p><p className="font-bold">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(d, a)} · {quien(seccionPor(d, a.seccion)!.tutor)}</p><div className="mt-3 flex gap-2"><Button variant="secondary" className="flex-1" onPress={abre}><FileText className="size-4" /> Leer</Button><Button className="flex-1" onPress={firmar}><PenLine className="size-4" /> Firmar</Button></div></div>
}
function DelColegio() {
  const { d, dni, rol, sede, multiSede, param, hacer } = useApp()
  const p = I.pendientes(d, dni, rol)
  const n = p.informes.length + p.planes.length
  const [vista, setVista] = useState<Vista>((['firmar', 'planes', 'equipo'].includes(param) ? param : n ? 'firmar' : 'planes') as Vista)
  const [ver, setVer] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const firma: QuienFirma = rol === 'direccion' ? 'direccion' : 'saei'
  const todos = [...I.planes(d).values()].map((x) => ({ p: x, a: alumnoPor(d, x.alumno)! })).filter((x) => sede === 'todas' || seccionPor(d, x.a.seccion)!.sede === sede).sort((x, y) => dondeEstudia(d, x.a).localeCompare(dondeEstudia(d, y.a), 'es', { numeric: true }))
  const sin = I.sinInforme(d)
  return (
    <Pantalla encabezado={<Encabezado titulo="Inclusión" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'firmar', t: n ? `Por firmar (${n})` : 'Por firmar' }, { id: 'planes', t: 'Planes' }, { id: 'equipo', t: 'Equipo de apoyo' }]} />
      <div className="mt-3">
        {vista === 'firmar' && (n ? <div className="flex flex-col gap-2">
          {p.informes.map((x) => <Firmar key={x.id} a={alumnoPor(d, x.alumno)!} t="Informe pedagógico" abre={() => setDoc({ tipo: 'informe-pedagogico', id: x.id })} firmar={() => hacer((y) => I.firmarPedagogico(y, x.id, firma, dni), 'Informe firmado')} />)}
          {p.planes.map((x) => <Firmar key={x.id} a={alumnoPor(d, x.alumno)!} t="Plan personalizado" abre={() => setDoc({ tipo: 'plan-personal', alumno: x.alumno, id: x.id })} firmar={() => hacer((y) => I.firmarPlan(y, x.id, firma, dni), 'Plan firmado')} />)}
        </div> : <Vacio dibujo>Nada por firmar.</Vacio>)}
        {vista === 'planes' && <>
          {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
          {sin.length > 0 && <p className="mb-3 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>{sin.length === 1 ? 'Falta un informe:' : `Faltan ${sin.length} informes:`}</b> {sin.slice(0, 4).map((a) => `${nombreCorto(a)}, ${seccionPor(d, a.seccion)!.nombre}`).join('; ')}.</p>}
          <div className="flex flex-col gap-2">{todos.length ? todos.map(({ p: x, a }) => <Fila key={a.id} icono={<HandHeart className="size-5" />} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)} derecha={<Chip size="sm" variant="soft" color={ESTADO[I.estadoPlan(d, x)].c}>{ESTADO[I.estadoPlan(d, x)].t.replace('Plan v', 'V')}</Chip>} onPress={() => setVer(a.id)} />) : <Vacio>No hay planes en esta sede.</Vacio>}</div>
          {d.anio === 2027 && <Conteo />}
        </>}
        {vista === 'equipo' && <Equipo />}
      </div>
      {ver && <Detalle a={alumnoPor(d, ver)!} cerrar={() => setVer('')} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
function Conteo() {
  const { d } = useApp()
  const l = I.conteo(d)
  return <><Titulo>Matriculados con discapacidad</Titulo><Datos2 filas={[...l.map((x) => [mayus(x.c), x.n] as [string, ReactNode]), ['Total', l.reduce((n, x) => n + x.n, 0)]]} /><p className="mt-2 text-sm text-muted">Se informó a la UGEL el 16 de abril, sin nombres. El plazo era el 19 de abril.</p></>
}
function Equipo() {
  const { d, rol, yo, hacer } = useApp()
  const [form, setForm] = useState(false)
  const [act, setAct] = useState(false)
  const [m, setM] = useState<Saei['miembros']>([])
  const [f, setF] = useState<{ tipo: Saei['actividades'][number]['tipo']; tema: string }>({ tipo: 'docentes', tema: '' })
  const s = d.saei
  const dir = rol === 'direccion'
  const personas = PERSONAL.filter((x) => ['docente', 'psicologia', 'topico'].includes(x.rol)).map((x) => ({ id: x.dni, t: nombreCorto(x), d: x.cargo }))
  const abre = () => { setM(s?.miembros ?? [{ dni: '99300006', funcion: I.FUNCIONES[0] }, { dni: CUENTAS_DOCENTE[0], funcion: I.FUNCIONES[1] }]); setForm(true) }
  return (
    <>
      {!s ? <div className="rounded-[28px] bg-peach-100 p-5"><p className="text-[22px] font-extrabold leading-tight">Falta formar el equipo {d.anio}</p><p className="mt-1.5 text-sm">Acompaña a docentes y familias para que cada estudiante participe y aprenda.</p>{dir ? <Button fullWidth size="lg" className="mt-4" onPress={abre}><UserPlus className="size-5" /> Formar el equipo</Button> : <p className="mt-2 text-sm font-semibold">Lo forma dirección.</p>}</div> : <>
        <div className={caja}><p className="text-sm text-muted">{s.resolucion} · {fechaMedia(s.fecha)}</p><div className="mt-2 flex flex-col gap-2">{s.miembros.map((x) => <div key={x.dni} className="flex items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><Users className="size-5" aria-hidden="true" /></span><span><b className="block">{quien(x.dni)}</b><span className="text-sm text-muted">{x.funcion}</span></span></div>)}</div>
          <p className={`mt-3 text-sm font-semibold ${s.ugel ? 'text-mint-700' : 'text-peach-700'}`}>{s.ugel ? `La UGEL tiene la resolución desde el ${fechaMedia(s.ugel)}` : 'Falta enviar la resolución a la UGEL'}</p>
          {dir && <div className="mt-3 flex gap-2"><Button variant="secondary" className="flex-1" onPress={abre}>Cambiar</Button>{!s.ugel && <Button className="flex-1" onPress={() => hacer(I.enviarSaei, 'Resolución enviada a la UGEL')}><Send className="size-4" /> Enviar</Button>}</div>}</div>
        <Titulo>Este trimestre</Titulo>
        <div className="flex flex-col gap-2">{I.avanceSaei(d).map((x) => <Fila key={x.id} icono={x.n} color={x.n >= x.min ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'} titulo={x.t} detalle={x.d} derecha={x.n < x.min ? <Chip size="sm" variant="soft" color="warning">Falta {x.min - x.n}</Chip> : undefined} />)}</div>
        <Button fullWidth size="lg" className="mt-3" onPress={() => { setF({ tipo: 'docentes', tema: '' }); setAct(true) }}><Plus className="size-5" /> Anotar una actividad</Button>
        {s.actividades.length > 0 && <><Titulo>Lo que se hizo</Titulo><div className="flex flex-col gap-2">{s.actividades.map((x) => <Fila key={x.id} titulo={x.tema} detalle={`${I.ACTIVIDAD[x.tipo].t} · ${fechaMedia(x.fecha)}`} />)}</div></>}
      </>}
      <p className="mt-3 text-xs text-muted">Todo colegio forma este equipo. Un colegio privado no puede cobrarlo aparte a las familias.</p>
      <Hoja abierta={form} cerrar={() => setForm(false)} titulo="Equipo de apoyo" detalle="Servicio de Apoyo Educativo Interno, al menos dos personas" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => I.formarSaei(x, m), 'Equipo formado', 'Se emitió la resolución. Falta enviarla a la UGEL.')) setForm(false) }}>Emitir resolución</Button>}>
        {m.map((x, i) => <div key={i} className="flex flex-col gap-3 rounded-2xl bg-lav-50 p-3"><div className="flex items-end gap-2"><Elegir label="Persona" className="min-w-0 flex-1" valor={x.dni} onChange={(v) => setM(m.map((y, k) => (k === i ? { ...y, dni: v } : y)))} opciones={personas} />{m.length > 1 && <Button isIconOnly variant="ghost" aria-label="Quitar" onPress={() => setM(m.filter((_, k) => k !== i))}><Trash2 className="size-5" /></Button>}</div><Elegir label="Función" valor={x.funcion} onChange={(v) => setM(m.map((y, k) => (k === i ? { ...y, funcion: v } : y)))} opciones={I.FUNCIONES.map((y) => ({ id: y, t: y }))} /></div>)}
        <Button variant="secondary" className="shrink-0" onPress={() => setM([...m, { dni: '', funcion: I.FUNCIONES[3] }])}><Plus className="size-4" /> Agregar persona</Button>
      </Hoja>
      <Hoja abierta={act} cerrar={() => setAct(false)} titulo="Anotar una actividad" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => I.anotarActividad(x, f, nombreCorto(yo)), 'Actividad anotada')) setAct(false) }}>Guardar</Button>}>
        <Elegir label="Qué se hizo" valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v as 'docentes' })} opciones={(Object.keys(I.ACTIVIDAD) as (keyof typeof I.ACTIVIDAD)[]).map((k) => ({ id: k, t: I.ACTIVIDAD[k].t, d: I.ACTIVIDAD[k].d }))} />
        <Campo id="ac-t" label="Tema" valor={f.tema} onChange={(tema) => setF({ ...f, tema })} placeholder="Ej.: evaluar de otra manera" />
      </Hoja>
    </>
  )
}

// ---------- Avisos ----------
export function AvisoInclusion() {
  const { d, dni, rol, ir } = useApp()
  const n = I.cuantosPendientes(d, dni, rol)
  const falta = rol === 'direccion' && !d.saei
  return <>{n > 0 && <Fila icono={<HandHeart className="size-5" />} color="bg-peach-100 text-peach-700" titulo={rol === 'docente' ? 'Apoyos por preparar' : 'Informes y planes por firmar'} detalle={`${n} ${n === 1 ? 'pendiente' : 'pendientes'}`} derecha={flecha} onPress={() => ir('inclusion')} />}{falta && <Fila icono={<UserPlus className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Forma el equipo de apoyo ${d.anio}`} derecha={flecha} onPress={() => ir('inclusion', 'equipo')} />}</>
}
