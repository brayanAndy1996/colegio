// Horarios: el de cada familia, alumno y docente, y el generador que usa dirección.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Chip, Label, ProgressBar, Radio, RadioGroup, Tabs, toast } from '@heroui/react'
import { CalendarClock, Check, ChevronRight, CircleAlert, CircleCheck, Lock, LockOpen, Minus, Plus, Printer, RefreshCw, Send, Trash2, Wand2 } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { FERIADOS, diaSemana, esLectivo, fechaMedia, partes, sumarDias } from '../dominio/base'
import { GRADO, LIBRE_BASE, NIVEL_NOMBRE, areasAfines, empleado, horasDe } from '../dominio/catalogo'
import { DIAS_CLASE, HORAS_DIA, bloquesDe, cambiosPosibles, cargas, conHorario, crearTrabajo, lugar, revisarCuadro, textoLugar, trabajoMover, validar, type Bloque, type Cambio, type Celdas } from '../dominio/horario'
import {
  FECHAS_2028, clasesDe, clasesDocente, docenteId, horarioDe, lista, nombreCorto, problemaDe, proximoHorario, seccionPor, versionHorario, type Clase,
} from '../dominio/reglas'
import { clases2028, equipoPara, es2028, estadoHorario2028, guardarHorario2028, problemaPara, seccion2028De, sedeDe, semanaDocente2028 } from '../dominio/plan'
import type { BorradorHorario, Seccion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Leyenda, Semana } from '../components/Semana'
import { Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, TONO, Titulo, Vacio } from '../components/ui'

const nombreDni = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '—' }
const CINCO = [0, 1, 2, 3, 4]
const lunesDe = (hoy: string) => { const n = diaSemana(hoy); return sumarDias(hoy, n === 0 ? 1 : n === 6 ? 2 : 1 - n) }
const seccionTexto = (s: Seccion) => `${s.nombre} · ${NIVEL_NOMBRE[GRADO[s.grado].nivel]}`

// ---------- Familia, alumno y docente ----------
export function Horario() {
  const { d, rol, dni, alumno, multiSede } = useApp()
  const docente = rol === 'docente'
  const s = docente ? undefined : seccionPor(d, alumno!.seccion)!
  const cambio = d.config.sedes.map((x) => proximoHorario(d, x.id)).find((v) => v && (docente ? CINCO.some((n) => clasesDocente(d, dni, sumarDias(v.desde, n)).length) : v.sede === s!.sede)) ?? null
  const [cual, setCual] = useState<'actual' | 'nuevo' | '2028'>('actual')
  // El horario 2028 se ve cuando el colegio entrega la información del año
  const s28 = docente ? undefined : seccion2028De(d, alumno!.id)
  const hay28 = !!d.plan.informado && (docente ? d.config.sedes.some((x) => estadoHorario2028(d, x.id) === 'listo') && semanaDocente2028(d, dni).flat().length > 0 : !!s28)
  const [vista, setVista] = useState<'dia' | 'semana'>('dia')
  const hoy = diaSemana(d.hoy)
  const [dia, setDia] = useState(hoy >= 1 && hoy <= 5 ? hoy - 1 : 0)
  const [doc, setDoc] = useState<Doc | null>(null)
  const lunes = cual === 'nuevo' && cambio ? cambio.desde : lunesDe(d.hoy)
  const fechas = CINCO.map((i) => sumarDias(lunes, i))
  const de = (f: string) => (docente ? clasesDocente(d, dni, f) : horarioDe(d, s!, f))
  const futuro = cual === '2028' && hay28
  const semana = futuro ? (docente ? semanaDocente2028(d, dni) : CINCO.map((n) => clases2028(d, s28!, n))) : fechas.map(de)
  const clases = semana[dia]
  const horas = semana.flat().reduce((n, c) => n + c.largo, 0)
  return (
    <Pantalla encabezado={<Encabezado titulo={docente ? 'Mi horario' : 'Horario'} />}>
      <SelectorHijo />
      {hay28 && <div className="mt-3"><Pastillas etiqueta="Año" valor={futuro ? '2028' : 'actual'} onChange={(x) => setCual(x as typeof cual)} opciones={[{ id: 'actual', t: '2027' }, { id: '2028', t: '2028' }]} /></div>}
      {futuro && <p className="mt-3 text-sm text-muted">{docente ? 'Tus clases del próximo año.' : `${alumno!.nombres} estará en ${s28!.nombre}.`} El inicio, el {fechaMedia(FECHAS_2028.inicio)}, es provisional.</p>}
      {cambio && !futuro && (
        <div className="mt-3 rounded-[24px] bg-peach-100 p-4">
          <p className="font-bold">El horario cambia el {fechaMedia(cambio.desde)}</p><p className="text-sm text-peach-700">Hasta ese día sigue el actual.</p>
          <Button size="sm" variant="secondary" className="mt-3 bg-white" onPress={() => setCual(cual === 'actual' ? 'nuevo' : 'actual')}>{cual === 'actual' ? 'Ver el nuevo' : 'Ver el actual'}</Button>
        </div>
      )}
      <div className="mt-3"><Pastillas etiqueta="Vista" valor={vista} onChange={setVista} opciones={[{ id: 'dia', t: 'Por día' }, { id: 'semana', t: 'Semana completa' }]} /></div>
      {vista === 'semana' ? (
        <div className="mt-3 rounded-[24px] bg-white p-3 shadow-sm">
          {docente && <p className="mb-2 px-1 text-sm text-muted">{horas} horas de clase por semana</p>}
          <Semana dias={semana} de={docente ? 'docente' : 'seccion'} />
          <Leyenda dias={semana} />
          <Button fullWidth variant="secondary" className="mt-4" onPress={() => setDoc({ tipo: 'horario', titulo: docente ? nombreDni(dni) : seccionTexto(futuro ? s28! : s!), detalle: `${futuro ? 'Año 2028' : `Desde el ${fechaMedia(lunes)}`}${multiSede && s ? ` · ${d.config.sedes.find((x) => x.id === s.sede)?.nombre}` : ''}`, dias: semana, de: docente ? 'docente' : 'seccion' })}><Printer className="size-4" /> Copiar o imprimir</Button>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">
            {fechas.map((f, i) => <button key={f} type="button" role="radio" aria-checked={dia === i} onClick={() => setDia(i)} className={`flex flex-col items-center gap-1 rounded-[20px] py-3 ${dia === i ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}><span className={`text-xs font-semibold ${dia === i ? 'text-white/80' : 'text-muted'}`}>{DIAS_CLASE[i].slice(0, 3)}</span>{!futuro && <span className="text-lg font-extrabold tabular">{partes(f).d}</span>}</button>)}
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            {!futuro && !esLectivo(fechas[dia]) ? <Vacio dibujo>{FERIADOS[fechas[dia]] ? `Feriado: ${FERIADOS[fechas[dia]]}.` : 'Ese día no hay clases.'}</Vacio> : !clases.length && <Vacio>No tienes clases este día.</Vacio>}
            {(futuro || esLectivo(fechas[dia])) && clases.map((b) => (
              <div key={b.inicio + b.seccion} className="flex gap-3">
                <div className="w-12 shrink-0 pt-3 text-right text-sm font-semibold tabular text-muted">{b.inicio}</div>
                {b.color === 'gris' ? <div className="flex flex-1 items-center rounded-[18px] border-2 border-dashed border-border px-4 py-2.5 text-sm font-semibold text-muted">{b.area}</div> : (
                  <div className={`flex-1 rounded-[20px] ${TONO[b.color].suave} p-4`}><p className={`font-bold ${TONO[b.color].texto}`}>{b.area}{docente && ` · ${seccionPor(d, b.seccion)?.nombre}`}</p><p className="mt-0.5 text-sm text-foreground/75">{b.inicio} – {b.fin} · {b.aula}</p><p className="text-sm text-foreground/75">{b.visita ? `Visita de estudio: ${b.visita}` : !docente ? b.docente : futuro ? '' : `${lista(d, b.seccion).length} alumnos`}</p>{b.titular && !b.visita && <p className="mt-1 text-sm font-semibold">{docente ? `Reemplazas a ${b.titular}` : `Ese día no está ${b.titular}`}{docente && b.actividad ? `: ${b.actividad}` : ''}</p>}</div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

// ---------- Dirección ----------
export function Horarios() {
  const { d, param, sede, secciones, ir } = useApp()
  const cual = d.config.sedes.some((x) => x.id === sede) ? sede : d.config.sedes[0].id
  const hay = conHorario(secciones.filter((s) => s.sede === cual)).length > 0
  return param === 'preparar' && d.borradores[cual] && hay ? <Preparar key={cual} clave={cual} volver={() => ir('horarios')} /> : <Vigente key={cual} sede={cual} />
}

/** Elige una sección o un docente y arma su semana. */
function useQuien(celdas: Celdas, docente: (s: Seccion, area: string) => string, secs: Seccion[]) {
  const [por, setPor] = useState<'seccion' | 'docente'>('seccion')
  const [sid, setSid] = useState(secs.find((s) => s.id === 'central-P4-A')?.id ?? secs[0]?.id ?? '')
  const docentes = useMemo(() => [...new Set(secs.flatMap((s) => (GRADO[s.grado].nivel === 'inicial' ? [s.tutor] : Object.keys(horasDe(s.grado)).map((a) => docente(s, a)))))].sort((x, y) => nombreDni(x).localeCompare(nombreDni(y), 'es')), [secs, docente])
  const [did, setDid] = useState('99200001')
  const s = secs.find((x) => x.id === sid) ?? secs[0]
  const doc = docentes.includes(did) ? did : docentes[0]
  const dias = useMemo(() => (por === 'seccion' ? CINCO.map((n) => clasesDe(s, celdas, docente, n)) : CINCO.map((n) => secs.flatMap((x) => clasesDe(x, celdas, docente, n).filter((c) => c.dni === doc && c.color !== 'gris')).sort((x, y) => x.hora - y.hora))), [por, s, doc, celdas, docente, secs])
  const control = (
    <>
      <Pastillas etiqueta="Ver por" valor={por} onChange={setPor} opciones={[{ id: 'seccion', t: 'Por sección' }, { id: 'docente', t: 'Por docente' }]} />
      <div className="mt-3">{por === 'seccion' ? <Elegir label="Sección" valor={s.id} onChange={setSid} opciones={secs.map((x) => ({ id: x.id, t: seccionTexto(x) }))} /> : <Elegir label="Docente" valor={doc} onChange={setDid} opciones={docentes.map((x) => ({ id: x, t: nombreDni(x), d: empleado(x)?.cargo }))} />}</div>
    </>
  )
  return { por, s, doc, dias, control, titulo: por === 'seccion' ? seccionTexto(s) : nombreDni(doc) }
}

export function SelectorDeSede({ sede }: { sede: string }) {
  const { d, ver, multiSede } = useApp()
  return multiSede ? <Elegir label="Sede" valor={sede} onChange={(v) => ver({ sede: v })} opciones={d.config.sedes.map((x) => ({ id: x.id, t: x.nombre }))} /> : null
}
export const Dato = ({ v, t, antes, mal }: { v: string; t: string; antes?: string; mal?: boolean }) => <div className="rounded-[20px] bg-white p-3.5 shadow-sm"><p className={`text-xl font-extrabold tabular ${mal ? 'text-coral-700' : ''}`}>{v}</p><p className="text-xs font-semibold leading-snug text-muted">{t}</p>{antes && <p className="mt-0.5 text-xs text-muted">Ahora: {antes}</p>}</div>

function Vigente({ sede }: { sede: string }) {
  const { d, hacer, ir, secciones } = useApp()
  const secs = useMemo(() => secciones.filter((s) => s.sede === sede), [secciones, sede])
  const v = versionHorario(d, sede)
  const prox = proximoHorario(d, sede)
  const [nuevo, setNuevo] = useState(false)
  const fecha = nuevo && prox ? prox.desde : d.hoy
  const version = versionHorario(d, sede, fecha)
  const p = useMemo(() => ({ ...problemaDe({ ...d, horarios: version ? [version] : [] }, sede), docente: (s: Seccion, area: string) => docenteId(d, s, area, fecha) }), [d, sede, version, fecha])
  const r = useMemo(() => validar(p, p.actual!), [p])
  const q = useQuien(p.actual!, p.docente, secs)
  const [doc, setDoc] = useState<Doc | null>(null)
  const hay = conHorario(secs).length > 0
  const preparar = () => { if (d.borradores[sede] || hacer((x) => A.prepararHorario(x, sede))) ir('horarios', 'preparar') }
  return (
    <Pantalla encabezado={<Encabezado titulo="Horarios" />}>
      <SelectorDeSede sede={sede} />
      <div className="mt-3 flex items-start gap-3 rounded-[28px] bg-lav-100 p-5">
        <div className="flex-1"><p className="text-sm font-semibold text-lav-600">{nuevo && prox ? `Desde el ${fechaMedia(prox.desde)}` : v ? `Vigente desde el ${fechaMedia(v.desde)}` : 'Vigente desde el inicio del año'}</p><p className="mt-1 text-[24px] font-extrabold leading-tight">{r.problemas.length ? `${r.problemas.length} problemas` : 'Sin cruces'}</p><p className="mt-1 text-sm text-muted">{secs.length} secciones · {Object.keys(cargas(p)).length + secs.filter((s) => GRADO[s.grado].nivel === 'inicial').length} docentes</p></div>
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600"><CalendarClock className="size-7" aria-hidden="true" /></span>
      </div>
      {prox && <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-peach-100 p-4"><p className="min-w-0 flex-1 text-sm"><b>Cambio publicado.</b> Rige desde el {fechaMedia(prox.desde)}.</p><Button size="sm" variant="secondary" className="bg-white" onPress={() => setNuevo(!nuevo)}>{nuevo ? 'Ver el actual' : 'Ver el nuevo'}</Button></div>}
      {hay && <Button fullWidth size="lg" className="mt-3" onPress={preparar}><Wand2 className="size-5" /> {d.borradores[sede] ? 'Seguir con el borrador' : 'Preparar un cambio'}</Button>}
      {hay && <div className="mt-3 grid grid-cols-2 gap-2.5"><Dato v={`${r.temprano}%`} t="de Matemática y Comunicación antes de las dos últimas horas" /><Dato v={r.huecos.toFixed(1)} t="horas libres entre clases por docente a la semana" /></div>}
      <Titulo>Ver horario</Titulo>
      {q.control}
      <div className="mt-3 rounded-[24px] bg-white p-3 shadow-sm">
        <Semana dias={q.dias} de={q.por} />
        <Leyenda dias={q.dias} />
        <Button fullWidth variant="secondary" className="mt-4" onPress={() => setDoc({ tipo: 'horario', titulo: q.titulo, detalle: `${d.config.sedes.find((x) => x.id === sede)?.nombre} · 2027`, dias: q.dias, de: q.por })}><Printer className="size-4" /> Copiar o imprimir</Button>
      </div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

// ---------- Generador ----------
type Trabajo = ReturnType<typeof crearTrabajo>
/** Sirve para el horario de este año y para el de 2028, que se guarda dentro del plan. */
export function Preparar({ clave, volver }: { clave: string; volver: () => void }) {
  const { d, dni, hacer } = useApp()
  const b = d.borradores[clave]
  const sede = sedeDe(clave)
  const futuro = es2028(clave)
  const p = useMemo(() => problemaPara(d, clave, b), [d, clave, b])
  const secs = useMemo(() => conHorario(p.secciones), [p])
  const [tab, setTab] = useState<string>(b.celdas ? 'resultado' : 'docentes')
  const [avance, setAvance] = useState<{ progreso: number; intento: number } | null>(null)
  const [publica, setPublica] = useState(false)
  const reloj = useRef(0)
  useEffect(() => () => clearTimeout(reloj.current), [])
  const editar = (x: Partial<BorradorHorario>, ok?: string, det?: string) => hacer((y) => A.editarBorrador(y, clave, x), ok, det)
  const impide = useMemo(() => revisarCuadro(p), [p])
  /** Trabaja por partes para que la pantalla siga respondiendo. */
  const correr = (t: Trabajo, alTerminar: (c: Celdas) => void) => {
    const tic = () => {
      const r = t.avanzar(70000)
      if (r.listo) { setAvance(null); alTerminar(t.resultado()) } else { setAvance(r); reloj.current = window.setTimeout(tic, 0) }
    }
    setAvance({ progreso: 0, intento: 1 })
    reloj.current = window.setTimeout(tic, 30)
  }
  const generar = () => correr(crearTrabajo(p), (celdas) => {
    const n = validar(p, celdas).problemas.length
    editar({ celdas }, n ? undefined : 'Horario generado', 'Sin cruces de docentes ni de losa.')
    setTab('resultado')
  })
  return (
    <Pantalla encabezado={<Encabezado titulo={futuro ? 'Horario 2028' : 'Preparar horario'} atras={volver} />}>
      <p className="text-sm text-muted">{d.config.sedes.find((x) => x.id === sede)?.nombre} · {futuro ? 'las familias lo verán con la información del año.' : 'nadie lo ve hasta que lo publiques.'}</p>
      <Tabs selectedKey={tab} onSelectionChange={(k) => setTab(String(k))} className="mt-3">
        <Tabs.ListContainer><Tabs.List aria-label="Pasos" className="w-full">{[['docentes', 'Docentes'], ['reglas', 'Reglas'], ['resultado', 'Resultado']].map(([k, t]) => <Tabs.Tab key={k} id={k} className="flex-1 px-2">{t}<Tabs.Indicator /></Tabs.Tab>)}</Tabs.List></Tabs.ListContainer>
      </Tabs>
      {tab === 'docentes' && <PasoDocentes clave={clave} b={b} p={p} editar={editar} />}
      {tab === 'reglas' && <PasoReglas b={b} editar={editar} />}
      {tab === 'resultado' && (b.celdas ? <Resultado clave={clave} b={b} p={p} secs={secs} editar={editar} correr={correr} /> : <div className="mt-4"><Vacio dibujo>Revisa docentes y reglas, y genera el horario.</Vacio></div>)}

      <div className="mt-5 rounded-[24px] bg-lav-100 p-4">
        {impide.length > 0 && <ul className="mb-3 flex flex-col gap-1.5">{impide.slice(0, 4).map((x) => <li key={x} className="flex gap-2 text-sm font-semibold text-coral-700"><CircleAlert className="mt-0.5 size-4" aria-hidden="true" /> <span className="min-w-0 flex-1">{x}</span></li>)}</ul>}
        {p.actual && <RadioGroup aria-label="Cómo generar" value={b.reglas.conservar ? 'poco' : 'cero'} onChange={(v) => editar({ reglas: { ...b.reglas, conservar: v === 'poco' } })}>
          <div className="flex flex-col gap-2">{([['poco', 'Cambiar lo menos posible'], ['cero', 'Armar desde cero']] as const).map(([v, t]) => <Radio key={v} value={v} className="rounded-2xl bg-white px-3.5 py-3"><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control><span className="font-semibold">{t}</span></Radio.Content></Radio>)}</div>
        </RadioGroup>}
        <Button fullWidth size="lg" className={p.actual ? 'mt-4' : ''} variant={b.celdas ? 'secondary' : 'primary'} isDisabled={impide.length > 0 || !!avance} onPress={generar}>{b.celdas ? <RefreshCw className="size-5" /> : <Wand2 className="size-5" />} {b.celdas ? 'Volver a generar' : 'Generar horario'}</Button>
        {b.celdas && <Button fullWidth size="lg" className="mt-2" isDisabled={!!avance} onPress={() => (futuro ? hacer((x) => guardarHorario2028(x, sede, dni), 'Horario 2028 guardado', 'Se publica con la información del año.') && volver() : setPublica(true))}>{futuro ? <><Check className="size-5" /> Guardar en el plan</> : <><Send className="size-5" /> Publicar</>}</Button>}
        <button type="button" onClick={() => { hacer((x) => A.descartarHorario(x, clave), 'Borrador descartado'); volver() }} className="mt-3 flex h-10 w-full items-center justify-center gap-2 text-sm font-semibold text-coral-700"><Trash2 className="size-4" aria-hidden="true" /> Descartar borrador</button>
      </div>

      <Hoja abierta={!!avance} cerrar={() => { clearTimeout(reloj.current); setAvance(null) }} titulo="Armando el horario" detalle={`${secs.length} secciones, ${Object.keys(cargas(p)).length} docentes`} pie={<Button fullWidth size="lg" variant="secondary" onPress={() => { clearTimeout(reloj.current); setAvance(null) }}>Cancelar</Button>}>
        <ProgressBar aria-label="Avance" value={(avance?.progreso ?? 0) * 100} maxValue={100}><Label className="text-sm">{(avance?.intento ?? 1) > 1 ? `Intento ${avance?.intento}: probando con más cambios` : 'Buscando combinaciones sin cruces'}</Label><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      </Hoja>
      {publica && <Publicar sede={sede} p={p} celdas={b.celdas!} cerrar={() => setPublica(false)} publicar={(desde) => { if (hacer((x) => A.publicarHorario(x, sede, desde, dni), `Horario publicado desde el ${fechaMedia(desde)}`, (r) => `Se avisó a ${r.secciones} ${r.secciones === 1 ? 'sección' : 'secciones'} y a sus docentes.`)) volver() }} />}
    </Pantalla>
  )
}
type Editar = (x: Partial<BorradorHorario>, ok?: string, det?: string) => unknown
type P = ReturnType<typeof problemaDe>

function PasoDocentes({ clave, b, p, editar }: { clave: string; b: BorradorHorario; p: P; editar: Editar }) {
  const c = useMemo(() => cargas(p), [p])
  const [id, setId] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)
  const l = Object.entries(c).map(([dni, x]) => ({ dni, ...x, no: b.noDisponible[dni]?.length ?? 0 })).sort((x, y) => Number(y.total > p.reglas.maxHoras) - Number(x.total > p.reglas.maxHoras) || Number(y.no > 0) - Number(x.no > 0) || Number(y.dni.startsWith('992')) - Number(x.dni.startsWith('992')) || y.total - x.total)
  return (
    <>
      <p className="mt-4 text-sm text-muted">Toca a un docente para cambiar sus secciones o marcar cuándo no puede dictar.</p>
      <div className="mt-3 flex flex-col gap-2">
        {l.slice(0, todos ? 99 : 10).map((x) => (
          <Fila key={x.dni} icono={<span className="tabular">{x.total}h</span>} color={x.total > p.reglas.maxHoras ? 'bg-coral-100 text-coral-700' : 'bg-lav-100 text-lav-600'} titulo={nombreDni(x.dni)} detalle={`${[...new Set(x.items.map((y) => y.area).filter((y) => y !== 'Tutoría'))].slice(0, 2).join(', ') || 'Tutoría'} · ${x.secciones.length} ${x.secciones.length === 1 ? 'sección' : 'secciones'}`}
            derecha={<>{x.no > 0 && <Chip size="sm" variant="soft" color="warning">{x.no} h sin dictar</Chip>}<ChevronRight className="size-5 text-muted" aria-hidden="true" /></>} onPress={() => setId(x.dni)} />
        ))}
        {!todos && l.length > 10 && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setTodos(true)}>Ver los {l.length} docentes</Button>}
      </div>
      {id && c[id] && <FichaDocente dni={id} clave={clave} b={b} p={p} c={c} editar={editar} cerrar={() => setId(null)} />}
    </>
  )
}
function FichaDocente({ dni, clave, b, p, c, editar, cerrar }: { dni: string; clave: string; b: BorradorHorario; p: P; c: ReturnType<typeof cargas>; editar: Editar; cerrar: () => void }) {
  const { d } = useApp()
  const [cambia, setCambia] = useState<string | null>(null)
  const no = b.noDisponible[dni] ?? []
  const horas = c[dni].secciones.some((s) => GRADO[s.grado].nivel === 'secundaria') ? 7 : 6
  const poner = (x: number[]) => editar({ noDisponible: { ...b.noDisponible, [dni]: x } })
  const colegas = (area: string) => equipoPara(d, clave).filter((x) => x.dni !== dni && x.area && areasAfines(area).includes(x.area)).map((x) => ({ ...x, h: c[x.dni]?.total ?? 0 })).sort((x, y) => x.h - y.h)
  return (
    <Hoja abierta cerrar={cerrar} titulo={nombreDni(dni)} detalle={`${c[dni].total} horas de clase por semana, máximo ${p.reglas.maxHoras}`} pie={<Button fullWidth size="lg" onPress={cerrar}>Listo</Button>}>
      <div>
        <p className="mb-1 text-sm font-bold">Qué dicta</p>
        <ul className="flex flex-col divide-y divide-separator">
          {c[dni].items.map(({ s, area, h }) => {
            const k = `${s.id}|${area}`
            return (
              <li key={k} className="py-2">
                <div className="flex items-center gap-3"><span className="min-w-0 flex-1 text-sm"><b>{s.nombre}</b> {NIVEL_NOMBRE[GRADO[s.grado].nivel].toLowerCase()} · {area} · {h} h</span>{area === 'Tutoría' ? <span className="text-xs text-muted">Fija</span> : <Button size="sm" variant="ghost" onPress={() => setCambia(cambia === k ? null : k)}>Cambiar</Button>}</div>
                {cambia === k && <div className="mt-2"><Elegir label="Pasa a" valor="" onChange={(v) => { editar({ docentes: { ...b.docentes, [k]: v } }, 'Sección reasignada', `${area} de ${s.nombre} pasa a ${nombreDni(v)}.`); setCambia(null); if (c[dni].items.length === 1) cerrar() }} opciones={colegas(area).map((x) => ({ id: x.dni, t: nombreCorto(x), d: `${x.h} h, quedaría en ${x.h + h}` }))} /></div>}
              </li>
            )
          })}
        </ul>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm font-bold">Cuándo no puede dictar</p>{no.length > 0 && <Button size="sm" variant="ghost" onPress={() => poner([])}>Limpiar</Button>}</div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: '2.5rem repeat(5, minmax(0, 1fr))' }}>
          <span />
          {DIAS_CLASE.map((x, i) => { const del = Array.from({ length: horas }, (_, h) => lugar(i, h)); const lleno = del.every((y) => no.includes(y)); return <button key={x} type="button" aria-label={`${x} completo`} aria-pressed={lleno} onClick={() => poner(lleno ? no.filter((y) => !del.includes(y)) : [...new Set([...no, ...del])])} className={`h-9 rounded-xl text-xs font-bold ${lleno ? 'bg-ink text-white' : 'bg-lav-100 text-lav-600'}`}>{x.slice(0, 3)}</button> })}
          {Array.from({ length: horas }, (_, h) => [
            <span key={`h${h}`} className="self-center text-right text-[11px] font-semibold tabular text-muted">{HORAS_DIA[h][0]}</span>,
            ...CINCO.map((i) => { const x = lugar(i, h); const on = no.includes(x); return <button key={x} type="button" aria-label={`${textoLugar(x)}: ${on ? 'no puede' : 'puede'}`} aria-pressed={on} onClick={() => poner(on ? no.filter((y) => y !== x) : [...no, x])} className={`h-8 rounded-lg text-xs font-bold ${on ? 'bg-coral-100 text-coral-700' : 'border border-lav-200 bg-white'}`}>{on ? '✕' : ''}</button> }),
          ])}
        </div>
        <p className="mt-2 text-xs text-muted">Toca un día para marcarlo completo.</p>
      </div>
    </Hoja>
  )
}

export const Contador = ({ t, d, v, min, max, onChange }: { t: string; d: string; v: number; min: number; max: number; onChange: (n: number) => void }) => (
  <div className="flex items-center gap-3"><span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold leading-snug">{t}</span><span className="block text-sm text-muted">{d}</span></span>
    <span className="flex items-center gap-2"><Button isIconOnly size="sm" variant="secondary" aria-label={`Menos: ${t}`} isDisabled={v <= min} onPress={() => onChange(v - 1)}><Minus className="size-4" /></Button><b className="w-6 text-center tabular">{v}</b><Button isIconOnly size="sm" variant="secondary" aria-label={`Más: ${t}`} isDisabled={v >= max} onPress={() => onChange(v + 1)}><Plus className="size-4" /></Button></span></div>
)
function PasoReglas({ b, editar }: { b: BorradorHorario; editar: Editar }) {
  const { d } = useApp()
  const r = b.reglas
  const poner = (x: Partial<BorradorHorario['reglas']>) => editar({ reglas: { ...r, ...x } })
  const caja = 'mt-3 flex flex-col gap-4 rounded-[24px] bg-white p-4 shadow-sm'
  const libre = (nivel: 'primaria' | 'secundaria', i: number, area: string) => editar({ libre: { ...b.libre, [nivel]: b.libre[nivel].map((x, k) => (k === i ? area : x)) } })
  return (
    <>
      <div className={caja}>
        <p className="font-bold">Siempre se cumple</p>
        <ul className="flex flex-col gap-1.5 text-sm">{['Nadie dicta dos clases a la vez', 'Cada área tiene las horas del plan de estudios', 'Un área no se repite el mismo día', 'Educación Física: 2 horas seguidas y 1 en otro día', 'Ningún bloque doble cruza el recreo'].map((x) => <li key={x} className="flex gap-2"><CircleCheck className="mt-0.5 size-4 text-mint-700" aria-hidden="true" />{x}</li>)}</ul>
        <Contador t="Secciones a la vez en la losa" d="Para Educación Física" v={r.losa} min={1} max={4} onChange={(losa) => poner({ losa })} />
        <Contador t="Máximo de horas por docente" d="La norma pública va de 24 a 26" v={r.maxHoras} min={24} max={30} onChange={(maxHoras) => poner({ maxHoras })} />
      </div>
      <div className={caja}>
        <p className="font-bold">Se intenta cumplir</p>
        <Interruptor titulo="Matemática y Comunicación temprano" descripcion="Antes de las dos últimas horas" isSelected={r.temprano} onChange={(temprano) => poner({ temprano })} />
        <Interruptor titulo="Educación Física lejos del mediodía" descripcion="Fuera de las dos últimas horas" isSelected={r.sol} onChange={(sol) => poner({ sol })} />
        <Interruptor titulo="Pocas horas libres entre clases" descripcion="Para que el docente no espere entre una clase y otra" isSelected={r.huecos} onChange={(huecos) => poner({ huecos })} />
      </div>
      {(['primaria', 'secundaria'] as const).filter((n) => d.config.niveles[n]).map((nivel) => (
        <div key={nivel} className={caja}>
          <div><p className="font-bold">Horas de libre disponibilidad, {nivel}</p><p className="text-sm text-muted">Refuerzan el área que elija el colegio.</p></div>
          {b.libre[nivel].map((x, i) => <Elegir key={i} label={nivel === 'primaria' && i === 2 ? 'Tercera hora (solo 1.° y 2.°)' : `${i ? 'Segunda' : 'Primera'} hora`} valor={x} onChange={(v) => libre(nivel, i, v)} opciones={Object.keys(horasDe(nivel === 'primaria' ? 'P4' : 'S1', LIBRE_BASE)).filter((a) => !['Tutoría', 'Educación Física'].includes(a)).map((a) => ({ id: a, t: a }))} />)}
        </div>
      ))}
    </>
  )
}

function Resultado({ clave: sedeClave, b, p, secs, editar, correr }: { clave: string; b: BorradorHorario; p: P; secs: Seccion[]; editar: Editar; correr: (t: Trabajo, f: (c: Celdas) => void) => void }) {
  const { d } = useApp()
  const c = b.celdas!
  const r = useMemo(() => validar(p, c), [p, c])
  // En 2028 solo hay con qué comparar si ya se guardó una versión
  const antes = useMemo(() => { const q = problemaPara(d, sedeClave); return q.actual ? validar(q, q.actual) : null }, [d, sedeClave])
  const q = useQuien(c, p.docente, secs)
  const [sel, setSel] = useState<Clase | null>(null)
  const nivel = GRADO[q.s.grado].nivel
  const cambiadas = useMemo(() => {
    const k = (x: Bloque) => `${x.area}|${x.dia}|${x.hora}|${x.largo}`
    if (!p.actual) return undefined
    const a = new Set(bloquesDe(p.actual[q.s.id] ?? '', nivel).map(k))
    return new Set(bloquesDe(c[q.s.id], nivel).filter((x) => !a.has(k(x))).map((x) => `${q.s.id}|${lugar(x.dia, x.hora)}`))
  }, [p, c, q.s, nivel])
  const bloque = sel ? { area: sel.area, dia: sel.dia, hora: sel.hora, largo: sel.largo } : null
  const cambios = useMemo(() => (bloque && sel ? cambiosPosibles(p, c, q.s, bloque).sort((x, y) => Number(x.imposible) - Number(y.imposible) || Number(!!x.motivo) - Number(!!y.motivo) || lugar(x.b.dia, x.b.hora) - lugar(y.b.dia, y.b.hora)) : []), [sel, p, c, q.s]) // eslint-disable-line react-hooks/exhaustive-deps
  const clave = sel ? `${q.s.id}|${lugar(sel.dia, sel.hora)}` : ''
  const fijo = b.fijas.includes(clave)
  const mover = (x: Cambio) => {
    if (!bloque) return
    setSel(null)
    const destino = `${q.s.id}|${lugar(x.b.dia, x.b.hora)}`
    if (!x.motivo) { editar({ celdas: { ...c, [q.s.id]: x.celdas }, fijas: fijo ? b.fijas.map((f) => (f === clave ? destino : f)) : b.fijas }, 'Bloques intercambiados', 'Sin afectar a otras secciones.'); return }
    const { trabajo, fijas } = trabajoMover(p, c, q.s, bloque, x.b)
    correr(trabajo, (n) => {
      const v = validar({ ...p, actual: c }, n)
      if (v.problemas.length) toast.warning('No se pudo mover', { description: 'No hay forma de reacomodar el resto sin cruces.' })
      else editar({ celdas: n, fijas }, 'Bloque movido y fijado', `Se reacomodaron ${v.cambios} bloques.`)
    })
  }
  return (
    <>
      {r.problemas.length > 0 ? (
        <Alert status="danger" className="mt-4"><Alert.Indicator><CircleAlert className="size-5" /></Alert.Indicator><Alert.Content><Alert.Title>{r.problemas.length} {r.problemas.length === 1 ? 'problema' : 'problemas'}: vuelve a generar</Alert.Title><Alert.Description><span className="block">{r.problemas.slice(0, 3).map((x) => <span key={x} className="block">{x}</span>)}</span></Alert.Description></Alert.Content></Alert>
      ) : <div className="mt-4 flex items-center gap-3 rounded-[24px] bg-mint-100 p-4"><CircleCheck className="size-6 text-mint-700" aria-hidden="true" /><p className="font-bold">Horario válido, sin cruces</p></div>}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {p.actual ? <Dato v={`${r.cambios} de ${r.bloques}`} t="bloques cambian de lugar" /> : <Dato v={String(r.bloques)} t="bloques de clase por semana" />}
        <Dato v={`${r.temprano}%`} t="de Matemática y Comunicación temprano" antes={antes ? `${antes.temprano}%` : undefined} />
        <Dato v={r.huecos.toFixed(1)} t="horas libres entre clases por docente" antes={antes?.huecos.toFixed(1)} />
        <Dato v={String(r.sol)} t="horas de Educación Física cerca del mediodía" antes={antes ? String(antes.sol) : undefined} />
      </div>
      <Titulo>Revisar</Titulo>
      {q.control}
      <div className="mt-3 rounded-[24px] bg-white p-3 shadow-sm">
        <Semana dias={q.dias} de={q.por} elegir={q.por === 'seccion' ? (x) => x.color !== 'gris' && setSel(x) : undefined} elegida={clave} fijas={b.fijas} cambiadas={q.por === 'seccion' ? cambiadas : undefined} />
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">{q.por === 'seccion' ? <>{p.actual && <><span className="size-1.5 rounded-full bg-coral-400" aria-hidden="true" /> Cambia de lugar.</>} Toca un bloque para moverlo o fijarlo.</> : 'Para mover un bloque, mira el horario por sección.'}</p>
        <Leyenda dias={q.dias} />
      </div>
      <Hoja abierta={!!sel} cerrar={() => setSel(null)} titulo={sel?.area} detalle={sel ? `${q.s.nombre} · ${DIAS_CLASE[sel.dia].toLowerCase()}, ${sel.inicio} a ${sel.fin} · ${sel.docente}` : ''}
        pie={<Button fullWidth size="lg" variant="secondary" onPress={() => { editar({ fijas: fijo ? b.fijas.filter((x) => x !== clave) : [...b.fijas, clave] }, fijo ? 'Bloque liberado' : 'Bloque fijado', fijo ? undefined : 'No se moverá al volver a generar.'); setSel(null) }}>{fijo ? <><LockOpen className="size-5" /> Liberar</> : <><Lock className="size-5" /> Fijar aquí</>}</Button>}>
        {!fijo && (
          <div>
            <p className="text-sm font-bold">Mover a</p>
            <ul className="mt-1 flex flex-col divide-y divide-separator">
              {cambios.map((x) => <li key={lugar(x.b.dia, x.b.hora)}><button type="button" disabled={x.imposible} onClick={() => mover(x)} className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-50"><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{DIAS_CLASE[x.b.dia]}, {HORAS_DIA[x.b.hora][0]}</span><span className="block text-xs text-muted">{x.motivo ? `${x.motivo}${x.imposible ? '' : ': se reacomoda el resto'}` : `Se cambia con ${x.b.area}`}</span></span><Chip size="sm" variant="soft" color={x.motivo ? 'default' : 'success'}>{x.imposible ? 'No se puede' : x.motivo ? 'Reacomoda' : 'Directo'}</Chip></button></li>)}
            </ul>
          </div>
        )}
      </Hoja>
    </>
  )
}

function Publicar({ sede, p, celdas, cerrar, publicar }: { sede: string; p: P; celdas: Celdas; cerrar: () => void; publicar: (desde: string) => void }) {
  const { d } = useApp()
  const fechas = A.lunesDisponibles(d.hoy, d.anio)
  const [desde, setDesde] = useState(fechas[0] ?? '')
  const r = useMemo(() => validar(p, celdas), [p, celdas])
  return (
    <Hoja abierta cerrar={cerrar} titulo="Publicar horario" detalle={d.config.sedes.find((x) => x.id === sede)?.nombre} pie={<Button fullWidth size="lg" isDisabled={!desde || r.problemas.length > 0} onPress={() => publicar(desde)}><Send className="size-5" /> Publicar</Button>}>
      {fechas.length ? (
        <RadioGroup value={desde} onChange={setDesde}><Label className="text-sm font-bold">Empieza a regir el</Label>{fechas.map((f) => <Radio key={f} value={f} className="mt-2"><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control><span className="font-semibold">{fechaMedia(f)}</span></Radio.Content></Radio>)}</RadioGroup>
      ) : <Vacio>El año escolar está por terminar: ya no quedan semanas de clase para un horario nuevo.</Vacio>}
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm"><li>Cambian {r.cambios} de {r.bloques} bloques.</li><li>Las familias y los docentes afectados reciben un aviso.</li><li>Hasta ese día sigue el horario actual.</li></ul>
    </Hoja>
  )
}
