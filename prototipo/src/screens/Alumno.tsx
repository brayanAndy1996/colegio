import { Avatar, Chip } from '@heroui/react'
import { BookOpen, Bus, CalendarClock, ChevronRight, IdCard, Library, UtensilsCrossed } from 'lucide-react'
import { useApp } from '../store'
import { esLectivo, fechaLarga, fechaMedia, mayus, relativa, siguienteLectivo, soles } from '../dominio/base'
import { areasDe, dondeEstudia, horarioDe, iniciales, notaDe, periodoActual, racha, seccionPor } from '../dominio/reglas'
import { pendientesDe } from '../dominio/tareas'
import { AvisoBiblioteca } from './Biblioteca'
import { codigoCarne } from '../dominio/comedor'
import { IlusMochila } from '../components/Ilustraciones'
import { QrEjemplo } from '../components/QrEjemplo'
import { Encabezado, Fila, Nota, Pantalla, TONO, Titulo } from '../components/ui'

export function InicioAlumno() {
  const { d, alumno, ir, esPrivada } = useApp()
  const a = alumno!
  const dia = esLectivo(d.hoy) ? d.hoy : siguienteLectivo(d.hoy)
  const clase = horarioDe(d, seccionPor(d, a.seccion)!, dia)[0]
  const pend = pendientesDe(d, a).map((x) => ({ ...x.t, vence: x.vence }))
  const per = periodoActual(d)
  const notas = areasDe(d, a).flatMap((x) => x.competencias.map((c, i) => ({ area: x.nombre, c, n: notaDe(d, a, per, x.nombre, i) }))).filter((x) => x.n?.pub).slice(0, 3)
  const prest = d.prestamos.find((p) => p.alumno === a.id && p.estado === 'prestado')
  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{mayus(fechaLarga(d.hoy))}</p>
      <h1 className="mb-4 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {a.nombres.split(' ')[0]}</h1>
      <button type="button" onClick={() => ir('horario')} className="flex w-full items-center gap-2 rounded-[28px] bg-lav-100 p-5 text-left">
        <div className="flex-1"><p className="text-sm font-semibold text-lav-600">Primera clase {relativa(dia, d.hoy)} · {clase.inicio}</p><p className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight">{clase.area}</p><p className="mt-1 text-sm text-muted">{clase.aula} · {clase.docente}</p></div>
        <IlusMochila className="h-24 w-24 shrink-0" />
      </button>
      <div className="mt-3 flex flex-col gap-2 empty:hidden"><AvisoBiblioteca /></div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => ir('tareas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-peach-100 text-peach-700"><BookOpen className="size-5" aria-hidden="true" /></span><p className="mt-3 text-2xl font-extrabold tabular">{pend.length}</p><p className="text-sm text-muted">{pend.length === 1 ? 'tarea por hacer' : 'tareas por hacer'}</p></button>
        <button type="button" onClick={() => ir('asistencia')} className="rounded-[24px] bg-white p-4 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><CalendarClock className="size-5" aria-hidden="true" /></span><p className="mt-3 text-2xl font-extrabold tabular">{racha(d, a)}</p><p className="text-sm text-muted">días sin faltar</p></button>
      </div>
      {pend.length > 0 && (
        <><Titulo accion={{ texto: 'Todas', ruta: 'tareas' }}>Próximas entregas</Titulo><div className="flex flex-col gap-2">{pend.slice(0, 3).map((t) => { const ar = areasDe(d, a).find((x) => x.nombre === t.area); const c = TONO[ar?.color ?? 'lav']; return <Fila key={t.id} icono={ar?.corto} color={`${c.suave} ${c.texto}`} titulo={t.titulo} detalle={`${t.area} · ${t.vence < d.hoy ? 'venció' : 'para'} ${relativa(t.vence, d.hoy)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('tareas')} /> })}</div></>
      )}
      <Titulo>Tus servicios</Titulo>
      <div className="grid grid-cols-3 gap-2.5">
        {([{ t: 'Carné', s: 'Mi QR', I: IdCard, r: 'carne', c: 'bg-lav-100 text-lav-600' }, { t: 'Biblioteca', s: prest ? `Hasta el ${fechaMedia(prest.vence)}` : 'Sin préstamos', I: Library, r: 'biblioteca', c: 'bg-mint-100 text-mint-700' }, { t: esPrivada ? 'Comedor' : 'Menú', s: esPrivada ? soles(d.saldos[a.id] ?? 0) : 'Del día', I: UtensilsCrossed, r: 'comedor', c: 'bg-peach-100 text-peach-700' }] as const).map(({ t, s, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex flex-col items-center gap-1.5 rounded-[22px] bg-white px-2 py-3.5 text-center shadow-sm"><span className={`flex size-10 items-center justify-center rounded-2xl ${c}`}><I className="size-5" aria-hidden="true" /></span><span className="text-xs font-bold leading-tight">{t}</span><span className="text-[11px] leading-tight text-muted tabular">{s}</span></button>
        ))}
      </div>
      <button type="button" onClick={() => ir('movilidad')} className="mt-2.5 flex w-full items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><Bus className="size-5" /></span><span className="flex-1 font-semibold">Movilidad escolar</span><ChevronRight className="size-5 text-muted" /></button>
      {notas.length > 0 && <><Titulo accion={{ texto: 'Notas', ruta: 'notas' }}>Notas recientes</Titulo><div className="flex flex-col gap-2">{notas.map((x) => <Fila key={x.area + x.c} titulo={<span className="text-sm">{x.c}</span>} detalle={x.area} derecha={<Nota valor={x.n!.v} />} />)}</div></>}
    </Pantalla>
  )
}

export function Carne() {
  const { d, alumno, nombreColegio } = useApp()
  const a = alumno!
  return (
    <Pantalla encabezado={<Encabezado titulo="Carné digital" />}>
      <div className="overflow-hidden rounded-[32px] bg-white shadow-sm">
        <div className="bg-accent px-5 pb-12 pt-5 text-white"><p className="text-sm font-semibold text-white/80">{nombreColegio}</p><p className="text-lg font-extrabold">Carné de estudiante {d.anio}</p></div>
        <div className="-mt-9 flex flex-col items-center px-5 pb-6">
          <Avatar className="size-20 text-2xl ring-4 ring-white" variant="soft" color="accent"><Avatar.Fallback>{iniciales(a)}</Avatar.Fallback></Avatar>
          <p className="mt-3 text-center text-xl font-extrabold">{a.nombres} {a.apellidos}</p><p className="text-sm text-muted">{dondeEstudia(d, a)}</p>
          <div className="mt-4 rounded-[24px] bg-lav-100 p-4"><QrEjemplo semilla={a.id} className="size-44" /></div>
          <p className="mt-3 text-sm font-semibold tabular">DNI {a.id}</p><p className="text-sm text-muted">Código del comedor <b className="text-ink tabular">{codigoCarne(a.id)}</b></p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5"><Chip size="sm" variant="soft" color="accent">Ingreso</Chip><Chip size="sm" variant="soft" color="success">Biblioteca</Chip><Chip size="sm" variant="soft" color="warning">Comedor</Chip></div>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">QR de ejemplo: el dibujo no se puede escanear.</p>
    </Pantalla>
  )
}
