import { useState } from 'react'
import {
  Alert, Button, Chip, Description, Input, Label, ListBox, Modal, ProgressBar, Radio, RadioGroup, Select, Switch, Tabs, TextArea, TextField, toast,
} from '@heroui/react'
import {
  BookOpenCheck, CalendarDays, FileBadge, FileText, Info, LogOut, NotebookPen, ScrollText, Send, ShieldAlert, TriangleAlert, Wallet,
} from 'lucide-react'
import { useApp } from '../store'
import { CLASES_DOCENTE, COBRANZA_MES, DEUDA_NIVEL, ESTUDIANTES, NIVEL_NOMBRE, TIPOS_TRAMITE, type EstadoTramite, type Incidencia } from '../data'
import { IlusAlcancia } from '../components/Ilustraciones'
import { Encabezado, Pantalla, SelectorHijo, Titulo, soles } from '../components/ui'

// ---------- Trámites (familia) ----------
const ICONO_TRAMITE = { 'constancia-estudios': FileText, 'constancia-matricula': FileBadge, certificado: ScrollText, cita: CalendarDays, traslado: LogOut }
const COLOR_ESTADO: Record<EstadoTramite, 'default' | 'accent' | 'success' | 'warning'> = { recibido: 'default', 'en proceso': 'warning', listo: 'success', atendido: 'accent' }

export function Tramites() {
  const { hijo, tramites, reclamos, set, esPrivada } = useApp()
  const [tipo, setTipo] = useState<string | null>(null)
  const [dia, setDia] = useState('Mié 19')
  const [hora, setHora] = useState('3:30 p. m.')
  const [libro, setLibro] = useState(false)
  const [claseReclamo, setClaseReclamo] = useState('reclamo')
  const [detalle, setDetalle] = useState('')
  const info = TIPOS_TRAMITE.find((t) => t.id === tipo)
  let serie = 413 + tramites.length

  const solicitar = () => {
    if (!info) return
    serie += 1
    const codigo = `TR-2027-0${serie}`
    set({ tramites: [{ id: codigo, tipo: info.t, detalle: tipo === 'cita' ? `${dia}, ${hora}` : `${hijo.nombre}`, fecha: 'Hoy', estado: 'recibido', codigo }, ...tramites] })
    toast.success('Solicitud enviada', { description: `Código ${codigo}. Te avisaremos cuando esté lista.` })
    setTipo(null)
  }

  const reclamar = () => {
    const codigo = `LR-2027-0${16 + reclamos.length - 3}`
    set({ reclamos: [{ id: codigo, codigo, tipo: claseReclamo as 'reclamo' | 'queja', asunto: detalle || 'Sin detalle', fecha: 'Hoy', diasHabilesRestantes: 15, estado: 'pendiente' }, ...reclamos] })
    toast.success('Registrado en el Libro de Reclamaciones', { description: `Código ${codigo}. El colegio responde en máximo 15 días hábiles.` })
    setLibro(false)
    setDetalle('')
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Trámites" />}>
      <SelectorHijo />
      <Titulo>¿Qué necesitas?</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        {TIPOS_TRAMITE.map((t) => {
          const I = ICONO_TRAMITE[t.id as keyof typeof ICONO_TRAMITE] ?? FileText
          return (
            <button key={t.id} type="button" onClick={() => setTipo(t.id)} className="flex flex-col items-start rounded-[22px] bg-white p-4 text-left shadow-sm">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-lav-100 text-lav-600">
                <I className="size-5" aria-hidden="true" />
              </span>
              <span className="mt-3 font-semibold leading-snug">{t.t}</span>
              <span className="mt-0.5 text-xs text-muted">{t.d}</span>
            </button>
          )
        })}
      </div>

      <Titulo>Mis solicitudes</Titulo>
      <div className="flex flex-col gap-2">
        {tramites.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{t.tipo}</span>
              <span className="block truncate text-sm text-muted">{t.detalle} · {t.fecha} · {t.codigo}</span>
            </span>
            {t.estado === 'listo' ? (
              <Button size="sm" onPress={() => toast('Constancia lista', { description: 'En la versión final se descarga el PDF firmado.' })}>Descargar</Button>
            ) : (
              <Chip size="sm" variant="soft" color={COLOR_ESTADO[t.estado]} className="capitalize">{t.estado}</Chip>
            )}
          </div>
        ))}
      </div>

      {esPrivada && (
        <button type="button" onClick={() => setLibro(true)} className="mt-5 flex w-full items-center gap-3 rounded-[22px] bg-white p-4 text-left shadow-sm">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-peach-100 text-peach-700">
            <BookOpenCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="flex-1">
            <span className="block font-bold">Libro de Reclamaciones</span>
            <span className="block text-sm text-muted">Registra un reclamo o una queja</span>
          </span>
        </button>
      )}

      <Modal.Backdrop isOpen={!!info} onOpenChange={(v) => !v && setTipo(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {info && (
              <>
                <Modal.Header>
                  <Modal.Heading className="text-xl">{info.t}</Modal.Heading>
                  <p className="text-sm text-muted">{hijo.nombre} {hijo.apellidos.split(' ')[0]} · {hijo.grado}</p>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-4">
                  {tipo === 'cita' ? (
                    <>
                      <div>
                        <p className="mb-2 text-sm font-medium">Día</p>
                        <div className="flex gap-2" role="radiogroup" aria-label="Día">
                          {['Mar 18', 'Mié 19', 'Jue 20'].map((d) => (
                            <button key={d} type="button" role="radio" aria-checked={dia === d} onClick={() => setDia(d)} className={`h-11 flex-1 rounded-2xl text-sm font-semibold ${dia === d ? 'bg-accent text-white' : 'bg-lav-50'}`}>{d}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-medium">Hora libre de la tutora</p>
                        <div className="flex gap-2" role="radiogroup" aria-label="Hora">
                          {['2:00 p. m.', '2:45 p. m.', '3:30 p. m.'].map((h) => (
                            <button key={h} type="button" role="radio" aria-checked={hora === h} onClick={() => setHora(h)} className={`h-11 flex-1 rounded-2xl text-sm font-semibold ${hora === h ? 'bg-accent text-white' : 'bg-lav-50'}`}>{h}</button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <TextField fullWidth id="tram-motivo">
                      <Label>Para qué la necesitas</Label>
                      <Input className="h-12 text-base" placeholder={tipo === 'traslado' ? 'Colegio de destino' : 'Ej.: trámite en EsSalud'} />
                      {tipo === 'traslado' && <Description>Dirección te contactará para orientarte sobre el proceso.</Description>}
                    </TextField>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  <Button fullWidth size="lg" onPress={solicitar}>{tipo === 'cita' ? 'Pedir cita' : 'Solicitar'}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <Modal.Backdrop isOpen={libro} onOpenChange={setLibro}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Libro de Reclamaciones</Modal.Heading>
              <p className="text-sm text-muted">Hoja virtual · se guarda con fecha y hora</p>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <RadioGroup value={claseReclamo} onChange={setClaseReclamo} orientation="horizontal" aria-label="Tipo">
                <Radio value="reclamo">
                  <Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>Reclamo</Radio.Content>
                </Radio>
                <Radio value="queja">
                  <Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>Queja</Radio.Content>
                </Radio>
              </RadioGroup>
              <p className="-mt-2 text-xs text-muted">{claseReclamo === 'reclamo' ? 'Reclamo: desacuerdo con el servicio o un cobro.' : 'Queja: malestar con la atención recibida.'}</p>
              <TextField fullWidth id="lr-detalle" value={detalle} onChange={setDetalle}>
                <Label>Detalle</Label>
                <TextArea className="min-h-24 text-base" placeholder="Cuéntanos qué pasó" />
              </TextField>
              <TextField fullWidth id="lr-pedido">
                <Label>¿Qué pides al colegio?</Label>
                <Input className="h-12 text-base" placeholder="Ej.: devolución del cobro" />
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={reclamar}>Registrar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Convivencia escolar (docente y dirección) ----------
const TIPO_INC: Record<Incidencia['tipo'], { t: string; c: 'danger' | 'warning' | 'default' | 'accent' }> = {
  violencia: { t: 'Violencia escolar', c: 'danger' },
  conducta: { t: 'Conducta', c: 'warning' },
  accidente: { t: 'Accidente', c: 'default' },
  otro: { t: 'Otro', c: 'accent' },
}

export function Convivencia() {
  const { incidencias, set, rol, config } = useApp()
  const [filtro, setFiltro] = useState<'abiertas' | 'cerradas'>('abiertas')
  const [nueva, setNueva] = useState(false)
  const [abierta, setAbierta] = useState<Incidencia | null>(null)
  const [tipo, setTipo] = useState<Incidencia['tipo']>('conducta')
  const [seccion, setSeccion] = useState('4.° B · Primaria')
  const [descripcion, setDescripcion] = useState('')
  const [familia, setFamilia] = useState(true)
  const secciones = CLASES_DOCENTE.filter((c) => config.niveles[c.nivel]).map((c) => `${c.seccion} · ${NIVEL_NOMBRE[c.nivel]}`)
  const visibles = incidencias.filter((i) => (filtro === 'abiertas' ? i.estado !== 'cerrada' : i.estado === 'cerrada'))
  const abiertas = incidencias.filter((i) => i.estado !== 'cerrada').length

  const registrar = () => {
    set({
      incidencias: [{
        id: `i${Date.now()}`, fecha: 'Hoy', tipo, alumnos: 'Alumnos de la sección', seccion, descripcion: descripcion || 'Sin descripción',
        registra: rol === 'docente' ? 'Carlos Mendoza' : 'Patricia Salazar', estado: 'registrada', siseve: tipo === 'violencia',
      }, ...incidencias],
    })
    toast.success('Incidencia registrada', { description: tipo === 'violencia' ? 'Dirección recibió el aviso para reportarla en el SíseVe.' : 'Quedó en el libro de incidencias.' })
    setNueva(false)
    setDescripcion('')
    setFiltro('abiertas')
  }

  const cambiar = (estado: Incidencia['estado']) => {
    if (!abierta) return
    set({ incidencias: incidencias.map((i) => (i.id === abierta.id ? { ...i, estado } : i)) })
    toast.success(estado === 'cerrada' ? 'Caso cerrado' : 'Seguimiento registrado')
    setAbierta(null)
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Convivencia" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold text-lav-600">Libro de Registro de Incidencias</p>
            <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular">{abiertas} {abiertas === 1 ? 'abierta' : 'abiertas'}</p>
            <p className="mt-1.5 text-sm text-muted">{incidencias.length} registradas en mayo</p>
          </div>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700">
            <NotebookPen className="size-7" aria-hidden="true" />
          </span>
        </div>
        <Button fullWidth size="lg" className="mt-4" onPress={() => setNueva(true)}>
          <ShieldAlert className="size-5" /> Registrar incidencia
        </Button>
      </div>

      <Tabs className="mt-4" selectedKey={filtro} onSelectionChange={(k) => setFiltro(k as typeof filtro)}>
        <Tabs.ListContainer>
          <Tabs.List aria-label="Filtrar incidencias" className="w-full">
            <Tabs.Tab id="abiertas" className="flex-1">Abiertas ({abiertas})<Tabs.Indicator /></Tabs.Tab>
            <Tabs.Tab id="cerradas" className="flex-1">Cerradas<Tabs.Indicator /></Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <div className="mt-3 flex flex-col gap-2">
        {visibles.length === 0 && <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">No hay incidencias en esta lista.</p>}
        {visibles.map((i) => (
          <button key={i.id} type="button" onClick={() => setAbierta(i)} className="rounded-[22px] bg-white p-4 text-left shadow-sm">
            <span className="flex flex-wrap items-center gap-2">
              <Chip size="sm" variant="soft" color={TIPO_INC[i.tipo].c}>{TIPO_INC[i.tipo].t}</Chip>
              {i.siseve && <Chip size="sm" variant="soft">SíseVe</Chip>}
              <span className="ml-auto text-xs text-muted">{i.fecha}</span>
            </span>
            <span className="mt-2 block font-semibold leading-snug">{i.descripcion}</span>
            <span className="mt-1 block text-sm text-muted">{i.seccion} · registró {i.registra}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Información confidencial: la ven dirección y el equipo de convivencia. Las familias no ven nombres de otros alumnos.</p>

      <Modal.Backdrop isOpen={nueva} onOpenChange={setNueva}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Registrar incidencia</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <Select fullWidth value={tipo} onChange={(v) => setTipo(v as Incidencia['tipo'])}>
                <Label>Tipo</Label>
                <Select.Trigger className="h-12"><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {(Object.keys(TIPO_INC) as Incidencia['tipo'][]).map((k) => (
                      <ListBox.Item key={k} id={k} textValue={TIPO_INC[k].t}>{TIPO_INC[k].t}<ListBox.ItemIndicator /></ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              {tipo === 'violencia' && (
                <Alert status="warning">
                  <Alert.Indicator><TriangleAlert className="size-5" /></Alert.Indicator>
                  <Alert.Content>
                    <Alert.Description>Los casos de violencia escolar también se reportan en el SíseVe del MINEDU. Dirección recibirá el aviso.</Alert.Description>
                  </Alert.Content>
                </Alert>
              )}
              <Select fullWidth value={seccion} onChange={(v) => setSeccion(String(v))}>
                <Label>Sección</Label>
                <Select.Trigger className="h-12"><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {secciones.map((s) => <ListBox.Item key={s} id={s} textValue={s}>{s}<ListBox.ItemIndicator /></ListBox.Item>)}
                  </ListBox>
                </Select.Popover>
              </Select>
              <TextField fullWidth id="inc-desc" value={descripcion} onChange={setDescripcion}>
                <Label>Qué pasó</Label>
                <TextArea className="min-h-24 text-base" placeholder="Describe los hechos, sin opiniones" />
              </TextField>
              <Switch isSelected={familia} onChange={setFamilia}>
                <Switch.Control><Switch.Thumb /></Switch.Control>
                <Switch.Content className="flex-col items-start gap-0">
                  <Label>Se informó a la familia</Label>
                  <Description>Si no, tutoría la citará</Description>
                </Switch.Content>
              </Switch>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={registrar}>Registrar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <Modal.Backdrop isOpen={!!abierta} onOpenChange={(v) => !v && setAbierta(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {abierta && (
              <>
                <Modal.Header>
                  <Chip size="sm" variant="soft" color={TIPO_INC[abierta.tipo].c} className="self-start">{TIPO_INC[abierta.tipo].t}</Chip>
                  <Modal.Heading className="mt-2 text-xl">{abierta.seccion}</Modal.Heading>
                  <p className="text-sm text-muted">{abierta.fecha} · registró {abierta.registra}</p>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-3">
                  <p className="text-[15px] leading-relaxed">{abierta.descripcion}</p>
                  <div className="rounded-2xl bg-lav-50 p-3 text-sm">
                    <p className="font-semibold">Estado: <span className="capitalize">{abierta.estado}</span></p>
                    {abierta.siseve && <p className="mt-1 text-muted">Reportado en el SíseVe.</p>}
                  </div>
                </Modal.Body>
                <Modal.Footer className="flex gap-2">
                  {abierta.estado !== 'cerrada' && (
                    <>
                      <Button variant="secondary" className="flex-1" size="lg" onPress={() => cambiar('en seguimiento')}>Agregar seguimiento</Button>
                      {rol === 'direccion' && <Button className="flex-1" size="lg" onPress={() => cambiar('cerrada')}>Cerrar caso</Button>}
                    </>
                  )}
                  {abierta.estado === 'cerrada' && <Button fullWidth size="lg" variant="secondary" slot="close">Cerrar</Button>}
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Cobranza y Libro de Reclamaciones (dirección, gestión privada) ----------
export function Cobranza() {
  const { esPrivada, reclamos, set, config, ir } = useApp()
  const [respondiendo, setRespondiendo] = useState<string | null>(null)
  const [recordados, setRecordados] = useState<string[]>([])
  const deudores = ESTUDIANTES.filter((e) => e.deuda > 0 && config.niveles[e.nivel])

  if (!esPrivada) {
    return (
      <Pantalla encabezado={<Encabezado titulo="Cobranza" />}>
        <div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm">
          <IlusAlcancia className="h-28" />
          <p className="mt-4 text-lg font-bold">Colegio de gestión pública</p>
          <p className="mt-1 text-sm text-muted">No hay pensiones que cobrar. Activa la gestión privada en Configuración para ver esta pantalla.</p>
          <Button className="mt-5" onPress={() => ir('configuracion')}>Ir a configuración</Button>
        </div>
      </Pantalla>
    )
  }

  const pct = Math.round((COBRANZA_MES.recaudado / COBRANZA_MES.esperado) * 100)
  const r = reclamos.find((x) => x.id === respondiendo)

  return (
    <Pantalla encabezado={<Encabezado titulo="Cobranza" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Recaudado en mayo</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(COBRANZA_MES.recaudado)}</p>
        <p className="mt-1.5 text-sm text-muted">de {soles(COBRANZA_MES.esperado)} esperados · vence el 31</p>
        <ProgressBar aria-label="Recaudación del mes" value={pct} className="mt-4" color="success">
          <ProgressBar.Track className="bg-white">
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <p className="mt-2 text-sm font-semibold">{pct}% cobrado · {COBRANZA_MES.conDeuda} familias con pensiones vencidas</p>
      </div>

      <Titulo>Morosidad por nivel</Titulo>
      <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm">
        {DEUDA_NIVEL.filter((d) => config.niveles[d.nivel]).map((d) => (
          <div key={d.nivel} className="flex items-center gap-3">
            <span className="w-20 text-sm font-semibold">{NIVEL_NOMBRE[d.nivel]}</span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-lav-50">
              <span className="block h-full rounded-full bg-peach-400" style={{ width: `${d.pct * 4}%` }} />
            </span>
            <span className="w-24 text-right text-sm font-bold tabular">{d.pct}% · {(d.monto / 1000).toFixed(1)} mil</span>
          </div>
        ))}
      </div>

      <div className="mb-3 mt-6 flex items-center justify-between">
        <h2 className="text-[17px] font-bold">Pensiones vencidas</h2>
        <Button size="sm" variant="secondary" onPress={() => { setRecordados(deudores.map((d) => d.id)); toast.success('Recordatorios enviados', { description: `${COBRANZA_MES.conDeuda} familias por la app y WhatsApp.` }) }}>
          <Send className="size-4" /> Recordar a todas
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {deudores.map((d) => (
          <div key={d.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-peach-100 text-peach-700">
              <Wallet className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">Familia {d.apellidos.split(' ')[0]}</span>
              <span className="block text-sm text-muted"><b className="whitespace-nowrap text-peach-700 tabular">{soles(d.deuda)}</b> · {d.nombre}, {d.grado}</span>
            </span>
            {recordados.includes(d.id) ? (
              <Chip size="sm" variant="soft" color="success">Enviado</Chip>
            ) : (
              <Button size="sm" variant="secondary" onPress={() => { setRecordados([...recordados, d.id]); toast('Recordatorio enviado', { description: `A la familia ${d.apellidos.split(' ')[0]}.` }) }}>Recordar</Button>
            )}
          </div>
        ))}
      </div>
      <Alert status="accent" className="mt-3">
        <Alert.Indicator><Info className="size-5" /></Alert.Indicator>
        <Alert.Content>
          <Alert.Description>El sistema no bloquea evaluaciones, notas ni el ingreso por deudas. Solo envía recordatorios.</Alert.Description>
        </Alert.Content>
      </Alert>

      <Titulo>Libro de Reclamaciones</Titulo>
      <div className="flex flex-col gap-2">
        {reclamos.map((x) => {
          const urgente = x.estado === 'pendiente' && x.diasHabilesRestantes <= 7
          return (
            <button key={x.id} type="button" disabled={x.estado === 'respondido'} onClick={() => setRespondiendo(x.id)} className="rounded-[22px] bg-white p-4 text-left shadow-sm">
              <span className="flex items-center gap-2">
                <Chip size="sm" variant="soft" color={x.tipo === 'reclamo' ? 'accent' : 'default'} className="capitalize">{x.tipo}</Chip>
                <span className="text-xs text-muted">{x.codigo}</span>
                <span className="ml-auto">
                  {x.estado === 'respondido' ? (
                    <Chip size="sm" variant="soft" color="success">Respondido</Chip>
                  ) : (
                    <Chip size="sm" variant="soft" color={urgente ? 'danger' : 'warning'}>Quedan {x.diasHabilesRestantes} días hábiles</Chip>
                  )}
                </span>
              </span>
              <span className="mt-2 block font-semibold leading-snug">{x.asunto}</span>
              <span className="mt-0.5 block text-sm text-muted">Recibido el {x.fecha}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-muted">Plazo de respuesta: 15 días hábiles desde que se registra.</p>

      <Modal.Backdrop isOpen={!!r} onOpenChange={(v) => !v && setRespondiendo(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {r && (
              <>
                <Modal.Header>
                  <Modal.Heading className="text-xl">{r.asunto}</Modal.Heading>
                  <p className="text-sm text-muted">{r.codigo} · recibido el {r.fecha}</p>
                </Modal.Header>
                <Modal.Body>
                  <TextField fullWidth id="lr-respuesta">
                    <Label>Respuesta a la familia</Label>
                    <TextArea className="min-h-28 text-base" placeholder="Explica lo revisado y la solución" />
                    <Description>Se envía al correo de la familia y queda en el libro.</Description>
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button
                    fullWidth
                    size="lg"
                    onPress={() => {
                      set({ reclamos: reclamos.map((x) => (x.id === r.id ? { ...x, estado: 'respondido' } : x)) })
                      toast.success('Respuesta enviada', { description: `${r.codigo} quedó respondido.` })
                      setRespondiendo(null)
                    }}
                  >
                    Enviar respuesta
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}
