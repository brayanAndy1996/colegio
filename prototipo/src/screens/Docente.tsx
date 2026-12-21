import { useMemo, useState } from 'react'
import { Avatar, Button, Chip, Input, Label, ListBox, Select, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { BookOpen, CheckCheck, ClipboardCheck, Megaphone, PenLine, ShieldAlert } from 'lucide-react'
import { useApp } from '../store'
import { ALUMNOS_SECCION, CLASES_DOCENTE, HOY, NIVEL_NOMBRE, type ClaseHoy } from '../data'
import { IlusDocente } from '../components/Ilustraciones'
import { Encabezado, Pantalla, SelectorSede, Titulo, tonoNota, TONO } from '../components/ui'

type Marca = 'P' | 'T' | 'F'

function useSecciones() {
  const { config } = useApp()
  return CLASES_DOCENTE.filter((c) => config.niveles[c.nivel])
}

function alumnosDe(c: ClaseHoy) {
  return ALUMNOS_SECCION.slice(0, Math.min(ALUMNOS_SECCION.length, c.nivel === 'inicial' ? 12 : 16))
}

function SelectorSeccion({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const secciones = useSecciones()
  return (
    <Select fullWidth value={valor} onChange={(v) => onChange(String(v))} variant="secondary">
      <Label>Sección</Label>
      <Select.Trigger className="h-12 bg-white">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {secciones.map((s) => (
            <ListBox.Item key={s.id} id={s.id} textValue={`${s.seccion} ${NIVEL_NOMBRE[s.nivel]}`}>
              {s.seccion} · {NIVEL_NOMBRE[s.nivel]} · {s.inicio}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

// ---------- Inicio docente ----------
export function InicioDocente() {
  const { ir, multiSede } = useApp()
  const clases = useSecciones()
  const ahora = clases.find((c) => c.estado === 'ahora') ?? clases[0]
  const acciones = [
    { t: 'Tomar asistencia', I: ClipboardCheck, r: 'asistencia' as const, c: TONO.lav },
    { t: 'Registrar notas', I: PenLine, r: 'registro' as const, c: TONO.mint },
    { t: 'Nueva tarea', I: BookOpen, r: 'tareas' as const, c: TONO.peach },
    { t: 'Comunicado', I: Megaphone, r: 'comunicados' as const, c: TONO.sky },
  ]
  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{HOY.texto}</p>
      <h1 className="mb-1 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, Carlos</h1>
      <p className="text-[15px] text-muted">Hoy tienes {clases.length} clases.</p>
      {multiSede && (
        <div className="mt-3">
          <SelectorSede compacto />
        </div>
      )}

      {ahora && (
        <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <Chip size="sm" color="accent" variant="primary">{ahora.estado === 'ahora' ? 'En clase ahora' : 'Siguiente'}</Chip>
              <p className="mt-2 text-[30px] font-extrabold leading-none tracking-tight">{ahora.seccion}</p>
              <p className="mt-1.5 font-semibold">Matemática · {NIVEL_NOMBRE[ahora.nivel]}</p>
              <p className="mt-0.5 text-sm text-muted">{ahora.inicio} – {ahora.fin} · {ahora.aula}</p>
            </div>
            <IlusDocente className="h-24 w-28 shrink-0" />
          </div>
          <Button fullWidth size="lg" className="mt-4" onPress={() => ir('asistencia')}>
            <ClipboardCheck className="size-5" /> Tomar asistencia
          </Button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        {acciones.map(({ t, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex items-center gap-2.5 rounded-[22px] bg-white p-3 text-left shadow-sm">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${c.suave} ${c.texto}`}>
              <I className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold leading-tight">{t}</span>
          </button>
        ))}
      </div>

      <Titulo accion={{ texto: 'Horario', ruta: 'horario' }}>Tus clases de hoy</Titulo>
      <ol className="flex flex-col gap-2.5">
        {clases.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className="w-12 text-center text-sm font-bold tabular">{c.inicio}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{c.seccion} · {NIVEL_NOMBRE[c.nivel]}</span>
              <span className="block text-sm text-muted">{c.aula} · {c.alumnos} alumnos</span>
            </span>
            {c.estado === 'hecha' && <Chip size="sm" variant="soft" color="success">Lista</Chip>}
            {c.estado === 'ahora' && <Chip size="sm" variant="soft" color="accent">Ahora</Chip>}
            {c.estado === 'proxima' && <Chip size="sm" variant="soft">Más tarde</Chip>}
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={() => toast('Registro de incidencias', { description: 'Aquí se abrirá el Libro de Registro de Incidencias (convivencia escolar).' })}
        className="mt-3 flex w-full items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-coral-100 text-coral-700">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">Registrar una incidencia</span>
          <span className="block text-sm text-muted">Convivencia escolar · confidencial</span>
        </span>
      </button>
    </Pantalla>
  )
}

// ---------- Tomar asistencia ----------
export function TomarAsistencia() {
  const secciones = useSecciones()
  const [sid, setSid] = useState(secciones.find((s) => s.estado === 'ahora')?.id ?? secciones[0]?.id ?? '')
  const seccion = secciones.find((s) => s.id === sid) ?? secciones[0]
  const alumnos = seccion ? alumnosDe(seccion) : []
  const [marcas, setMarcas] = useState<Record<string, Record<string, Marca>>>({})
  const actual = marcas[sid] ?? {}
  const marcar = (a: string, m: Marca) => setMarcas({ ...marcas, [sid]: { ...actual, [a]: m } })
  const todos = () => setMarcas({ ...marcas, [sid]: Object.fromEntries(alumnos.map((a) => [a, actual[a] ?? 'P'])) })
  const cuenta = (m: Marca) => alumnos.filter((a) => actual[a] === m).length
  const sinMarcar = alumnos.length - cuenta('P') - cuenta('T') - cuenta('F')

  const guardar = () => {
    const avisos = cuenta('T') + cuenta('F')
    toast.success(`Asistencia de ${seccion?.seccion} guardada`, {
      description: avisos ? `Se avisó al instante a ${avisos} familia${avisos > 1 ? 's' : ''} por faltas o tardanzas.` : 'Todos presentes.',
    })
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Tomar asistencia" />}>
      <SelectorSeccion valor={sid} onChange={setSid} />
      <p className="mt-2 text-sm text-muted">Hoy, {HOY.texto.toLowerCase()} · {seccion?.inicio} – {seccion?.fin}</p>

      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[
          { t: 'Presentes', v: cuenta('P'), c: 'bg-mint-100 text-mint-700' },
          { t: 'Tardanzas', v: cuenta('T'), c: 'bg-peach-100 text-peach-700' },
          { t: 'Faltas', v: cuenta('F'), c: 'bg-coral-100 text-coral-700' },
          { t: 'Sin marcar', v: sinMarcar, c: 'bg-white text-muted shadow-sm' },
        ].map((x) => (
          <div key={x.t} className={`rounded-[18px] px-1 py-2.5 ${x.c}`}>
            <p className="text-xl font-extrabold tabular">{x.v}</p>
            <p className="text-[11px] font-semibold">{x.t}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 mt-5 flex items-center justify-between">
        <h2 className="text-[17px] font-bold">{alumnos.length} alumnos</h2>
        <Button size="sm" variant="secondary" onPress={todos}>
          <CheckCheck className="size-4" /> Todos presentes
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {alumnos.map((a) => {
          const [ap, nom] = a.split(', ')
          return (
            <li key={a} className="flex items-center gap-3 rounded-[20px] bg-white p-2.5 pl-3 shadow-sm">
              <Avatar size="sm" variant="soft" color="accent">
                <Avatar.Fallback>{nom[0]}{ap[0]}</Avatar.Fallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{nom}</span>
                <span className="block truncate text-xs text-muted">{ap}</span>
              </span>
              <ToggleButtonGroup
                size="sm"
                isDetached
                aria-label={`Asistencia de ${nom}`}
                selectedKeys={actual[a] ? [actual[a]] : []}
                onSelectionChange={(k) => {
                  const v = [...k][0] as Marca | undefined
                  if (v) marcar(a, v)
                }}
              >
                <ToggleButton id="P" aria-label="Presente" className="data-[selected=true]:bg-mint-400 data-[selected=true]:text-white">P</ToggleButton>
                <ToggleButton id="T" aria-label="Tardanza" className="data-[selected=true]:bg-peach-400 data-[selected=true]:text-ink">T</ToggleButton>
                <ToggleButton id="F" aria-label="Falta" className="data-[selected=true]:bg-coral-400 data-[selected=true]:text-white">F</ToggleButton>
              </ToggleButtonGroup>
            </li>
          )
        })}
      </ul>
      <Button fullWidth size="lg" className="mt-5" isDisabled={sinMarcar > 0} onPress={guardar}>
        {sinMarcar > 0 ? `Faltan ${sinMarcar} por marcar` : 'Guardar asistencia'}
      </Button>
    </Pantalla>
  )
}

// ---------- Registro de notas ----------
const COMPETENCIAS = [
  'Resuelve problemas de cantidad',
  'Resuelve problemas de regularidad, equivalencia y cambio',
  'Resuelve problemas de forma, movimiento y localización',
  'Resuelve problemas de gestión de datos e incertidumbre',
]

export function RegistroNotas() {
  const secciones = useSecciones()
  const [sid, setSid] = useState(secciones[0]?.id ?? '')
  const [comp, setComp] = useState('0')
  const seccion = secciones.find((s) => s.id === sid) ?? secciones[0]
  const literal = seccion?.nivel === 'inicial'
  const alumnos = seccion ? alumnosDe(seccion) : []
  const [notas, setNotas] = useState<Record<string, string>>({})
  const k = (a: string) => `${sid}|${comp}|${a}`
  const validas = alumnos.map((a) => notas[k(a)]).filter((v) => v !== undefined && v !== '')
  const promedio = useMemo(() => {
    const ns = validas.map(Number).filter((n) => !Number.isNaN(n) && n >= 0 && n <= 20)
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null
  }, [validas])

  return (
    <Pantalla encabezado={<Encabezado titulo="Registro de notas" />}>
      <div className="flex flex-col gap-3">
        <SelectorSeccion valor={sid} onChange={setSid} />
        <Select fullWidth value={comp} onChange={(v) => setComp(String(v))} variant="secondary">
          <Label>Competencia</Label>
          <Select.Trigger className="min-h-12 bg-white">
            <Select.Value className="whitespace-normal text-left" />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {COMPETENCIAS.map((c, i) => (
                <ListBox.Item key={c} id={String(i)} textValue={c}>
                  {c}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-[24px] bg-lav-100 p-4">
        <div className="flex-1">
          <p className="text-sm font-semibold text-lav-600">II bimestre · Práctica calificada 2</p>
          <p className="mt-1 text-sm text-muted">
            {literal ? 'Escala literal: AD, A, B, C (inicial)' : 'Escala vigesimal: 0 a 20'}
          </p>
        </div>
        {!literal && (
          <div className="text-right">
            <p className="text-2xl font-extrabold tabular">{promedio !== null ? promedio.toFixed(1) : '–'}</p>
            <p className="text-xs text-muted">promedio</p>
          </div>
        )}
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {alumnos.map((a) => {
          const [ap, nom] = a.split(', ')
          const v = notas[k(a)] ?? ''
          const n = Number(v)
          const invalida = v !== '' && (Number.isNaN(n) || n < 0 || n > 20)
          return (
            <li key={a} className="flex items-center gap-3 rounded-[20px] bg-white p-2.5 pl-3.5 shadow-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{nom} {ap.split(' ')[0]}</span>
                {invalida && <span className="block text-xs font-semibold text-coral-700">Debe estar entre 0 y 20</span>}
              </span>
              {literal ? (
                <ToggleButtonGroup
                  size="sm"
                  isDetached
                  aria-label={`Calificación de ${nom}`}
                  selectedKeys={v ? [v] : []}
                  onSelectionChange={(s) => {
                    const x = [...s][0]
                    if (x) setNotas({ ...notas, [k(a)]: String(x) })
                  }}
                >
                  {['AD', 'A', 'B', 'C'].map((l) => (
                    <ToggleButton key={l} id={l} className="min-w-9 px-2 data-[selected=true]:bg-accent data-[selected=true]:text-white">{l}</ToggleButton>
                  ))}
                </ToggleButtonGroup>
              ) : (
                <>
                  <Input
                    aria-label={`Nota de ${nom}`}
                    inputMode="numeric"
                    placeholder="–"
                    value={v}
                    onChange={(e) => setNotas({ ...notas, [k(a)]: e.target.value.replace(/[^0-9]/g, '').slice(0, 2) })}
                    className={`h-11 w-16 text-center text-base font-bold tabular ${invalida ? 'ring-2 ring-coral-400' : ''} ${v !== '' && !invalida ? TONO[tonoNota(n)].texto : ''}`}
                  />
                </>
              )}
            </li>
          )
        })}
      </ul>
      <Button
        fullWidth
        size="lg"
        className="mt-5"
        isDisabled={validas.length === 0}
        onPress={() => toast.success('Notas guardadas', { description: `${validas.length} de ${alumnos.length} alumnos. Las familias las verán al publicar el bimestre.` })}
      >
        Guardar notas
      </Button>
    </Pantalla>
  )
}
