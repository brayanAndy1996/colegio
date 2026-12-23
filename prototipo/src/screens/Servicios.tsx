import { useState } from 'react'
import { Alert, Button, Chip } from '@heroui/react'
import { BookOpenCheck, CalendarDays, FileBadge, FileText, LogOut, NotebookPen, ScrollText, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { fechaMedia, mayus, relativa, soles, soloDigitos, sumarHabiles } from '../dominio/base'
import { empleado } from '../dominio/catalogo'
import { alumnoPor, alumnosDe2027, certificadoRetenido, dondeEstudia, liquidacionDe, nombreCorto, plazo, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { Alumno, EstadoTramite, Incidencia, Reclamo, Tramite } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Botonera, BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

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
        {tipo === 'traslado' && esPrivada && <Liquidacion a={a} />}
        {tipo === 'certificado' && certificadoRetenido(d, a) && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Hay pensiones vencidas: el certificado de 2027 se emite cuando pagues o tengas un acuerdo al día. Una constancia sí se entrega.</p>}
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

/** Cuentas al salir: cuota de ingreso en proporción, pagos adelantados y deuda. */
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

function TramitesColegio() {
  const { d, rol, dni, hacer, esPrivada } = useApp()
  const docente = rol === 'docente'
  const [filtro, setFiltro] = useState<'abiertos' | 'cerrados'>('abiertos')
  const [doc, setDoc] = useState<Doc | null>(null)
  const [sale, setSale] = useState('')
  const salida = d.tramites.find((t) => t.codigo === sale)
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
              {abierto(t) && t.tipo === 'certificado' && certificadoRetenido(d, a) && <p className="mt-2 rounded-2xl bg-peach-100 p-2.5 text-sm text-peach-700">Debe pensiones de 2027: se puede retener este certificado, no la libreta ni las constancias.</p>}
              {abierto(t) && (
                <div className="mt-3 flex gap-2">
                  {docente ? (
                    <><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'rechazado', 'No es posible en ese horario. Pide otra fecha.'), 'La familia elegirá otra fecha')}>Otra fecha</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'listo'), 'Cita confirmada')}>Confirmar</Button></>
                  ) : t.tipo === 'traslado' ? (
                    <Button size="sm" className="flex-1" onPress={() => setSale(t.codigo)}>Registrar salida</Button>
                  ) : (
                    <><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setDoc({ tipo: t.tipo as 'certificado', alumno: t.alumno, codigo: t.codigo }); if (t.estado === 'recibido') hacer((x) => A.moverTramite(x, t.codigo, 'en proceso')) }}>Revisar documento</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.moverTramite(x, t.codigo, 'listo'), 'Documento emitido', 'La familia ya lo puede ver en la app.')}>Emitir</Button></>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Hoja abierta={!!salida} cerrar={() => setSale('')} titulo="Registrar salida" detalle={salida && `${nombreCorto(alumnoPor(d, salida.alumno)!)} · a ${salida.motivo}`} pie={<Button fullWidth size="lg" onPress={() => { const a = alumnoPor(d, salida!.alumno)!; if (hacer((x) => A.moverTramite(x, sale, 'listo', 'Traslado atendido. La ficha única y la constancia están disponibles.'), 'Traslado registrado', `${nombreCorto(a)} dejó de figurar en ${dondeEstudia(d, a)}.`)) setSale('') }}>Registrar salida</Button>}>
        {salida && (esPrivada ? <Liquidacion a={alumnoPor(d, salida.alumno)!} /> : <p className="text-sm text-muted">El colegio de destino registra el traslado en SIAGIE.</p>)}
      </Hoja>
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
  const misSec = seccionesDocente(d, dni).map((x) => x.id)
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
