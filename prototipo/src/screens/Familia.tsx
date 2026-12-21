import { useMemo, useState } from 'react'
import {
  Accordion, Alert, Button, Chip, Description, Label, Modal, Tabs, TextArea, TextField, toast,
} from '@heroui/react'
import {
  BookOpen, CalendarClock, ChevronLeft, ChevronRight, ClipboardSignature, Clock3, Download, FileText, GraduationCap, IdCard, Info, Megaphone, Paperclip, Wallet,
} from 'lucide-react'
import { useApp } from '../store'
import { ASISTENCIA_MAYO, CONDUCTA, HOY, NOTAS, type EstadoAsistencia } from '../data'
import { IlusDiana } from '../components/Ilustraciones'
import { Anillo, Encabezado, EtiquetaEstado, LITERAL, Nota, Pantalla, SelectorHijo, TONO, Titulo, soles } from '../components/ui'

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

// ---------- Inicio (familia) ----------
export function InicioFamilia() {
  const { hijo, tareas, comunicados, pagos, esPrivada, ir } = useApp()
  const pendientes = tareas.filter((t) => t.hijo === hijo.id && t.estado === 'pendiente')
  const sinLeer = comunicados.filter((c) => !c.leido)
  const proximo = (pagos[hijo.id] ?? []).find((p) => p.estado === 'pendiente' || p.estado === 'vencido')
  const asis = ASISTENCIA_MAYO[hijo.id]
  const semana = [17, 18, 19, 20, 21]
  const notasHijo = NOTAS[hijo.id] ?? []
  const promedio = useMemo(() => {
    if (hijo.escala === 'literal') return null
    const ns = notasHijo.flatMap((a) => a.competencias.map((c) => c.notas[0])).filter((n): n is number => n !== null)
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null
  }, [hijo, notasHijo])

  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{HOY.texto}</p>
      <h1 className="mb-4 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, Rosa</h1>
      <SelectorHijo />

      {/* Racha de asistencia, como la tarjeta de racha de la referencia */}
      <button type="button" onClick={() => ir('asistencia')} className="mt-4 flex w-full items-center gap-2 rounded-[28px] bg-lav-100 p-5 text-left">
        <div className="flex-1">
          <p className="text-sm font-semibold text-lav-600">Racha de asistencia</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">{hijo.racha} días</p>
          <p className="mt-1.5 text-sm text-muted">seguidos sin faltar</p>
        </div>
        <IlusDiana className="h-24 w-28 shrink-0" />
      </button>

      {/* Semana actual */}
      <div className="mt-3 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-bold">Esta semana</p>
          <p className="text-sm text-muted">17 – 21 may</p>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {semana.map((d, i) => {
            const e = asis?.[d]
            const hoy = d === HOY.dia
            return (
              <div key={d} className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-semibold text-muted">{DIAS_SEMANA[i]}</span>
                <span
                  className={`flex size-10 items-center justify-center rounded-full text-sm font-bold ${
                    e === 'presente' ? 'bg-accent text-white' : hoy ? 'ring-2 ring-accent' : 'bg-lav-50 text-muted'
                  }`}
                >
                  {d}
                </span>
              </div>
            )
          })}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
          <Clock3 className="size-4 text-mint-700" aria-hidden="true" /> Hoy ingresó a las 7:38 a. m. con su carné
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => ir('tareas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-peach-100 text-peach-700">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-2xl font-extrabold">{pendientes.length}</p>
          <p className="text-sm text-muted">tareas pendientes</p>
        </button>
        <button type="button" onClick={() => ir('notas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-mint-100 text-mint-700">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-2xl font-extrabold tabular">{promedio !== null ? promedio.toFixed(1) : 'A'}</p>
          <p className="text-sm text-muted">{hijo.escala === 'literal' ? 'logro más frecuente' : 'promedio I bimestre'}</p>
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {[
          { t: 'Ficha y recojo', I: IdCard, r: 'ficha' as const, c: 'bg-sky-100 text-sky-700' },
          { t: 'Trámites', I: FileText, r: 'tramites' as const, c: 'bg-lav-100 text-lav-600' },
          { t: 'Horario', I: CalendarClock, r: 'horario' as const, c: 'bg-mint-100 text-mint-700' },
        ].map(({ t, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex flex-col items-center gap-2 rounded-[22px] bg-white px-2 py-3.5 text-center shadow-sm">
            <span className={`flex size-10 items-center justify-center rounded-2xl ${c}`}>
              <I className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold leading-tight">{t}</span>
          </button>
        ))}
      </div>

      <button type="button" onClick={() => ir('matricula')} className="mt-3 flex w-full items-center gap-3 rounded-[24px] bg-peach-100 p-4 text-left">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-peach-700">
          <ClipboardSignature className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Matrícula 2028</span>
          <span className="block text-sm text-peach-700">Reserva la vacante de tus hijos</span>
        </span>
        <ChevronRight className="size-5 text-peach-700" aria-hidden="true" />
      </button>

      {esPrivada && proximo && (
        <div className="mt-3 flex items-center gap-3 rounded-[24px] bg-white p-4 shadow-sm">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lav-100 text-lav-600">
            <Wallet className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{proximo.concepto}</p>
            <p className="text-sm text-muted">{soles(proximo.monto)} · vence {proximo.vence}</p>
          </div>
          <Button size="sm" onPress={() => ir('pagos')}>Pagar</Button>
        </div>
      )}

      <Titulo accion={{ texto: 'Ver todos', ruta: 'comunicados' }}>Comunicados</Titulo>
      <div className="flex flex-col gap-2">
        {(sinLeer.length ? sinLeer : comunicados).slice(0, 2).map((c) => (
          <button key={c.id} type="button" onClick={() => ir('comunicados')} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${c.tipo === 'urgente' ? 'bg-coral-100 text-coral-700' : 'bg-sky-100 text-sky-700'}`}>
              <Megaphone className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{c.titulo}</span>
              <span className="block truncate text-sm text-muted">{c.resumen}</span>
            </span>
            {!c.leido && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label="Sin leer" />}
          </button>
        ))}
      </div>
    </Pantalla>
  )
}

// ---------- Asistencia (familia) ----------
type Mes = 'abril' | 'mayo'

function asistenciaAbril(hijoId: string): Record<number, EstadoAsistencia> {
  // abril 2027 empieza en jueves
  const r: Record<number, EstadoAsistencia> = {}
  for (let d = 1; d <= 30; d++) {
    const dow = (d + 2) % 7 // 0 = lunes
    if (dow >= 5) continue
    r[d] = 'presente'
  }
  if (hijoId === 'mateo') r[13] = 'tardanza'
  if (hijoId === 'valentina') { r[20] = 'falta'; r[21] = 'justificada'; r[8] = 'tardanza' }
  if (hijoId === 'sofia') r[27] = 'tardanza'
  return r
}

const ESTILO_DIA: Record<EstadoAsistencia, string> = {
  presente: 'bg-accent text-white',
  tardanza: 'bg-peach-400 text-ink',
  falta: 'bg-coral-400 text-white',
  justificada: 'bg-lav-100 text-lav-600 ring-2 ring-inset ring-lav-300',
}

export function AsistenciaFamilia() {
  const { hijo } = useApp()
  const [mes, setMes] = useState<Mes>('mayo')
  const [justificando, setJustificando] = useState<number | null>(null)
  const [enviadas, setEnviadas] = useState<Record<string, true>>({})
  const [motivo, setMotivo] = useState('')
  const datos = mes === 'mayo' ? ASISTENCIA_MAYO[hijo.id] ?? {} : asistenciaAbril(hijo.id)
  const offset = mes === 'mayo' ? 5 : 3 // mayo 2027 empieza sábado, abril jueves
  const dias = mes === 'mayo' ? 31 : 30
  const celdas = [...Array(offset).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)]
  const cuenta = (e: EstadoAsistencia) => Object.values(datos).filter((v) => v === e).length
  const total = Object.keys(datos).length
  const asistidos = cuenta('presente') + cuenta('tardanza')
  const pct = total ? Math.round((asistidos / total) * 100) : 0
  const incidencias = Object.entries(datos)
    .filter(([, e]) => e !== 'presente')
    .map(([d, e]) => ({ dia: Number(d), estado: e }))
    .sort((a, b) => b.dia - a.dia)
  const clave = (d: number) => `${hijo.id}-${mes}-${d}`

  return (
    <Pantalla encabezado={<Encabezado titulo="Asistencia" />}>
      <SelectorHijo />
      <div className="mt-4 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <Button isIconOnly size="sm" variant="ghost" aria-label="Mes anterior" isDisabled={mes === 'abril'} onPress={() => setMes('abril')}>
            <ChevronLeft className="size-5" />
          </Button>
          <p className="font-bold capitalize">{mes} 2027</p>
          <Button isIconOnly size="sm" variant="ghost" aria-label="Mes siguiente" isDisabled={mes === 'mayo'} onPress={() => setMes('mayo')}>
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-y-2 text-center">
          {DIAS_SEMANA.map((d) => (
            <span key={d} className="text-xs font-semibold text-muted">{d}</span>
          ))}
          {celdas.map((d, i) => {
            if (d === null) return <span key={`v${i}`} />
            const e = datos[d]
            const hoy = mes === 'mayo' && d === HOY.dia
            const futuro = mes === 'mayo' && d > HOY.dia
            return (
              <span key={d} className="flex justify-center">
                <span
                  className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold tabular ${
                    e ? ESTILO_DIA[e] : futuro ? 'text-foreground' : 'text-muted/60'
                  } ${hoy ? 'outline-2 outline-offset-2 outline-accent' : ''}`}
                  aria-label={`${d} de ${mes}${e ? `: ${e}` : ''}`}
                >
                  {d}
                </span>
              </span>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-muted">
          {(['presente', 'tardanza', 'falta', 'justificada'] as EstadoAsistencia[]).map((e) => (
            <span key={e} className="flex items-center gap-1.5 capitalize">
              <span className={`size-3 rounded-full ${ESTILO_DIA[e]}`} /> {e} ({cuenta(e)})
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-[24px] bg-white p-4 shadow-sm">
          <Anillo valor={pct} texto={`${pct}%`} etiqueta={`Asistencia en ${mes}`} color="success" tam="3.75rem" />
          <p className="mt-2 text-sm font-semibold">Asistencia</p>
          <p className="text-sm text-muted">{asistidos} de {total} días en {mes}</p>
        </div>
        <div className="rounded-[24px] bg-white p-4 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-mint-100 text-mint-700">
            <Clock3 className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-2 text-2xl font-extrabold tabular">7:41</p>
          <p className="text-sm text-muted">hora promedio de ingreso</p>
        </div>
      </div>

      <Titulo>Faltas y tardanzas</Titulo>
      {incidencias.length === 0 ? (
        <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">Sin faltas ni tardanzas este mes.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {incidencias.map(({ dia, estado }) => (
            <div key={dia} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
              <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-lav-50 leading-none">
                <span className="text-base font-extrabold tabular">{dia}</span>
                <span className="text-[10px] font-semibold uppercase text-muted">{mes.slice(0, 3)}</span>
              </span>
              <div className="min-w-0 flex-1">
                <EtiquetaEstado estado={estado} />
                <p className="mt-1 text-sm text-muted">{estado === 'tardanza' ? 'Ingresó 8:07 a. m.' : estado === 'justificada' ? 'Certificado médico aceptado' : 'Sin registro de ingreso'}</p>
              </div>
              {estado === 'falta' && (enviadas[clave(dia)] ? (
                <Chip size="sm" color="accent" variant="soft">En revisión</Chip>
              ) : (
                <Button size="sm" variant="secondary" onPress={() => setJustificando(dia)}>Justificar</Button>
              ))}
            </div>
          ))}
        </div>
      )}

      <Modal.Backdrop isOpen={justificando !== null} onOpenChange={(v) => !v && setJustificando(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Justificar falta del {justificando} de {mes}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <TextField fullWidth value={motivo} onChange={setMotivo} id="motivo">
                <Label>Motivo</Label>
                <TextArea placeholder="Ej.: cita médica en la posta" className="min-h-24 text-base" />
                <Description>Lo revisa la tutora del aula.</Description>
              </TextField>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-lav-200 p-4 text-sm font-semibold text-lav-600">
                <Paperclip className="size-5" aria-hidden="true" /> Adjuntar certificado (opcional)
                <input type="file" className="sr-only" accept="image/*,.pdf" />
              </label>
            </Modal.Body>
            <Modal.Footer>
              <Button
                fullWidth
                size="lg"
                onPress={() => {
                  if (justificando !== null) setEnviadas({ ...enviadas, [clave(justificando)]: true })
                  setJustificando(null)
                  setMotivo('')
                  toast.success('Justificación enviada', { description: 'Te avisaremos cuando la tutora la revise.' })
                }}
              >
                Enviar justificación
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Notas (familia) ----------
export function NotasFamilia() {
  const { hijo, config } = useApp()
  const periodos = config.periodo === 'bimestre' ? ['I', 'II', 'III', 'IV'] : ['I', 'II', 'III']
  const nombrePeriodo = config.periodo === 'bimestre' ? 'bimestre' : 'trimestre'
  const [periodo, setPeriodo] = useState('0')
  const p = Number(periodo) < periodos.length ? Number(periodo) : 0
  const areas = NOTAS[hijo.id] ?? []
  const literal = hijo.escala === 'literal'

  const notaArea = (a: (typeof areas)[number]): number | string | null => {
    if (literal) {
      const ls = a.competencias.map((c) => c.literal?.[p]).filter(Boolean) as string[]
      if (!ls.length) return null
      const orden = ['AD', 'A', 'B', 'C']
      return ls.sort((x, y) => orden.indexOf(x) - orden.indexOf(y))[Math.floor(ls.length / 2)]
    }
    const ns = a.competencias.map((c) => c.notas[p]).filter((n): n is number => n !== null && n !== undefined)
    return ns.length ? Math.round(ns.reduce((x, y) => x + y, 0) / ns.length) : null
  }
  const notasArea = areas.map(notaArea)
  const numericas = notasArea.filter((n): n is number => typeof n === 'number')
  const promedio = numericas.length ? numericas.reduce((a, b) => a + b, 0) / numericas.length : null
  const enCurso = p === 1
  const conducta = CONDUCTA[hijo.id]?.[p] ?? null
  const conteo = literal ? ['AD', 'A', 'B', 'C'].map((l) => ({ l, n: notasArea.filter((x) => x === l).length })) : []

  return (
    <Pantalla encabezado={<Encabezado titulo="Notas" />}>
      <SelectorHijo />
      <Tabs className="mt-4" selectedKey={String(p)} onSelectionChange={(k) => setPeriodo(String(k))}>
        <Tabs.ListContainer>
          <Tabs.List aria-label={`Elegir ${nombrePeriodo}`} className="w-full">
            {periodos.map((r, i) => (
              <Tabs.Tab key={r} id={String(i)} className="flex-1">
                {r} {config.periodo === 'bimestre' ? 'Bim.' : 'Trim.'}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>

      <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-center gap-4">
          {literal ? (
            <div className="flex-1">
              <p className="text-sm font-semibold text-lav-600">{periodos[p]} {nombrePeriodo}{enCurso ? ' · en curso' : ''}</p>
              <p className="mt-1 text-[22px] font-extrabold leading-tight">Escala literal</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {conteo.map(({ l, n }) => (
                  <div key={l} className="flex flex-col items-center rounded-2xl bg-white py-2">
                    <Nota valor={l} />
                    <span className="mt-1 text-xs font-semibold text-muted">{n} {n === 1 ? 'área' : 'áreas'}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1">
                <p className="text-sm font-semibold text-lav-600">{periodos[p]} {nombrePeriodo}{enCurso ? ' · en curso' : ''}</p>
                <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{promedio !== null ? promedio.toFixed(1) : '–'}</p>
                <p className="mt-1.5 text-sm text-muted">promedio de {numericas.length} áreas · escala 0 a 20</p>
              </div>
              <Anillo valor={promedio ?? 0} max={20} texto="/20" etiqueta="Promedio sobre 20" tam="5rem" />
            </>
          )}
        </div>
      </div>

      {enCurso && (
        <Alert status="accent" className="mt-3">
          <Alert.Indicator><Info className="size-5" /></Alert.Indicator>
          <Alert.Content>
            <Alert.Title>Notas parciales</Alert.Title>
            <Alert.Description>Las notas del II bimestre se completan hasta el cierre del periodo.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Titulo>Áreas</Titulo>
      {p > 1 ? (
        <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">Este periodo aún no empieza.</p>
      ) : (
        <Accordion className="flex flex-col gap-2" allowsMultipleExpanded hideSeparator>
          {areas.map((a, i) => {
            const t = TONO[a.color]
            return (
              <Accordion.Item key={a.area} id={a.area} className="rounded-[22px] bg-white shadow-sm">
                <Accordion.Heading>
                  <Accordion.Trigger className="flex w-full items-center gap-3 p-3.5 text-left">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${t.suave} ${t.texto} text-sm font-extrabold`}>
                      {a.area.slice(0, 2)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{a.area}</span>
                      <span className="block truncate text-sm font-normal text-muted">{a.docente}</span>
                    </span>
                    <Nota valor={notasArea[i]} />
                    <Accordion.Indicator />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="flex flex-col gap-2 px-3.5 pb-3.5">
                    {a.competencias.map((c) => {
                      const v = literal ? c.literal?.[p] ?? null : c.notas[p] ?? null
                      return (
                        <div key={c.nombre} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-3">
                          <p className="flex-1 text-sm leading-snug">{c.nombre}</p>
                          <Nota valor={v} />
                        </div>
                      )
                    })}
                    {literal && (
                      <p className="text-xs text-muted">AD: logro destacado · A: logro esperado · B: en proceso · C: en inicio</p>
                    )}
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            )
          })}
        </Accordion>
      )}

      {p <= 1 && (
        <div className="mt-2 flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-mint-100 text-sm font-extrabold text-mint-700">Co</span>
          <span className="flex-1 font-semibold">Conducta</span>
          <Nota valor={conducta} />
        </div>
      )}

      <Button
        variant="secondary"
        fullWidth
        size="lg"
        className="mt-5"
        isDisabled={p !== 0}
        onPress={() => toast('Libreta del I bimestre', { description: 'En la versión final aquí se descarga el PDF oficial.' })}
      >
        <Download className="size-5" /> Descargar libreta
      </Button>
      {!literal && (
        <div className="mt-5 rounded-[24px] bg-white p-4 shadow-sm">
          <p className="mb-3 text-sm font-semibold">Cómo leer las notas</p>
          {[
            { r: '18 – 20', t: 'Logro destacado', v: 19 },
            { r: '14 – 17', t: 'Logro esperado', v: 15 },
            { r: '11 – 13', t: 'En proceso', v: 12 },
            { r: '0 – 10', t: 'En inicio', v: 8 },
          ].map((f) => (
            <div key={f.r} className="flex items-center gap-3 py-1">
              <Nota valor={f.v} />
              <span className="w-16 text-sm font-semibold tabular">{f.r}</span>
              <span className="text-sm text-muted">{f.t}</span>
            </div>
          ))}
          <p className="mt-2 text-xs text-muted">Rangos de ejemplo: el colegio los define en Configuración.</p>
        </div>
      )}
      {literal && (
        <div className="mt-5 grid grid-cols-2 gap-2">
          {Object.entries(LITERAL).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
              <Nota valor={k} />
              <span className="text-sm text-muted">{v.texto}</span>
            </div>
          ))}
        </div>
      )}
    </Pantalla>
  )
}
