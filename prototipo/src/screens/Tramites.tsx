// Trámites: la familia pide y sigue; secretaría prepara; dirección firma o decide. Cualquiera comprueba un documento con su código.
import { useState, type ReactNode } from 'react'
import { Button, Checkbox, Chip, SearchField } from '@heroui/react'
import { ArrowRightLeft, BadgeCheck, BookOpenCheck, CalendarClock, CalendarDays, ChevronRight, ExternalLink, FileBadge, FilePen, FileText, LogOut, Medal, ScrollText, Search, ShieldCheck, ShieldX, UserRoundCheck, type LucideIcon } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import * as T from '../dominio/tramites'
import { fechaCorta, fechaDoc, fechaMedia, mayus, soles, soloDigitos, sumarDias, sumarHabiles } from '../dominio/base'
import { NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { alumnoPor, alumnosDelAnio, deudaCertificado, dondeEstudia, gradoDe, liquidacionDe, nombreCorto, plazo, seccionPor } from '../dominio/reglas'
import { suyos } from '../dominio/biblioteca'
import type { Alumno, Reclamo, Tramite } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'
import { Reclamos } from './Cobranza'

const ICONO: Record<T.TipoTramite, LucideIcon> = { 'constancia-estudios': FileText, 'constancia-matricula': FileBadge, certificado: ScrollText, merito: Medal, cita: CalendarDays, ficha: FilePen, exoneracion: UserRoundCheck, evaluaciones: CalendarClock, datos: ShieldCheck, traslado: LogOut }
const HORAS = ['2:00 p. m.', '2:45 p. m.', '3:30 p. m.']
const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const flecha = <ChevronRight className="size-4 shrink-0 text-muted" />
const conDoc = (t: Tramite) => ['listo', 'entregado'].includes(t.estado) && t.tipo !== 'cita'
const docDe = (t: Tramite): Doc | null => (t.tipo === 'ficha' || t.tipo === 'traslado' ? { tipo: 'ficha-matricula', alumno: t.alumno } : ['exoneracion', 'evaluaciones'].includes(t.tipo) ? { tipo: 'resolucion', codigo: t.codigo } : t.tipo === 'datos' ? { tipo: 'mis-datos', codigo: t.codigo } : t.tipo === 'cita' ? null : { tipo: t.tipo as 'certificado', alumno: t.alumno, codigo: t.codigo })
const Estado = ({ t }: { t: Tramite }) => { const { d } = useApp(); const v = T.vencido(d, t); const e = T.ESTADO[t.estado]; if (T.emitidoDe(d, t.codigo)?.anulado) return <Chip size="sm" variant="soft" className="shrink-0" color="danger">Ya no vale</Chip>; return <Chip size="sm" variant="soft" className="shrink-0" color={v ? 'danger' : e.c}>{v ? 'Atrasado' : t.tipo === 'cita' && t.estado === 'listo' ? 'Confirmada' : e.t}</Chip> }

export function Tramites() {
  const { rol } = useApp()
  return rol === 'apoderado' ? <Familia /> : rol === 'docente' ? <Citas /> : <Colegio />
}

// ---------- Familia ----------
function Familia() {
  const { d, dni, yo, alumno, hacer, esPrivada, param } = useApp()
  const a = alumno
  const [pide, setPide] = useState<{ tipo: T.TipoTramite; a: Alumno } | null>(null)
  const [ver, setVer] = useState('')
  const [libro, setLibro] = useState(param === 'libro')
  const [r, setR] = useState({ tipo: 'reclamo' as Reclamo['tipo'], detalle: '', pedido: '', monto: '' })
  const [doc, setDoc] = useState<Doc | null>(null)
  const mios = d.tramites.filter((t) => t.solicita === dni)
  const [abre, cierra] = [mios.filter(T.abierto), mios.filter((t) => !T.abierto(t))]
  const misRec = d.reclamos.filter((x) => x.dni === dni)
  const sec = !!a && gradoDe(d, a).nivel === 'secundaria'
  const grupo = (t: string, l: T.TipoTramite[]) => <section aria-label={t}><Titulo>{t}</Titulo><div className="rounded-[24px] bg-white px-4 shadow-sm">{l.map((id, i) => { const x = T.def(id); const I = ICONO[id]; return <button key={id} type="button" onClick={() => a && setPide({ tipo: id, a })} className={`flex w-full items-center gap-3 py-3 text-left ${i ? 'border-t border-separator' : ''}`}><span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><I className="size-5" aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{x.t}</span><span className="block text-sm text-muted">{x.d}{T.costoDe(d, id) ? ` · ${soles(T.costoDe(d, id))}` : ''}</span></span>{flecha}</button> })}</div></section>
  const lista = (l: Tramite[]) => <div className="flex flex-col gap-2">{l.map((t) => <Fila key={t.codigo} titulo={T.nombreTramite(t.tipo)} detalle={<>{alumnoPor(d, t.alumno)?.nombres} · {t.codigo}<span className="block">{t.estado === 'observado' ? t.respuesta : t.cita ? `${mayus(fechaMedia(t.cita.fecha))}, ${t.cita.hora} con ${t.cita.con}` : t.costo && !t.pago && T.abierto(t) ? `Falta pagar ${soles(t.costo)}` : t.tipo === 'traslado' && t.estado === 'en proceso' ? 'Espera la resolución del colegio nuevo' : T.abierto(t) ? `Hasta el ${fechaMedia(t.limite)}` : t.respuesta ?? `Pedido el ${fechaMedia(t.fecha)}`}</span></>} derecha={<Estado t={t} />} etiqueta={`Ver ${T.nombreTramite(t.tipo)}, ${t.codigo}`} onPress={() => setVer(t.codigo)} />)}</div>
  return (
    <Pantalla encabezado={<Encabezado titulo="Trámites" />}>
      <SelectorHijo />
      {abre.length > 0 && <><Titulo>En curso</Titulo>{lista(abre)}</>}
      {a && grupo('Documentos', ['constancia-matricula', 'constancia-estudios', 'certificado', ...(sec ? ['merito' as const] : [])])}
      <a href="https://constancia.minedu.gob.pe/" target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-3 rounded-[22px] bg-mint-100 p-3.5"><BadgeCheck className="size-5 shrink-0 text-mint-700" /><span className="min-w-0 flex-1 text-sm"><b className="block">Constancia de Logros de Aprendizaje</b>Es gratis y sale al momento en la página del Minedu, con las notas desde 2013</span><ExternalLink className="size-4 shrink-0 text-mint-700" /></a>
      {a && grupo(`Sobre ${a.nombres}`, ['ficha', ...(gradoDe(d, a).nivel === 'inicial' ? [] : ['exoneracion' as const]), 'evaluaciones', 'datos', 'cita', 'traslado'])}
      <Exalumnos />
      {cierra.length > 0 && <><Titulo>Anteriores</Titulo>{lista(cierra)}</>}
      <Titulo>Libro de Reclamaciones</Titulo>
      <div className="flex flex-col gap-2">
        {misRec.map((x) => <Fila key={x.codigo} icono={<BookOpenCheck className="size-5" />} color="bg-peach-100 text-peach-700" titulo={mayus(x.tipo)} detalle={`${x.codigo} · ${x.estado === 'respondido' ? 'respondido' : `responden hasta el ${fechaMedia(x.limite)}`}`} onPress={() => setDoc({ tipo: 'reclamo', reclamo: x })} />)}
        <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setLibro(true)}><BookOpenCheck className="size-4" /> {esPrivada ? 'Registrar reclamo o queja' : 'Registrar un reclamo'}</Button>
      </div>
      {pide && <Pedir key={pide.tipo + pide.a.id} {...pide} cerrar={() => setPide(null)} />}
      {ver && <Detalle key={ver} codigo={ver} cerrar={() => setVer('')} />}
      <Hoja abierta={libro} cerrar={() => setLibro(false)} titulo="Libro de Reclamaciones" detalle={`${yo.nombres} ${yo.apellidos} · DNI ${dni}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.reclamar(x, { ...r, monto: r.tipo === 'reclamo' && r.monto ? r.monto : undefined, dni, nombre: `${yo.nombres} ${yo.apellidos}`, alumno: a?.id ?? mios[0]?.alumno ?? dni }), 'Registrado en el libro', (c) => `Código ${c}. Respuesta en máximo ${A.plazoReclamo(d)} días hábiles.`)) { setLibro(false); setR({ tipo: 'reclamo', detalle: '', pedido: '', monto: '' }) } }}>Registrar</Button>}>
        {esPrivada && <><Botonera etiqueta="Tipo" cols={2} valor={r.tipo} onChange={(v) => setR({ ...r, tipo: v })} opciones={[{ id: 'reclamo', t: 'Reclamo' }, { id: 'queja', t: 'Queja' }]} /><p className="-mt-2 text-sm text-muted">{r.tipo === 'reclamo' ? 'Desacuerdo con el servicio o con un cobro.' : 'Malestar con la atención recibida.'}</p></>}
        <Campo id="lr-d" label="Qué pasó" area valor={r.detalle} onChange={(v) => setR({ ...r, detalle: v })} />
        <Campo id="lr-p" label="Qué pides" valor={r.pedido} onChange={(v) => setR({ ...r, pedido: v })} placeholder={esPrivada ? 'Ej.: devolución del cobro' : 'Ej.: que me den una cita'} />
        {esPrivada && r.tipo === 'reclamo' && <Campo id="lr-m" label="Monto en soles" opcional modo="numeric" valor={r.monto} onChange={(v) => setR({ ...r, monto: soloDigitos(v, 5) })} />}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

/** Quien ya no estudia aquí: su certificado se pide igual. */
export function Exalumnos() {
  const { d, dni } = useApp()
  const [de, setDe] = useState<Alumno | null>(null)
  const l = T.exalumnosDe(d, dni)
  if (!l.length) return null
  return <><Titulo>Ya no estudian aquí</Titulo><div className="flex flex-col gap-2">{l.map((a) => <Fila key={a.id} icono={<ScrollText className="size-5" />} titulo={nombreCorto(a)} detalle="Pedir certificado de estudios" derecha={flecha} etiqueta={`Pedir certificado de ${nombreCorto(a)}`} onPress={() => setDe(a)} />)}</div>{de && <Pedir key={de.id} tipo="certificado" a={de} cerrar={() => setDe(null)} />}</>
}
/** Un formulario por trámite. `por`: quien lo registra en ventanilla. */
function Pedir({ tipo, a, cerrar, por, listo }: { tipo: T.TipoTramite; a: Alumno; cerrar: () => void; por?: string; listo?: (c: string) => void }) {
  const { d, dni, hacer, esPrivada } = useApp()
  const z = T.suAnio(d, a.id)
  const x = T.def(tipo)
  const [motivo, setMotivo] = useState('')
  const [archivo, setArchivo] = useState('')
  const tutor = empleado(seccionPor(z, a.seccion)!.tutor)!
  const dias = [1, 2, 3].map((n) => sumarHabiles(d.hoy, n))
  const niveles = tipo === 'certificado' ? T.nivelesCertificado(z, a) : []
  const [f, setF] = useState<Record<string, string>>(tipo === 'ficha' ? Object.fromEntries(T.CAMPOS_FICHA.map((c) => [c.id, T.valorFicha(d, a, c.id)])) : tipo === 'certificado' ? { nivel: niveles.at(-1) ?? '' } : tipo === 'evaluaciones' ? { modo: 'postergar', causa: '', desde: d.hoy, hasta: '' } : tipo === 'cita' ? { dia: dias[0], hora: HORAS[0] } : tipo === 'exoneracion' ? { area: '', tipo: '' } : tipo === 'datos' ? { derecho: '' } : {})
  const pon = (y: Record<string, string>) => setF({ ...f, ...y })
  const enviar = () => {
    const c = hacer((y) => T.pedir(y, dni, { tipo, alumno: a.id, motivo, archivo: archivo || undefined, ...(tipo === 'cita' ? { cita: { fecha: f.dia, hora: f.hora, con: nombreCorto(tutor) } } : Object.keys(f).length ? { datos: f } : {}) }, por), 'Solicitud enviada', (k) => `Código ${k}`)
    if (c) { cerrar(); listo?.(c) }
  }
  const nota = (s: ReactNode, mal?: boolean) => <p className={`rounded-2xl p-3 text-sm ${mal ? 'bg-peach-100 text-peach-700' : 'bg-lav-50 text-muted'}`}>{s}</p>
  const area = f.area && T.anioExonera(d, f.area)
  const cambia = tipo === 'ficha' && ['nombres', 'apellidos', 'nacimiento'].some((k) => f[k] !== T.valorFicha(d, a, k as T.CampoFicha))
  const libros = tipo === 'traslado' ? suyos(d, a.id).filter((p) => p.estado === 'prestado').length : 0
  return (
    <Hoja abierta cerrar={cerrar} titulo={x.t} detalle={`${nombreCorto(a)} · ${T.yaSalio(d, a.id) ? `hasta ${z.anio}, ` : ''}${dondeEstudia(z, a)}`} pie={<Button fullWidth size="lg" onPress={enviar}>{tipo === 'cita' ? 'Pedir cita' : 'Solicitar'}</Button>}>
      {tipo === 'cita' && <><p className="text-sm text-muted">Con {nombreCorto(tutor)}, en su hora de atención.</p><Botonera etiqueta="Día" valor={f.dia} onChange={(v) => pon({ dia: v })} opciones={dias.map((y) => ({ id: y, t: fechaMedia(y) }))} /><Botonera etiqueta="Hora" valor={f.hora} onChange={(v) => pon({ hora: v })} opciones={HORAS.map((h) => ({ id: h, t: h, off: d.tramites.some((t) => t.cita?.fecha === f.dia && t.cita.hora === h && t.cita.con === nombreCorto(tutor) && t.estado !== 'rechazado') }))} /><Campo id="tr-m" label="De qué quieres conversar" valor={motivo} onChange={setMotivo} /></>}
      {x.flujo === 'documento' && <>
        {tipo === 'certificado' && (niveles.length ? <Botonera etiqueta="Nivel" cols={niveles.length} valor={f.nivel} onChange={(v) => pon({ nivel: v })} opciones={niveles.map((n) => ({ id: n, t: NIVEL_NOMBRE[n] }))} /> : nota('Todavía no termina ningún grado.', true))}
        <Campo id="tr-m" label="Para qué lo necesitas" valor={motivo} onChange={setMotivo} />
        {tipo === 'certificado' && nota(<>Incluye los grados que ya terminó. {T.costoDe(d, tipo) ? `Cuesta ${soles(T.costoDe(d, tipo))}, según el reglamento interno, y se paga después de pedirlo.` : 'Es gratis.'}{deudaCertificado(z, a, z.anio).length > 0 && ` Las pensiones que debes de ${z.anio} no lo detienen: solo se retiene el certificado de ${z.anio}.`}</>)}
        {tipo === 'constancia-estudios' && nota('Dice en qué grado estudia y su asistencia a la fecha.')}
        {tipo === 'merito' && nota('Se calcula al cerrar las actas del año, con la tabla del Minedu.')}
      </>}
      {tipo === 'ficha' && <>{T.CAMPOS_FICHA.map((c) => <Campo key={c.id} id={`fi-${c.id}`} label={c.t} tipo={c.id === 'nacimiento' ? 'date' : undefined} modo={c.id === 'celular' ? 'tel' : c.id === 'correo' ? 'email' : undefined} valor={f[c.id]} onChange={(v) => pon({ [c.id]: c.id === 'celular' ? soloDigitos(v, 9) : v })} />)}{cambia && <Archivo nombre="DNI o partida de nacimiento" ayuda="Para cambiar el nombre o la fecha" valor={archivo} onChange={setArchivo} />}{nota('La dirección, el celular y el correo son de la familia: cambian para todos tus hijos.')}</>}
      {tipo === 'exoneracion' && <>
        <Botonera etiqueta="Área" cols={1} valor={f.area} onChange={(v) => pon({ area: v, tipo: '' })} opciones={T.AREAS_EXONERA.map((y) => ({ id: y, t: y }))} />
        {f.area === 'Educación Física' && <><Botonera etiqueta="El impedimento es" valor={f.tipo} onChange={(v) => pon({ tipo: v })} opciones={[{ id: 'total', t: 'Todo el año' }, { id: 'temporal', t: 'Temporal' }, { id: 'parcial', t: 'Parcial' }]} />{f.tipo === 'parcial' && nota('Sigue en clase y se le evalúa, pero sin esfuerzo que ponga en riesgo su salud.')}{f.tipo === 'temporal' && <Campo id="ex-h" label="Hasta cuándo" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.hasta ?? ''} onChange={(v) => pon({ hasta: v })} />}<Campo id="tr-m" label="Qué le impide hacer actividad física" area valor={motivo} onChange={setMotivo} /><Archivo nombre="Documento médico" valor={archivo} onChange={setArchivo} /></>}
        {f.area === 'Educación Religiosa' && nota(area === d.anio ? `Vale para todo ${area}. No necesitas explicar el motivo.` : `Se pide al matricular, así que valdrá para ${area}. No necesitas explicar el motivo.`)}
        {f.area && nota('En esa hora hará otra actividad, que no se califica.')}
      </>}
      {tipo === 'evaluaciones' && <>
        <Botonera etiqueta="Qué necesitas" cols={2} valor={f.modo} onChange={(v) => pon({ modo: v })} opciones={[{ id: 'postergar', t: 'Postergar' }, { id: 'adelantar', t: 'Adelantar' }]} />
        <Elegir label="Motivo" valor={f.causa} onChange={(v) => pon({ causa: v })} opciones={T.CAUSAS.map((y) => ({ id: y, t: y }))} />
        <div className="grid grid-cols-2 gap-2"><Campo id="ev-d" label="Desde" tipo="date" min={d.hoy} valor={f.desde} onChange={(v) => pon({ desde: v })} /><Campo id="ev-h" label="Hasta" tipo="date" min={f.desde || d.hoy} valor={f.hasta} onChange={(v) => pon({ hasta: v })} /></div>
        <Archivo nombre="Documento que lo sustenta" ayuda="Informe médico, pasajes o invitación" valor={archivo} onChange={setArchivo} />
        {f.causa === 'Mudanza al extranjero' && nota('Se puede si ya tiene notas del periodo anterior.')}
      </>}
      {tipo === 'datos' && <>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Qué necesitas">{T.DERECHOS.map((y) => <button key={y.id} type="button" role="radio" aria-checked={f.derecho === y.id} onClick={() => pon({ derecho: y.id })} className={`rounded-[20px] p-3.5 text-left ${f.derecho === y.id ? 'bg-accent text-white' : 'bg-default'}`}><b className="block">{y.t}</b><span className={`text-sm ${f.derecho === y.id ? 'text-white/85' : 'text-muted'}`}>{y.d}</span></button>)}</div>
        {f.derecho && f.derecho !== 'acceso' && <Campo id="tr-m" label={f.derecho === 'cancelacion' ? 'Qué dato y por qué' : 'A qué uso te opones y por qué'} area valor={motivo} onChange={setMotivo} />}
        {f.derecho === 'cancelacion' && nota('Las notas, la asistencia y la matrícula no se borran: la ley obliga a guardarlas.')}
        {nota('Es gratis. Para corregir un dato usa «Cambiar datos de la ficha».')}
      </>}
      {tipo === 'traslado' && <>
        <Campo id="tr-m" label="Colegio de destino" valor={motivo} onChange={setMotivo} />
        {nota(<>El colegio nuevo confirma la vacante, emite la resolución y lo registra en SIAGIE en 72 horas. Hasta entonces {a.nombres} sigue matriculado aquí y puede asistir.</>, true)}
        {libros > 0 && nota(`Antes de irse devuelve ${libros === 1 ? 'un libro' : `${libros} libros`} de la biblioteca.`, true)}
        {esPrivada && <Liquidacion a={a} />}
      </>}
    </Hoja>
  )
}

/** Cuentas al salir: cuota de ingreso en proporción, pagos adelantados, comedor y deuda. */
function Liquidacion({ a }: { a: Alumno }) {
  const { d } = useApp()
  const l = liquidacionDe(d, a)
  if (!l.filas.length) return <p className="text-sm text-muted">No hay cuentas pendientes.</p>
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">Liquidación si sale hoy</p>
      <dl className="flex flex-col gap-1.5 rounded-2xl bg-lav-50 p-3.5 text-sm">
        {l.filas.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="shrink-0 font-semibold tabular">{v < 0 ? '−' : ''}{soles(Math.abs(v))}</dd></div>)}
        <div className="flex justify-between gap-4 border-t border-separator pt-1.5 font-bold"><dt>{l.neto >= 0 ? 'El colegio devuelve' : 'Queda por pagar'}</dt><dd className={`shrink-0 tabular ${l.neto >= 0 ? 'text-mint-700' : 'text-coral-700'}`}>{soles(Math.abs(l.neto))}</dd></div>
      </dl>
      <p className="mt-1.5 text-xs text-muted">Una deuda no impide el traslado.</p>
    </div>
  )
}

// ---------- Detalle, con lo que cada quien puede hacer ----------
function Detalle({ codigo, cerrar }: { codigo: string; cerrar: () => void }) {
  const { d, rol, dni, yo, hacer, esPrivada } = useApp()
  const t = d.tramites.find((x) => x.codigo === codigo)
  const [modo, setModo] = useState<'' | 'observar' | 'corregir' | 'si' | 'no' | 'resolucion' | 'salida' | 'anular'>('')
  const [texto, setTexto] = useState('')
  const [archivo, setArchivo] = useState('')
  const [res, setRes] = useState({ numero: '', fecha: d.hoy })
  const [pagar, setPagar] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!t) return null
  const a = alumnoPor(d, t.alumno)!
  const quien = nombreCorto(yo)
  const mio = rol === 'apoderado' && t.solicita === dni
  const x = t.datos ?? {}
  const def = T.def(t.tipo)
  const emi = T.emitidoDe(d, t.codigo)
  const fin = (ok: unknown) => { if (ok !== null) { setModo(''); setTexto(''); setArchivo('') } }
  const ver = () => { setDoc(docDe(t)); if (mio) hacer((y) => T.abrir(y, codigo)) }
  const falta = t.costo && !t.pago && T.abierto(t)
  const filas: [string, ReactNode][] = [
    ['Estudiante', `${nombreCorto(a)}, ${dondeEstudia(T.suAnio(d, a.id), a)}`], [def.flujo === 'traslado' ? 'Colegio nuevo' : t.tipo === 'cita' ? 'Tema' : 'Motivo', t.motivo], ['Nivel', x.nivel && NIVEL_NOMBRE[x.nivel as 'primaria']],
    ...(t.tipo === 'exoneracion' ? [['Área', x.area], ['Impedimento', { total: 'Todo el año', temporal: `Hasta el ${x.hasta ? fechaMedia(x.hasta) : ''}`, parcial: 'Parcial' }[x.tipo] ?? '']] as [string, ReactNode][] : []),
    ...(t.tipo === 'evaluaciones' ? [['Pide', mayus(x.modo)], ['Causa', x.causa], ['Fechas', `${fechaCorta(x.desde)} al ${fechaCorta(x.hasta)}`]] as [string, ReactNode][] : []),
    ...(t.tipo === 'datos' ? [['Pide', T.DERECHOS.find((k) => k.id === x.derecho)?.t]] as [string, ReactNode][] : []),
    ...(t.tipo === 'ficha' ? T.CAMPOS_FICHA.filter((k) => x[k.id]).map((k) => [k.t, k.id === 'nacimiento' ? fechaDoc(x[k.id]) : x[k.id]] as [string, ReactNode]) : []),
    ['Resolución', x.numero && `${x.numero}, ${fechaMedia(x.emitida)}`], ['Documento', t.archivo], ['Costo', t.costo && `${soles(t.costo)}${t.pago ? `, pagado. ${t.pago.boleta}` : ''}`], ['Cita', t.cita && `${mayus(fechaMedia(t.cita.fecha))}, ${t.cita.hora}`],
    ['Plazo', T.abierto(t) && t.estado !== 'observado' ? fechaMedia(t.limite) : undefined], ['Código de verificación', emi && !emi.anulado ? <span className="tabular">{emi.codigo.slice(0, 4)}-{emi.codigo.slice(4)}</span> : undefined],
  ]
  const boton = (l: string, f: () => void, otro?: boolean, off?: boolean) => <Button key={l} size="lg" className="flex-1" variant={otro ? 'secondary' : 'primary'} isDisabled={off} onPress={f}>{l}</Button>
  const botones: ReactNode[] = []
  if (modo === '') {
    if (conDoc(t)) botones.push(boton('Ver documento', ver))
    if (mio && falta) botones.push(boton(`Pagar ${soles(t.costo!)}`, () => setPagar(true)))
    if (mio && t.estado === 'observado') botones.push(boton('Corregir', () => setModo('corregir')))
    if (t.tipo === 'traslado' && ['recibido', 'en proceso'].includes(t.estado) && !x.numero && (mio || rol === 'secretaria')) botones.push(boton('Subir resolución', () => setModo('resolucion'), rol === 'secretaria' && t.estado === 'recibido'))
    if (rol === 'secretaria') {
      if (t.estado === 'recibido' && ['documento', 'ficha'].includes(def.flujo)) botones.push(boton('Pedir algo más', () => setModo('observar'), true))
      if (t.estado === 'recibido' && def.flujo === 'documento') botones.push(falta ? boton(`Cobrar ${soles(t.costo!)}`, () => setPagar(true)) : boton('Enviar a firmar', () => hacer((y) => T.preparar(y, codigo, quien), 'Enviado a dirección', 'La familia lo verá cuando esté firmado.')))
      if (t.estado === 'recibido' && def.flujo === 'ficha') botones.push(boton('Cambiar la ficha', () => hacer((y) => T.aplicarFicha(y, codigo, quien), 'Ficha y SIAGIE actualizados', (n) => (n ? n === 1 ? 'Un documento firmado dejó de valer: llevaba el nombre anterior.' : `${n} documentos firmados dejaron de valer: llevaban el nombre anterior.` : ''))))
      if (t.tipo === 'traslado' && t.estado === 'recibido') botones.push(boton('Entregar documentos', () => hacer((y) => T.alistarSalida(y, codigo, quien), 'Documentos entregados', 'Sigue matriculado hasta que llegue la resolución.')))
      if (t.tipo === 'traslado' && x.numero && T.abierto(t)) botones.push(boton('Registrar salida', () => setModo('salida')))
    }
    if (rol === 'direccion') {
      if (t.estado === 'por firmar') botones.push(boton('Devolver', () => setModo('observar'), true), boton('Firmar', () => hacer((y) => T.firmar(y, [codigo], quien), 'Documento firmado', 'La familia ya lo puede descargar.')))
      if (def.flujo === 'decision' && t.estado === 'recibido') botones.push(boton('No aprobar', () => setModo('no'), true), boton(t.tipo === 'datos' ? 'Responder' : 'Aprobar', () => setModo('si')))
      if (emi && !emi.anulado && ['listo', 'entregado'].includes(t.estado)) botones.unshift(boton('Anular', () => setModo('anular'), true))
    }
  } else {
    botones.push(boton('Volver', () => setModo(''), true))
    const hecho = { observar: () => fin(hacer((y) => T.observar(y, codigo, texto, quien), 'La familia ya sabe qué falta')), corregir: () => fin(hacer((y) => T.subsanar(y, codigo, dni, { texto, archivo }), 'Enviado otra vez')), si: () => fin(hacer((y) => T.decidir(y, codigo, true, texto, quien), t.tipo === 'datos' ? 'Respuesta enviada' : 'Aprobado con resolución', 'La familia recibió el aviso.')), no: () => fin(hacer((y) => T.decidir(y, codigo, false, texto, quien), 'Respuesta enviada')), resolucion: () => fin(hacer((y) => T.subirResolucion(y, codigo, { ...res, archivo }, quien), 'Resolución recibida', mio ? 'Secretaría registrará la salida.' : '')), salida: () => fin(hacer((y) => T.cerrarTraslado(y, codigo, quien), 'Salida registrada', `La vacante de ${dondeEstudia(d, a)} quedó libre.`)), anular: () => fin(hacer((y) => T.anularDocumento(y, emi!.codigo, texto, quien), 'Documento anulado')) }[modo]
    botones.push(boton({ observar: 'Enviar', corregir: 'Enviar', si: t.tipo === 'datos' ? 'Enviar respuesta' : 'Aprobar', no: 'Enviar respuesta', resolucion: 'Enviar', salida: 'Registrar salida', anular: 'Anular' }[modo], hecho))
  }
  return <>
    <Hoja abierta={!doc && !pagar} cerrar={cerrar} titulo={def.t} detalle={`${t.codigo}${t.ventanilla ? ' · en ventanilla' : ''}`} pie={botones.length ? botones : undefined}>
      {modo === '' ? <>
        <div className="flex items-center justify-between gap-3"><Estado t={t} />{t.resolucion && <span className="text-sm font-semibold">{t.resolucion}</span>}</div>
        {t.respuesta && <p className={`rounded-2xl p-3.5 text-sm ${['observado', 'rechazado'].includes(t.estado) ? 'bg-coral-100 text-coral-700' : 'bg-mint-100'}`}>{t.respuesta}</p>}
        {emi?.anulado && <p className="rounded-2xl bg-coral-100 p-3.5 text-sm text-coral-700">Este documento ya no vale: {emi.anulado.charAt(0).toLowerCase() + emi.anulado.slice(1)}.</p>}
        <Datos2 filas={filas.map(([k, v]) => [k, v || undefined])} />
        {t.tipo === 'ficha' && t.estado === 'recibido' && rol === 'secretaria' && <div><p className="mb-1.5 text-sm font-medium">Ahora dice</p><Datos2 filas={T.CAMPOS_FICHA.filter((k) => x[k.id]).map((k) => [k.t, T.valorFicha(d, a, k.id)])} /></div>}
        {rol !== 'apoderado' && def.flujo === 'documento' && ['recibido', 'por firmar'].includes(t.estado) && <Button fullWidth variant="secondary" onPress={() => setDoc(docDe(t))}><FileText className="size-4" /> Vista previa</Button>}
        {t.tipo === 'traslado' && T.abierto(t) && esPrivada && rol !== 'direccion' && <Liquidacion a={a} />}
        {t.pasos && <div><p className="mb-1.5 text-sm font-medium">Qué ha pasado</p><ol className="flex flex-col gap-2 border-l-2 border-lav-200 pl-3.5 text-sm">{t.pasos.map((p, i) => <li key={i}><span className="block">{p.texto}</span><span className="text-xs text-muted">{mayus(fechaMedia(p.fecha))}, {p.hora} · {p.quien}</span></li>)}</ol></div>}
        {mio && T.abierto(t) && !t.pago && t.tipo !== 'traslado' && <button type="button" onClick={() => { if (hacer((y) => T.desistir(y, codigo, dni), 'Pedido retirado')) cerrar() }} className="h-10 text-sm font-semibold text-lav-600">Ya no lo necesito</button>}
      </> : <>
        {modo === 'resolucion' && <><p className="text-sm text-muted">La emite {t.motivo}. En un colegio privado puede ser otro documento donde conste el traslado.</p><Campo id="rs-n" label="Número" placeholder="RD 045-2027" valor={res.numero} onChange={(v) => setRes({ ...res, numero: v })} /><Campo id="rs-f" label="Fecha" tipo="date" max={d.hoy} valor={res.fecha} onChange={(v) => setRes({ ...res, fecha: v })} /><Archivo nombre="Documento" valor={archivo} onChange={setArchivo} /></>}
        {modo === 'salida' && <><p className="text-sm">{nombreCorto(a)} deja de figurar en {dondeEstudia(d, a)} desde hoy, con la resolución {x.numero}.</p>{esPrivada && <Liquidacion a={a} />}</>}
        {modo === 'corregir' && <><p className="rounded-2xl bg-coral-100 p-3.5 text-sm text-coral-700">{t.respuesta}</p><Archivo nombre="Documento" valor={archivo} onChange={setArchivo} /><Campo id="tr-x" label="Respuesta" opcional area valor={texto} onChange={setTexto} /></>}
        {['observar', 'si', 'no', 'anular'].includes(modo) && <Campo id="tr-x" area valor={texto} onChange={setTexto} label={{ observar: 'Qué falta o qué se debe corregir', si: t.tipo === 'exoneracion' ? 'Qué hará en esa hora' : t.tipo === 'evaluaciones' ? 'Cómo y cuándo se le evaluará' : 'Respuesta para la familia', no: 'Por qué no se aprueba', anular: 'Por qué se anula' }[modo as 'si']} ayuda={modo === 'si' && t.tipo === 'exoneracion' ? 'Una actividad que no se califica' : undefined} />}
      </>}
    </Hoja>
    {t.costo && <HojaPago caja={rol === 'secretaria'} abierta={pagar} cerrar={() => setPagar(false)} titulo={def.t} detalle={nombreCorto(a)} total={t.costo} codigo={t.codigo.replace(/\D/g, '')} pagar={(m) => { hacer((y) => T.pagarTramite(y, codigo, m, rol === 'secretaria'), 'Pago registrado', (b) => `Boleta ${b}`); setPagar(false) }} />}
    <Documento doc={doc} cerrar={() => setDoc(null)} />
  </>
}

// ---------- Secretaría y dirección ----------
type Vista = 'atender' | 'firmar' | 'todos' | 'reclamos'
function Colegio() {
  const { d, rol, yo, esPrivada, param, hacer } = useApp()
  const dir = rol === 'direccion'
  const mias = d.tramites.filter((t) => alumnoPor(d, t.alumno) && (dir ? T.deDireccion(t) && t.estado !== 'por firmar' : T.deSecretaria(t))).sort((x, y) => x.limite.localeCompare(y.limite))
  const firmas = d.tramites.filter((t) => t.estado === 'por firmar' && alumnoPor(d, t.alumno)).sort((x, y) => x.limite.localeCompare(y.limite))
  const recl = dir && !esPrivada ? d.reclamos.filter((r) => r.estado === 'pendiente').length : 0
  const [vista, setVista] = useState<Vista>(param === 'firmar' || param === 'reclamos' || param === 'todos' ? param : param.startsWith('LR-') ? 'reclamos' : dir && firmas.length && !mias.length ? 'firmar' : 'atender')
  const [q, setQ] = useState('')
  const [id, setId] = useState(param.startsWith('TR-') ? param : '')
  const [sel, setSel] = useState<string[] | null>(null)
  const [nuevo, setNuevo] = useState(param.startsWith('nuevo:') ? { a: param.slice(6), tipo: '' as T.TipoTramite | '' } : null)
  const elegidos = (sel ?? firmas.map((t) => t.codigo)).filter((c) => firmas.some((t) => t.codigo === c))
  const todos = (q.trim() ? T.buscarTramite(d, q) : d.tramites).filter((t) => t.tipo !== 'cita' && alumnoPor(d, t.alumno))
  const fila = (t: Tramite) => { const a = alumnoPor(d, t.alumno)!; const I = ICONO[t.tipo as T.TipoTramite]; return <Fila key={t.codigo} icono={<I className="size-5" />} titulo={T.nombreTramite(t.tipo)} detalle={<>{nombreCorto(a)} · {dondeEstudia(T.suAnio(d, a.id), a)}<span className="block">{t.costo && !t.pago && T.abierto(t) ? 'Falta el pago' : t.tipo === 'traslado' && t.estado === 'en proceso' ? (t.datos?.numero ? 'Llegó la resolución' : 'Espera al colegio nuevo') : T.abierto(t) && t.estado !== 'observado' ? mayus(plazo(d.hoy, t.limite)) : fechaMedia(t.fecha)}</span></>} derecha={<Estado t={t} />} etiqueta={`Abrir ${T.nombreTramite(t.tipo)} de ${nombreCorto(a)}`} onPress={() => setId(t.codigo)} /> }
  const al = nuevo?.a ? alumnoPor(d, nuevo.a) : undefined
  return (
    <Pantalla encabezado={<Encabezado titulo="Trámites" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'atender', t: `${dir ? 'Por decidir' : 'Por atender'} (${mias.length})` }, ...(dir ? [{ id: 'firmar' as const, t: `Por firmar (${firmas.length})` }] : []), { id: 'todos', t: 'Todos' }, ...(dir && !esPrivada ? [{ id: 'reclamos' as const, t: `Reclamos (${recl})` }] : [])]} />
      {vista === 'atender' && <div className="mt-3 flex flex-col gap-2">{mias.map(fila)}{!mias.length && <Vacio dibujo>{dir ? 'No hay pedidos por decidir.' : 'No hay trámites por atender.'}</Vacio>}</div>}
      {vista === 'firmar' && <>
        <div className="mt-3 flex flex-col gap-2">{firmas.map((t) => { const a = alumnoPor(d, t.alumno)!; const si = elegidos.includes(t.codigo); return <div key={t.codigo} className={`flex items-center gap-3 ${caja}`}><Checkbox aria-label={`Elegir ${T.nombreTramite(t.tipo)} de ${nombreCorto(a)}`} isSelected={si} onChange={(v) => setSel(v ? [...elegidos, t.codigo] : elegidos.filter((c) => c !== t.codigo))}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content></Checkbox><button type="button" onClick={() => setId(t.codigo)} className="min-w-0 flex-1 text-left"><span className="block font-semibold leading-snug">{T.nombreTramite(t.tipo)}</span><span className="block text-sm text-muted">{nombreCorto(a)} · {plazo(d.hoy, t.limite)}</span></button>{flecha}</div> })}{!firmas.length && <Vacio dibujo>No hay documentos por firmar.</Vacio>}</div>
        {firmas.length > 0 && <Button fullWidth size="lg" className="mt-3" isDisabled={!elegidos.length} onPress={() => hacer((x) => T.firmar(x, elegidos, nombreCorto(yo)), (n) => (n === 1 ? 'Documento firmado' : `${n} documentos firmados`), 'Las familias ya los pueden descargar.')}>{elegidos.length === 1 ? 'Firmar el documento' : `Firmar ${elegidos.length} documentos`}</Button>}
        <p className="mt-3 text-xs text-muted">Cada documento sale con un código para comprobar que es auténtico. En el sistema real se usa la firma digital de dirección.</p>
      </>}
      {vista === 'todos' && <><SearchField aria-label="Buscar trámite" value={q} onChange={setQ} className="mt-3"><SearchField.Group><SearchField.SearchIcon><Search className="size-4" /></SearchField.SearchIcon><SearchField.Input placeholder="Código, alumno o trámite" /><SearchField.ClearButton /></SearchField.Group></SearchField><div className="mt-3 flex flex-col gap-2">{todos.slice(0, 40).map(fila)}{!todos.length && <Vacio>Ningún trámite coincide.</Vacio>}</div></>}
      {vista === 'reclamos' && <div className="mt-3"><Reclamos /></div>}
      {!dir && vista !== 'todos' && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setNuevo({ a: '', tipo: '' })}><ArrowRightLeft className="size-4" /> Registrar en ventanilla</Button>}
      {id && <Detalle key={id} codigo={id} cerrar={() => setId('')} />}
      <Hoja abierta={!!nuevo && !nuevo.tipo} cerrar={() => setNuevo(null)} titulo="Registrar en ventanilla" detalle="Para quien no usa la aplicación">
        <BuscarAlumno alumnos={alumnosDelAnio(d)} valor={nuevo?.a ?? ''} onChange={(v) => setNuevo({ a: v, tipo: '' })} />
        {al && T.TRAMITES.filter((x) => x.id !== 'cita' && x.id !== 'datos').map((x) => <Fila key={x.id} titulo={x.t} derecha={flecha} onPress={() => setNuevo({ a: al.id, tipo: x.id })} />)}
      </Hoja>
      {al && nuevo?.tipo && <Pedir key={nuevo.tipo + al.id} tipo={nuevo.tipo} a={al} por={nombreCorto(yo)} cerrar={() => setNuevo(null)} listo={(c) => setId(c)} />}
    </Pantalla>
  )
}

// ---------- Docente ----------
function Citas() {
  const { d, dni, yo, hacer } = useApp()
  const [filtro, setFiltro] = useState<'abiertos' | 'cerrados'>('abiertos')
  const l = d.tramites.filter((t) => { const a = alumnoPor(d, t.alumno); return a && t.tipo === 'cita' && seccionPor(d, a.seccion)!.tutor === dni })
  const ver = l.filter((t) => T.abierto(t) === (filtro === 'abiertos'))
  const quien = nombreCorto(yo)
  return (
    <Pantalla encabezado={<Encabezado titulo="Citas con familias" />}>
      <Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'abiertos', t: `Por atender (${l.filter(T.abierto).length})` }, { id: 'cerrados', t: 'Atendidas' }]} />
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio dibujo>Las citas que pidan las familias aparecen aquí.</Vacio>}
        {ver.map((t) => <div key={t.codigo} className={caja}><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{nombreCorto(alumnoPor(d, t.alumno)!)}</p><p className="text-sm text-muted">{mayus(fechaMedia(t.cita!.fecha))}, {t.cita!.hora}</p><p className="mt-1 text-sm">“{t.motivo}”</p></div><Estado t={t} /></div>{T.abierto(t) && <div className="mt-3 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" onPress={() => hacer((x) => T.responderCita(x, t.codigo, false, quien), 'La familia elegirá otra fecha')}>Otra fecha</Button><Button fullWidth onPress={() => hacer((x) => T.responderCita(x, t.codigo, true, quien), 'Cita confirmada')}>Confirmar</Button></div>}</div>)}
      </div>
    </Pantalla>
  )
}

// ---------- Avisos en el inicio de dirección ----------
export function AvisoTramites() {
  const { d, ir } = useApp()
  const l = d.tramites.filter((t) => alumnoPor(d, t.alumno))
  const [f, p, v] = [l.filter((t) => t.estado === 'por firmar').length, l.filter((t) => T.deDireccion(t) && t.estado !== 'por firmar').length, l.filter((t) => T.deSecretaria(t) && T.vencido(d, t)).length]
  const fila = (n: number, t: string, det: string, r: string, c: string) => n > 0 && <Fila key={t} icono={n} color={c} titulo={t} detalle={det} derecha={flecha} onPress={() => ir('tramites', r)} />
  return <>{fila(f, f === 1 ? 'Documento por firmar' : 'Documentos por firmar', 'Constancias y certificados', 'firmar', 'bg-lav-100 text-lav-600')}{fila(p, p === 1 ? 'Pedido por decidir' : 'Pedidos por decidir', 'Exoneraciones, evaluaciones o datos', 'atender', 'bg-sky-100 text-sky-700')}{fila(v, v === 1 ? 'Trámite atrasado' : 'Trámites atrasados', 'En secretaría', 'todos', 'bg-coral-100 text-coral-700')}</>
}

// ---------- Consulta abierta ----------
export function Verificar() {
  const { d, ir, sesion, nombreColegio } = useApp()
  const [f, setF] = useState({ codigo: '', dni: '' })
  const [r, setR] = useState<ReturnType<typeof T.verificar> | undefined>(undefined)
  const e = d.emitidos.find((x) => !x.anulado)
  const poner = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setR(undefined) }
  return (
    <Pantalla sinNav encabezado={<Encabezado titulo="Verificar" atras={() => ir(sesion ? 'inicio' : 'bienvenida')} />}>
      <h1 className="text-[26px] font-extrabold leading-tight">¿Es auténtico?</h1><p className="mt-1 text-sm text-muted">Comprueba que una constancia o un certificado lo firmó {nombreColegio}.</p>
      <form className="mt-4 flex flex-col gap-3" onSubmit={(x) => { x.preventDefault(); setR(T.verificar(d, f.codigo, f.dni)) }}>
        <Campo id="vf-c" label="Código de verificación" placeholder="8 letras y números" valor={f.codigo} onChange={(v) => poner({ codigo: v.toUpperCase().slice(0, 9) })} />
        <Campo id="vf-d" label="DNI del estudiante" modo="numeric" valor={f.dni} onChange={(v) => poner({ dni: soloDigitos(v, 8) })} />
        <Button type="submit" fullWidth size="lg" isDisabled={f.codigo.replace(/\W/g, '').length < 8 || f.dni.length < 8}>Verificar</Button>
      </form>
      <div aria-live="polite">{r === null && <div className="mt-4 rounded-[28px] bg-coral-100 p-5"><ShieldX className="size-8 text-coral-700" /><p className="mt-2 text-[20px] font-extrabold">No encontramos ese documento</p><p className="mt-1 text-sm">Revisa el código y el DNI. Si están bien, el documento no es de este colegio.</p></div>}
        {r && <div className={`mt-4 rounded-[28px] p-5 ${r.anulado ? 'bg-peach-100' : 'bg-mint-100'}`}>{r.anulado ? <ShieldX className="size-8 text-peach-700" /> : <BadgeCheck className="size-8 text-mint-700" />}<p className="mt-2 text-[20px] font-extrabold">{r.anulado ? 'Ya no vale' : 'Es auténtico'}</p>{r.anulado && <p className="text-sm font-semibold text-peach-700">{r.anulado}</p>}<div className="mt-3"><Datos2 filas={[['Documento', T.nombreTramite(r.tipo)], ['Estudiante', r.nombre], ['Grado', r.donde], [r.tipo === 'certificado' ? 'Nivel' : 'Detalle', r.extra], ['Fecha', fechaDoc(r.fecha)], ['Firma', r.firma]]} /></div>{!r.anulado && <p className="mt-3 text-sm">Compara estos datos con el papel. Muestra la situación en esa fecha.</p>}</div>}</div>
      {e && <p className="mt-4 text-xs text-muted">En la prueba: código {e.codigo} y DNI {e.alumno}.</p>}
    </Pantalla>
  )
}
