import { useState } from 'react'
import { Button, Chip, Input, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { BookOpen, CheckCheck, ClipboardCheck, FileCheck2, Lock, Megaphone, MessageSquareText, PenLine, ShieldAlert } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { esLectivo, fechaLarga, fechaMedia, mayus } from '../dominio/base'
import { AREAS, CONDUCTA, GRADO, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { guardarComentario, registrosDe } from '../dominio/cierre'
import { historial, pendientesDe, porReiteracion } from '../dominio/disciplina'
import {
  NE, NOTA_MINIMA, alumnoPor, asistenciaPendiente, cierreDe, clasesDocente, comentarioDe, esBaja, fechasCierre, lista, marcaDe, nombreCorto, nombrePeriodo, notaDe, periodoActual, periodoEnCierre, periodos, registroDe, seccionPor, seccionesDocente,
} from '../dominio/reglas'
import type { EstadoAsistencia, Marca, NotaReg, Seccion } from '../dominio/tipos'
import { IlusDocente } from '../components/Ilustraciones'
import { evidencias, notaSugerida, porRevisar } from '../dominio/tareas'
import { esperaDocente, hilosDe } from '../dominio/mensajes'
import { AvisoApertura } from './Apertura'
import { AvisoVisitas } from './Visitas'
import { AvisoSalud } from './Topico'
import { AvisoTrabajo } from './MiTrabajo'
import { AvisoAcompana } from './Acompana'
import { AvisoInclusion } from './Inclusion'
import { AvisoTutoria } from './Tutoria'
import { AvisoReportes } from './Reportes'
import { AvisoBiblioteca } from './Biblioteca'
import { AvisoInventario } from './Inventario'
import { AvisoRaciones } from './Comedor'
import { llegoEn } from '../dominio/movilidad'
import { Botonera, Campo, Cara, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, Titulo, TONO, Vacio, tonoNota } from '../components/ui'

function useMisSecciones(): Seccion[] {
  const { d, dni } = useApp()
  return seccionesDocente(d, dni)
}
const SinSecciones = ({ titulo }: { titulo: string }) => <Pantalla encabezado={<Encabezado titulo={titulo} />}><Vacio dibujo>Tus secciones no están activas con la configuración actual del colegio.</Vacio></Pantalla>

// ---------- Inicio docente ----------
export function InicioDocente() {
  const { d, dni, yo, ir } = useApp()
  const secs = useMisSecciones()
  const clases = esLectivo(d.hoy) ? clasesDocente(d, dni, d.hoy).map((b) => ({ s: seccionPor(d, b.seccion)!, b })) : []
  const falta = secs.find((s) => asistenciaPendiente(d, s.id))
  const just = d.justificaciones.filter((j) => j.estado === 'enviada' && secs.some((s) => s.tutor === dni && s.id === alumnoPor(d, j.alumno)?.seccion)).length
  const revisar = porRevisar(d, dni).length
  const mensajes = hilosDe(d, dni).filter(esperaDocente).length
  const enCierre = periodoEnCierre(d)
  const porEntregar = enCierre === null ? 0 : registrosDe(d, dni).filter((x) => registroDe(d, enCierre, x.s, x.ar.nombre).estado !== 'entregado').length
  const mios = secs.filter((s) => s.tutor === dni).flatMap((s) => lista(d, s.id))
  const casos = d.incidencias.filter((i) => i.registra === nombreCorto(yo) && pendientesDe(d, i).length).length + porReiteracion(d, mios).length
  const citas = d.tramites.filter((t) => t.tipo === 'cita' && t.estado === 'recibido' && secs.some((s) => s.tutor === dni && s.id === alumnoPor(d, t.alumno)?.seccion)).length
  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{mayus(fechaLarga(d.hoy))}</p>
      <h1 className="mb-1 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {yo.nombres}</h1>
      <p className="text-[15px] text-muted">{clases.length ? `Hoy tienes ${clases.length} ${clases.length === 1 ? 'clase' : 'clases'}.` : falta ? `Hoy solo tienes tutoría de ${falta.nombre}.` : 'Hoy no tienes clases.'}</p>
      <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-center gap-2">
          <div className="flex-1"><p className="text-sm font-semibold text-lav-600">{falta ? 'Falta tomar asistencia' : 'Asistencia al día'}</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight">{(falta ?? secs[0])?.nombre ?? '—'}</p>{(falta ?? secs[0]) && <p className="mt-1.5 text-sm text-muted">{NIVEL_NOMBRE[GRADO[(falta ?? secs[0]).grado].nivel]} · {lista(d, (falta ?? secs[0]).id).length} alumnos</p>}</div>
          <IlusDocente className="h-24 w-28 shrink-0" />
        </div>
        <Button fullWidth size="lg" className="mt-4" variant={falta ? 'primary' : 'secondary'} onPress={() => ir('asistencia')}><ClipboardCheck className="size-5" /> {falta ? 'Tomar asistencia' : 'Ver asistencia'}</Button>
      </div>
      <div className="mt-3 flex flex-col gap-2 empty:hidden"><AvisoTutoria /><AvisoTrabajo /><AvisoInclusion /><AvisoAcompana /><AvisoApertura /><AvisoVisitas /><AvisoSalud /><AvisoReportes /><AvisoBiblioteca /><AvisoInventario /><AvisoRaciones /></div>
      {(revisar > 0 || mensajes > 0 || just > 0 || citas > 0 || porEntregar > 0 || casos > 0) && (
        <div className="mt-3 flex flex-col gap-2">
          {porEntregar > 0 && <Fila icono={<FileCheck2 className="size-5" />} color="bg-lav-100 text-lav-600" titulo={`Cierre del ${nombrePeriodo(d, enCierre!)}`} detalle={`${porEntregar} ${porEntregar === 1 ? 'registro' : 'registros'} por entregar, hasta el ${fechaMedia(fechasCierre(d, enCierre!).entrega)}`} onPress={() => ir('cierre')} />}
          {just > 0 && <Fila icono={just} color="bg-peach-100 text-peach-700" titulo="Justificaciones por revisar" onPress={() => ir('asistencia')} />}
          {casos > 0 && <Fila icono={casos} color="bg-coral-100 text-coral-700" titulo="Convivencia por atender" onPress={() => ir('convivencia')} />}
          {citas > 0 && <Fila icono={citas} color="bg-sky-100 text-sky-700" titulo="Citas pedidas por familias" onPress={() => ir('tramites')} />}
          {revisar > 0 && <Fila icono={revisar} titulo="Entregas por revisar" onPress={() => ir('tareas')} />}
          {mensajes > 0 && <Fila icono={mensajes} color="bg-lav-100 text-lav-600" titulo="Mensajes de familias por responder" onPress={() => ir('comunicados', 'mensajes')} />}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {([{ t: 'Registrar notas', I: PenLine, r: 'registro', c: TONO.mint }, { t: 'Nueva tarea', I: BookOpen, r: 'tareas', c: TONO.peach }, { t: 'Comunicado', I: Megaphone, r: 'comunicados', c: TONO.sky }, { t: 'Incidencia', I: ShieldAlert, r: 'convivencia', c: TONO.coral }] as const).map(({ t, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex items-center gap-2.5 rounded-[22px] bg-white p-3 text-left shadow-sm"><span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${c.suave} ${c.texto}`}><I className="size-5" aria-hidden="true" /></span><span className="text-sm font-semibold leading-tight">{t}</span></button>
        ))}
      </div>
      {clases.length > 0 && <Titulo accion={{ texto: 'Horario', ruta: 'horario' }}>Tus clases de hoy</Titulo>}
      <ol className="flex flex-col gap-2">{clases.map(({ s, b }) => <li key={s.id + b.inicio}><Fila icono={<span className="tabular text-xs">{b.inicio}</span>} titulo={s.nombre} detalle={b.visita ? `Visita: ${b.visita}` : <>{b.area} · {b.aula} · {lista(d, s.id).length} alumnos{b.titular && <span className="block">Reemplazas a {b.titular}{b.actividad ? `. ${b.actividad}` : ''}</span>}</>} derecha={b.titular && <Chip size="sm" variant="soft" color="accent">Reemplazo</Chip>} /></li>)}</ol>
    </Pantalla>
  )
}

// ---------- Tomar asistencia ----------
export function TomarAsistencia() {
  const { d, dni, hacer } = useApp()
  const secs = useMisSecciones()
  const [sid, setSid] = useState(secs.find((s) => asistenciaPendiente(d, s.id))?.id ?? secs[0]?.id ?? '')
  const s = secs.find((x) => x.id === sid) ?? secs[0]
  const [marcas, setMarcas] = useState<Record<string, Marca>>({})
  const [tarde, setTarde] = useState<string | null>(null)
  const [hora, setHora] = useState('08:10')
  if (!s) return <SinSecciones titulo="Asistencia" />
  const todos = lista(d, s.id)
  const alumnos = todos.filter((a) => a.ingreso <= d.hoy)
  const nuevos = todos.filter((a) => a.ingreso > d.hoy)
  const pendiente = asistenciaPendiente(d, s.id)
  const toma = d.tomas[`${d.hoy}|${s.id}`]
  const val = (id: string): Marca | undefined => marcas[id] ?? marcaDe(d, alumnos.find((a) => a.id === id)!, d.hoy) ?? undefined
  const n = (e: EstadoAsistencia) => alumnos.filter((a) => val(a.id)?.e === e).length
  const sin = alumnos.filter((a) => !val(a.id)).length
  const cambios = Object.keys(marcas).length > 0
  const just = d.justificaciones.filter((j) => j.estado === 'enviada' && todos.some((a) => a.id === j.alumno))
  const guardar = () => {
    const r = hacer((x) => A.tomarAsistencia(x, s.id, Object.fromEntries(alumnos.map((a) => [a.id, val(a.id)!])), dni), `Asistencia de ${s.nombre} guardada`, (k) => (k ? `Se avisó a ${k} ${k === 1 ? 'familia' : 'familias'}.` : 'Sin faltas ni tardanzas nuevas.'))
    if (r !== null) setMarcas({})
  }
  const elegir = (id: string, k: string) => {
    if (k === 'T') { setTarde(id); return }
    setMarcas({ ...marcas, [id]: { e: k === 'P' ? 'presente' : 'falta' } })
  }
  const hh = (v: string) => `${Number(v.slice(0, 2)) % 12 || 12}:${v.slice(3)}`
  if (!esLectivo(d.hoy)) return <Pantalla encabezado={<Encabezado titulo="Asistencia" />}><Vacio dibujo>Hoy no hay clases.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo="Asistencia" />}>
      <Elegir label="Sección" valor={s.id} onChange={(v) => { setSid(v); setMarcas({}) }} opciones={secs.map((x) => ({ id: x.id, t: `${x.nombre} · ${NIVEL_NOMBRE[GRADO[x.grado].nivel]}`, d: asistenciaPendiente(d, x.id) ? 'Por tomar' : 'Registrada' }))} />
      <p className="mt-2 text-sm text-muted">{mayus(fechaLarga(d.hoy))} · {pendiente ? 'por tomar' : toma ? `registrada a las ${toma.hora}` : 'registrada en la primera hora; puedes corregirla'}</p>
      {just.length > 0 && (
        <>
          <Titulo>Justificaciones por revisar</Titulo>
          {just.map((j) => {
            const a = alumnoPor(d, j.alumno)!
            return (
              <div key={j.id} className="mb-2 rounded-[22px] bg-white p-4 shadow-sm"><p className="font-semibold">{nombreCorto(a)} · {fechaMedia(j.fecha)}{A.fechasDe(j).length > 1 && ` al ${fechaMedia(A.fechasDe(j).at(-1)!)}`}</p>{j.fecha > d.hoy && <p className="text-sm font-semibold text-lav-600">Aviso de ausencia</p>}<p className="text-sm text-muted">{j.motivo}{j.archivo ? ` · ${j.archivo}` : ' · sin documento'}</p>
                <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => A.resolverJustificacion(x, j.id, false), 'Justificación no aceptada')}>No aceptar</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => A.resolverJustificacion(x, j.id, true), 'Falta justificada', 'La familia recibió el aviso.')}>Aceptar</Button></div></div>
            )
          })}
        </>
      )}
      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[['Presentes', n('presente'), 'bg-mint-100 text-mint-700'], ['Tardanzas', n('tardanza'), 'bg-peach-100 text-peach-700'], ['Faltas', n('falta') + n('justificada'), 'bg-coral-100 text-coral-700'], ['Sin marcar', sin, 'bg-white text-muted shadow-sm']].map(([t, v, c]) => <div key={t} className={`rounded-[18px] px-1 py-2.5 ${c}`}><p className="text-xl font-extrabold tabular">{v}</p><p className="text-[11px] font-semibold">{t}</p></div>)}
      </div>
      <div className="mb-3 mt-5 flex items-center justify-between"><h2 className="text-[17px] font-bold">{alumnos.length} alumnos</h2>{sin > 0 && <Button size="sm" variant="secondary" onPress={() => setMarcas({ ...marcas, ...Object.fromEntries(alumnos.filter((a) => !val(a.id)).map((a) => [a.id, { e: 'presente' as const }])) })}><CheckCheck className="size-4" /> El resto, presente</Button>}</div>
      <ul className="flex flex-col gap-2">
        {alumnos.map((a) => {
          const v = val(a.id)
          return (
            <li key={a.id} className="flex items-center gap-3 rounded-[20px] bg-white p-2.5 pl-3 shadow-sm">
              <Cara a={a} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.nombres}</span><span className="block truncate text-xs text-muted">{a.apellidos}{v?.e === 'tardanza' ? ` · ${v.h}${v.j ? ', justificada' : ''}` : ''}</span>{(() => { const mv = llegoEn(d, a.id); return mv && <span className={`block truncate text-xs font-semibold ${mv.subio ? 'text-mint-700' : 'text-peach-700'}`}>{mv.t}</span> })()}</span>
              {v?.e === 'justificada' ? <Chip size="sm" variant="soft" color="accent">{v.s ? 'Suspensión' : 'Justificada'}</Chip> : (
                <ToggleButtonGroup size="sm" isDetached aria-label={`Asistencia de ${nombreCorto(a)}`} selectedKeys={v ? [v.e === 'presente' ? 'P' : v.e === 'tardanza' ? 'T' : 'F'] : []} onSelectionChange={(k) => { const x = [...k][0]; if (x) elegir(a.id, String(x)); else if (v?.e === 'tardanza') setTarde(a.id) }}>
                  <ToggleButton id="P" aria-label="Presente" className="data-[selected=true]:bg-mint-400 data-[selected=true]:text-ink">P</ToggleButton>
                  <ToggleButton id="T" aria-label="Tardanza" className="data-[selected=true]:bg-peach-400 data-[selected=true]:text-ink">T</ToggleButton>
                  <ToggleButton id="F" aria-label="Falta" className="data-[selected=true]:bg-coral-400 data-[selected=true]:text-ink">F</ToggleButton>
                </ToggleButtonGroup>
              )}
            </li>
          )
        })}
        {nuevos.map((a) => <li key={a.id} className="flex items-center gap-3 rounded-[20px] bg-lav-100 p-3"><Cara a={a} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{nombreCorto(a)}</span><span className="block text-xs text-muted">Empieza el {fechaMedia(a.ingreso)}</span></span><Chip size="sm" color="accent">Nuevo</Chip></li>)}
      </ul>
      <Button fullWidth size="lg" className="mt-5" isDisabled={sin > 0 || (!pendiente && !cambios)} onPress={guardar}>{sin > 0 ? `Faltan ${sin} por marcar` : pendiente ? 'Guardar asistencia' : cambios ? 'Guardar corrección' : 'Asistencia guardada'}</Button>
      <Hoja abierta={!!tarde} cerrar={() => setTarde(null)} titulo="Hora de ingreso" detalle={tarde ? nombreCorto(alumnoPor(d, tarde)!) : ''} pie={<Button fullWidth size="lg" isDisabled={!hora} onPress={() => { setMarcas({ ...marcas, [tarde!]: { e: 'tardanza', h: hh(hora) } }); setTarde(null) }}>Marcar tardanza</Button>}>
        <Campo id="hora-ing" label="Hora" tipo="time" valor={hora} onChange={setHora} min="08:01" max="13:30" />
      </Hoja>
    </Pantalla>
  )
}

// ---------- Registro de notas ----------
/** Faltas registradas en el periodo, como apoyo para poner la nota de conducta. */
function FaltasDelPeriodo({ id, per }: { id: string; per: number }) {
  const { d } = useApp()
  const { periodo: x, meritos } = historial(d, id, per)
  const l = [x.leves && `${x.leves} ${x.leves === 1 ? 'leve' : 'leves'}`, x.graves && `${x.graves} ${x.graves === 1 ? 'grave' : 'graves'}`, x.muyGraves && `${x.muyGraves} muy ${x.muyGraves === 1 ? 'grave' : 'graves'}`].filter(Boolean)
  return l.length || meritos ? <span className={`block text-xs font-semibold ${l.length ? 'text-peach-700' : 'text-mint-700'}`}>{l.length ? `Faltas: ${l.join(', ')}` : 'Con reconocimiento'}</span> : null
}
const MOTIVOS_NE = ['Ingresó hace poco', 'Ausencia prolongada por salud', 'Sin evidencias suficientes']
export function RegistroNotas() {
  const { d, dni, hacer, param, ir } = useApp()
  const secs = useMisSecciones()
  // Desde el cierre llega qué abrir: periodo|sección|área|competencia
  const [pp, ps, pa, pc] = param.split('|')
  const enCierre = periodoEnCierre(d)
  const [perSel, setPerSel] = useState(pp !== '' ? Number(pp) : enCierre ?? periodoActual(d))
  const [sid, setSid] = useState(ps || secs[0]?.id || '')
  const s = secs.find((x) => x.id === sid) ?? secs[0]
  const [comp, setComp] = useState(pa ? `${pa}|${pc}` : '')
  const [borr, setBorr] = useState<Record<string, { v?: string; rec?: string }>>({})
  const [rec, setRec] = useState<string | null>(null)
  const [com, setCom] = useState('')
  const [solo, setSolo] = useState(!!pa)
  if (!s) return <SinSecciones titulo="Notas" />
  const mia = empleado(dni)?.area
  const areas = [...AREAS[GRADO[s.grado].nivel].filter((a) => !mia || a.nombre === mia), ...(s.tutor === dni ? [CONDUCTA] : [])]
  const opciones = areas.flatMap((a) => a.competencias.map((c, i) => ({ id: `${a.nombre}|${i}`, t: a === CONDUCTA ? 'Conducta (tutoría)' : c, d: a === CONDUCTA ? 'De 0 a 20' : a.nombre })))
  const actual = opciones.some((o) => o.id === comp) ? comp : opciones[0].id
  const [area, idx] = [actual.split('|')[0], Number(actual.split('|')[1])]
  const conducta = area === CONDUCTA.nombre
  const lit = GRADO[s.grado].escala === 'literal' && !conducta
  const per = Math.min(perSel, periodos(d).length - 1)
  const p = periodos(d)[per]
  const f = fechasCierre(d, per)
  const cierre = cierreDe(d, per, s.id)
  const reg = registroDe(d, per, s, area)
  const fijo = !!cierre || reg.estado === 'entregado'
  const alumnos = lista(d, s.id).filter((a) => a.ingreso <= p.hasta)
  const k = (id: string) => `${per}|${s.id}|${actual}|${id}`
  const guardada = (id: string) => notaDe(d, alumnos.find((a) => a.id === id)!, per, area, idx)
  const v = (id: string) => borr[k(id)]?.v ?? (guardada(id) ? String(guardada(id)!.v) : '')
  const r = (id: string) => borr[k(id)]?.rec ?? guardada(id)?.rec ?? ''
  const poner = (id: string, x: { v?: string; rec?: string }) => setBorr({ ...borr, [k(id)]: { v: v(id), rec: r(id), ...x } })
  const mala = (x: string) => !lit && x !== '' && x !== NE && Number(x) > 20
  const baja = (x: string) => (x === NE ? false : lit ? x === 'C' : x !== '' && Number(x) < NOTA_MINIMA)
  const sinTexto = (id: string) => (baja(v(id)) && r(id).trim().length < 10) || (v(id) === NE && !r(id).trim())
  const con = alumnos.filter((a) => v(a.id) !== '')
  const nums = lit ? [] : con.map((a) => Number(v(a.id))).filter((x) => x <= 20)
  const publicadas = alumnos.filter((a) => guardada(a.id)?.pub).length
  const guardar = (pub: boolean) => {
    const notas: Record<string, NotaReg> = {}
    for (const a of con) {
      const g = guardada(a.id)
      const nv = lit || v(a.id) === NE ? v(a.id) : Number(v(a.id))
      if (g && g.v === nv && (g.rec ?? '') === r(a.id) && g.pub >= pub) continue
      notas[a.id] = { v: nv, rec: r(a.id), pub }
    }
    if (hacer((x) => A.guardarNotas(x, s.id, per, area, idx, notas, pub), pub ? 'Notas publicadas' : 'Borrador guardado', pub ? 'Las familias ya las pueden ver.' : 'Las familias aún no las ven.')) setBorr({})
  }
  const sel = rec ? alumnos.find((a) => a.id === rec) : undefined
  // Al completar una fila sigue a la vista: se filtra por lo que ya estaba guardado
  const faltan = alumnos.filter((a) => { const g = guardada(a.id); return !g || (esBaja(g.v) && (g.rec ?? '').length < 10) })
  const vista = solo && !fijo && faltan.length ? faltan : alumnos
  const evid = new Map(conducta ? [] : alumnos.map((a) => [a.id, evidencias(d, a, per, area, idx)] as const))
  const sugeridas = alumnos.flatMap((a) => { const l = evid.get(a.id) ?? []; const x = notaSugerida(l); return x === null ? [] : [{ a, l, s: x }] })
  const periodosAbiertos = periodos(d).map((_, i) => i).filter((i) => i === periodoActual(d) || i === enCierre || i === per)
  return (
    <Pantalla encabezado={<Encabezado titulo="Registro de notas" atras={pa ? 'cierre' : undefined} />}>
      {periodosAbiertos.length > 1 && <div className="mb-3"><Pastillas etiqueta="Periodo" valor={String(per)} onChange={(x) => setPerSel(Number(x))} opciones={periodosAbiertos.map((i) => ({ id: String(i), t: nombrePeriodo(d, i) }))} /></div>}
      <div className="flex flex-col gap-3">
        <Elegir label="Sección" valor={s.id} onChange={setSid} opciones={secs.map((x) => ({ id: x.id, t: `${x.nombre} · ${NIVEL_NOMBRE[GRADO[x.grado].nivel]}` }))} />
        <Elegir label="Competencia" valor={actual} onChange={setComp} opciones={opciones} />
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-[24px] bg-lav-100 p-4">
        <div className="flex-1"><p className="text-sm font-semibold text-lav-600">{nombrePeriodo(d, per)} · {cierre ? 'cerrado' : `entrega hasta el ${fechaMedia(f.entrega)}`}</p><p className="mt-1 text-sm text-muted">{lit ? 'Letras: AD, A, B, C' : 'De 0 a 20, mínimo 11'} · {con.length} de {alumnos.length} con nota{publicadas ? `, ${publicadas} publicadas` : ''}</p></div>
        {!lit && <div className="text-right"><p className="text-2xl font-extrabold tabular">{nums.length ? (nums.reduce((x, y) => x + y, 0) / nums.length).toFixed(1) : '–'}</p><p className="text-xs text-muted">promedio</p></div>}
      </div>
      {fijo && <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-sm"><Lock className="size-5 shrink-0 text-lav-600" aria-hidden="true" /><p className="min-w-0 flex-1 text-sm">{cierre ? 'Periodo cerrado. Una nota solo cambia con una rectificación.' : `Entregado el ${fechaMedia(reg.fecha!)}. Para cambiarlo, dirección te lo tiene que devolver.`}</p>{cierre && <Button size="sm" variant="secondary" onPress={() => ir('cierre')}>Pedir</Button>}</div>}
      {reg.estado === 'observado' && !cierre && <p className="mt-3 rounded-[22px] bg-peach-100 p-4 text-sm text-peach-700"><b>Dirección:</b> {reg.obs}</p>}
      {!fijo && !conducta && sugeridas.length > 0 && <div className="mt-3 flex items-center justify-between gap-3 rounded-[22px] bg-white p-3.5 shadow-sm"><p className="text-sm"><b>{Math.max(...sugeridas.map((x) => x.l.length))} {Math.max(...sugeridas.map((x) => x.l.length)) === 1 ? 'tarea' : 'tareas'}</b> de esta competencia <span className="block text-muted">Orientan la nota; tú decides.</span></p><Button size="sm" variant="secondary" isDisabled={!sugeridas.some((x) => v(x.a.id) === '')} onPress={() => setBorr({ ...borr, ...Object.fromEntries(sugeridas.filter((x) => v(x.a.id) === '').map((x) => [k(x.a.id), { v: String(x.s), rec: r(x.a.id) }])) })}>Sugerir notas</Button></div>}
      {!fijo && faltan.length > 0 && faltan.length < alumnos.length && <div className="mt-3 flex items-center justify-between gap-3"><p className="text-sm font-semibold">{solo ? `${vista.length} por completar` : `${alumnos.length} alumnos`}</p><Button size="sm" variant="secondary" onPress={() => setSolo(!solo)}>{solo ? 'Ver todos' : `Solo los que faltan (${faltan.length})`}</Button></div>}
      <ul className="mt-4 flex flex-col gap-2">
        {vista.map((a) => {
          const x = v(a.id)
          return (
            <li key={a.id} className="flex items-center gap-2 rounded-[20px] bg-white p-2.5 pl-3.5 shadow-sm">
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.apellidos.split(' ')[0]}, {a.nombres}</span>
                {conducta && <FaltasDelPeriodo id={a.id} per={per} />}
                {(evid.get(a.id)?.length ?? 0) > 0 && <span className="block truncate text-xs text-muted">Tareas: {evid.get(a.id)!.map((x) => x.e?.nota ?? (x.estado === 'entregada' ? 'por revisar' : 'no entregó')).join(' · ')}</span>}
                {mala(x) ? <span className="block text-xs font-semibold text-coral-700">Debe estar entre 0 y 20</span> : sinTexto(a.id) ? <span className="block text-xs font-semibold text-coral-700">{x === NE ? 'Falta el motivo' : conducta ? 'Falta describir la conducta' : 'Falta la recomendación'}</span> : x === NE ? <span className="block truncate text-xs text-muted">{r(a.id)}</span> : guardada(a.id) && !borr[k(a.id)] ? <span className="block text-xs text-muted">{guardada(a.id)!.pub ? 'Publicada' : 'Borrador'}</span> : null}</span>
              {(x !== '' || !fijo) && <button type="button" onClick={() => { setRec(a.id); setCom(comentarioDe(d, a, per)) }} aria-label={`${conducta ? 'Descripción' : 'Recomendación'} para ${nombreCorto(a)}`} className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${r(a.id) ? 'bg-lav-100 text-lav-600' : 'text-muted'}`}><MessageSquareText className="size-5" /></button>}
              {lit ? (
                <ToggleButtonGroup size="sm" isDetached isDisabled={fijo || x === NE} aria-label={`Nivel de ${nombreCorto(a)}`} selectedKeys={x ? [x] : []} onSelectionChange={(q) => { const y = [...q][0]; if (y) poner(a.id, { v: String(y) }) }}>
                  {['AD', 'A', 'B', 'C'].map((l) => <ToggleButton key={l} id={l} className="min-w-8 px-1.5">{l}</ToggleButton>)}
                </ToggleButtonGroup>
              ) : <Input aria-label={`Nota de ${nombreCorto(a)}`} disabled={fijo || x === NE} inputMode="numeric" placeholder="–" value={x} onChange={(e) => poner(a.id, { v: e.target.value.replace(/\D/g, '').slice(0, 2) })} className={`h-11 w-14 shrink-0 text-center text-base font-bold tabular ${mala(x) ? 'ring-2 ring-coral-400' : x !== '' && x !== NE ? TONO[tonoNota(Number(x))].texto : ''}`} />}
            </li>
          )
        })}
      </ul>
      {!fijo && (
        <div className="mt-5 flex gap-2">
          <Button size="lg" variant="secondary" className="flex-1 bg-white shadow-sm" isDisabled={!Object.keys(borr).length} onPress={() => guardar(false)}>Guardar borrador</Button>
          <Button size="lg" className="flex-1" isDisabled={!con.length || (publicadas === con.length && !Object.keys(borr).length)} onPress={() => guardar(true)}>Publicar</Button>
        </div>
      )}
      <Hoja abierta={!!sel} cerrar={() => setRec(null)} titulo={sel && v(sel.id) === NE ? 'Sin evaluar' : conducta ? 'Conducta y comentario' : 'Recomendación para la familia'} detalle={sel && `${nombreCorto(sel)}${v(sel.id) ? ` · ${v(sel.id) === NE ? 'no evaluado' : `nota ${v(sel.id)}`}` : ''}`}
        pie={!fijo && <Button fullWidth size="lg" onPress={() => { if (conducta && sel && com !== comentarioDe(d, sel, per)) hacer((x) => guardarComentario(x, sel.id, per, com), 'Comentario guardado', 'Sale en la libreta.'); setRec(null) }}>Listo</Button>}>
        {sel && (v(sel.id) === NE
          ? <Botonera etiqueta="Motivo" cols={1} valor={r(sel.id)} onChange={(x) => poner(sel.id, { rec: x })} opciones={MOTIVOS_NE.map((t) => ({ id: t, t, off: fijo }))} />
          : v(sel.id) !== '' && (fijo ? <p className="text-sm">{r(sel.id) || 'Sin recomendación.'}</p> : <Campo id="rec" label={conducta ? 'Descripción de la conducta' : 'Qué puede hacer para mejorar'} area valor={r(sel.id)} onChange={(x) => poner(sel.id, { rec: x })} ayuda={baja(v(sel.id)) ? (conducta ? 'Obligatoria: la conducta desaprobada debe describirse (DS 021-2026).' : 'Obligatoria para publicar una nota por debajo del mínimo.') : 'Se muestra junto a la nota.'} />))}
        {sel && conducta && !fijo && <Campo id="com" label="Comentario para la libreta" opcional area valor={com} onChange={setCom} />}
        {sel && !fijo && <Interruptor titulo="No evaluado" descripcion="Indica el motivo. No cuenta para el promedio." isSelected={v(sel.id) === NE} onChange={(x) => poner(sel.id, x ? { v: NE, rec: '' } : { v: '', rec: '' })} />}
      </Hoja>
    </Pantalla>
  )
}
