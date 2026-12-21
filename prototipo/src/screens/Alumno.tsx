import { Avatar, Chip } from '@heroui/react'
import { BookOpen, Bus, CalendarClock, ChevronRight, IdCard, Library, UtensilsCrossed } from 'lucide-react'
import { useApp } from '../store'
import { HORARIO_MATEO, HOY, LIBROS, NOTAS } from '../data'
import { IlusMochila } from '../components/Ilustraciones'
import { QrEjemplo } from '../components/QrEjemplo'
import { Encabezado, Nota, Pantalla, TONO, Titulo, soles } from '../components/ui'

// ---------- Inicio del alumno ----------
export function InicioAlumno() {
  const { hijo, tareas, ir, saldo, prestamos, esPrivada } = useApp()
  const pendientes = tareas.filter((t) => t.hijo === hijo.id && t.estado === 'pendiente')
  const manana = pendientes.filter((t) => t.diasRestantes <= 1)
  const siguiente = (HORARIO_MATEO.L ?? []).find((b) => b.inicio === '11:20') ?? HORARIO_MATEO.L[1]
  const recientes = (NOTAS[hijo.id] ?? [])
    .flatMap((a) => a.competencias.map((c) => ({ area: a.area, color: a.color, competencia: c.nombre, nota: c.notas[1] ?? c.literal?.[1] ?? null })))
    .filter((x) => x.nota !== null)
    .slice(0, 3)
  const prestamo = prestamos[0]
  const libro = LIBROS.find((l) => l.id === prestamo?.libro)

  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{HOY.texto}</p>
      <h1 className="mb-4 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {hijo.nombre}</h1>

      <button type="button" onClick={() => ir('horario')} className="flex w-full items-center gap-2 rounded-[28px] bg-lav-100 p-5 text-left">
        <div className="flex-1">
          <p className="text-sm font-semibold text-lav-600">Siguiente clase · {siguiente.inicio}</p>
          <p className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight">{siguiente.area}</p>
          <p className="mt-1 text-sm text-muted">{siguiente.aula} · {siguiente.docente}</p>
        </div>
        <IlusMochila className="h-24 w-24 shrink-0" />
      </button>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => ir('tareas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-peach-100 text-peach-700">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-2xl font-extrabold">{pendientes.length}</p>
          <p className="text-sm text-muted">tareas pendientes</p>
        </button>
        <button type="button" onClick={() => ir('carne')} className="rounded-[24px] bg-white p-4 text-left shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <IdCard className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-2xl font-extrabold">{hijo.racha} días</p>
          <p className="text-sm text-muted">sin faltar · ver carné</p>
        </button>
      </div>

      {manana.length > 0 && (
        <>
          <Titulo accion={{ texto: 'Todas', ruta: 'tareas' }}>Para mañana</Titulo>
          <div className="flex flex-col gap-2">
            {manana.map((t) => (
              <button key={t.id} type="button" onClick={() => ir('tareas')} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${TONO[t.color].suave} ${TONO[t.color].texto} text-sm font-extrabold`}>{t.area.slice(0, 2)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.titulo}</span>
                  <span className="block text-sm text-muted">{t.area} · {t.entrega}</span>
                </span>
                <ChevronRight className="size-5 text-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        </>
      )}

      <Titulo>Tus servicios</Titulo>
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { t: 'Biblioteca', s: libro ? 'Devuelve el vie' : 'Sin préstamos', I: Library, r: 'biblioteca' as const, c: 'bg-mint-100 text-mint-700' },
          { t: esPrivada ? 'Comedor' : 'Menú', s: esPrivada ? soles(saldo) : 'Menú del día', I: UtensilsCrossed, r: 'comedor' as const, c: 'bg-peach-100 text-peach-700' },
          { t: 'Movilidad', s: 'Ruta 3', I: Bus, r: 'movilidad' as const, c: 'bg-sky-100 text-sky-700' },
        ].map(({ t, s, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex flex-col items-center gap-1.5 rounded-[22px] bg-white px-2 py-3.5 text-center shadow-sm">
            <span className={`flex size-10 items-center justify-center rounded-2xl ${c}`}>
              <I className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-bold leading-tight">{t}</span>
            <span className="text-[11px] leading-tight text-muted tabular">{s}</span>
          </button>
        ))}
      </div>

      {recientes.length > 0 && (
        <>
          <Titulo accion={{ texto: 'Notas', ruta: 'notas' }}>Notas recientes</Titulo>
          <div className="flex flex-col gap-2">
            {recientes.map((r) => (
              <div key={`${r.area}${r.competencia}`} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-muted">{r.area}</span>
                  <span className="block text-sm font-semibold leading-snug">{r.competencia}</span>
                </span>
                <Nota valor={r.nota} />
              </div>
            ))}
          </div>
        </>
      )}
    </Pantalla>
  )
}

// ---------- Carné digital ----------
export function Carne() {
  const { hijo, nombreColegio } = useApp()
  const codigo = hijo.id === 'sofia' ? '72458123' : hijo.id === 'mateo' ? '78123456' : '81234567'
  return (
    <Pantalla encabezado={<Encabezado titulo="Carné digital" />}>
      <div className="overflow-hidden rounded-[32px] bg-white shadow-sm">
        <div className="bg-accent px-5 pb-12 pt-5 text-white">
          <p className="text-sm font-semibold text-white/80">{nombreColegio}</p>
          <p className="text-lg font-extrabold">Carné de estudiante 2027</p>
        </div>
        <div className="-mt-9 flex flex-col items-center px-5 pb-6">
          <Avatar className="size-20 text-2xl ring-4 ring-white" variant="soft" color="accent">
            <Avatar.Fallback>{hijo.nombre[0]}{hijo.apellidos[0]}</Avatar.Fallback>
          </Avatar>
          <p className="mt-3 text-xl font-extrabold">{hijo.nombre} {hijo.apellidos}</p>
          <p className="text-sm text-muted">{hijo.grado} {hijo.seccion} · Sede Central</p>
          <div className="mt-4 rounded-[24px] bg-lav-100 p-4">
            <QrEjemplo semilla={`carne-${hijo.id}`} className="size-44" />
          </div>
          <p className="mt-3 text-sm font-semibold tabular">Código del estudiante {codigo}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            <Chip size="sm" variant="soft" color="accent">Ingreso</Chip>
            <Chip size="sm" variant="soft" color="success">Biblioteca</Chip>
            <Chip size="sm" variant="soft" color="warning">Kiosko</Chip>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-start gap-3 rounded-[22px] bg-white p-4 shadow-sm">
        <CalendarClock className="size-5 text-lav-600" aria-hidden="true" />
        <p className="text-sm text-muted">Muestra el QR en portería al llegar: tu familia recibe el aviso de ingreso al instante. QR de ejemplo.</p>
      </div>
    </Pantalla>
  )
}
