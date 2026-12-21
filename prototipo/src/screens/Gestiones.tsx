import { useState } from 'react'
import {
  Alert, Button, Chip, Description, Input, Label, ListBox, Modal, ProgressBar, Radio, RadioGroup, Select, Switch, Tabs, TextArea, TextField, toast,
} from '@heroui/react'
import { CalendarDays, CheckCircle2, CreditCard, FileText, Landmark, Megaphone, Paperclip, Plus, QrCode, ShieldCheck, Smartphone, Upload } from 'lucide-react'
import { useApp } from '../store'
import { CLASES_DOCENTE, HORARIO_MATEO, type Bloque, type Comunicado, type Pago, type Tarea } from '../data'
import { IlusAlcancia, IlusExito, IlusVacio } from '../components/Ilustraciones'
import { Encabezado, Pantalla, SelectorHijo, TONO, Titulo, soles } from '../components/ui'

// ---------- Tareas ----------
function TarjetaTarea({ t, onPress }: { t: Tarea; onPress: () => void }) {
  const c = TONO[t.color]
  const urgente = t.estado === 'pendiente' && t.diasRestantes <= 1
  return (
    <button type="button" onClick={onPress} className="flex w-full items-start gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${c.suave} ${c.texto} text-sm font-extrabold`}>{t.area.slice(0, 2)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-muted">{t.area}</span>
        <span className="mt-0.5 block font-bold leading-snug">{t.titulo}</span>
        <span className="mt-2 flex flex-wrap items-center gap-2">
          {t.estado === 'pendiente' && (
            <Chip size="sm" variant="soft" color={urgente ? 'warning' : 'default'}>
              <CalendarDays className="size-3.5" /> {t.entrega}
            </Chip>
          )}
          {t.estado === 'entregada' && <Chip size="sm" variant="soft" color="accent">Entregada · por revisar</Chip>}
          {t.estado === 'revisada' && <Chip size="sm" variant="soft" color="success">Revisada · nota {t.nota}</Chip>}
        </span>
      </span>
    </button>
  )
}

export function Tareas() {
  const { rol } = useApp()
  return rol === 'docente' ? <TareasDocente /> : <TareasFamilia />
}

function TareasFamilia() {
  const { hijo, tareas, set } = useApp()
  const [filtro, setFiltro] = useState<'pendiente' | 'entregada' | 'revisada'>('pendiente')
  const [abierta, setAbierta] = useState<Tarea | null>(null)
  const [archivo, setArchivo] = useState('')
  const propias = tareas.filter((t) => t.hijo === hijo.id)
  const lista = propias.filter((t) => t.estado === filtro)
  const n = (e: Tarea['estado']) => propias.filter((t) => t.estado === e).length

  const entregar = () => {
    if (!abierta) return
    set({ tareas: tareas.map((t) => (t.id === abierta.id ? { ...t, estado: 'entregada', entrega: 'Entregada hoy' } : t)) })
    toast.success('Tarea entregada', { description: `${abierta.titulo} · ${abierta.area}` })
    setAbierta(null)
    setArchivo('')
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" />}>
      <SelectorHijo />
      <Tabs className="mt-4" selectedKey={filtro} onSelectionChange={(k) => setFiltro(k as typeof filtro)}>
        <Tabs.ListContainer>
          <Tabs.List aria-label="Filtrar tareas" className="w-full">
            <Tabs.Tab id="pendiente" className="flex-1 whitespace-nowrap">Por hacer ({n('pendiente')})<Tabs.Indicator /></Tabs.Tab>
            <Tabs.Tab id="entregada" className="flex-1 whitespace-nowrap">Entregadas<Tabs.Indicator /></Tabs.Tab>
            <Tabs.Tab id="revisada" className="flex-1 whitespace-nowrap">Revisadas<Tabs.Indicator /></Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <div className="mt-4 flex flex-col gap-2.5">
        {lista.length === 0 ? (
          <div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center shadow-sm">
            <IlusVacio className="h-28" />
            <p className="mt-3 font-bold">Nada por aquí</p>
            <p className="mt-1 text-sm text-muted">No hay tareas en esta lista.</p>
          </div>
        ) : (
          lista.map((t) => <TarjetaTarea key={t.id} t={t} onPress={() => setAbierta(t)} />)
        )}
      </div>

      <Modal.Backdrop isOpen={!!abierta} onOpenChange={(v) => !v && setAbierta(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {abierta && (
              <>
                <Modal.Header>
                  <p className="text-sm font-semibold text-muted">{abierta.area}</p>
                  <Modal.Heading className="text-xl">{abierta.titulo}</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-4">
                  <p className="text-[15px] leading-relaxed">{abierta.detalle}</p>
                  <div className="flex items-center gap-2 rounded-2xl bg-lav-50 p-3 text-sm">
                    <CalendarDays className="size-4 text-lav-600" aria-hidden="true" />
                    <span className="font-semibold">{abierta.entrega}</span>
                  </div>
                  {abierta.estado === 'pendiente' && (
                    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-lav-200 p-4 text-sm font-semibold text-lav-600">
                      <Upload className="size-5" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{archivo || 'Subir foto o archivo de la tarea'}</span>
                      <input type="file" className="sr-only" onChange={(e) => setArchivo(e.target.files?.[0]?.name ?? '')} />
                    </label>
                  )}
                  {abierta.estado === 'revisada' && (
                    <div className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">
                      <p className="font-bold">Comentario del docente</p>
                      <p className="mt-1">¡Muy buen trabajo! Revisa la presentación final.</p>
                    </div>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  {abierta.estado === 'pendiente' ? (
                    <Button fullWidth size="lg" onPress={entregar}>Entregar tarea</Button>
                  ) : (
                    <Button fullWidth size="lg" variant="secondary" slot="close">Cerrar</Button>
                  )}
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

interface TareaDocente { id: string; titulo: string; seccion: string; entrega: string; entregas: number; total: number }

function TareasDocente() {
  const { config } = useApp()
  const secciones = CLASES_DOCENTE.filter((c) => config.niveles[c.nivel])
  const [lista, setLista] = useState<TareaDocente[]>([
    { id: 'd1', titulo: 'Fracciones homogéneas', seccion: '4.° A', entrega: 'Mañana', entregas: 9, total: 28 },
    { id: 'd2', titulo: 'Fracciones homogéneas', seccion: '4.° B', entrega: 'Mañana', entregas: 6, total: 27 },
    { id: 'd3', titulo: 'Ecuaciones lineales', seccion: '2.° B', entrega: 'Mañana', entregas: 12, total: 30 },
    { id: 'd4', titulo: 'Problemas con dinero', seccion: '4.° A', entrega: 'Cerrada el 10 may', entregas: 27, total: 28 },
  ])
  const [nueva, setNueva] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [seccion, setSeccion] = useState<string>(secciones[0]?.seccion ?? '')
  const [fecha, setFecha] = useState('2027-05-21')
  const visibles = lista.filter((t) => secciones.some((s) => s.seccion === t.seccion))

  const crear = () => {
    const s = secciones.find((x) => x.seccion === seccion)
    setLista([{ id: `n${Date.now()}`, titulo: titulo || 'Nueva tarea', seccion, entrega: fecha.split('-').reverse().slice(0, 2).join('/'), entregas: 0, total: s?.alumnos ?? 25 }, ...lista])
    toast.success('Tarea publicada', { description: `Se avisó a ${s?.alumnos ?? 25} familias de ${seccion}.` })
    setNueva(false)
    setTitulo('')
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Tareas" derecha={<Button size="sm" onPress={() => setNueva(true)}><Plus className="size-4" /> Nueva</Button>} />}>
      <div className="flex flex-col gap-2.5">
        {visibles.map((t) => {
          const pct = Math.round((t.entregas / t.total) * 100)
          return (
            <div key={t.id} className="rounded-[22px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted">Matemática · {t.seccion}</p>
                  <p className="mt-0.5 font-bold">{t.titulo}</p>
                </div>
                <Chip size="sm" variant="soft" color={t.entrega.startsWith('Cerrada') ? 'default' : 'warning'}>{t.entrega}</Chip>
              </div>
              <ProgressBar aria-label="Entregas" value={pct} className="mt-3" size="sm" color={pct > 90 ? 'success' : 'accent'}>
                <Label className="text-sm text-muted">{t.entregas} de {t.total} entregas</Label>
                <ProgressBar.Output />
                <ProgressBar.Track>
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
            </div>
          )
        })}
      </div>

      <Modal.Backdrop isOpen={nueva} onOpenChange={setNueva}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Nueva tarea</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <TextField fullWidth value={titulo} onChange={setTitulo} id="tarea-titulo">
                <Label>Título</Label>
                <Input placeholder="Ej.: Fracciones heterogéneas" className="h-12 text-base" />
              </TextField>
              <Select fullWidth value={seccion} onChange={(v) => setSeccion(String(v))}>
                <Label>Sección</Label>
                <Select.Trigger className="h-12">
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {secciones.map((s) => (
                      <ListBox.Item key={s.id} id={s.seccion} textValue={s.seccion}>
                        {s.seccion} · {s.alumnos} alumnos
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              <TextField fullWidth value={fecha} onChange={setFecha} type="date" id="tarea-fecha">
                <Label>Fecha de entrega</Label>
                <Input className="h-12 text-base" />
              </TextField>
              <TextField fullWidth id="tarea-detalle">
                <Label>Indicaciones</Label>
                <TextArea placeholder="Qué deben hacer y cómo entregarlo" className="min-h-20 text-base" />
              </TextField>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-lav-200 p-3.5 text-sm font-semibold text-lav-600">
                <Paperclip className="size-5" aria-hidden="true" /> Adjuntar ficha
                <input type="file" className="sr-only" />
              </label>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={crear}>Publicar tarea</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Pagos ----------
export function Pagos() {
  const { hijo, pagos, set, ir, esPrivada } = useApp()
  const lista = pagos[hijo.id] ?? []
  const [pagando, setPagando] = useState<Pago | null>(null)
  const [metodo, setMetodo] = useState('yape')
  const [procesando, setProcesando] = useState(false)
  const [listo, setListo] = useState<string | null>(null)
  const [boleta, setBoleta] = useState<Pago | null>(null)

  if (!esPrivada) {
    return (
      <Pantalla encabezado={<Encabezado titulo="Pagos" />}>
        <div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm">
          <IlusAlcancia className="h-28" />
          <p className="mt-4 text-lg font-bold">Colegio de gestión pública</p>
          <p className="mt-1 text-sm text-muted">El módulo de pensiones está desactivado. La educación pública es gratuita.</p>
          <Button className="mt-5" onPress={() => ir('inicio')}>Volver al inicio</Button>
        </div>
      </Pantalla>
    )
  }

  const proximo = lista.find((p) => p.estado === 'pendiente' || p.estado === 'vencido')
  const pagado = lista.filter((p) => p.estado === 'pagado').reduce((a, p) => a + p.monto, 0)
  const total = lista.reduce((a, p) => a + p.monto, 0)

  const confirmar = () => {
    setProcesando(true)
    setTimeout(() => {
      const comp = `B001-00${4864 + Math.floor(Math.random() * 90)}`
      set({ pagos: { ...pagos, [hijo.id]: lista.map((p) => (p.id === pagando?.id ? { ...p, estado: 'pagado', comprobante: comp } : p)) } })
      setProcesando(false)
      setListo(comp)
    }, 900)
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Pagos" />}>
      <SelectorHijo />
      {proximo ? (
        <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <p className="text-sm font-semibold text-lav-600">Próximo pago</p>
              <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(proximo.monto)}</p>
              <p className="mt-2 text-sm text-muted">{proximo.concepto} · vence {proximo.vence}</p>
            </div>
            <IlusAlcancia className="h-20 w-24 shrink-0" />
          </div>
          <Button fullWidth size="lg" className="mt-4" onPress={() => { setPagando(proximo); setListo(null) }}>
            Pagar ahora
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-3 rounded-[28px] bg-mint-100 p-5">
          <CheckCircle2 className="size-8 text-mint-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Estás al día</p>
            <p className="text-sm text-muted">No tienes pagos pendientes.</p>
          </div>
        </div>
      )}

      <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <ProgressBar aria-label="Avance de pagos del año" value={pagado} maxValue={total} color="success">
          <Label className="font-semibold">Pagado en 2027</Label>
          <ProgressBar.Output>{soles(pagado)}</ProgressBar.Output>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <p className="mt-2 text-sm text-muted">Total del año: {soles(total)} · matrícula y 10 pensiones</p>
      </div>

      <Titulo>Cronograma</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">
        {lista.map((p, i) => (
          <div key={p.id} className={`flex items-center gap-3 py-3.5 ${i ? 'border-t border-separator' : ''}`}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.concepto}</p>
              <p className="text-sm text-muted tabular">{soles(p.monto)} · vence {p.vence}</p>
            </div>
            {p.estado === 'pagado' ? (
              <Button size="sm" variant="ghost" aria-label={`Ver boleta de ${p.concepto}`} onPress={() => setBoleta(p)} className="text-mint-700">
                <FileText className="size-4" /> Boleta
              </Button>
            ) : p.estado === 'pendiente' ? (
              <Chip size="sm" variant="soft" color="warning">Pendiente</Chip>
            ) : p.estado === 'vencido' ? (
              <Chip size="sm" variant="soft" color="danger">Vencido</Chip>
            ) : (
              <Chip size="sm" variant="soft">Programado</Chip>
            )}
          </div>
        ))}
      </div>

      <Alert className="mt-4">
        <Alert.Indicator><ShieldCheck className="size-5" /></Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Tus hijos siempre pueden rendir sus evaluaciones</Alert.Title>
          <Alert.Description>Una deuda nunca bloquea exámenes ni notas. Para reclamos usa el Libro de Reclamaciones virtual.</Alert.Description>
        </Alert.Content>
      </Alert>

      {/* Pago */}
      <Modal.Backdrop isOpen={!!pagando} onOpenChange={(v) => { if (!v) { setPagando(null); setListo(null) } }}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {listo ? (
              <>
                <Modal.Body className="flex flex-col items-center pt-6 text-center">
                  <IlusExito className="h-32" />
                  <p className="mt-2 text-xl font-extrabold">¡Pago realizado!</p>
                  <p className="mt-1 text-sm text-muted">{pagando?.concepto} · {pagando && soles(pagando.monto)}</p>
                  <p className="mt-3 rounded-2xl bg-lav-50 px-4 py-2 text-sm">Boleta electrónica <b>{listo}</b> enviada a tu correo</p>
                </Modal.Body>
                <Modal.Footer>
                  <Button fullWidth size="lg" slot="close">Listo</Button>
                </Modal.Footer>
              </>
            ) : (
              <>
                <Modal.Header>
                  <Modal.Heading>Pagar {pagando?.concepto.toLowerCase()}</Modal.Heading>
                  <p className="text-sm text-muted">{hijo.nombre} · {pagando && soles(pagando.monto)}</p>
                </Modal.Header>
                <Modal.Body>
                  <RadioGroup value={metodo} onChange={setMetodo} aria-label="Método de pago" className="gap-2">
                    {[
                      { v: 'yape', t: 'Yape o Plin', d: 'Escanea el QR desde tu app', I: Smartphone },
                      { v: 'tarjeta', t: 'Tarjeta de débito o crédito', d: 'Visa, Mastercard', I: CreditCard },
                      { v: 'banco', t: 'Banca por internet', d: 'Código de pago: DNI del alumno', I: Landmark },
                    ].map(({ v, t, d, I }) => (
                      <Radio key={v} value={v} className={`rounded-2xl p-3 ${metodo === v ? 'bg-lav-100' : 'bg-lav-50'}`}>
                        <Radio.Content className="w-full">
                          <I className="size-5 text-lav-600" aria-hidden="true" />
                          <span className="flex-1">
                            <span className="block font-semibold">{t}</span>
                            <Description>{d}</Description>
                          </span>
                          <Radio.Control>
                            <Radio.Indicator />
                          </Radio.Control>
                        </Radio.Content>
                      </Radio>
                    ))}
                  </RadioGroup>
                  {metodo === 'yape' && (
                    <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-dashed border-lav-200 p-3 text-sm text-muted">
                      <QrCode className="size-10 text-ink" aria-hidden="true" /> El QR se genera al confirmar. Monto exacto, sin comisiones.
                    </div>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  <Button fullWidth size="lg" isPending={procesando} onPress={confirmar}>
                    Confirmar {pagando && soles(pagando.monto)}
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Boleta */}
      <Modal.Backdrop isOpen={!!boleta} onOpenChange={(v) => !v && setBoleta(null)}>
        <Modal.Container placement="center" size="sm">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Boleta electrónica</Modal.Heading>
              <p className="text-sm text-muted">{boleta?.comprobante}</p>
            </Modal.Header>
            <Modal.Body className="text-sm">
              <div className="rounded-2xl bg-lav-50 p-4">
                <div className="flex justify-between py-1"><span className="text-muted">Concepto</span><span className="font-semibold">{boleta?.concepto}</span></div>
                <div className="flex justify-between py-1"><span className="text-muted">Alumno</span><span className="font-semibold">{hijo.nombre} {hijo.apellidos.split(' ')[0]}</span></div>
                <div className="flex justify-between py-1"><span className="text-muted">Importe</span><span className="font-semibold tabular">{boleta && soles(boleta.monto)}</span></div>
                <div className="flex justify-between py-1"><span className="text-muted">Estado SUNAT</span><span className="font-semibold text-mint-700">Aceptada</span></div>
              </div>
              <p className="mt-3 text-xs text-muted">Ejemplo: los servicios educativos están exonerados de IGV.</p>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth variant="secondary" slot="close">Cerrar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Comunicados ----------
const ICONO_TIPO: Record<Comunicado['tipo'], { t: string; c: 'accent' | 'danger' | 'default' | 'warning' }> = {
  general: { t: 'General', c: 'default' },
  aula: { t: 'Aula', c: 'accent' },
  urgente: { t: 'Importante', c: 'danger' },
  autorizacion: { t: 'Autorización', c: 'warning' },
}

export function Comunicados() {
  const { comunicados, set, rol } = useApp()
  const [filtro, setFiltro] = useState<'todos' | 'sinleer' | 'autorizacion'>('todos')
  const [abierto, setAbierto] = useState<Comunicado | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [respuestas, setRespuestas] = useState<Record<string, string>>({})
  const [para, setPara] = useState('4a')
  const [pideAutorizacion, setPideAutorizacion] = useState(false)
  const puedeEnviar = rol !== 'apoderado'
  const lista = comunicados.filter((c) => (filtro === 'todos' ? true : filtro === 'sinleer' ? !c.leido : c.tipo === 'autorizacion'))

  const abrir = (c: Comunicado) => {
    setAbierto(c)
    if (!c.leido) set({ comunicados: comunicados.map((x) => (x.id === c.id ? { ...x, leido: true } : x)) })
  }

  return (
    <Pantalla
      encabezado={<Encabezado titulo="Comunicados" derecha={puedeEnviar ? <Button size="sm" onPress={() => setNuevo(true)}><Plus className="size-4" /> Nuevo</Button> : undefined} />}
    >
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Filtrar comunicados">
        {[
          { id: 'todos', t: 'Todos' },
          { id: 'sinleer', t: `Sin leer (${comunicados.filter((c) => !c.leido).length})` },
          { id: 'autorizacion', t: 'Autorizaciones' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={filtro === f.id}
            onClick={() => setFiltro(f.id as typeof filtro)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${filtro === f.id ? 'bg-ink text-white' : 'bg-white shadow-sm'}`}
          >
            {f.t}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        {lista.length === 0 && <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">No hay comunicados en esta lista.</p>}
        {lista.map((c) => (
          <button key={c.id} type="button" onClick={() => abrir(c)} className="flex w-full gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${c.tipo === 'urgente' ? 'bg-coral-100 text-coral-700' : c.tipo === 'autorizacion' ? 'bg-peach-100 text-peach-700' : 'bg-sky-100 text-sky-700'}`}>
              <Megaphone className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <Chip size="sm" variant="soft" color={ICONO_TIPO[c.tipo].c}>{ICONO_TIPO[c.tipo].t}</Chip>
                <span className="ml-auto text-xs text-muted">{c.fecha}</span>
              </span>
              <span className={`mt-1.5 block leading-snug ${c.leido ? 'font-semibold' : 'font-extrabold'}`}>{c.titulo}</span>
              <span className="mt-0.5 block text-sm text-muted">{c.resumen}</span>
              {respuestas[c.id] && <span className="mt-1.5 block text-sm font-semibold text-mint-700">{respuestas[c.id]}</span>}
            </span>
            {!c.leido && <span className="mt-1 size-2.5 shrink-0 rounded-full bg-accent" aria-label="Sin leer" />}
          </button>
        ))}
      </div>

      <Modal.Backdrop isOpen={!!abierto} onOpenChange={(v) => !v && setAbierto(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {abierto && (
              <>
                <Modal.Header>
                  <Chip size="sm" variant="soft" color={ICONO_TIPO[abierto.tipo].c} className="self-start">{ICONO_TIPO[abierto.tipo].t}</Chip>
                  <Modal.Heading className="mt-2 text-xl">{abierto.titulo}</Modal.Heading>
                  <p className="text-sm text-muted">{abierto.de} · {abierto.fecha}</p>
                </Modal.Header>
                <Modal.Body>
                  <p className="text-[15px] leading-relaxed">{abierto.cuerpo}</p>
                </Modal.Body>
                <Modal.Footer className="flex gap-2">
                  {abierto.tipo === 'autorizacion' && rol === 'apoderado' && !respuestas[abierto.id] ? (
                    <>
                      <Button variant="secondary" className="flex-1" size="lg" onPress={() => { setRespuestas({ ...respuestas, [abierto.id]: 'No autorizaste' }); setAbierto(null); toast('Respuesta enviada', { description: 'Registramos que no autorizas.' }) }}>
                        No autorizo
                      </Button>
                      <Button className="flex-1" size="lg" onPress={() => { setRespuestas({ ...respuestas, [abierto.id]: 'Autorizaste ✓' }); setAbierto(null); toast.success('Autorización firmada', { description: 'Quedó registrada con fecha y hora.' }) }}>
                        Autorizo
                      </Button>
                    </>
                  ) : (
                    <Button fullWidth size="lg" variant="secondary" slot="close">Entendido</Button>
                  )}
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <Modal.Backdrop isOpen={nuevo} onOpenChange={setNuevo}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Nuevo comunicado</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <Select fullWidth value={para} onChange={(v) => setPara(String(v))}>
                <Label>Para</Label>
                <Select.Trigger className="h-12">
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="4a" textValue="Familias de 4.° A">Familias de 4.° A<ListBox.ItemIndicator /></ListBox.Item>
                    <ListBox.Item id="primaria" textValue="Toda la primaria">Toda la primaria<ListBox.ItemIndicator /></ListBox.Item>
                    <ListBox.Item id="todos" textValue="Todo el colegio">Todo el colegio<ListBox.ItemIndicator /></ListBox.Item>
                    <ListBox.Item id="docentes" textValue="Solo docentes">Solo docentes<ListBox.ItemIndicator /></ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
              <TextField fullWidth id="com-titulo">
                <Label>Asunto</Label>
                <Input placeholder="Ej.: Reunión de padres" className="h-12 text-base" />
              </TextField>
              <TextField fullWidth id="com-texto">
                <Label>Mensaje</Label>
                <TextArea placeholder="Escribe el comunicado" className="min-h-24 text-base" />
              </TextField>
              <Switch isSelected={pideAutorizacion} onChange={setPideAutorizacion}>
                <Switch.Control><Switch.Thumb /></Switch.Control>
                <Switch.Content className="flex-col items-start gap-0">
                  <Label>Pedir autorización con firma</Label>
                  <Description>Para salidas, actividades o permisos</Description>
                </Switch.Content>
              </Switch>
            </Modal.Body>
            <Modal.Footer>
              <Button
                fullWidth
                size="lg"
                onPress={() => {
                  setNuevo(false)
                  const n = { '4a': 28, primaria: 412, todos: 1646, docentes: 112 }[para] ?? 28
                  toast.success('Comunicado enviado', { description: `Llegará como notificación a ${n.toLocaleString('es-PE')} personas.` })
                }}
              >
                Enviar
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Horario ----------
const HORARIO_INICIAL: Bloque[] = [
  { inicio: '8:00', fin: '8:30', area: 'Juego libre en sectores', docente: 'Milagros Soto', aula: 'Aula Girasoles', color: 'mint' },
  { inicio: '8:30', fin: '9:00', area: 'Rutinas y saludo', docente: 'Milagros Soto', aula: 'Aula Girasoles', color: 'sky' },
  { inicio: '9:00', fin: '10:00', area: 'Comunicación', docente: 'Milagros Soto', aula: 'Aula Girasoles', color: 'peach' },
  { inicio: '10:00', fin: '10:30', area: 'Lonchera y recreo', docente: '', aula: '', color: 'gris' },
  { inicio: '10:30', fin: '11:30', area: 'Psicomotriz', docente: 'Diego Campos', aula: 'Sala de psicomotricidad', color: 'mint' },
  { inicio: '11:30', fin: '12:30', area: 'Matemática', docente: 'Milagros Soto', aula: 'Aula Girasoles', color: 'lav' },
]

export function Horario() {
  const { rol, hijo, config } = useApp()
  const dias = [
    { k: 'L', n: 'Lun', d: 17 }, { k: 'M', n: 'Mar', d: 18 }, { k: 'X', n: 'Mié', d: 19 }, { k: 'J', n: 'Jue', d: 20 }, { k: 'V', n: 'Vie', d: 21 },
  ]
  const [dia, setDia] = useState('L')
  let bloques: Bloque[]
  if (rol === 'docente') {
    bloques = CLASES_DOCENTE.filter((c) => config.niveles[c.nivel]).map((c) => ({ inicio: c.inicio, fin: c.fin, area: `Matemática · ${c.seccion}`, docente: `${c.alumnos} alumnos`, aula: c.aula, color: 'lav' }))
  } else {
    bloques = hijo.nivel === 'inicial' ? HORARIO_INICIAL : HORARIO_MATEO[dia] ?? []
  }
  return (
    <Pantalla encabezado={<Encabezado titulo={rol === 'docente' ? 'Mi horario' : 'Horario'} />}>
      {rol !== 'docente' && <SelectorHijo />}
      <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día de la semana">
        {dias.map((x) => {
          const activo = x.k === dia
          return (
            <button
              key={x.k}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => setDia(x.k)}
              className={`flex flex-col items-center gap-1 rounded-[20px] py-3 ${activo ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}
            >
              <span className={`text-xs font-semibold ${activo ? 'text-white/80' : 'text-muted'}`}>{x.n}</span>
              <span className="text-lg font-extrabold tabular">{x.d}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-5 flex flex-col gap-2.5">
        {bloques.map((b, i) => {
          const t = TONO[b.color]
          const recreo = b.color === 'gris'
          return (
            <div key={i} className="flex gap-3">
              <div className="w-12 shrink-0 pt-3 text-right text-sm font-semibold tabular text-muted">{b.inicio}</div>
              {recreo ? (
                <div className="flex flex-1 items-center rounded-[18px] border-2 border-dashed border-border px-4 py-2.5 text-sm font-semibold text-muted">
                  {b.area} · {b.inicio} – {b.fin}
                </div>
              ) : (
                <div className={`flex-1 rounded-[20px] ${t.suave} p-4`}>
                  <p className={`font-bold ${t.texto}`}>{b.area}</p>
                  <p className="mt-0.5 text-sm text-foreground/75">{b.inicio} – {b.fin} · {b.aula}</p>
                  {b.docente && <p className="text-sm text-foreground/75">{b.docente}</p>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Pantalla>
  )
}
