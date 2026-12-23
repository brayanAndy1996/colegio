// Apertura del año 2028. Antes de abrirlo: los pasos de dirección. Después: nóminas, diagnóstico y el aula de cada docente.
import { useMemo, useState } from 'react'
import { Alert, Button, Chip } from '@heroui/react'
import { Check, ChevronRight, ClipboardList, FileText, FolderOpen, GraduationCap, Info, School, TriangleAlert } from 'lucide-react'
import { useApp } from '../store'
import * as P from '../dominio/apertura'
import { fechaCorta, fechaMedia, miles } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import { alumnoActual, alumnosDelAnio, cierraMatricula, dondeEstudia, gradoDe, hijosDe, lista, matriculaAbierta, nombreCorto, nombreLista, periodos, saludDe, seccionPor, todasSecciones } from '../dominio/reglas'
import type { NivelDx, Seccion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusExito } from '../components/Ilustraciones'
import { Archivo, Campo, Cara, Datos2, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
export function Apertura() {
  const { d, rol } = useApp()
  if (rol === 'docente') return <MiAula />
  return d.anio === 2027 ? <Preparar /> : <PrimerasSemanas />
}

// ---------- Antes de abrir (dirección y secretaría) ----------
function Preparar() {
  const { d, rol, yo, hacer, ir, param, ver } = useApp()
  const dir = rol === 'direccion'
  const quien = nombreCorto(yo)
  const pasos = P.pasosApertura(d)
  const listos = pasos.filter((x) => x.listo).length
  const [seguro, setSeguro] = useState(false)
  const paso = pasos.find((x) => x.id === param)
  const volver = () => ver({ param: '' })
  if (paso && paso.id === 'matricula') return <PasoMatricula volver={volver} />
  if (paso && paso.id === 'carpeta') return <PasoCarpeta volver={volver} />
  if (paso && paso.id === 'local') return <PasoLocal volver={volver} />
  const rec = P.recuperacionPendiente(d).length
  const inf = P.seccionesSinInforme(d).length
  const puede = listos === pasos.length && d.hoy >= P.ABRE_DESDE
  return (
    <Pantalla encabezado={<Encabezado titulo="Apertura 2028" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Avance</p>
        <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">{listos} de {pasos.length} pasos</p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-accent" style={{ width: `${(listos / pasos.length) * 100}%` }} /></div>
        <p className="mt-3 text-sm text-muted">Las semanas de gestión empiezan el {fechaMedia(P.ABRE_DESDE)} y las clases, el lun 13 mar.</p>
      </div>
      <ol className="mt-4 flex flex-col gap-2">
        {pasos.map((x, i) => (
          <li key={x.id}>
            <Fila icono={x.listo ? <Check className="size-5" /> : i + 1} color={x.listo ? 'bg-mint-100 text-mint-700' : undefined} titulo={x.t} detalle={x.detalle} derecha={<ChevronRight className="size-5 shrink-0 text-muted" />}
              onPress={x.id === 'cierre' ? () => ir('cierre') : x.id === 'plan' ? (dir ? () => ir('plan') : undefined) : () => ver({ param: x.id })} />
            {x.id === 'cierre' && rec > 0 && !P.seccionesSinCerrar(d).length && dir && <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => hacer((y) => P.completarRecuperacion(y, quien), (n) => `${n} resultados registrados`, 'Se simulan los que faltaban.')}>Registrar los {rec} que faltan</Button>}
            {x.id === 'cierre' && !rec && inf > 0 && !P.seccionesSinCerrar(d).length && dir && <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => hacer(P.recordarInformes, (n) => `Aviso enviado a ${n.join(' y ')}`)}>Recordar a los docentes</Button>}
          </li>
        ))}
      </ol>
      {dir && <Button fullWidth size="lg" className="mt-5" isDisabled={!puede} onPress={() => setSeguro(true)}><School className="size-5" /> Abrir el año 2028</Button>}
      {dir && !puede && <p className="mt-2 text-center text-sm text-muted">{listos < pasos.length ? 'Completa los pasos para abrirlo.' : `Se puede abrir desde el ${fechaMedia(P.ABRE_DESDE)}.`}</p>}
      <Hoja abierta={seguro} cerrar={() => setSeguro(false)} titulo="Abrir el año 2028" pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => setSeguro(false)}>Todavía no</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => P.abrirAnio(x, quien), 'Año 2028 abierto', 'Familias y docentes recibieron el aviso.')) { setSeguro(false); ver({ param: '' }) } }}>Abrir</Button></>}>
        {seguro && <ResumenApertura />}
      </Hoja>
    </Pantalla>
  )
}

function ResumenApertura() {
  const { d } = useApp()
  const { m, n } = useMemo(() => ({ m: P.resumenMatricula(d), n: P.nuevosPrevistos(d) }), [d])
  return (
    <>
      <Datos2 filas={[['Continúan', miles(m.matriculado)], ['Nuevos', n.inscritos ? `${miles(n.inscritos + n.simulados)}, ${n.simulados} simulados` : `${n.simulados} simulados`], ['Egresan', miles(m.egresa)], ['No continúan', miles(m['no sigue'])]]} />
      <p className="text-sm text-muted">Cada alumno pasa a su sección de 2028 y empiezan los horarios y costos nuevos. 2027 queda guardado y se puede consultar, pero ya no se modifica.</p>
    </>
  )
}

const TEXTO: Record<P.EstadoMatricula, string> = { matriculado: 'Matriculados', 'por pagar': 'Falta el pago', 'con deuda': 'Con deuda de 2027', 'sin respuesta': 'Sin confirmar', 'no sigue': 'No continúan', egresa: 'Egresan' }
function PasoMatricula({ volver }: { volver: () => void }) {
  const { d, rol, hacer, ir } = useApp()
  const m = P.resumenMatricula(d)
  const abre = matriculaAbierta(d, 2028)
  const riesgo = P.enRiesgo(d)
  const cerrada = d.apertura.matricula
  return (
    <Pantalla encabezado={<Encabezado titulo="Matrícula 2028" atras={volver} />}>
      <div className={`rounded-[28px] p-5 ${cerrada ? 'bg-mint-100' : 'bg-lav-100'}`}><p className={`text-sm font-semibold ${cerrada ? 'text-mint-700' : 'text-lav-600'}`}>{cerrada ? `Cerrada el ${fechaMedia(cerrada)}` : abre.abierta ? `Hasta el ${fechaMedia(cierraMatricula(d))}` : 'Todavía no abre'}</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{miles(m.matriculado)}</p><p className="mt-1.5 text-sm text-muted">alumnos que continúan y {m.nuevos} nuevos</p></div>
      <div className="mt-3"><Datos2 filas={(Object.keys(TEXTO) as P.EstadoMatricula[]).filter((k) => k !== 'matriculado' && m[k]).map((k) => [TEXTO[k], miles(m[k])])} /></div>
      {riesgo.length > 0 && <><Titulo>{cerrada ? 'Se quedaron sin matrícula' : 'Familias de la prueba por resolver'}</Titulo><div className="flex flex-col gap-2">{riesgo.map((a) => <Fila key={a.id} titulo={nombreCorto(a)} detalle={TEXTO[P.estadoMatricula(d, a)]} />)}</div>{!cerrada && <p className="mt-2 text-sm text-muted">Entra como la familia para confirmar y pagar. Si cierras ahora, pierden su vacante.</p>}</>}
      {!cerrada && <Button fullWidth size="lg" className="mt-5" onPress={() => { if (hacer(P.cerrarMatricula, 'Matrícula cerrada', 'Las vacantes que sobran quedan para alumnos nuevos.')) volver() }}>Cerrar la matrícula</Button>}
      {!abre.abierta && <p className="mt-3 text-sm text-muted">{abre.motivo}</p>}
      {rol === 'secretaria' && <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => ir('admision')}>Ver postulaciones</Button>}
    </Pantalla>
  )
}
function PasoCarpeta({ volver }: { volver: () => void }) {
  const { d, hacer } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  return (
    <Pantalla encabezado={<Encabezado titulo="Carpeta 2028" atras={volver} />}>
      <p className="mb-3 text-[15px] text-muted">La norma pide entregarla a cada familia antes de empezar. Puede ser por correo.</p>
      <div className="flex flex-col gap-2">
        {P.CARPETA.map((x) => x.auto
          ? <Fila key={x.id} icono={<Check className="size-5" />} color="bg-mint-100 text-mint-700" titulo={x.t} detalle={x.id === 'reglamento' ? d.plan.reglamento || 'Se adjunta en Planificación 2028' : 'Lo arma el sistema'} derecha={x.id !== 'reglamento' ? <Button size="sm" variant="secondary" onPress={() => setDoc(x.id === 'normas' ? { tipo: 'normas-disciplina' } : { tipo: 'calendario' })}>Ver</Button> : undefined} />
          : <Archivo key={x.id} nombre={x.t} ayuda="PDF. Solo se guarda el nombre" valor={d.apertura.carpeta[x.id] ?? ''} onChange={(v) => v && hacer((y) => P.adjuntarCarpeta(y, x.id, v))} />)}
      </div>
      {d.apertura.enviada ? <p className="mt-4 rounded-[22px] bg-mint-100 p-4 text-sm font-semibold text-mint-700">Enviada el {fechaMedia(d.apertura.enviada)}</p> : <Button fullWidth size="lg" className="mt-5" onPress={() => { if (hacer(P.enviarCarpeta, 'Carpeta enviada', 'Las familias la reciben por la app y por correo.')) volver() }}>Enviar a las familias</Button>}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
function PasoLocal({ volver }: { volver: () => void }) {
  const { d, yo, hacer } = useApp()
  return (
    <Pantalla encabezado={<Encabezado titulo="Preparar el local" atras={volver} />}>
      {d.config.sedes.map((s, i) => (
        <div key={s.id} className={i ? 'mt-5' : ''}>
          <div className="mb-2 flex items-center justify-between"><h2 className="text-[17px] font-bold">{s.nombre}</h2>{P.localListo(d, s.id) && <Chip size="sm" variant="soft" color="success">Listo</Chip>}</div>
          <div className="rounded-[24px] bg-white px-4 shadow-sm">
            {P.LOCAL.map((x, k) => { const h = d.apertura.local[`${s.id}|${x.id}`]; return <button key={x.id} type="button" role="checkbox" aria-checked={!!h} aria-label={`${s.nombre}: ${x.t}`} onClick={() => hacer((y) => P.marcarLocal(y, s.id, x.id, nombreCorto(yo)))} className={`flex w-full items-center gap-3 py-3 text-left ${k ? 'border-t border-separator' : ''}`}><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${h ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{h && <Check className="size-3.5" />}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{x.t}</span>{h && <span className="block text-xs text-muted">{h.por}, {fechaCorta(h.fecha)}</span>}</span></button> })}
          </div>
        </div>
      ))}
    </Pantalla>
  )
}

// ---------- Primeras semanas (dirección y secretaría) ----------
const COLOR_DX: Record<NivelDx, string> = { inicio: 'bg-coral-400', proceso: 'bg-peach-400', logrado: 'bg-mint-400' }
function PrimerasSemanas() {
  const { d, rol, sede, multiSede, hacer, ir } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const { al, dx, familias } = useMemo(() => {
    const al = alumnosDelAnio(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)
    return { al, dx: P.resumenDx(d, sede), familias: new Set(al.map((a) => a.apoderado)).size }
  }, [d, sede])
  const nominas = P.nominasPorAprobar(d, sede)
  const total = todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede).length
  const pend = al.filter((a) => a.siagie.estado === 'pendiente').length
  const revisadas = todasSecciones(d).filter((s) => (sede === 'todas' || s.sede === sede) && P.revisada(d, s)).length
  const recibidas = Object.keys(d.carpetas).length
  return (
    <Pantalla encabezado={<Encabezado titulo="Inicio de clases" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="flex items-center gap-3 rounded-[28px] bg-mint-100 p-5"><div className="flex-1"><p className="text-sm font-semibold text-mint-700">Año 2028 abierto el {fechaMedia(d.curso!.abierto)}</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{miles(al.length)}</p><p className="mt-1.5 text-sm text-muted">alumnos en {total} secciones</p></div><IlusExito className="h-20 w-24 shrink-0" /></div>
      <div className="mt-3"><Datos2 filas={NIVELES.filter((n) => d.config.niveles[n]).map((n) => { const l = al.filter((a) => gradoDe(d, a).nivel === n); return [NIVEL_NOMBRE[n], `${miles(l.length)} · ${l.filter((a) => a.matricula.tipo !== 'continuador').length} nuevos`] })} /></div>
      <Titulo>Nóminas en SIAGIE</Titulo>
      <div className={caja}>
        <p className="font-semibold">{nominas.length ? `${total - nominas.length} de ${total} aprobadas` : 'Todas aprobadas'}</p>
        <p className="mt-0.5 text-sm text-muted">{rol === 'direccion' ? 'Las apruebas tú: con eso la matrícula queda registrada.' : 'Las aprueba dirección, cuando todos los alumnos están en SIAGIE.'}</p>
        {pend > 0 && <p className="mt-2 text-sm text-peach-700">{pend} alumnos nuevos faltan en SIAGIE. <button type="button" className="font-semibold underline" onClick={() => ir(rol === 'secretaria' ? 'inicio' : 'admision')}>Ver</button></p>}
        {nominas.length > 0 && rol === 'direccion' && <Button fullWidth className="mt-3" onPress={() => hacer((x) => P.aprobarNominas(x, nominas), 'Nóminas aprobadas', `${nominas.length} secciones`)}>Aprobar {nominas.length} nóminas</Button>}
      </div>
      <Titulo>Primera semana</Titulo>
      <div className={caja}><p className="font-semibold">{revisadas} de {total} tutores conocen a su grupo</p><p className="mt-0.5 text-sm text-muted">Revisan lo que dejó el docente de 2027, hasta el {fechaMedia(P.FIN_REVISION)}.</p></div>
      <Titulo>Evaluación diagnóstica</Titulo>
      <div className={`flex flex-col gap-4 ${caja}`}>
        {dx.map((x) => (
          <div key={x.area}>
            <p className="flex justify-between text-sm"><b>{x.area}</b><span className="text-muted">{miles(x.total)} de {miles(x.total + x.sin)}</span></p>
            <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-lav-50" role="img" aria-label={`${x.area}: ${x.inicio} en inicio, ${x.proceso} en proceso, ${x.logrado} logrado`}>{(['inicio', 'proceso', 'logrado'] as const).map((k) => x.total > 0 && <span key={k} className={COLOR_DX[k]} style={{ width: `${(x[k] / x.total) * 100}%` }} />)}</div>
            {x.total > 0 && <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-semibold text-muted">{(['inicio', 'proceso', 'logrado'] as const).map((k) => <span key={k} className="flex items-center gap-1"><span className={`size-2.5 rounded-full ${COLOR_DX[k]}`} />{P.DX[k]} {Math.round((x[k] / x.total) * 100)}%</span>)}</p>}
          </div>
        ))}
        <p className="text-xs text-muted">{d.hoy <= P.FIN_DX ? `Los docentes la registran hasta el ${fechaMedia(P.FIN_DX)}.` : 'Sirve para planificar el refuerzo. No es una nota.'}</p>
      </div>
      <Titulo>Familias</Titulo>
      <div className={caja}><p className="font-semibold">Carpeta 2028</p><p className="mt-0.5 text-sm text-muted">{recibidas ? `${recibidas} ${recibidas === 1 ? 'familia confirmó' : 'familias confirmaron'} que la recibieron.` : `Se envió a ${miles(familias)} familias. Nadie de la prueba la confirmó todavía.`}</p></div>
      {rol === 'direccion' && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'informacion-2028' })}><FileText className="size-4" /> Información 2028</Button>}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

// ---------- Mi aula (docente) ----------
function MiAula() {
  const { d, dni, ir, hacer } = useApp()
  const dx = P.dxDocente(d, dni)
  const tutoria = todasSecciones(d).find((s) => s.tutor === dni)
  const [vista, setVista] = useState<'alumnos' | 'diagnostico'>('alumnos')
  const [doc, setDoc] = useState<Doc | null>(null)
  if (d.anio === 2027) return tutoria && d.hoy >= P.desdeInforme(d) ? <Informe s={tutoria} /> : <Pantalla encabezado={<Encabezado titulo="Informe para 2028" atras="inicio" />}><Vacio dibujo>{tutoria ? `Desde el ${fechaMedia(P.desdeInforme(d))} preparas aquí la información de tus alumnos para su docente de 2028.` : 'Lo prepara el tutor de cada sección.'}</Vacio></Pantalla>
  if (!tutoria && !dx.length) return <Pantalla encabezado={<Encabezado titulo="Mi aula 2028" atras="inicio" />}><Vacio dibujo>No tienes secciones a cargo este año.</Vacio></Pantalla>
  const l = tutoria ? lista(d, tutoria.id).map((a) => ({ a, t: P.trayectoria(d, a.id) })) : []
  const atencion = l.filter(({ t }) => t.condicional || t.apoyos.length || t.antes?.reforzar.length || t.antes?.cargo)
  return (
    <Pantalla encabezado={<Encabezado titulo="Mi aula 2028" atras="inicio" />}>
      {tutoria && dx.length > 0 && <div className="mb-3"><Pastillas etiqueta="Vista" valor={vista} onChange={setVista} opciones={[{ id: 'alumnos', t: `Tutoría ${tutoria.nombre}` }, { id: 'diagnostico', t: 'Diagnóstico' }]} /></div>}
      {tutoria && (vista === 'alumnos' || !dx.length) ? (
        <>
          <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{tutoria.aula}</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight">{l.length} alumnos</p><p className="mt-1.5 text-sm text-muted">{l.filter((x) => !x.t.antes).length} nuevos en el colegio · {atencion.length} con algo que atender</p></div>
          {P.revisada(d, tutoria) ? <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-mint-700"><Check className="size-4" /> Revisaste la información el {fechaMedia(d.revision[tutoria.id])}</p> : <><p className="mt-3 text-sm text-muted">Toca a un alumno para ver lo que dejó su docente de 2027. Se revisa en la primera semana, hasta el {fechaMedia(P.FIN_REVISION)}.</p><Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => hacer((x) => P.marcarRevision(x, tutoria.id), 'Revisión registrada', 'Dirección ya lo sabe.')}><Check className="size-4" /> Ya revisé a mis alumnos</Button></>}
          <div className="mt-3 flex flex-col gap-2">
            {l.map(({ a, t }) => (
              <button key={a.id} type="button" onClick={() => setDoc({ tipo: 'trayectoria', alumno: a.id })} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
                <Cara a={a} alerta={!!t.condicional || !!saludDe(d, a).alergias} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{nombreLista(a)}</span><span className="block text-sm text-muted">{t.antes ? [t.antes.promedio !== null && `Promedio ${t.antes.promedio}`, t.antes.reforzar.length ? `reforzar ${t.antes.reforzar.slice(0, 2).map((x) => x.nombre).join(' y ')}` : ''].filter(Boolean).join(' · ') || t.antes.donde : 'Nuevo en el colegio'}</span>{(t.condicional || t.apoyos.length > 0) && <span className="block text-sm font-semibold text-peach-700">{[t.condicional && 'Matrícula condicional', ...t.apoyos].filter(Boolean).join(' · ')}</span>}</span>
                <ChevronRight className="size-5 shrink-0 text-muted" />
              </button>
            ))}
          </div>
        </>
      ) : <Diagnostico dx={dx} />}
      <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={() => ir('horario')}>Ver mi horario 2028</Button>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
/** Fin de 2027: cada tutor deja la información de sus alumnos para quien los recibe. */
function Informe({ s }: { s: Seccion }) {
  const { d, yo, hacer } = useApp()
  const l = useMemo(() => lista(d, s.id).map((a) => ({ a, r: P.resumenAnio(d, a), base: d.informes[a.id]?.texto ?? P.sugerencia(d, a) })), [d, s.id])
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [id, setId] = useState('')
  const x = l.find((y) => y.a.id === id)
  const entregado = l.every((y) => d.informes[y.a.id]) ? d.informes[l[0].a.id].fecha : ''
  return (
    <Pantalla encabezado={<Encabezado titulo="Informe para 2028" atras="inicio" />}>
      <div className={`rounded-[28px] p-5 ${entregado ? 'bg-mint-100' : 'bg-lav-100'}`}><p className={`text-sm font-semibold ${entregado ? 'text-mint-700' : 'text-lav-600'}`}>{entregado ? `Entregado el ${fechaMedia(entregado)}` : `Tutoría ${s.nombre}`}</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight">{l.length} alumnos</p><p className="mt-1.5 text-sm text-muted">Lo recibirá su docente de 2028, junto con sus notas y su asistencia.</p></div>
      <p className="mt-3 text-sm text-muted">Las recomendaciones salen de los datos del año. Corrígelas donde haga falta.</p>
      <div className="mt-3 flex flex-col gap-2">
        {l.map(({ a, r, base }) => (
          <button key={a.id} type="button" onClick={() => setId(a.id)} className="rounded-[22px] bg-white p-3.5 text-left shadow-sm">
            <span className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold">{nombreLista(a)}</span><span className="shrink-0 text-sm text-muted">{r.promedio ?? (textos[a.id] ? 'Editado' : '')}</span></span>
            <span className="mt-1 block text-sm text-muted">{textos[a.id] ?? base}</span>
          </button>
        ))}
      </div>
      <Button fullWidth size="lg" className="mt-4" onPress={() => { if (hacer((y) => P.entregarInforme(y, s.id, textos, nombreCorto(yo)), 'Entregado a dirección')) setTextos({}) }}>{entregado ? 'Entregar otra vez' : 'Entregar a dirección'}</Button>
      <Hoja abierta={!!x} cerrar={() => setId('')} titulo={x ? nombreCorto(x.a) : ''} detalle={x?.r.donde} pie={<Button fullWidth size="lg" onPress={() => setId('')}>Listo</Button>}>
        {x && (
          <>
            <Datos2 filas={[['Por reforzar', x.r.reforzar.map((y) => y.nombre).join(', ') || 'Ninguna área'], ['Asistencia', `${x.r.asistencia.pct}% · ${x.r.asistencia.falta} faltas`], ['Conducta', x.r.conducta ?? '—'], ['Registro', x.r.faltas || 'Sin faltas'], ['Cuidados', P.apoyosDe(d, x.a).join(' · ') || 'Ninguno']]} />
            <Campo id="inf-t" label="Recomendaciones para su próximo docente" area valor={textos[x.a.id] ?? x.base} onChange={(v) => setTextos({ ...textos, [x.a.id]: v })} />
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}
function Diagnostico({ dx }: { dx: ReturnType<typeof P.dxDocente> }) {
  const { d, hacer } = useApp()
  const [abre, setAbre] = useState<{ s: Seccion; area: string } | null>(null)
  const [m, setM] = useState<Record<string, NivelDx>>({})
  if (abre) {
    const l = lista(d, abre.s.id)
    const v = (id: string) => m[id] ?? P.dxDe(d, l.find((a) => a.id === id)!, abre.area)
    const faltan = l.filter((a) => !v(a.id)).length
    return (
      <>
        <div className="flex items-center justify-between gap-2"><div><p className="text-[17px] font-bold">{abre.s.nombre} · {abre.area}</p><p className="text-sm text-muted">{faltan ? `Faltan ${faltan} de ${l.length}` : 'Completo'}</p></div><Button size="sm" variant="secondary" onPress={() => { setAbre(null); setM({}) }}>Volver</Button></div>
        <ul className="mt-3 flex flex-col gap-2">{l.map((a) => <li key={a.id} className="rounded-[20px] bg-white p-3 shadow-sm"><p className="text-sm font-semibold">{nombreLista(a)}</p><div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={`Diagnóstico de ${nombreCorto(a)}`}>{(Object.keys(P.DX) as NivelDx[]).map((k) => <button key={k} type="button" role="radio" aria-checked={v(a.id) === k} onClick={() => setM({ ...m, [a.id]: k })} className={`h-9 rounded-xl text-xs font-semibold ${v(a.id) === k ? { inicio: 'bg-coral-400 text-white', proceso: 'bg-peach-400 text-ink', logrado: 'bg-mint-400 text-white' }[k] : 'bg-lav-50'}`}>{P.DX[k]}</button>)}</div></li>)}</ul>
        <Button fullWidth size="lg" className="mt-4" isDisabled={!Object.keys(m).length} onPress={() => { if (hacer((x) => P.guardarDx(x, abre.s.id, abre.area, m), 'Diagnóstico guardado', faltan ? `Faltan ${faltan}` : 'Dirección ya ve el resultado.')) { setM({}); if (!faltan) setAbre(null) } }}>Guardar</Button>
      </>
    )
  }
  return (
    <>
      <Alert status="accent"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Muestra con qué llega cada alumno. No es una nota ni va a la libreta. Hasta el {fechaMedia(P.FIN_DX)}.</Alert.Description></Alert.Content></Alert>
      <div className="mt-3 flex flex-col gap-2">{dx.map((x) => <Fila key={x.s.id + x.area} icono={x.hechos === x.total ? <Check className="size-5" /> : <ClipboardList className="size-5" />} color={x.hechos === x.total ? 'bg-mint-100 text-mint-700' : undefined} titulo={`${x.s.nombre} · ${x.area}`} detalle={`${NIVEL_NOMBRE[GRADO[x.s.grado].nivel]} · ${x.hechos} de ${x.total}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setAbre(x)} />)}</div>
    </>
  )
}

// ---------- Tarjetas de inicio ----------
/** Carpeta del año y sección nueva, en el inicio de la familia. */
export function CarpetaFamilia() {
  const { d, dni, alumno, hacer } = useApp()
  const [abierta, setAbierta] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!d.apertura.enviada || !alumno || (d.carpetas[dni] && d.hoy > P.FIN_DX)) return null
  const ok = d.carpetas[dni]
  return (
    <>
      <div className="mt-3"><Fila icono={<FolderOpen className="size-5" />} color={ok ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'} titulo="Carpeta 2028" detalle={ok ? 'Recibida' : 'Revísala y confirma que la recibiste'} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setAbierta(true)} /></div>
      <Hoja abierta={abierta && !doc} cerrar={() => setAbierta(false)} titulo="Carpeta 2028" detalle="Lo que conviene leer antes de empezar" pie={!ok && <Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.recibirCarpeta(x, dni), 'Gracias por confirmar')) setAbierta(false) }}>La recibí</Button>}>
        <div className="flex flex-col gap-2">{P.CARPETA.map((x) => { const t = ({ normas: 'normas-disciplina', calendario: 'calendario' } as Record<string, 'calendario' | 'normas-disciplina'>)[x.id]; return <Fila key={x.id} icono={<FileText className="size-5" />} titulo={x.t} detalle={t ? 'Ver documento' : (x.id === 'reglamento' ? d.plan.reglamento : d.apertura.carpeta[x.id])} onPress={t ? () => setDoc(t === 'calendario' ? { tipo: t } : { tipo: t }) : undefined} /> })}</div>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
/** Hijos que estudiaron aquí en 2027 y ya no están: egresaron o no continuaron. Sus documentos siguen disponibles. */
export function HijosDe2027() {
  const { d, dni } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const p = d.previo
  const l = p ? hijosDe(p, dni).filter((a) => a.ingreso < '2028' && !alumnoActual(d, a.id)) : []
  if (!p || !l.length) return null
  const ult = periodos(p).length - 1
  return (
    <>
      <Titulo>Estudiaron aquí en 2027</Titulo>
      <div className="flex flex-col gap-2">
        {l.map((a) => (
          <div key={a.id} className={caja}>
            <p className="font-semibold">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(p, a)} · {P.estadoMatricula(p, a) === 'egresa' ? 'Terminó la secundaria' : 'No continuó en 2028'}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" fullWidth variant="secondary" onPress={() => setDoc({ tipo: 'certificado', alumno: a.id, archivo: true })}>Certificado</Button>
              <Button size="sm" fullWidth variant="secondary" onPress={() => setDoc({ tipo: 'libreta', alumno: a.id, periodo: ult, archivo: true })}>Última libreta</Button>
              {p.config.gestion === 'privada' && <Button size="sm" fullWidth variant="secondary" className="col-span-2" onPress={() => setDoc({ tipo: 'estado-cuenta', alumno: a.id, archivo: true })}>Estado de cuenta 2027</Button>}
            </div>
          </div>
        ))}
      </div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
/** Aviso en el inicio de quien prepara o acaba de abrir el año. */
export function AvisoApertura() {
  const { d, rol, dni, ir } = useApp()
  if (rol === 'docente') {
    if (d.anio === 2027) return d.hoy >= P.desdeInforme(d) && P.seccionesSinInforme(d).some((s) => s.tutor === dni) ? <Fila icono={<GraduationCap className="size-5" />} color="bg-peach-100 text-peach-700" titulo="Informe para 2028" detalle="Información de tus alumnos para su próximo docente" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('apertura')} /> : null
    const dx = P.dxDocente(d, dni).filter((x) => x.hechos < x.total)
    if (d.anio !== 2028 || d.hoy > '2028-04-14') return null
    return <Fila icono={<GraduationCap className="size-5" />} color="bg-mint-100 text-mint-700" titulo="Mi aula 2028" detalle={dx.length ? `${dx.length} ${dx.length === 1 ? 'diagnóstico' : 'diagnósticos'} por registrar hasta el ${fechaCorta(P.FIN_DX)}` : 'Conoce a tus alumnos'} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('apertura')} />
  }
  if (d.anio === 2027 && d.hoy >= '2028-01-03') { const l = P.pasosApertura(d); return <Fila icono={<School className="size-5" />} color="bg-peach-100 text-peach-700" titulo="Apertura 2028" detalle={`${l.filter((x) => x.listo).length} de ${l.length} pasos listos`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('apertura')} /> }
  const n = rol === 'direccion' ? P.nominasPorAprobar(d).length : 0
  if (d.anio === 2028 && (n || d.hoy <= P.FIN_DX)) return <Fila icono={n ? <TriangleAlert className="size-5" /> : <School className="size-5" />} color={n ? 'bg-peach-100 text-peach-700' : 'bg-mint-100 text-mint-700'} titulo={n ? 'Nóminas por aprobar en SIAGIE' : 'Inicio de clases'} detalle={n ? `${n} secciones de 2028` : 'Diagnóstico y familias'} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('apertura')} />
  return null
}
