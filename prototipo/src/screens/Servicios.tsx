import { useMemo, useState } from 'react'
import { Alert, Button, Chip, ProgressBar } from '@heroui/react'
import { BookOpenCheck, CalendarDays, FileBadge, FileText, Info, LogOut, NotebookPen, ScrollText, Send, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { fechaMedia, mayus, relativa, semilla, soles, soloDigitos, sumarHabiles, mesEscolar } from '../dominio/base'
import { NIVEL_NOMBRE, NIVELES, SECCIONES_DOCENTE, empleado } from '../dominio/catalogo'
import { alumnoPor, alumnosDe2027, cobranza, cuotas, dondeEstudia, gradoDe, nombreCorto, plazo, seccionPor } from '../dominio/reglas'
import type { EstadoTramite, Incidencia, Reclamo, Tramite } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusAlcancia } from '../components/Ilustraciones'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, SelectorSede, Titulo, Vacio } from '../components/ui'

const ICONO = { 'constancia-estudios': FileText, 'constancia-matricula': FileBadge, certificado: ScrollText, cita: CalendarDays, traslado: LogOut }
const COLOR: Record<EstadoTramite, 'default' | 'accent' | 'success' | 'warning' | 'danger'> = { recibido: 'default', 'en proceso': 'warning', listo: 'success', entregado: 'success', rechazado: 'danger' }
const HORAS = ['2:00 p. m.', '2:45 p. m.', '3:30 p. m.']

// ---------- Trámites ----------
export function Tramites() {
  const { rol } = useApp()
  return rol === 'apoderado' ? <TramitesFamilia /> : <TramitesColegio />
}

function TramitesFamilia() {
  const { d, dni, yo, alumno, hacer, esPrivada, param } = useApp()
  const a = alumno!
  const [tipo, setTipo] = useState('')
  const [motivo, setMotivo] = useState('')
  const dias = [1, 2, 3].map((n) => sumarHabiles(d.hoy, n))
  const [dia, setDia] = useState(dias[0])
  const [hora, setHora] = useState(HORAS[0])
  const [libro, setLibro] = useState(param === 'libro')
  const [r, setR] = useState({ tipo: 'reclamo' as Reclamo['tipo'], detalle: '', pedido: '', monto: '' })
  const [doc, setDoc] = useState<Doc | null>(null)
  const def = A.TRAMITES.find((t) => t.id === tipo)
  const tutor = empleado(seccionPor(d, a.seccion)!.tutor)!
  const mios = d.tramites.filter((t) => t.solicita === dni)
  const misRec = d.reclamos.filter((x) => x.dni === dni)
  const abrirDoc = (t: Tramite) => { setDoc({ tipo: t.tipo as 'constancia-estudios', alumno: t.alumno, codigo: t.codigo }); if (t.estado === 'listo') hacer((x) => A.moverTramite(x, t.codigo, 'entregado')) }
  return (
    <Pantalla encabezado={<Encabezado titulo="Trámites" />}>
      <SelectorHijo />
      <Titulo>¿Qué necesitas?</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        {A.TRAMITES.map((t) => { const I = ICONO[t.id]; return <button key={t.id} type="button" onClick={() => { setTipo(t.id); setMotivo('') }} className="flex flex-col items-start rounded-[22px] bg-white p-4 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><I className="size-5" aria-hidden="true" /></span><span className="mt-3 font-semibold leading-snug">{t.t}</span><span className="mt-0.5 text-xs text-muted">{t.d}</span></button> })}
      </div>
      <Titulo>Mis solicitudes</Titulo>
      <div className="flex flex-col gap-2">
        {!mios.length && <Vacio>Aún no tienes solicitudes.</Vacio>}
        {mios.map((t) => (
          <Fila key={t.codigo} titulo={A.nombreTramite(t.tipo)} detalle={<>{alumnoPor(d, t.alumno)?.nombres} · {t.codigo}<span className="block">{t.cita ? `${mayus(fechaMedia(t.cita.fecha))}, ${t.cita.hora} con ${t.cita.con}` : t.respuesta ?? (['recibido', 'en proceso'].includes(t.estado) ? `Lista hasta el ${fechaMedia(t.limite)}` : relativa(t.fecha, d.hoy))}</span></>}
            derecha={['listo', 'entregado'].includes(t.estado) && !['cita', 'traslado'].includes(t.tipo) ? <Button size="sm" onPress={() => abrirDoc(t)}>Ver</Button> : <Chip size="sm" variant="soft" color={COLOR[t.estado]}>{t.tipo === 'cita' && t.estado === 'listo' ? 'Confirmada' : mayus(t.estado)}</Chip>} />
        ))}
      </div>
      {esPrivada && (
        <>
          <Titulo>Libro de Reclamaciones</Titulo>
          <div className="flex flex-col gap-2">
            {misRec.map((x) => <Fila key={x.codigo} icono={<BookOpenCheck className="size-5" />} color="bg-peach-100 text-peach-700" titulo={mayus(x.tipo)} detalle={`${x.codigo} · ${x.estado === 'respondido' ? 'respondido' : `responden hasta el ${fechaMedia(x.limite)}`}`} onPress={() => setDoc({ tipo: 'reclamo', reclamo: x })} />)}
            <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setLibro(true)}><BookOpenCheck className="size-4" /> Registrar reclamo o queja</Button>
          </div>
        </>
      )}
      <Hoja abierta={!!def} cerrar={() => setTipo('')} titulo={def?.t} detalle={`${nombreCorto(a)} · ${dondeEstudia(d, a)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.solicitarTramite(x, dni, a.id, tipo, motivo, tipo === 'cita' ? { fecha: dia, hora, con: nombreCorto(tutor) } : undefined), 'Solicitud enviada', (c) => `Código ${c}`)) setTipo('') }}>{tipo === 'cita' ? 'Pedir cita' : 'Solicitar'}</Button>}>
        {tipo === 'cita' && <><p className="text-sm text-muted">Con {nombreCorto(tutor)}, en su hora de atención.</p><Botonera etiqueta="Día" valor={dia} onChange={setDia} opciones={dias.map((x) => ({ id: x, t: fechaMedia(x) }))} /><Botonera etiqueta="Hora" valor={hora} onChange={setHora} opciones={HORAS.map((h) => ({ id: h, t: h, off: d.tramites.some((t) => t.cita?.fecha === dia && t.cita.hora === h && t.cita.con === nombreCorto(tutor) && t.estado !== 'rechazado') }))} /></>}
        <Campo id="tr-m" label={tipo === 'traslado' ? 'Colegio de destino' : tipo === 'cita' ? 'De qué quieres conversar' : 'Para qué la necesitas'} valor={motivo} onChange={setMotivo} />
        {tipo === 'traslado' && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">El colegio de destino debe confirmar la vacante y registrar el traslado en SIAGIE. Aquí {a.nombres} deja de figurar cuando secretaría lo atienda.</p>}
      </Hoja>
      <Hoja abierta={libro} cerrar={() => setLibro(false)} titulo="Libro de Reclamaciones" detalle={`${yo.nombres} ${yo.apellidos} · DNI ${dni}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.reclamar(x, { ...r, monto: r.tipo === 'reclamo' && r.monto ? r.monto : undefined, dni, nombre: `${yo.nombres} ${yo.apellidos}`, alumno: a.id }), 'Registrado en el libro', (c) => `Código ${c}. Respuesta en máximo 15 días hábiles.`)) { setLibro(false); setR({ tipo: 'reclamo', detalle: '', pedido: '', monto: '' }) } }}>Registrar</Button>}>
        <Botonera etiqueta="Tipo" cols={2} valor={r.tipo} onChange={(v) => setR({ ...r, tipo: v })} opciones={[{ id: 'reclamo', t: 'Reclamo' }, { id: 'queja', t: 'Queja' }]} />
        <p className="-mt-2 text-sm text-muted">{r.tipo === 'reclamo' ? 'Desacuerdo con el servicio o con un cobro.' : 'Malestar con la atención recibida.'}</p>
        <Campo id="lr-d" label="Qué pasó" area valor={r.detalle} onChange={(v) => setR({ ...r, detalle: v })} />
        <Campo id="lr-p" label="Qué pides" valor={r.pedido} onChange={(v) => setR({ ...r, pedido: v })} placeholder="Ej.: devolución del cobro" />
        {r.tipo === 'reclamo' && <Campo id="lr-m" label="Monto en soles" opcional modo="numeric" valor={r.monto} onChange={(v) => setR({ ...r, monto: soloDigitos(v, 5) })} />}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

function TramitesColegio() {
  const { d, rol, dni, hacer } = useApp()
  const docente = rol === 'docente'
  const [filtro, setFiltro] = useState<'abiertos' | 'cerrados'>('abiertos')
  const [doc, setDoc] = useState<Doc | null>(null)
  const mios = d.tramites.filter((t) => { const a = alumnoPor(d, t.alumno); return a && (docente ? t.tipo === 'cita' && seccionPor(d, a.seccion)!.tutor === dni : t.tipo !== 'cita') })
  const abierto = (t: Tramite) => ['recibido', 'en proceso'].includes(t.estado)
  const ver = mios.filter((t) => abierto(t) === (filtro === 'abiertos')).sort((x, y) => x.limite.localeCompare(y.limite))
  return (
    <Pantalla encabezado={<Encabezado titulo={docente ? 'Citas con familias' : 'Trámites'} />}>
      <Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'abiertos', t: `Por atender (${mios.filter(abierto).length})` }, { id: 'cerrados', t: 'Atendidos' }]} />
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio dibujo>{docente ? 'Las citas que pidan las familias aparecen aquí.' : 'No hay trámites en esta lista.'}</Vacio>}
        {ver.map((t) => {
          const a = alumnoPor(d, t.alumno)!
          return (
            <div key={t.codigo} className="rounded-[22px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{docente ? nombreCorto(a) : A.nombreTramite(t.tipo)}</p><p className="text-sm text-muted">{docente ? `${mayus(fechaMedia(t.cita!.fecha))}, ${t.cita!.hora}` : `${nombreCorto(a)} · ${dondeEstudia(d, a)}`}</p><p className="mt-1 text-sm">“{t.motivo}”</p></div><Chip size="sm" variant="soft" color={abierto(t) && t.limite <= d.hoy ? 'danger' : COLOR[t.estado]}>{abierto(t) && !docente ? plazo(d.hoy, t.limite) : mayus(t.estado === 'listo' && docente ? 'confirmada' : t.estado)}</Chip></div>
              {abierto(t) && (
                <div className="mt-3 flex gap-2">
                  {docente ? (
                    <><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'rechazado', 'No es posible en ese horario. Pide otra fecha.'), 'La familia elegirá otra fecha')}>Otra fecha</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'listo'), 'Cita confirmada')}>Confirmar</Button></>
                  ) : t.tipo === 'traslado' ? (
                    <Button size="sm" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'listo', 'Traslado atendido. La ficha única y la constancia están disponibles.'), 'Traslado registrado', `${nombreCorto(a)} dejó de figurar en ${dondeEstudia(d, a)}.`)}>Registrar salida</Button>
                  ) : (
                    <><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setDoc({ tipo: t.tipo as 'certificado', alumno: t.alumno, codigo: t.codigo }); if (t.estado === 'recibido') hacer((x) => A.moverTramite(x, t.codigo, 'en proceso')) }}>Revisar documento</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'listo'), 'Documento emitido', 'La familia ya lo puede ver en la app.')}>Emitir</Button></>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

// ---------- Convivencia escolar ----------
const TIPO: Record<Incidencia['tipo'], { t: string; c: 'danger' | 'warning' | 'default' | 'accent' }> = { violencia: { t: 'Violencia escolar', c: 'danger' }, conducta: { t: 'Conducta', c: 'warning' }, accidente: { t: 'Accidente', c: 'default' }, otro: { t: 'Otro', c: 'accent' } }
export function Convivencia() {
  const { d, rol, dni, yo, hacer, secciones } = useApp()
  const quien = nombreCorto(yo)
  const docente = rol === 'docente'
  const misSec = (SECCIONES_DOCENTE[dni] ?? []).map((x) => x.seccion)
  const visibles = d.incidencias.filter((i) => seccionPor(d, i.seccion) && (!docente || misSec.includes(i.seccion) || i.registra === quien))
  const [filtro, setFiltro] = useState<'abiertas' | 'cerradas'>('abiertas')
  const [nueva, setNueva] = useState(false)
  const [id, setId] = useState('')
  const [texto, setTexto] = useState('')
  const VACIA = { tipo: 'conducta' as Incidencia['tipo'], alumnos: [] as string[], descripcion: '', medidas: '', familia: true, archivo: '' }
  const [f, setF] = useState(VACIA)
  const alumnos = alumnosDe2027(d).filter((a) => !docente || misSec.includes(a.seccion))
  const abiertas = visibles.filter((i) => i.estado !== 'cerrada')
  const ver = filtro === 'abiertas' ? abiertas : visibles.filter((i) => i.estado === 'cerrada')
  const i = visibles.find((x) => x.id === id)
  const guardar = () => {
    if (hacer((x) => A.registrarIncidencia(x, { tipo: f.tipo, alumnos: f.alumnos, seccion: alumnoPor(x, f.alumnos[0])?.seccion ?? secciones[0].id, descripcion: f.descripcion.trim(), medidas: f.medidas.trim(), registra: quien, familia: f.familia }), 'Incidencia registrada', f.tipo === 'violencia' ? 'Dirección recibió el aviso para reportarla en el SíseVe.' : 'Quedó en el libro.')) { setNueva(false); setF(VACIA); setFiltro('abiertas') }
  }
  return (
    <Pantalla encabezado={<Encabezado titulo="Convivencia" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">Libro de Registro de Incidencias</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular">{abiertas.length} {abiertas.length === 1 ? 'abierta' : 'abiertas'}</p><p className="mt-1.5 text-sm text-muted">{visibles.length} {visibles.length === 1 ? 'registrada' : 'registradas'} este año</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700"><NotebookPen className="size-7" aria-hidden="true" /></span></div>
        <Button fullWidth size="lg" className="mt-4" onPress={() => setNueva(true)}><ShieldAlert className="size-5" /> Registrar incidencia</Button>
      </div>
      <div className="mt-4"><Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'abiertas', t: `Abiertas (${abiertas.length})` }, { id: 'cerradas', t: 'Cerradas' }]} /></div>
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio>No hay incidencias en esta lista.</Vacio>}
        {ver.map((x) => <button key={x.id} type="button" onClick={() => { setId(x.id); setTexto('') }} className="rounded-[22px] bg-white p-4 text-left shadow-sm"><span className="flex flex-wrap items-center gap-2"><Chip size="sm" variant="soft" color={TIPO[x.tipo].c}>{TIPO[x.tipo].t}</Chip>{x.tipo === 'violencia' && <Chip size="sm" variant="soft" color={x.siseve ? 'default' : 'danger'}>{x.siseve ? 'En SíseVe' : 'Falta SíseVe'}</Chip>}<span className="ml-auto text-xs text-muted">{relativa(x.fecha, d.hoy)}</span></span><span className="mt-2 block font-semibold leading-snug">{x.descripcion}</span><span className="mt-1 block text-sm text-muted">{seccionPor(d, x.seccion)!.nombre} · registró {x.registra}</span></button>)}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Información confidencial: la ven dirección y el equipo de convivencia. Las familias nunca ven nombres de otros alumnos.</p>

      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Registrar incidencia" pie={<Button fullWidth size="lg" onPress={guardar}>Registrar</Button>}>
        <Elegir label="Tipo" valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v as Incidencia['tipo'] })} opciones={(Object.keys(TIPO) as Incidencia['tipo'][]).map((k) => ({ id: k, t: TIPO[k].t }))} />
        {f.tipo === 'violencia' && <Alert status="warning"><Alert.Indicator><TriangleAlert className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>También se reporta en el SíseVe del MINEDU. Dirección recibirá el aviso.</Alert.Description></Alert.Content></Alert>}
        {f.alumnos.map((x, k) => <BuscarAlumno key={x} alumnos={alumnos} etiqueta={`Estudiante ${k + 1}`} valor={x} onChange={() => setF({ ...f, alumnos: f.alumnos.filter((y) => y !== x) })} />)}
        {f.alumnos.length < 5 && <BuscarAlumno key={`n${f.alumnos.length}`} alumnos={alumnos.filter((a) => !f.alumnos.includes(a.id))} etiqueta={f.alumnos.length ? 'Agregar otro estudiante' : 'Estudiante'} valor="" onChange={(v) => v && setF({ ...f, alumnos: [...f.alumnos, v] })} />}
        <Campo id="in-d" label="Qué pasó" area valor={f.descripcion} onChange={(v) => setF({ ...f, descripcion: v })} placeholder="Describe los hechos, sin opiniones" />
        <Campo id="in-m" label="Medidas tomadas" area opcional valor={f.medidas} onChange={(v) => setF({ ...f, medidas: v })} />
        <Archivo nombre="Evidencia" ayuda="Opcional" valor={f.archivo} onChange={(v) => setF({ ...f, archivo: v })} />
        <Interruptor titulo="Citar a la familia" descripcion="Recibe un aviso sin detalles del caso" isSelected={f.familia} onChange={(v) => setF({ ...f, familia: v })} />
      </Hoja>
      <Hoja abierta={!!i} cerrar={() => setId('')} titulo={i && TIPO[i.tipo].t} detalle={i && `${seccionPor(d, i.seccion)!.nombre} · ${fechaMedia(i.fecha)} · ${i.registra}`}
        pie={i && i.estado !== 'cerrada' ? <><Button variant="secondary" className="flex-1" size="lg" onPress={() => { if (hacer((x) => A.seguirIncidencia(x, i.id, quien, texto, 'en seguimiento'), 'Seguimiento guardado')) setTexto('') }}>Guardar</Button>{rol === 'direccion' && <Button className="flex-1" size="lg" onPress={() => { if (hacer((x) => A.seguirIncidencia(x, i.id, quien, texto, 'cerrada'), 'Caso cerrado')) setId('') }}>Cerrar caso</Button>}</> : undefined}>
        {i && (
          <>
            <p className="text-[15px] leading-relaxed">{i.descripcion}</p>
            <div className="rounded-2xl bg-lav-50 p-3.5 text-sm"><p className="font-semibold">Estudiantes</p>{i.alumnos.map((x) => { const a = alumnoPor(d, x); return a && <p key={x} className="text-muted">{a.nombres} {a.apellidos} · {dondeEstudia(d, a)}</p> })}{i.medidas && <><p className="mt-2 font-semibold">Medidas</p><p className="text-muted">{i.medidas}</p></>}</div>
            {i.tipo === 'violencia' && !i.siseve && rol === 'direccion' && <Button fullWidth variant="secondary" onPress={() => hacer((x) => A.reportarSiseve(x, i.id, quien), 'Reporte en SíseVe anotado')}>Ya lo reporté en el SíseVe</Button>}
            {i.seguimiento.length > 0 && <ol className="flex flex-col gap-2 text-sm">{i.seguimiento.map((s, k) => <li key={k}><b>{s.texto}</b><span className="block text-muted">{fechaMedia(s.fecha)} · {s.quien}</span></li>)}</ol>}
            {i.estado !== 'cerrada' && <Campo id="in-s" label="Seguimiento" area valor={texto} onChange={setTexto} placeholder="Qué se hizo o se acordó" />}
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Cobranza, caja y Libro de Reclamaciones ----------
export function Cobranza() {
  const { d, rol, sede, multiSede, esPrivada, hacer, ir, param } = useApp()
  const [cod, setCod] = useState(param)
  const [resp, setResp] = useState('')
  const [tope, setTope] = useState(6)
  const [quien, setQuien] = useState('')
  const [pagar, setPagar] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  const { todos, r, niveles } = useMemo(() => {
    const al = alumnosDe2027(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)
    return { todos: al, r: cobranza(d, al), niveles: NIVELES.filter((n) => d.config.niveles[n]).map((n) => { const x = al.filter((a) => gradoDe(d, a).nivel === n); return { n, total: x.length, debe: cobranza(d, x) } }) }
  }, [d, sede])
  if (!esPrivada) return <Pantalla encabezado={<Encabezado titulo="Cobranza" />}><div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm"><IlusAlcancia className="h-28" /><p className="mt-4 text-lg font-bold">Colegio de gestión pública</p><p className="mt-1 text-sm text-muted">No hay pensiones que cobrar.</p>{rol === 'direccion' && <Button className="mt-5" onPress={() => ir('configuracion')}>Ir a configuración</Button>}</div></Pantalla>
  const pct = r.esperado ? Math.round((r.recaudado / r.esperado) * 100) : 0
  const maxPct = Math.max(1, ...niveles.map((x) => (x.debe.morosos.length / Math.max(1, x.total)) * 100))
  const rec = d.reclamos.find((x) => x.codigo === cod)
  const a = quien ? alumnoPor(d, quien) : undefined
  const pend = a ? cuotas(d, a).filter((c) => !c.pago) : []
  const cobrar = pend.filter((c) => c.estado === 'vencido').length ? pend.filter((c) => c.estado === 'vencido') : pend.slice(0, 1)
  const total = cobrar.reduce((n, c) => n + c.monto, 0)
  return (
    <Pantalla encabezado={<Encabezado titulo={rol === 'secretaria' ? 'Caja y pensiones' : 'Cobranza'} />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Pensiones de {['', '', '', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'][mesEscolar(d.hoy)]}</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(r.recaudado)}</p><p className="mt-1.5 text-sm text-muted">de {soles(r.esperado)} por cobrar este mes</p>
        <ProgressBar aria-label="Recaudación del mes" value={pct} className="mt-4" color="success"><ProgressBar.Track className="bg-white"><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
        <p className="mt-2 text-sm font-semibold">{pct}% cobrado · {soles(r.vencido)} vencidos de meses anteriores</p>
      </div>
      {rol === 'secretaria' && (
        <><Titulo>Cobrar en caja</Titulo><div className="rounded-[24px] bg-white p-4 shadow-sm"><BuscarAlumno alumnos={todos} valor={quien} onChange={setQuien} />
          {a && (pend.length ? <><div className="mt-3 flex flex-col gap-1 text-sm">{cobrar.map((c) => <p key={c.id} className="flex justify-between"><span>{c.concepto}{c.estado === 'vencido' ? ' (vencida)' : ''}</span><b className="tabular">{soles(c.monto)}</b></p>)}</div><Button fullWidth size="lg" className="mt-3" onPress={() => setPagar(true)}>Cobrar {soles(total)}</Button></> : <p className="mt-3 text-sm text-mint-700">Tiene todo el año pagado.</p>)}</div></>
      )}
      <Titulo>Alumnos con pensión vencida</Titulo>
      <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm">
        {niveles.map((x) => { const p = (x.debe.morosos.length / Math.max(1, x.total)) * 100; return <div key={x.n} className="flex items-center gap-3"><span className="w-20 text-sm font-semibold">{NIVEL_NOMBRE[x.n]}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-lav-50"><span className="block h-full rounded-full bg-peach-400" style={{ width: `${(p / maxPct) * 100}%` }} /></span><span className="w-24 text-right text-sm font-bold tabular">{x.debe.morosos.length} ({p.toFixed(1)}%)</span></div> })}
      </div>
      {r.morosos.length > 0 && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" isDisabled={r.morosos.every((x) => d.recordatorios[x.a.id] === d.hoy)} onPress={() => hacer((x) => A.recordar(x, r.morosos), 'Recordatorios enviados', `${r.morosos.length} familias por la app.`)}><Send className="size-4" /> Recordar a las {r.morosos.length} familias</Button>}
      <div className="mt-3 flex flex-col gap-2">
        {!r.morosos.length && <Vacio>Ninguna familia debe pensiones.</Vacio>}
        {r.morosos.slice(0, tope).map((x) => <Fila key={x.a.id} titulo={nombreCorto(x.a)} detalle={<><b className="whitespace-nowrap text-peach-700 tabular">{soles(x.monto)}</b> · {x.cuotas.join(' y ')}<span className="block">{dondeEstudia(d, x.a)}</span></>} derecha={d.recordatorios[x.a.id] === d.hoy ? <Chip size="sm" variant="soft" color="success">Avisado</Chip> : <Button size="sm" variant="secondary" onPress={() => hacer((y) => A.recordar(y, [x]), 'Recordatorio enviado')}>Recordar</Button>} />)}
        {r.morosos.length > tope && <Button variant="ghost" onPress={() => setTope(tope + 15)}>Ver más ({r.morosos.length - tope})</Button>}
      </div>
      <Alert status="accent" className="mt-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Una deuda no bloquea evaluaciones, notas ni el ingreso. Solo impide reservar la matrícula del año siguiente.</Alert.Description></Alert.Content></Alert>
      {rol === 'direccion' && (
        <><Titulo>Libro de Reclamaciones</Titulo><div className="flex flex-col gap-2">
          {[...d.reclamos].sort((x, y) => (x.estado === y.estado ? x.limite.localeCompare(y.limite) : x.estado === 'pendiente' ? -1 : 1)).map((x) => <button key={x.codigo} type="button" onClick={() => (x.estado === 'pendiente' ? (setCod(x.codigo), setResp('')) : setDoc({ tipo: 'reclamo', reclamo: x }))} className="rounded-[22px] bg-white p-4 text-left shadow-sm"><span className="flex items-center gap-2"><Chip size="sm" variant="soft" color={x.tipo === 'reclamo' ? 'accent' : 'default'}>{mayus(x.tipo)}</Chip><span className="text-xs text-muted">{x.codigo}</span><Chip size="sm" variant="soft" className="ml-auto" color={x.estado === 'respondido' ? 'success' : x.limite <= sumarHabiles(d.hoy, 7) ? 'danger' : 'warning'}>{x.estado === 'respondido' ? 'Respondido' : plazo(d.hoy, x.limite)}</Chip></span><span className="mt-2 block font-semibold leading-snug">{x.detalle}</span><span className="mt-0.5 block text-sm text-muted">Pide: {x.pedido}</span></button>)}
        </div><p className="mt-3 text-xs text-muted">Plazo de respuesta: 15 días hábiles, sin prórroga.</p></>
      )}
      <Hoja abierta={!!rec && rec.estado === 'pendiente'} cerrar={() => setCod('')} titulo={rec && mayus(`${rec.tipo} ${rec.codigo}`)} detalle={rec && `${rec.nombre} · vence el ${fechaMedia(rec.limite)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.responderReclamo(x, rec!.codigo, resp), 'Respuesta enviada', 'Quedó registrada en el libro.')) setCod('') }}>Enviar respuesta</Button>}>
        {rec && <><p className="text-[15px]">{rec.detalle}</p><p className="text-sm text-muted">Pide: {rec.pedido}{rec.monto ? ` · ${soles(Number(rec.monto))}` : ''}</p><Campo id="lr-r" label="Respuesta" area valor={resp} onChange={setResp} placeholder="Explica lo revisado y la solución" /></>}
      </Hoja>
      {a && cobrar.length > 0 && <HojaPago caja abierta={pagar} cerrar={() => setPagar(false)} titulo="Cobro en caja" detalle={`${nombreCorto(a)} · ${cobrar.map((c) => c.concepto).join(', ')}`} total={total} codigo={String(semilla(a.id) % 99999999)} pagar={(m) => { const ids = cobrar.map((c) => c.id); if (hacer((x) => A.pagarCuotas(x, a.id, ids, m), 'Cobro registrado', (b) => `Boleta ${b.join(', ')}`)) { setPagar(false); setDoc({ tipo: 'boleta', alumno: a.id, cuota: ids[0] }) } }} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
