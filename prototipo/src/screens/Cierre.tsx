// Cierre de notas: el docente entrega, dirección controla y cierra, secretaría registra en SIAGIE.
import { useMemo, useState, type ReactNode } from 'react'
import { Alert, Button, Chip, ProgressBar, toast } from '@heroui/react'
import { BellRing, CalendarDays, CheckCheck, ChevronRight, CircleAlert, CircleCheck, Copy, Download, FileText, Hourglass, Info, Lock, PenLine, Undo2 } from 'lucide-react'
import { useApp } from '../store'
import * as C from '../dominio/cierre'
import { fechaCorta, fechaMedia, miles } from '../dominio/base'
import { CONDUCTA, GRADO, NIVEL_NOMBRE } from '../dominio/catalogo'
import {
  NOTA_MINIMA, SITUACION, alumnoPor, alumnosDelAnio, areasCierre, cierreDe, conductaAnual, dondeEstudia, escalaDe, esBaja, fechasCierre, libretaRevisada, lista, nombreCorto, nombrePeriodo, notaDe,
  periodoActual, periodoEnCierre, periodos, recuperacionDe, plazo, quienRegistra, registroDe, seccionPor, situacionDe, ultimoPeriodo,
} from '../dominio/reglas'
import type { Alumno, Datos, Rectificacion, Registro, Seccion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Nota, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

export function Cierre() {
  const { rol } = useApp()
  return rol === 'docente' ? <CierreDocente /> : rol === 'secretaria' ? <CierreSecretaria /> : <CierreDireccion />
}

// ---------- Piezas comunes ----------
/** Periodo que se está mirando: el que está en cierre o, si no hay, el último que terminó. */
export function usePeriodo(inicial?: number) {
  const { d } = useApp()
  const [per, setPer] = useState(String(inicial ?? periodoEnCierre(d) ?? ultimoPeriodo(d)))
  const p = Math.min(Number(per), periodos(d).length - 1)
  const selector = <Pastillas etiqueta="Periodo" valor={String(p)} onChange={setPer} opciones={periodos(d).map((x, i) => ({ id: String(i), t: `${x.n} ${d.config.periodo}` }))} />
  return { per: p, selector }
}
function Fechas({ per }: { per: number }) {
  const { d } = useApp()
  const f = fechasCierre(d, per)
  const pasos = [['Se abre la entrega', f.abre], ['Termina el periodo', f.fin], ['Límite de docentes', f.entrega], ['Entrega de libretas', f.libretas]]
  return (
    <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
      <p className="mb-2 flex items-center gap-2 font-bold"><CalendarDays className="size-4.5 text-lav-600" aria-hidden="true" /> Fechas</p>
      <ol className="flex flex-col gap-1.5 text-sm">{pasos.map(([t, x]) => <li key={t} className="flex justify-between gap-3"><span className={d.hoy > x ? 'text-muted' : ''}>{t}</span><b className={d.hoy > x ? 'font-semibold text-muted' : ''}>{x === d.hoy ? 'hoy' : fechaMedia(x)}</b></li>)}</ol>
    </div>
  )
}
const ESTADO: Record<Registro['estado'], { t: string; c: 'default' | 'success' | 'warning' }> = { abierto: { t: 'Por entregar', c: 'default' }, entregado: { t: 'Entregado', c: 'success' }, observado: { t: 'Devuelto', c: 'warning' } }
const Barra = ({ valor, max, etiqueta }: { valor: number; max: number; etiqueta: string }) => <ProgressBar aria-label={etiqueta} value={valor} maxValue={max || 1} color="accent" className="mt-3"><ProgressBar.Track className="bg-white"><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
const Tarjeta = ({ arriba, grande, abajo, children }: { arriba: ReactNode; grande: ReactNode; abajo?: ReactNode; children?: ReactNode }) => (
  <div className="mt-3 rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{arriba}</p><p className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight tabular">{grande}</p>{abajo && <p className="mt-1 text-sm text-muted">{abajo}</p>}{children}</div>
)
const competencia = (d: Datos, a: Alumno, area: string, comp: number) => (area === CONDUCTA.nombre ? 'Conducta del periodo' : areasCierre(seccionPor(d, a.seccion)!).find((x) => x.nombre === area)?.competencias[comp] ?? '')
const CHIP = { pendiente: { t: 'Por aprobar', c: 'warning' }, aprobada: { t: 'Aprobada', c: 'success' }, rechazada: { t: 'No aprobada', c: 'danger' } } as const
function TarjetaRect({ x, children }: { x: Rectificacion; children?: ReactNode }) {
  const { d } = useApp()
  const a = alumnoPor(d, x.alumno)
  if (!a) return null
  return (
    <div className="rounded-[22px] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold leading-snug">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(d, a)} · {x.area}, {nombrePeriodo(d, x.per)}</p></div><Chip size="sm" variant="soft" color={CHIP[x.estado].c}>{CHIP[x.estado].t}</Chip></div>
      <p className="mt-2 flex items-center gap-2 text-sm"><Nota valor={x.de} /> <ChevronRight className="size-4 text-muted" aria-label="pasa a" /> <Nota valor={x.a} /><span className="min-w-0 flex-1 text-xs leading-snug text-muted">{competencia(d, a, x.area, x.comp)}</span></p>
      <p className="mt-2 text-sm">{x.motivo}{x.sustento && <span className="text-muted"> · {x.sustento}</span>}</p>
      {x.respuesta && <p className="mt-2 rounded-xl bg-lav-50 p-2.5 text-sm"><b>Dirección:</b> {x.respuesta}</p>}
      {children}
    </div>
  )
}

// ---------- Docente ----------
function CierreDocente() {
  const { d, dni, ir, hacer } = useApp()
  const { per, selector } = usePeriodo()
  const [sel, setSel] = useState<{ s: Seccion; area: string } | null>(null)
  const [rect, setRect] = useState(false)
  const regs = C.registrosDe(d, dni).map((x) => ({ ...x, r: registroDe(d, per, x.s, x.ar.nombre), v: C.revisarRegistro(d, per, x.s, x.ar), cerrado: !!cierreDe(d, per, x.s.id) }))
  const f = fechasCierre(d, per)
  const hechos = regs.filter((x) => x.r.estado === 'entregado').length
  const antes = d.hoy < f.abre
  const cerrados = regs.filter((x) => x.cerrado).length
  const mias = d.rectificaciones.filter((x) => x.pide === dni)
  const elegido = sel && regs.find((x) => x.s.id === sel.s.id && x.ar.nombre === sel.area)
  if (!regs.length) return <Pantalla encabezado={<Encabezado titulo="Cierre de notas" />}><Vacio dibujo>No tienes secciones con la configuración actual del colegio.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo="Cierre de notas" />}>
      {selector}
      {antes ? <Tarjeta arriba={nombrePeriodo(d, per)} grande={d.hoy < periodos(d)[per].desde ? 'Aún no empieza' : 'En curso'} abajo={`Entregas tus registros desde el ${fechaMedia(f.abre)}.`} />
        : cerrados === regs.length ? <Tarjeta arriba={nombrePeriodo(d, per)} grande="Cerrado" abajo="Las libretas ya se entregaron. Para corregir una nota, pide una rectificación." />
          : <Tarjeta arriba="Registros entregados" grande={`${hechos} de ${regs.length}`} abajo={hechos === regs.length ? 'Dirección revisa y cierra cada sección.' : d.hoy > f.entrega ? `El límite fue el ${fechaMedia(f.entrega)}: entrega cuanto antes.` : `Límite: ${fechaMedia(f.entrega)} · ${plazo(d.hoy, f.entrega).toLowerCase()}`}><Barra valor={hechos} max={regs.length} etiqueta="Registros entregados" /></Tarjeta>}
      {cerrados < regs.length && <Fechas per={per} />}
      <Titulo>Mis registros</Titulo>
      <ul className="flex flex-col gap-2">
        {regs.map(({ s, ar, r, v, cerrado }) => {
          const falta = C.resumenFaltas(v.faltan)
          const abrir = () => ir('registro', `${per}|${s.id}|${ar.nombre}|${v.faltan[0]?.comp ?? 0}`)
          return (
            <li key={s.id + ar.nombre} className="rounded-[22px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="font-semibold leading-snug">{s.nombre} · {ar.nombre}</p><p className="text-sm text-muted">{NIVEL_NOMBRE[GRADO[s.grado].nivel]} · {lista(d, s.id).length} alumnos{v.promedio !== null ? ` · promedio ${v.promedio.toFixed(1)}` : ''}</p></div>
                <Chip size="sm" variant="soft" color={cerrado ? 'default' : ESTADO[r.estado].c}>{cerrado ? 'Cerrado' : ESTADO[r.estado].t}</Chip>
              </div>
              {r.estado === 'observado' && <p className="mt-2 rounded-xl bg-peach-100 p-2.5 text-sm text-peach-700"><b>Dirección:</b> {r.obs}</p>}
              {!antes && r.estado !== 'entregado' && (
                <>
                  <p className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${falta ? 'text-coral-700' : 'text-mint-700'}`}>{falta ? <><CircleAlert className="size-4" aria-hidden="true" /> Falta: {falta}</> : <><CircleCheck className="size-4" aria-hidden="true" /> Completo</>}</p>
                  <div className="mt-3 flex gap-2"><Button size="sm" variant={falta ? 'primary' : 'secondary'} className="flex-1" onPress={abrir}><PenLine className="size-4" /> {falta ? 'Completar' : 'Revisar'}</Button>{!falta && <Button size="sm" className="flex-1" onPress={() => setSel({ s, area: ar.nombre })}>Entregar</Button>}</div>
                </>
              )}
              {r.estado === 'entregado' && !cerrado && <p className="mt-2 text-sm text-muted">Entregado el {fechaMedia(r.fecha!)}. Dirección te lo puede devolver.</p>}
            </li>
          )
        })}
      </ul>
      <Titulo>Rectificaciones</Titulo>
      <div className="flex flex-col gap-2">
        {mias.map((x) => <TarjetaRect key={x.id} x={x} />)}
        {!mias.length && <Vacio>Si encuentras un error en una nota ya cerrada, pide aquí la corrección.</Vacio>}
        <Button variant="secondary" fullWidth className="bg-white shadow-sm" onPress={() => setRect(true)}><Undo2 className="size-4" /> Pedir rectificación</Button>
      </div>
      <Hoja abierta={!!elegido} cerrar={() => setSel(null)} titulo="Entregar registro" detalle={elegido ? `${elegido.s.nombre} · ${elegido.ar.nombre} · ${nombrePeriodo(d, per)}` : ''}
        pie={<Button fullWidth size="lg" onPress={() => { if (elegido && hacer((x) => C.entregarRegistro(x, per, elegido.s.id, elegido.ar.nombre, dni), 'Registro entregado', 'Dirección ya lo puede revisar.')) setSel(null) }}>Entregar</Button>}>
        {elegido && <Datos2 filas={[['Alumnos evaluados', `${elegido.v.evaluados} de ${lista(d, elegido.s.id).length}`], ['Promedio', elegido.v.promedio?.toFixed(1) ?? ''], [elegido.v.promedio === null ? 'En inicio (C)' : 'Por debajo de 11', String(elegido.v.bajas)]]} />}
        <p className="text-sm text-muted">Al entregar, las notas quedan fijas y se publican a las familias. Para cambiarlas, dirección te tiene que devolver el registro.</p>
      </Hoja>
      {rect && <PedirRectificacion cerrar={() => setRect(false)} />}
    </Pantalla>
  )
}

export function PedirRectificacion({ cerrar }: { cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const regs = C.registrosDe(d, dni)
  const cerrados = periodos(d).map((_, i) => i).filter((i) => regs.some((x) => cierreDe(d, i, x.s.id)))
  const [per, setPer] = useState(String(cerrados.at(-1) ?? 0))
  const [reg, setReg] = useState(`${regs[0].s.id}|${regs[0].ar.nombre}`)
  const [alumno, setAlumno] = useState('')
  const [comp, setComp] = useState('')
  const [nota, setNota] = useState('')
  const [rec, setRec] = useState('')
  const [motivo, setMotivo] = useState('')
  const [arch, setArch] = useState('')
  const [sid, area] = reg.split('|')
  const { s, ar } = regs.find((x) => x.s.id === sid && x.ar.nombre === area)!
  const a = lista(d, sid).find((x) => x.id === alumno)
  const lit = escalaDe(d, s) === 'literal' && ar !== CONDUCTA
  const c = ar.competencias.length === 1 ? 0 : comp === '' ? null : Number(comp)
  const actual = a && c !== null ? notaDe(d, a, Number(per), area, c) : null
  const nueva = nota === '' ? null : lit ? nota : Number(nota)
  const enviar = () => {
    if (!a || c === null || nueva === null) { toast.warning(!a ? 'Elige al alumno' : c === null ? 'Elige la competencia' : 'Escribe la nota nueva'); return }
    if (hacer((x) => C.pedirRectificacion(x, dni, { alumno: a.id, per: Number(per), area, comp: c, a: nueva, rec, motivo, sustento: arch }), 'Pedido enviado', 'Dirección lo revisa. La nota no cambia hasta que lo apruebe.')) cerrar()
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo="Pedir rectificación" detalle="Corrige una nota de un periodo cerrado" pie={<Button fullWidth size="lg" onPress={enviar}>Enviar a dirección</Button>}>
      {cerrados.length > 1 && <Elegir label="Periodo" valor={per} onChange={setPer} opciones={cerrados.map((i) => ({ id: String(i), t: nombrePeriodo(d, i) }))} />}
      <Elegir label="Registro" valor={reg} onChange={(v) => { setReg(v); setAlumno(''); setComp(''); setNota('') }} opciones={regs.map((x) => ({ id: `${x.s.id}|${x.ar.nombre}`, t: `${x.s.nombre} · ${x.ar.nombre}` }))} />
      <BuscarAlumno alumnos={lista(d, sid)} valor={alumno} onChange={setAlumno} />
      {ar.competencias.length > 1 && <Elegir label="Competencia" valor={comp} onChange={setComp} opciones={ar.competencias.map((t, i) => ({ id: String(i), t }))} />}
      {a && c !== null && (
        <div className="flex items-end gap-4">
          <div><p className="mb-2 text-sm font-medium">Actual</p><Nota valor={actual?.v ?? null} grande /></div>
          <div className="flex-1">{lit ? <Botonera etiqueta="Nueva" cols={4} valor={nota} onChange={setNota} opciones={['AD', 'A', 'B', 'C'].map((l) => ({ id: l, t: l }))} /> : <Campo id="rc-n" label="Nueva" modo="numeric" valor={nota} onChange={(v) => setNota(v.replace(/\D/g, '').slice(0, 2))} error={nota && Number(nota) > 20 ? 'De 0 a 20' : ''} />}</div>
        </div>
      )}
      {nueva !== null && esBaja(nueva) && <Campo id="rc-r" label={ar === CONDUCTA ? 'Descripción de la conducta' : 'Recomendación para la familia'} area valor={rec} onChange={setRec} />}
      <Campo id="rc-m" label="Motivo" area valor={motivo} onChange={setMotivo} placeholder="Ej.: no se sumó la práctica que rindió después" />
      <Archivo nombre="Sustento" ayuda="Prueba o registro auxiliar (opcional)" valor={arch} onChange={setArch} />
    </Hoja>
  )
}

// ---------- Dirección ----------
type Filtro = 'espera' | 'lista' | 'cerrada'
function CierreDireccion() {
  const { d, dni, sede, multiSede, hacer } = useApp()
  const { per, selector } = usePeriodo()
  const [sel, setSel] = useState<string | null>(null)
  const [doc, setDoc] = useState<Doc | null>(null)
  const [confirma, setConfirma] = useState(false)
  const [no, setNo] = useState<Rectificacion | null>(null)
  const [resp, setResp] = useState('')
  const t = useMemo(() => C.tablero(d, per, sede), [d, per, sede])
  const [fil, setFil] = useState<Filtro | null>(null)
  const filtro: Filtro = fil ?? (t.listas.length ? 'lista' : t.faltan.length ? 'espera' : 'cerrada')
  const f = fechasCierre(d, per)
  const antes = d.hoy < f.abre
  const todo = t.cerradas.length === t.filas.length
  const puede = d.hoy > f.fin
  const rects = d.rectificaciones.filter((x) => alumnoPor(d, x.alumno))
  const pend = rects.filter((x) => x.estado === 'pendiente')
  const docentes = useMemo(() => {
    const m = new Map<string, { n: number; donde: string[]; recordado: boolean }>()
    for (const x of t.faltan) { const q = quienRegistra(d, x.s, x.area); const y = m.get(q) ?? { n: 0, donde: [], recordado: true }; y.n++; y.donde.push(`${x.s.nombre} ${x.area === CONDUCTA.nombre ? '(conducta)' : ''}`.trim()); y.recordado &&= !!d.recordatorios[`reg|${per}|${x.s.id}|${x.area}`]; m.set(q, y) }
    return [...m].sort((x, y) => y[1].n - x[1].n)
  }, [t, d, per])
  const porRecordar = docentes.filter(([, x]) => !x.recordado).length
  const familias = useMemo(() => { const al = t.cerradas.flatMap((x) => lista(d, x.s.id)); return { total: al.length, vio: al.filter((a) => libretaRevisada(d, a, per)).length } }, [t, d, per])
  const filas = t.filas.filter((x) => x.estado === filtro)
  const cerrar = (ids: string[]) => hacer((x) => C.cerrarSecciones(x, per, ids, dni), ids.length === 1 ? 'Sección cerrada' : `${ids.length} secciones cerradas`, (n) => `Se entregaron ${miles(n)} libretas.`)
  const ultimo = per === periodos(d).length - 1
  return (
    <Pantalla encabezado={<Encabezado titulo="Cierre de notas" />}>
      {selector}
      {multiSede && <div className="mt-3"><SelectorSede compacto /></div>}
      {antes ? <Tarjeta arriba={nombrePeriodo(d, per)} grande={d.hoy < periodos(d)[per].desde ? 'Aún no empieza' : 'En curso'} abajo={`Los docentes entregan sus registros desde el ${fechaMedia(f.abre)}.`} />
        : todo ? <Tarjeta arriba={nombrePeriodo(d, per)} grande="Cerrado" abajo={`Las familias revisaron ${miles(familias.vio)} de ${miles(familias.total)} libretas (${familias.total ? Math.round((familias.vio / familias.total) * 100) : 0}%).`}><Barra valor={familias.vio} max={familias.total} etiqueta="Familias que revisaron la libreta" /></Tarjeta>
          : (
            <Tarjeta arriba="Registros entregados" grande={`${t.entregados} de ${t.registros}`} abajo={`${t.cerradas.length} secciones cerradas, ${t.listas.length} listas y ${t.filas.length - t.cerradas.length - t.listas.length} en espera`}>
              <Barra valor={t.entregados} max={t.registros} etiqueta="Registros entregados" />
              {t.listas.length > 0 && (puede ? <Button fullWidth size="lg" className="mt-4" onPress={() => setConfirma(true)}><Lock className="size-5" /> {t.listas.length === 1 ? 'Cerrar la sección lista' : `Cerrar las ${t.listas.length} listas`}</Button> : <p className="mt-3 text-sm font-semibold">Se cierra desde el día siguiente al {fechaMedia(f.fin)}.</p>)}
            </Tarjeta>
          )}
      {!todo && <Fechas per={per} />}

      {pend.length > 0 && <><Titulo>Rectificaciones por aprobar</Titulo><div className="flex flex-col gap-2">{pend.map((x) => <TarjetaRect key={x.id} x={x}><p className="mt-1 text-xs text-muted">La pide {quienRegistra(d, seccionPor(d, alumnoPor(d, x.alumno)!.seccion)!, x.area)} · {fechaMedia(x.fecha)}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setNo(x); setResp('') }}>No aprobar</Button><Button size="sm" className="flex-1" onPress={() => hacer((y) => C.resolverRectificacion(y, x.id, true, ''), 'Nota corregida', 'La libreta se actualizó y se avisó a la familia.')}>Aprobar</Button></div></TarjetaRect>)}</div></>}

      {!antes && docentes.length > 0 && (
        <>
          <Titulo>Faltan entregar ({docentes.length})</Titulo>
          <Button fullWidth variant="secondary" className="mb-2 bg-white shadow-sm" isDisabled={!porRecordar} onPress={() => hacer((x) => C.recordarRegistros(x, per, t.faltan), (n) => `Recordatorio a ${n} ${n === 1 ? 'docente' : 'docentes'}`)}><BellRing className="size-4" /> {porRecordar ? `Recordar a ${porRecordar === 1 ? 'quien falta' : `los ${porRecordar}`}` : 'Ya se les recordó'}</Button>
          <div className="flex flex-col gap-2">{docentes.slice(0, 5).map(([n, x]) => <Fila key={n} icono={x.n} color="bg-peach-100 text-peach-700" titulo={n} detalle={`${x.donde.slice(0, 3).join(', ')}${x.donde.length > 3 ? ` y ${x.donde.length - 3} más` : ''}`} derecha={x.recordado && <Chip size="sm" variant="soft">Recordado</Chip>} />)}{docentes.length > 5 && <p className="text-center text-sm text-muted">y {docentes.length - 5} docentes más</p>}</div>
        </>
      )}

      {ultimo && t.cerradas.length > 0 && <FinDeAnio />}

      {!antes && (
        <>
          <Titulo>Secciones</Titulo>
          <Pastillas etiqueta="Estado de las secciones" valor={filtro} onChange={setFil} opciones={[{ id: 'espera', t: `En espera (${t.filas.filter((x) => x.estado === 'espera').length})` }, { id: 'lista', t: `Listas (${t.listas.length})` }, { id: 'cerrada', t: `Cerradas (${t.cerradas.length})` }]} />
          <div className="mt-2 flex flex-col gap-2">
            {!filas.length && <Vacio>No hay secciones en este estado.</Vacio>}
            {filas.map((x) => <Fila key={x.s.id} icono={x.estado === 'cerrada' ? <Lock className="size-4.5" /> : x.estado === 'lista' ? <CheckCheck className="size-5" /> : <Hourglass className="size-4.5" />} color={x.estado === 'espera' ? 'bg-peach-100 text-peach-700' : x.estado === 'lista' ? 'bg-mint-100 text-mint-700' : 'bg-lav-100 text-lav-600'} titulo={`${x.s.nombre}${GRADO[x.s.grado].nivel === 'inicial' ? '' : ` ${GRADO[x.s.grado].nivel}`}`} detalle={`${multiSede ? `${d.config.sedes.find((y) => y.id === x.s.sede)?.nombre} · ` : ''}${x.cierre ? `cerrada el ${fechaCorta(x.cierre.fecha)}` : `${x.entregados} de ${x.total} registros`}`} derecha={<ChevronRight className="size-5 text-muted" aria-hidden="true" />} onPress={() => setSel(x.s.id)} />)}
          </div>
        </>
      )}
      {rects.some((x) => x.estado !== 'pendiente') && <><Titulo>Rectificaciones resueltas</Titulo><div className="flex flex-col gap-2">{rects.filter((x) => x.estado !== 'pendiente').slice(0, 5).map((x) => <TarjetaRect key={x.id} x={x} />)}</div></>}

      <Hoja abierta={confirma} cerrar={() => setConfirma(false)} titulo={`Cerrar el ${nombrePeriodo(d, per)}`} detalle={`${t.listas.length} ${t.listas.length === 1 ? 'sección completa' : 'secciones completas'}`} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => setConfirma(false)}>Cancelar</Button><Button size="lg" className="flex-1" onPress={() => { if (cerrar(t.listas.map((x) => x.s.id)) !== null) { setConfirma(false); setFil(null) } }}>Cerrar</Button></>}>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm"><li>Las notas quedan bloqueadas.</li><li>Las familias reciben la libreta.</li><li>Secretaría recibe las secciones para registrarlas en SIAGIE.</li><li>Después, una nota solo cambia con una rectificación aprobada.</li></ul>
      </Hoja>
      <Hoja abierta={!!no} cerrar={() => setNo(null)} titulo="No aprobar el pedido" detalle={no ? `${nombreCorto(alumnoPor(d, no.alumno)!)} · ${no.area}` : ''} pie={<Button fullWidth size="lg" onPress={() => { if (no && hacer((x) => C.resolverRectificacion(x, no.id, false, resp), 'Respuesta enviada', 'La nota no cambia.')) setNo(null) }}>Enviar respuesta</Button>}>
        <Campo id="rc-resp" label="Por qué no se aprueba" area valor={resp} onChange={setResp} />
      </Hoja>
      {sel && !doc && <DetalleSeccion per={per} id={sel} cerrar={() => setSel(null)} alCerrar={() => { if (cerrar([sel]) !== null) setSel(null) }} verDoc={setDoc} puede={puede} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

function DetalleSeccion({ per, id, cerrar, alCerrar, verDoc, puede }: { per: number; id: string; cerrar: () => void; alCerrar: () => void; verDoc: (x: Doc) => void; puede: boolean }) {
  const { d, hacer } = useApp()
  const [dev, setDev] = useState<string | null>(null)
  const [obs, setObs] = useState('')
  const s = seccionPor(d, id)!
  const cierre = cierreDe(d, per, id)
  const regs = areasCierre(s).map((ar) => ({ ar, r: registroDe(d, per, s, ar.nombre), v: C.revisarRegistro(d, per, s, ar) }))
  const lista_ = regs.every((x) => x.r.estado === 'entregado')
  if (dev) {
    return (
      <Hoja abierta cerrar={() => setDev(null)} titulo="Devolver registro" detalle={`${s.nombre} · ${dev} · ${quienRegistra(d, s, dev)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.devolverRegistro(x, per, id, dev, obs), 'Registro devuelto', 'El docente lo puede corregir y volver a entregar.')) setDev(null) }}>Devolver</Button>}>
        <Campo id="dv-o" label="Qué debe corregir" area valor={obs} onChange={setObs} placeholder="Ej.: revisar las notas de la competencia 3, hay 9 alumnos por debajo de 11" />
      </Hoja>
    )
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo={`${s.nombre} · ${nombrePeriodo(d, per)}`} detalle={`${lista(d, id).length} alumnos · tutoría: ${quienRegistra(d, s, CONDUCTA.nombre)}`}
      pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => verDoc({ tipo: 'consolidado', seccion: id, periodo: per })}><FileText className="size-5" /> Consolidado</Button>{!cierre && <Button size="lg" className="flex-1" isDisabled={!lista_ || !puede} onPress={alCerrar}><Lock className="size-5" /> Cerrar</Button>}</>}>
      <ul className="flex flex-col divide-y divide-separator">
        {regs.map(({ ar, r, v }) => (
          <li key={ar.nombre} className="py-2.5">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold leading-snug">{ar.nombre}</p><p className="text-xs text-muted">{quienRegistra(d, s, ar.nombre)}{r.fecha ? ` · ${fechaCorta(r.fecha)}` : ''}</p></div>
              {r.estado === 'entregado' && !cierre ? <Button size="sm" variant="ghost" onPress={() => { setDev(ar.nombre); setObs('') }}>Devolver</Button> : <Chip size="sm" variant="soft" color={ESTADO[r.estado].c}>{ESTADO[r.estado].t}</Chip>}</div>
            {r.estado === 'entregado' && <p className="mt-0.5 text-xs">{v.promedio !== null && <>Promedio <b>{v.promedio.toFixed(1)}</b> · </>}<span className={v.bajas / (v.evaluados || 1) > 0.25 ? 'font-semibold text-coral-700' : ''}>{v.bajas} {v.promedio !== null ? `por debajo de ${NOTA_MINIMA}` : 'en C'}</span></p>}
            {r.estado === 'observado' && <p className="mt-0.5 text-xs text-peach-700">{r.obs}</p>}
          </li>
        ))}
      </ul>
      {cierre && <p className="text-sm text-muted">Cerrado por {cierre.por} el {fechaMedia(cierre.fecha)}.</p>}
    </Hoja>
  )
}

// ---------- Fin de año ----------
function FinDeAnio() {
  const { d, dni, sede, hacer } = useApp()
  const [ver, setVer] = useState<'recuperacion' | 'permanecen' | 'condicionales'>('recuperacion')
  const [sel, setSel] = useState<Alumno | null>(null)
  const [notas, setNotas] = useState<Record<string, string>>({})
  const [n, setN] = useState(8)
  const x = useMemo(() => C.resumenAnual(d, sede), [d, sede])
  const cs = sel ? C.porRecuperar(d, sel) : []
  const abierta = d.hoy >= recuperacionDe(d).evalua
  return (
    <>
      <Titulo>Situación final</Titulo>
      <div className="grid grid-cols-3 gap-2 text-center">{([['Promovidos', x.promovidos, 'bg-mint-100 text-mint-700'], ['Recuperación', x.recuperacion.length, 'bg-peach-100 text-peach-700'], ['Permanecen', x.permanecen.length, 'bg-coral-100 text-coral-700']] as const).map(([t, v, c]) => <div key={t} className={`rounded-[18px] px-1 py-3 ${c}`}><p className="text-xl font-extrabold tabular">{miles(v)}</p><p className="text-[11px] font-semibold">{t}</p></div>)}</div>
      <Alert status="accent" className="my-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Criterio provisional: las reglas de promoción vigentes están en letras y la norma 2027 aún no publica su equivalencia con 0 a 20. Aquí se usa C hasta 10, B de 11 a 13, A de 14 a 17 y AD desde 18.</Alert.Description></Alert.Content></Alert>
      <Pastillas etiqueta="Alumnos por situación" valor={ver} onChange={(v) => { setVer(v); setN(8) }} opciones={[{ id: 'recuperacion', t: `Recuperación (${x.recuperacion.length})` }, { id: 'permanecen', t: `Permanecen (${x.permanecen.length})` }, { id: 'condicionales', t: `Matrícula condicional (${x.condicionales.length})` }]} />
      <div className="mt-2 flex flex-col gap-2">
        {!x[ver].length && <Vacio>Ningún alumno.</Vacio>}
        {x[ver].slice(0, n).map(({ a, x: y }) => <Fila key={a.id} titulo={nombreCorto(a)} detalle={<>{dondeEstudia(d, a)}<span className="block">{ver === 'condicionales' ? `Conducta anual: ${conductaAnual(d, a)}` : y.areas.join(', ')}</span></>} derecha={ver === 'recuperacion' && <Button size="sm" variant="secondary" isDisabled={!abierta} onPress={() => { setSel(a); setNotas({}) }}>Resultado</Button>} />)}
        {x[ver].length > n && <Button variant="secondary" className="bg-white shadow-sm" onPress={() => setN(n + 20)}>Ver más ({x[ver].length - n})</Button>}
        {ver === 'recuperacion' && !abierta && x.recuperacion.length > 0 && <p className="text-sm text-muted">La recuperación va del {fechaMedia(recuperacionDe(d).desde)} al {fechaMedia(recuperacionDe(d).hasta)} de {d.anio + 1}. Los resultados se registran al terminar.</p>}
      </div>
      <Hoja abierta={!!sel} cerrar={() => setSel(null)} titulo="Resultado de la recuperación" detalle={sel ? `${nombreCorto(sel)} · ${dondeEstudia(d, sel)}` : ''}
        pie={<Button fullWidth size="lg" isDisabled={cs.some((c) => !notas[`${c.area}|${c.comp}`] || Number(notas[`${c.area}|${c.comp}`]) > 20)} onPress={() => { if (sel && hacer((y) => C.registrarRecuperacion(y, sel.id, Object.fromEntries(Object.entries(notas).map(([k, v]) => [k, Number(v)])), dni), 'Resultado registrado', (t) => t)) setSel(null) }}>Registrar</Button>}>
        {cs.map((c) => <div key={c.area + c.comp} className="flex items-end gap-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{c.area}</p><p className="text-xs leading-snug text-muted">{c.c} · tenía {c.v}</p></div><div className="w-20 shrink-0"><Campo id={`re-${c.area.slice(0, 3)}-${c.comp}`} label="Nota" modo="numeric" valor={notas[`${c.area}|${c.comp}`] ?? ''} onChange={(v) => setNotas({ ...notas, [`${c.area}|${c.comp}`]: v.replace(/\D/g, '').slice(0, 2) })} /></div></div>)}
      </Hoja>
    </>
  )
}
export function ChipSituacion({ a }: { a: Alumno }) {
  const { d } = useApp()
  const x = situacionDe(d, a)
  return <Chip size="sm" variant="soft" color={SITUACION[x.estado].c}>{SITUACION[x.estado].t}</Chip>
}

// ---------- Secretaría ----------
function CierreSecretaria() {
  const { d, sede, multiSede, hacer } = useApp()
  const [alumno, setAlumno] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const [n, setN] = useState(8)
  const pend = C.porRegistrar(d, sede)
  const per = periodoEnCierre(d) ?? periodoActual(d)
  const f = fechasCierre(d, per)
  const a = alumno ? alumnoPor(d, alumno) : undefined
  const cerrados = a ? periodos(d).map((_, i) => i).filter((i) => cierreDe(d, i, a.seccion) && a.ingreso <= periodos(d)[i].hasta) : []
  const bajar = (s: Seccion, p: number) => {
    const url = URL.createObjectURL(new Blob([`\ufeff${C.archivoNotas(d, p, s.id)}`], { type: 'text/csv;charset=utf-8' }))
    const x = document.createElement('a')
    x.href = url
    x.download = `notas-${s.id}-${periodos(d)[p].n}-${d.config.periodo}.csv`
    x.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  const copiar = async (s: Seccion, p: number) => { try { await navigator.clipboard.writeText(C.archivoNotas(d, p, s.id, '\t')); toast.success('Notas copiadas', { description: 'Pégalas en Excel.' }) } catch { toast.warning('El navegador no permitió copiar') } }
  return (
    <Pantalla encabezado={<Encabezado titulo="Notas y libretas" />}>
      {multiSede && <SelectorSede compacto />}
      <Tarjeta arriba="Por registrar en SIAGIE" grande={`${pend.length} ${pend.length === 1 ? 'sección' : 'secciones'}`} abajo={pend.length ? 'Descarga las notas, cárgalas en SIAGIE y márcalas aquí.' : `Aparecen cuando dirección cierra el ${nombrePeriodo(d, per)}, después del ${fechaMedia(f.fin)}.`} />
      <div className="mt-3 flex flex-col gap-2">
        {pend.slice(0, n).map(({ s, per: p, cambios }) => (
          <div key={`${p}${s.id}`} className="rounded-[22px] bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{s.nombre} · {nombrePeriodo(d, p)}</p><p className="text-sm text-muted">{multiSede ? `${d.config.sedes.find((y) => y.id === s.sede)?.nombre} · ` : ''}{lista(d, s.id).length} alumnos</p></div>{cambios > 0 && <Chip size="sm" variant="soft" color="warning">{cambios} {cambios === 1 ? 'nota corregida' : 'notas corregidas'}</Chip>}</div>
            <div className="mt-3 flex gap-2"><Button isIconOnly size="sm" variant="secondary" aria-label={`Descargar notas de ${s.nombre}`} onPress={() => bajar(s, p)}><Download className="size-4" /></Button><Button isIconOnly size="sm" variant="secondary" aria-label={`Copiar notas de ${s.nombre}`} onPress={() => copiar(s, p)}><Copy className="size-4" /></Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => C.registrarSiagie(x, p, s.id), `${s.nombre} registrada en SIAGIE`)}>Ya está en SIAGIE</Button></div>
          </div>
        ))}
        {pend.length > n && <Button variant="secondary" className="bg-white shadow-sm" onPress={() => setN(n + 20)}>Ver más ({pend.length - n})</Button>}
        {pend.length > 0 && <p className="text-xs text-muted">El archivo es una tabla con las notas. No reemplaza el formato oficial de SIAGIE, que el colegio descarga con su usuario.</p>}
      </div>
      <Titulo>Imprimir una libreta</Titulo>
      <div className="rounded-[24px] bg-white p-4 shadow-sm">
        <BuscarAlumno alumnos={alumnosDelAnio(d)} valor={alumno} onChange={setAlumno} />
        {a && <div className="mt-3 flex flex-wrap gap-2">{cerrados.map((i) => <Button key={i} size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'libreta', alumno: a.id, periodo: i })}><FileText className="size-4" /> {nombrePeriodo(d, i)}</Button>)}{!cerrados.length && <p className="text-sm text-muted">Aún no tiene libretas de este año.</p>}</div>}
      </div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
