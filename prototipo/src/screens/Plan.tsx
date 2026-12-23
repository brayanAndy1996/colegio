// Planificación 2028: secciones, alumnos, docentes, horario, costos e información a las familias.
import { useMemo, useState, type ReactNode } from 'react'
import { Alert, Button, Chip, ProgressBar, SearchField, Switch, toast } from '@heroui/react'
import { BellRing, CalendarDays, Check, ChevronRight, CircleAlert, CircleCheck, Copy, FileText, Info, Minus, Plus, RotateCcw, Send, UserPlus, Wand2 } from 'lucide-react'
import { useApp } from '../store'
import * as P from '../dominio/plan'
import { diasEntre, fechaMedia, miles, soloDigitos, soles, sumarDias } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE, aulasDe, empleado } from '../dominio/catalogo'
import { FECHAS_2028, buscarAlumnos, matriculaAbierta, nombreCorto, nombreLista, promedio, secciones2028, ultimoPeriodo } from '../dominio/reglas'
import type { Costos, GradoId, Nivel } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, Titulo, Vacio } from '../components/ui'
import { Contador, Dato, Preparar, SelectorDeSede } from './Horarios'

const VOLVER = 'plan'
export function Plan() {
  const { d, param, sede, ir } = useApp()
  const cual = d.config.sedes.some((x) => x.id === sede) ? sede : d.config.sedes[0].id
  if (param.startsWith('horario:')) {
    const k = P.clave2028(param.slice(8))
    if (d.borradores[k]) return <Preparar key={k} clave={k} volver={() => ir('plan', 'horario')} />
  }
  if (param === 'secciones') return <Secciones sede={cual} />
  if (param === 'alumnos') return <Alumnos key={cual} sede={cual} />
  if (param === 'docentes') return <Docentes key={cual} sede={cual} />
  if (param.startsWith('horario')) return <HorarioPlan />
  if (param === 'informacion') return <Informacion />
  return <Resumen />
}
const Marco = ({ titulo, children }: { titulo: string; children: ReactNode }) => { const { ir } = useApp(); return <Pantalla encabezado={<Encabezado titulo={titulo} atras={() => ir(VOLVER)} />}>{children}</Pantalla> }
/** Aviso de que el plan ya se entregó y no se puede tocar sin reabrirlo. */
function Entregado() {
  const { d, hacer } = useApp()
  if (!d.plan.informado) return null
  return <div className="mb-3 rounded-[22px] bg-mint-100 p-4"><p className="text-sm"><b>Información entregada el {fechaMedia(d.plan.informado)}.</b> Para cambiar algo hay que informar otra vez, y los 30 días empiezan de nuevo.</p><Button size="sm" variant="secondary" className="mt-3 bg-white" onPress={() => hacer((x) => P.reabrir(x, 'todo'), 'Plan reabierto', 'La matrícula 2028 queda en espera.')}><RotateCcw className="size-4" /> Reabrir el plan</Button></div>
}

// ---------- Resumen ----------
function Resumen() {
  const { d, ir, esPrivada } = useApp()
  const pasos = P.pasosPlan(d)
  const hechos = pasos.filter((x) => x.listo).length
  const filas = d.config.sedes.flatMap((s) => P.proyeccion(d, s.id))
  const niveles = NIVELES.filter((n) => d.config.niveles[n]).map((n) => { const l = filas.filter((f) => GRADO[f.grado].nivel === n); const t = (k: 'ahora' | 'total' | 'cupos') => l.reduce((x, f) => x + f[k], 0); return { n, ahora: t('ahora'), total: t('total'), cupos: t('cupos') } })
  const abre = matriculaAbierta(d, 2028).desde ?? d.plan.matricula
  const fechas: [string, string, boolean][] = [
    ...(esPrivada ? [['Informar matrícula y pensiones', FECHAS_2028.costos, !!d.plan.costosInformados], ['Entregar la información completa', sumarDias(d.plan.matricula, -30), !!d.plan.informado]] as [string, string, boolean][] : []),
    [esPrivada ? 'Abre la matrícula 2028' : 'Solicitudes de vacante', abre, d.hoy >= abre], ['Inicio de clases (provisional)', FECHAS_2028.inicio, false],
  ]
  return (
    <Pantalla encabezado={<Encabezado titulo="Planificación 2028" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Avance</p><p className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight">{hechos} de {pasos.length} pasos</p>
        <ProgressBar aria-label="Avance del plan" value={hechos} maxValue={pasos.length} color="accent" className="mt-3"><ProgressBar.Track className="bg-white"><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      </div>
      <ol className="mt-3 flex flex-col gap-2">{pasos.map((x, i) => <li key={x.id}><Fila icono={x.listo ? <Check className="size-5" /> : i + 1} color={x.listo ? 'bg-mint-100 text-mint-700' : 'bg-lav-100 text-lav-600'} titulo={x.t} detalle={x.detalle} derecha={<ChevronRight className="size-5 text-muted" aria-hidden="true" />} onPress={() => ir('plan', x.id)} /></li>)}</ol>
      <Titulo>Alumnos que se esperan</Titulo>
      <div className="rounded-[24px] bg-white p-4 shadow-sm">
        <table className="w-full text-sm"><thead><tr className="text-muted"><th className="pb-2 text-left font-semibold">Nivel</th><th className="pb-2 text-right font-semibold">2027</th><th className="pb-2 text-right font-semibold">2028</th><th className="pb-2 text-right font-semibold">Cupos</th></tr></thead>
          <tbody>{[...niveles.map((x) => [NIVEL_NOMBRE[x.n], x.ahora, x.total, x.cupos] as const), ['Total', ...(['ahora', 'total', 'cupos'] as const).map((k) => niveles.reduce((n, x) => n + x[k], 0))] as [string, number, number, number]].map(([t, a, b, c]) => <tr key={t} className={`border-t border-separator ${t === 'Total' ? 'font-bold' : ''}`}><td className="py-2">{t}</td><td className="py-2 text-right tabular text-muted">{miles(a)}</td><td className="py-2 text-right tabular">{miles(b)}</td><td className="py-2 text-right tabular text-muted">{miles(c)}</td></tr>)}</tbody></table>
        <p className="mt-2 text-xs text-muted">Quienes continúan más los ingresantes que esperas en cada grado.</p>
      </div>
      <Titulo>Fechas</Titulo>
      <ol className="flex flex-col gap-2 rounded-[24px] bg-white p-4 text-sm shadow-sm">{fechas.map(([t, f, ok]) => <li key={t} className="flex items-center gap-2.5">{ok ? <CircleCheck className="size-4.5 text-mint-700" aria-label="Hecho" /> : d.hoy > f ? <CircleAlert className="size-4.5 text-coral-700" aria-label="Fuera de plazo" /> : <CalendarDays className="size-4.5 text-lav-600" aria-hidden="true" />}<span className="min-w-0 flex-1">{t}</span><b className={!ok && d.hoy > f ? 'text-coral-700' : ''}>{fechaMedia(f)}{f > '2028' ? ' 2028' : ''}</b></li>)}</ol>
    </Pantalla>
  )
}

// ---------- 1. Secciones ----------
function Secciones({ sede }: { sede: string }) {
  const { d, hacer, ir } = useApp()
  const [sel, setSel] = useState<GradoId | null>(null)
  const filas = P.proyeccion(d, sede)
  const [usa, hay] = [P.aulasUsadas(d, sede), aulasDe(sede)]
  const resp = filas.reduce((r, f) => ({ si: r.si + f.respuestas.si, no: r.no + f.respuestas.no, pendiente: r.pendiente + f.respuestas.pendiente, deuda: r.deuda + f.respuestas.deuda }), { si: 0, no: 0, pendiente: 0, deuda: 0 })
  const problemas = P.problemasSecciones(d)
  const f = filas.find((x) => x.grado === sel)
  const porAjustar = filas.filter((x) => P.sugeridas(x) !== x.n).length
  return (
    <Marco titulo="Secciones 2028">
      <Entregado />
      <SelectorDeSede sede={sede} />
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Dato v={`${usa} de ${hay}`} t="aulas del local en uso" mal={usa > hay} />
        <Dato v={miles(filas.reduce((n, x) => n + x.total, 0))} t={`alumnos esperados para ${miles(filas.reduce((n, x) => n + x.cupos, 0))} cupos`} />
      </div>
      <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <p className="font-bold">Qué respondieron las familias</p>
        <div className="mt-2 grid grid-cols-4 gap-2 text-center">{([['Siguen', resp.si, 'text-mint-700'], ['No siguen', resp.no, 'text-coral-700'], ['Con deuda', resp.deuda, 'text-peach-700'], ['Faltan', resp.pendiente, 'text-muted']] as const).map(([t, v, c]) => <div key={t}><p className={`text-xl font-extrabold tabular ${c}`}>{miles(v)}</p><p className="text-[11px] font-semibold text-muted">{t}</p></div>)}</div>
        {resp.pendiente > 0 && (d.plan.costosInformados || d.config.gestion === 'publica' ? <Button fullWidth variant="secondary" size="sm" className="mt-3" onPress={() => hacer((x) => P.recordarContinuidad(x), 'Recordatorio enviado', (n) => `${miles(n)} familias de todas las sedes.`)}><BellRing className="size-4" /> Recordar a quienes faltan</Button> : <p className="mt-2 text-xs text-muted">Empiezan a responder cuando informas los costos 2028.</p>)}
      </div>
      <div className="mb-3 mt-6 flex items-center justify-between gap-3"><h2 className="text-[17px] font-bold">Grados</h2>{porAjustar > 0 && !d.plan.informado && <Button size="sm" variant="secondary" onPress={() => hacer((x) => P.sugerirSecciones(x, sede), (n) => `${n} ${n === 1 ? 'grado ajustado' : 'grados ajustados'}`, 'Según los alumnos esperados y el aforo.')}><Wand2 className="size-4" /> Ajustar {porAjustar}</Button>}</div>
      <ul className="flex flex-col gap-2">
        {filas.map((x) => (
          <li key={x.grado} className="rounded-[22px] bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setSel(x.grado)} className="min-w-0 flex-1 text-left"><span className="block font-semibold leading-snug">{P.nombreGrado(x.grado)}</span><span className="block text-sm text-muted">{x.siguen} siguen + {x.esperados} nuevos, {x.cupos} cupos</span></button>
              <span className="flex items-center gap-1.5"><Button isIconOnly size="sm" variant="secondary" aria-label={`Quitar una sección de ${P.nombreGrado(x.grado)}`} isDisabled={x.n <= 1 || !!d.plan.informado} onPress={() => hacer((y) => P.medirGrado(y, sede, x.grado, { n: x.n - 1 }))}><Minus className="size-4" /></Button><b className="w-5 text-center tabular" aria-label={`${x.n} secciones`}>{x.n}</b><Button isIconOnly size="sm" variant="secondary" aria-label={`Agregar una sección a ${P.nombreGrado(x.grado)}`} isDisabled={x.n >= 4 || !!d.plan.informado} onPress={() => hacer((y) => P.medirGrado(y, sede, x.grado, { n: x.n + 1 }))}><Plus className="size-4" /></Button></span>
            </div>
            <span className="mt-2 flex h-2 overflow-hidden rounded-full bg-lav-50" role="img" aria-label={`${x.siguen} siguen y ${x.esperados} nuevos para ${x.cupos} cupos`}><span className={x.error ? 'bg-coral-400' : 'bg-accent'} style={{ width: `${Math.min(100, (x.siguen / x.cupos) * 100)}%` }} /><span className="bg-lav-300" style={{ width: `${Math.max(0, Math.min(100 - (x.siguen / x.cupos) * 100, (x.esperados / x.cupos) * 100))}%` }} /></span>
            {(x.error || x.aviso) && <p className={`mt-1.5 text-sm font-semibold ${x.error ? 'text-coral-700' : 'text-peach-700'}`}>{x.error || x.aviso}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Toca un grado para cambiar el aforo o los ingresantes que esperas.</p>
      {!d.plan.informado && (
        <div className="mt-4 rounded-[24px] bg-lav-100 p-4">
          {problemas.map((x) => <p key={x} className="mb-2 flex gap-2 text-sm font-semibold text-coral-700"><CircleAlert className="mt-0.5 size-4" aria-hidden="true" /><span className="min-w-0 flex-1">{x}</span></p>)}
          {d.plan.confirmado ? <p className="flex items-center gap-2 font-semibold text-mint-700"><CircleCheck className="size-5" aria-hidden="true" /> Confirmadas el {fechaMedia(d.plan.confirmado)}</p> : <Button fullWidth size="lg" isDisabled={problemas.length > 0} onPress={() => { if (hacer(P.confirmarSecciones, 'Secciones confirmadas', 'Ya definen las vacantes 2028 de admisión.')) ir('plan') }}>Confirmar secciones de todas las sedes</Button>}
        </div>
      )}
      {f && (
        <Hoja abierta cerrar={() => setSel(null)} titulo={P.nombreGrado(f.grado)} detalle={d.config.sedes.find((x) => x.id === sede)?.nombre} pie={<Button fullWidth size="lg" onPress={() => setSel(null)}>Listo</Button>}>
          <Datos2 filas={[['Este año', `${f.ahora} alumnos`], ['Pasan de grado', `${f.siguen - f.repiten}`], ['Repiten el grado', f.repiten ? String(f.repiten) : ''], ['Confirmaron', String(f.respuestas.si)], ['Avisaron que no siguen', String(f.respuestas.no)], ['Nuevos ya admitidos', String(f.inscritos)]]} />
          <fieldset disabled={!!d.plan.informado} className="flex flex-col gap-4 disabled:opacity-60">
            <Contador t="Alumnos por aula" d={`Referencia pública: ${P.REFERENCIA[GRADO[f.grado].nivel]}`} v={f.aforo} min={10} max={35} onChange={(aforo) => hacer((x) => P.medirGrado(x, sede, f.grado, { aforo }))} />
            <Contador t="Ingresantes que esperas" d="Sin contar a quienes continúan" v={f.esperados} min={f.inscritos} max={140} onChange={(nuevos) => hacer((x) => P.medirGrado(x, sede, f.grado, { nuevos }))} />
          </fieldset>
        </Hoja>
      )}
    </Marco>
  )
}

// ---------- 2. Alumnos ----------
const DEC = { si: { t: 'Confirmó', c: 'success' }, pendiente: { t: 'Por confirmar', c: 'default' }, deuda: { t: 'Con deuda', c: 'warning' }, no: { t: 'No sigue', c: 'danger' }, inscrito: { t: 'Nuevo', c: 'accent' } } as const
function Alumnos({ sede }: { sede: string }) {
  const { d, hacer } = useApp()
  const secs = secciones2028(d).filter((s) => s.sede === sede)
  const [id, setId] = useState((secs.find((s) => s.id === 'central-P5-A') ?? secs.find((s) => P.nomina2028(d).get(s.id)!.length > 0) ?? secs[0]).id)
  const [q, setQ] = useState('')
  const [mueve, setMueve] = useState<P.EnNomina | null>(null)
  const s = secs.find((x) => x.id === id) ?? secs[0]
  const nom = P.nomina2028(d)
  const l = nom.get(s.id)!
  const hermanas = secs.filter((x) => x.grado === s.grado)
  const per = ultimoPeriodo(d)
  const r = P.resumenNomina(d, l)
  const texto = (x: typeof s) => (GRADO[x.grado].nivel === 'inicial' ? x.nombre : `${x.nombre} · ${NIVEL_NOMBRE[GRADO[x.grado].nivel]}`)
  const vista = q ? new Set(buscarAlumnos(l.map((e) => e.a), q).map((a) => a.id)) : null
  const copiar = async () => {
    try { await navigator.clipboard.writeText(['N.°\tDNI\tEstudiante\tViene de\tEstado', ...l.map((e, i) => [i + 1, e.a.id, nombreLista(e.a), e.repite ? `${e.de} (repite)` : e.de, DEC[e.dec].t].join('\t'))].join('\n')); toast.success('Nómina copiada', { description: 'Pégala en Excel.' }) } catch { toast.warning('El navegador no permitió copiar') }
  }
  return (
    <Marco titulo="Alumnos por sección">
      <SelectorDeSede sede={sede} />
      <div className="mt-3"><Pastillas etiqueta="Cómo se reparten" valor={d.plan.modo} onChange={(m) => hacer((x) => P.repartirAlumnos(x, m), m === 'mantener' ? 'Los grupos siguen juntos' : 'Grupos mezclados', m === 'mantener' ? undefined : 'Repartidos por sexo y promedio en todas las sedes.')} opciones={[{ id: 'mantener', t: 'Mantener los grupos' }, { id: 'equilibrar', t: 'Mezclar y equilibrar' }]} /></div>
      <div className="mt-3"><Elegir label="Sección 2028" valor={s.id} onChange={setId} opciones={secs.map((x) => ({ id: x.id, t: texto(x), d: `${nom.get(x.id)!.length} de ${x.aforo}` }))} /></div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {([[`${r.total}/${s.aforo}`, 'alumnos', r.total > s.aforo], [`${r.mujeres} y ${r.total - r.mujeres}`, 'mujeres y varones', false], [r.promedio?.toFixed(1) ?? '—', 'promedio', false]] as const).map(([v, t, mal]) => <div key={t} className="rounded-[18px] bg-white px-1 py-3 shadow-sm"><p className={`text-lg font-extrabold tabular ${mal ? 'text-coral-700' : ''}`}>{v}</p><p className="text-[11px] font-semibold text-muted">{t}</p></div>)}
      </div>
      {l.length > 0 && <SearchField fullWidth aria-label="Buscar en la sección" value={q} onChange={setQ} className="mt-3"><SearchField.Group className="h-11 bg-white"><SearchField.SearchIcon /><SearchField.Input placeholder="Buscar en la sección" className="text-base" /><SearchField.ClearButton /></SearchField.Group></SearchField>}
      <ol className="mt-3 flex flex-col gap-1.5">
        {!l.length && <Vacio>Aún no hay alumnos: los ingresantes aparecen cuando se matriculan.</Vacio>}
        {l.filter((e) => !vista || vista.has(e.a.id)).map((e) => (
          <li key={e.a.id}><button type="button" disabled={hermanas.length < 2} onClick={() => setMueve(e)} className="flex w-full items-center gap-3 rounded-[18px] bg-white px-3.5 py-2.5 text-left shadow-sm">
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{nombreLista(e.a)}</span><span className="block text-xs text-muted">{e.nuevo ? 'Ingresante' : `De ${e.de}`}{e.repite ? ', repite el grado' : ''}{e.a.nee ? ', requiere apoyos' : ''}</span></span>
            <Chip size="sm" variant="soft" color={DEC[e.dec].c}>{DEC[e.dec].t}</Chip>
          </button></li>
        ))}
      </ol>
      {l.length > 0 && <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={copiar}><Copy className="size-4" /> Copiar nómina para Excel</Button>}
      <Hoja abierta={!!mueve} cerrar={() => setMueve(null)} titulo="Cambiar de sección" detalle={mueve ? `${nombreCorto(mueve.a)} · promedio ${promedio(d, mueve.a, per)?.toFixed(1) ?? 'en letras'}` : ''}>
        <div className="flex flex-col gap-2 pb-4">{hermanas.filter((x) => x.id !== s.id).map((x) => <Fila key={x.id} titulo={`Pasa a ${x.nombre}`} detalle={`${nom.get(x.id)!.length} de ${x.aforo} alumnos`} derecha={<ChevronRight className="size-5 text-muted" aria-hidden="true" />} onPress={() => { if (mueve && hacer((y) => P.moverAlumno(y, mueve.a.id, x.id), `${mueve.a.nombres} pasa a ${x.nombre}`)) setMueve(null) }} />)}</div>
      </Hoja>
    </Marco>
  )
}

// ---------- 3. Docentes ----------
function Docentes({ sede }: { sede: string }) {
  const { d, hacer } = useApp()
  const c = P.cuadro2028(d, sede)
  const [area, setArea] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)
  const V = { dni: '', nombres: '', apellidos: '', celular: '', correo: '' }
  const [f, setF] = useState(V)
  const [ok, setOk] = useState(false)
  const contratados = new Set(d.plan.contratados.map((x) => x.dni))
  const bajas = d.plan.bajas.map((x) => empleado(x)!).filter((x) => P.equipoPara(d, sede).some((y) => y.dni === x.dni))
  const l = [...c.equipo.filter((x) => !contratados.has(x.dni)), ...bajas].sort((x, y) => Number(d.plan.bajas.includes(y.dni)) - Number(d.plan.bajas.includes(x.dni)) || Number(y.dni.startsWith('992')) - Number(x.dni.startsWith('992')) || (c.carga[y.dni] ?? 0) - (c.carga[x.dni] ?? 0))
  const tutorDe = (dni: string) => secciones2028(d).filter((s) => c.tutor[s.id] === dni).map((s) => s.nombre)
  const abrir = (a: string) => { setArea(a); setF(V); setOk(false) }
  return (
    <Marco titulo="Docentes 2028">
      <Entregado />
      <SelectorDeSede sede={sede} />
      <div className="mt-3 grid grid-cols-2 gap-2.5"><Dato v={String(c.equipo.length)} t="docentes siguen o se contrataron" /><Dato v={String(c.plazas.length)} t={c.plazas.length === 1 ? 'plaza por cubrir' : 'plazas por cubrir'} mal={c.plazas.length > 0} /></div>
      {c.plazas.length > 0 && <><Titulo>Por contratar</Titulo><div className="flex flex-col gap-2">{c.plazas.map((x) => <Fila key={x.dni} icono={<span className="tabular">{x.horas}h</span>} color="bg-peach-100 text-peach-700" titulo={x.areas[0] === 'Aula' ? 'Docente de aula, primaria' : x.areas[0]} detalle={x.donde.join(', ')} derecha={<Button size="sm" isDisabled={!!d.plan.informado} onPress={() => abrir(x.areas[0])}>Contratar</Button>} />)}</div></>}
      {d.plan.contratados.some((x) => x.sede === sede) && <><Titulo>Contratados</Titulo><div className="flex flex-col gap-2">{d.plan.contratados.filter((x) => x.sede === sede).map((x) => <Fila key={x.dni} icono={<UserPlus className="size-5" />} color="bg-mint-100 text-mint-700" titulo={`${x.nombres} ${x.apellidos}`} detalle={`${x.area} · ${c.carga[x.dni] ?? 0} h`} derecha={!d.plan.informado && <Button size="sm" variant="ghost" onPress={() => hacer((y) => P.quitarContratado(y, x.dni), 'Contratación retirada')}>Quitar</Button>} />)}</div></>}
      <Titulo>Quiénes siguen</Titulo>
      <p className="mb-3 text-sm text-muted">Quien sigue conserva sus secciones. Si alguien no continúa, sus horas pasan a sus colegas o quedan como plaza.</p>
      <div className="flex flex-col gap-2">
        {l.slice(0, todos ? 99 : 12).map((x) => {
          const sigue = !d.plan.bajas.includes(x.dni)
          return (
            <div key={x.dni} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold tabular ${sigue ? 'bg-lav-100 text-lav-600' : 'bg-coral-100 text-coral-700'}`}>{sigue && c.carga[x.dni] ? `${c.carga[x.dni]}h` : '–'}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{nombreCorto(x)}</span><span className="block text-sm text-muted">{!sigue ? 'No sigue en 2028' : `${x.area ?? (tutorDe(x.dni).length ? 'Docente de aula' : 'Sin aula asignada')}${tutorDe(x.dni).length ? ` · ${x.area ? 'tutoría de ' : ''}${tutorDe(x.dni).join(', ')}` : ''}`}</span></span>
              <Switch aria-label={`${nombreCorto(x)} sigue en 2028`} isSelected={sigue} isDisabled={!!d.plan.informado} onChange={(v) => hacer((y) => P.continuaDocente(y, x.dni, v))}><Switch.Content><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content></Switch>
            </div>
          )
        })}
        {!todos && l.length > 12 && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setTodos(true)}>Ver los {l.length} docentes</Button>}
      </div>
      {!d.plan.informado && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => abrir(c.plazas[0]?.areas[0] ?? 'Matemática')}><UserPlus className="size-4" /> Agregar un docente</Button>}
      <Hoja abierta={!!area} cerrar={() => setArea(null)} titulo="Contratar docente" detalle={d.config.sedes.find((x) => x.id === sede)?.nombre} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.contratar(x, { ...f, area: area!, sede }, ok), 'Docente contratado', 'Ya tiene horas asignadas en el plan.')) setArea(null) }}>Contratar</Button>}>
        <Elegir label="Plaza" valor={area ?? ''} onChange={setArea} opciones={P.PLAZAS.map((x) => ({ id: x, t: x === 'Aula' ? 'Docente de aula, 1.° a 3.° de primaria' : x }))} />
        <Campo id="ct-n" label="Nombres" valor={f.nombres} onChange={(v) => setF({ ...f, nombres: v })} />
        <Campo id="ct-a" label="Apellidos" valor={f.apellidos} onChange={(v) => setF({ ...f, apellidos: v })} />
        <Campo id="ct-d" label="DNI" modo="numeric" valor={f.dni} onChange={(v) => setF({ ...f, dni: soloDigitos(v, 8) })} ayuda="En la prueba, usa uno inventado que empiece con 97" />
        <Campo id="ct-c" label="Celular" modo="tel" valor={f.celular} onChange={(v) => setF({ ...f, celular: soloDigitos(v, 9) })} />
        <Campo id="ct-m" label="Correo" modo="email" valor={f.correo} onChange={(v) => setF({ ...f, correo: v.trim() })} />
        <Interruptor titulo="Título y antecedentes revisados" descripcion="Quien trabaja con menores no puede tener condenas por los delitos de la Ley 29988" isSelected={ok} onChange={setOk} />
      </Hoja>
    </Marco>
  )
}

// ---------- 4. Horario ----------
function HorarioPlan() {
  const { d, hacer, ir } = useApp()
  const E = { falta: { t: 'Por armar', c: 'default' }, listo: { t: 'Listo', c: 'success' }, desactualizado: { t: 'Hay que rehacerlo', c: 'warning' } } as const
  return (
    <Marco titulo="Horario 2028">
      <Entregado />
      <p className="text-[15px] text-muted">Se arma con las secciones y los docentes del plan. Si después cambian, aquí te avisamos.</p>
      <div className="mt-4 flex flex-col gap-3">
        {d.config.sedes.map((s) => {
          const e = P.estadoHorario2028(d, s.id)
          const plazas = P.cuadro2028(d, s.id).plazas.length
          return (
            <div key={s.id} className="rounded-[24px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div><p className="font-bold">{s.nombre}</p><p className="text-sm text-muted">{secciones2028(d).filter((x) => x.sede === s.id).length} secciones{plazas ? ` · ${plazas} ${plazas === 1 ? 'plaza' : 'plazas'} por cubrir` : ''}</p></div><Chip size="sm" variant="soft" color={E[e].c}>{E[e].t}</Chip></div>
              {!d.plan.informado && <Button fullWidth variant={e === 'listo' ? 'secondary' : 'primary'} className="mt-3" isDisabled={!d.plan.confirmado} onPress={() => { if (d.borradores[P.clave2028(s.id)] || hacer((x) => P.prepararHorario2028(x, s.id))) ir('plan', `horario:${s.id}`) }}>{d.borradores[P.clave2028(s.id)] ? 'Seguir con el borrador' : e === 'listo' ? 'Revisar' : e === 'falta' ? 'Armar horario' : 'Rehacer'}</Button>}
            </div>
          )
        })}
      </div>
      {!d.plan.confirmado && <p className="mt-3 text-sm font-semibold text-peach-700">Primero confirma las secciones.</p>}
      <p className="mt-3 text-xs text-muted">Se puede armar con plazas por cubrir: cuando contrates a alguien, toma ese lugar.</p>
    </Marco>
  )
}

// ---------- 5. Costos e información ----------
function Informacion() {
  const { d, hacer, esPrivada } = useApp()
  const niveles = NIVELES.filter((n) => d.config.niveles[n])
  const p = d.plan
  const txt = (c: Record<Nivel, number>) => ({ inicial: String(c.inicial), primaria: String(c.primaria), secundaria: String(c.secundaria) })
  const [pen, setPen] = useState(txt(p.costos.pension))
  const [mat, setMat] = useState(txt(p.costos.matricula))
  const [ing, setIng] = useState(String(p.costos.ingreso))
  const [doc, setDoc] = useState<Doc | null>(null)
  const [seguro, setSeguro] = useState(false)
  const n = (v: string) => v.replace(/\D/g, '').slice(0, 5)
  const costos: Costos = { pension: { inicial: +pen.inicial, primaria: +pen.primaria, secundaria: +pen.secundaria }, matricula: { inicial: +mat.inicial, primaria: +mat.primaria, secundaria: +mat.secundaria }, ingreso: +ing }
  const error = P.revisarCostos(costos, niveles)
  const tarde = d.hoy > FECHAS_2028.costos
  const req = P.requisitos(d)
  const falta = req.filter((x) => !x.listo).length
  const alza = (x: Nivel) => Math.round((costos.pension[x] / d.config.pension[x] - 1) * 1000) / 10
  const caja = 'mt-3 flex flex-col gap-4 rounded-[24px] bg-white p-4 shadow-sm'
  const hist = useMemo(() => P.historico(d, niveles[0]), [d, niveles])
  return (
    <Marco titulo={esPrivada ? 'Costos e información' : 'Información 2028'}>
      <Entregado />
      {esPrivada && (
        <>
          <div className={caja.replace('mt-3', 'mt-0')}>
            <div className="flex items-start justify-between gap-3"><p className="font-bold">Costos 2028</p>{p.costosInformados ? <Chip size="sm" variant="soft" color="success">Informados el {fechaMedia(p.costosInformados)}</Chip> : <Chip size="sm" variant="soft" color={tarde ? 'danger' : 'warning'}>{tarde ? 'Fuera de plazo' : `Hasta el ${fechaMedia(FECHAS_2028.costos)}`}</Chip>}</div>
            {p.costosInformados ? (
              <Datos2 filas={[...niveles.map((x) => [NIVEL_NOMBRE[x], `Pensión ${soles(p.costos.pension[x])} · matrícula ${soles(p.costos.matricula[x])}`] as [string, string]), ['Cuota de ingreso', soles(p.costos.ingreso)]]} />
            ) : (
              <>
                {niveles.map((x) => (
                  <div key={x}><p className="mb-1.5 text-sm font-semibold">{NIVEL_NOMBRE[x]} <span className="font-normal text-muted">· hoy {soles(d.config.pension[x])}{alza(x) ? `, ${alza(x) > 0 ? 'sube' : 'baja'} ${Math.abs(alza(x))}%` : ''}</span></p>
                    <div className="grid grid-cols-2 gap-3"><Campo id={`c-p-${x}`} label="Pensión" modo="numeric" valor={pen[x]} onChange={(v) => setPen({ ...pen, [x]: n(v) })} /><Campo id={`c-m-${x}`} label="Matrícula" modo="numeric" valor={mat[x]} onChange={(v) => setMat({ ...mat, [x]: n(v) })} error={costos.matricula[x] > costos.pension[x] ? 'Máximo, una pensión' : ''} /></div></div>
                ))}
                <Campo id="c-i" label="Cuota de ingreso" modo="numeric" valor={ing} onChange={(v) => setIng(n(v))} ayuda="Se cobra una sola vez, solo a ingresantes" />
                <Button fullWidth size="lg" isDisabled={!!error} onPress={() => setSeguro(true)}><Send className="size-5" /> Informar costos a las familias</Button>
              </>
            )}
            {p.costosInformados && !p.informado && <button type="button" onClick={() => hacer((x) => P.reabrir(x, 'costos'), 'Costos reabiertos', 'Vuelve a informarlos cuando estén listos.')} className="h-9 text-sm font-semibold text-lav-600">Corregir los costos</button>}
          </div>
          <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
            <p className="font-bold">Últimos cinco años</p><p className="text-sm text-muted">Pensión mensual por nivel. Montos ficticios.</p>
            <table className="mt-2 w-full text-sm"><thead><tr className="text-muted"><th className="pb-1.5 text-left font-semibold">Año</th>{niveles.map((x) => <th key={x} className="pb-1.5 text-right font-semibold">{NIVEL_NOMBRE[x]}</th>)}</tr></thead><tbody>{hist.map((h, i) => <tr key={h.anio} className="border-t border-separator"><td className="py-1.5">{h.anio}</td>{niveles.map((x) => <td key={x} className="py-1.5 text-right tabular">{P.historico(d, x)[i].pension}</td>)}</tr>)}</tbody></table>
          </div>
        </>
      )}
      <div className={caja}>
        <p className="font-bold">Datos que se informan</p>
        <fieldset disabled={!!p.informado} className="flex flex-col gap-4 disabled:opacity-60">
          <Archivo nombre="Reglamento interno 2028" ayuda="PDF. Solo se guarda el nombre" valor={p.reglamento} onChange={(v) => hacer((x) => P.editarPlan(x, { reglamento: v }))} />
          {esPrivada && <Campo id="i-f" label="La matrícula 2028 abre el" tipo="date" min={d.hoy} max="2028-03-10" valor={p.matricula} onChange={(v) => v && hacer((x) => P.editarPlan(x, { matricula: v }))} error={!p.informado && diasEntre(d.hoy, p.matricula) < 30 ? `Si informas hoy, desde el ${fechaMedia(P.matriculaMinima(d))}` : ''} ayuda={`La información se entrega hasta el ${fechaMedia(sumarDias(p.matricula, -30))}`} />}
          <Campo id="i-s" label="Servicios de apoyo" valor={p.servicios} onChange={(v) => hacer((x) => P.editarPlan(x, { servicios: v }))} />
          <Campo id="i-r" label="Resolución de autorización" valor={p.resolucion} onChange={(v) => hacer((x) => P.editarPlan(x, { resolucion: v }))} />
          {esPrivada && <Campo id="i-p" label="Promotor" valor={p.promotor} onChange={(v) => hacer((x) => P.editarPlan(x, { promotor: v }))} />}
          {esPrivada && <Interruptor titulo="Retiene certificados por deuda" descripcion="Solo de los periodos no pagados. Hay que avisarlo antes" isSelected={p.retiene} onChange={(v) => hacer((x) => P.editarPlan(x, { retiene: v }))} />}
          {esPrivada && <Interruptor titulo="Cobra interés legal por atraso" descripcion="Si no se informa, no se puede cobrar" isSelected={p.interes} onChange={(v) => hacer((x) => P.editarPlan(x, { interes: v }))} />}
        </fieldset>
      </div>
      <Titulo>{esPrivada ? 'Lo que pide la Ley 32562' : 'Lista de control'}</Titulo>
      <ul className="flex flex-col gap-2 rounded-[24px] bg-white p-4 text-sm shadow-sm">{req.map((x) => <li key={x.letra} className="flex gap-2.5">{x.listo ? <CircleCheck className="mt-0.5 size-4.5 text-mint-700" aria-label="Listo" /> : <CircleAlert className="mt-0.5 size-4.5 text-peach-700" aria-label="Falta" />}<span className="min-w-0 flex-1">{x.t}{!x.listo && <span className="block font-semibold text-peach-700">{x.falta}</span>}</span></li>)}</ul>
      <div className="mt-4 flex flex-col gap-2">
        <Button fullWidth variant="secondary" size="lg" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'informacion-2028' })}><FileText className="size-5" /> Ver el documento</Button>
        {!p.informado && <Button fullWidth size="lg" isDisabled={falta > 0} onPress={() => hacer(P.informarTodo, 'Información entregada', 'Las familias ya ven su sección, docentes y horario 2028.')}><Send className="size-5" /> {falta ? `Falta completar ${falta}` : 'Entregar a las familias'}</Button>}
      </div>
      {!esPrivada && <Alert status="accent" className="mt-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Las fechas públicas de 2028 aún no se publican. Se usa como referencia el calendario 2027 de Lima.</Alert.Description></Alert.Content></Alert>}
      <Hoja abierta={seguro} cerrar={() => setSeguro(false)} titulo="Informar costos 2028" detalle="Todas las familias reciben un correo y un aviso" pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => setSeguro(false)}>Revisar</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => P.informarCostos(x, costos), 'Costos informados', 'Las familias ya pueden confirmar si continúan.')) setSeguro(false) }}>Informar</Button></>}>
        <Datos2 filas={[...niveles.map((x) => [NIVEL_NOMBRE[x], `Pensión ${soles(costos.pension[x])} · matrícula ${soles(costos.matricula[x])}`] as [string, string]), ['Cuota de ingreso', soles(costos.ingreso)]]} />
        {tarde && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">El plazo venció el {fechaMedia(FECHAS_2028.costos)}: la ley pide informar 30 días antes de terminar el año. Infórmalo cuanto antes.</p>}
        <p className="text-sm text-muted">Después no se pueden cambiar sin volver a informar.</p>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Marco>
  )
}
