import { useEffect, useRef, useState } from 'react'
import {
  Alert, Button, Chip, Description, Input, Label, ListBox, Modal, ProgressBar, Select, Tabs, TextArea, TextField, toast,
} from '@heroui/react'
import { CalendarClock, CircleCheck, Clock3, Fingerprint, HeartPulse, Info, Plus, Sparkles, TriangleAlert, Wrench } from 'lucide-react'
import { useApp } from '../store'
import {
  AMBIENTES, ASISTENCIA_MES, BLOQUES_DIA, CARGA_DOCENTE, HORARIO_MATEO, INVENTARIO, KPI_SEDE, MARCACIONES, NIVEL_NOMBRE, PERSONAL_HOY,
  PROMEDIO_AREA, type Nivel,
} from '../data'
import { IlusSede } from '../components/Ilustraciones'
import { Encabezado, Pantalla, TONO, Titulo, Interruptor } from '../components/ui'

// ---------- Tópico ----------
const MOTIVOS = ['Dolor de cabeza', 'Golpe o caída', 'Malestar estomacal', 'Fiebre', 'Otro']

export function Topico() {
  const { atenciones, set } = useApp()
  const [nueva, setNueva] = useState(false)
  const [alumno, setAlumno] = useState('')
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [accion, setAccion] = useState('')
  const [avisar, setAvisar] = useState(true)

  const registrar = () => {
    set({ atenciones: [{ id: `at${Date.now()}`, hora: 'Ahora', alumno: alumno || 'Alumno sin nombre', seccion: '—', motivo, accion: accion || 'Sin detalle', familia: avisar }, ...atenciones] })
    toast.success('Atención registrada', { description: avisar ? 'La familia recibió el aviso en la app.' : 'Queda en la ficha del alumno.' })
    setNueva(false)
    setAlumno('')
    setAccion('')
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Tópico" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold text-lav-600">Atenciones de hoy</p>
            <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{atenciones.length}</p>
            <p className="mt-1.5 text-sm text-muted">Enfermera de turno: Rocío Valdivia</p>
          </div>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700">
            <HeartPulse className="size-7" aria-hidden="true" />
          </span>
        </div>
        <Button fullWidth size="lg" className="mt-4" onPress={() => setNueva(true)}>
          <Plus className="size-5" /> Registrar atención
        </Button>
      </div>

      <Titulo>Hoy</Titulo>
      <div className="flex flex-col gap-2">
        {atenciones.map((a) => (
          <div key={a.id} className="rounded-[22px] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tabular">{a.hora}</span>
              <span className="text-sm text-muted">· {a.seccion}</span>
              {a.familia && <Chip size="sm" variant="soft" color="success" className="ml-auto">Familia avisada</Chip>}
            </div>
            <p className="mt-1.5 font-semibold">{a.alumno}</p>
            <p className="text-sm text-muted">{a.motivo}. {a.accion}</p>
          </div>
        ))}
      </div>

      <Titulo>Alergias y condiciones a tener en cuenta</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">
        {[
          { n: 'Valentina Huamán', s: '5 años', d: 'Asma leve: inhalador en la mochila' },
          { n: 'Mateo Huamán', s: '4.° A', d: 'Alergia a la penicilina' },
          { n: 'Sofía Huamán', s: '2.° B', d: 'Alergia al maní' },
        ].map((x, i) => (
          <div key={x.n} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
            <TriangleAlert className="size-5 text-peach-700" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{x.n} · {x.s}</span>
              <span className="block text-sm text-muted">{x.d}</span>
            </span>
          </div>
        ))}
      </div>

      <Modal.Backdrop isOpen={nueva} onOpenChange={setNueva}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Registrar atención</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <TextField fullWidth id="top-alumno" value={alumno} onChange={setAlumno}>
                <Label>Alumno</Label>
                <Input className="h-12 text-base" placeholder="Nombre o código del carné" />
              </TextField>
              <Select fullWidth value={motivo} onChange={(v) => setMotivo(String(v))}>
                <Label>Motivo</Label>
                <Select.Trigger className="h-12"><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>{MOTIVOS.map((m) => <ListBox.Item key={m} id={m} textValue={m}>{m}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox>
                </Select.Popover>
              </Select>
              <TextField fullWidth id="top-accion" value={accion} onChange={setAccion}>
                <Label>Qué se hizo</Label>
                <TextArea className="min-h-20 text-base" placeholder="Ej.: reposo y agua, volvió a clase" />
              </TextField>
              <Alert status="warning">
                <Alert.Indicator><TriangleAlert className="size-5" /></Alert.Indicator>
                <Alert.Content>
                  <Alert.Description>El tópico no da medicamentos sin la autorización escrita de la familia.</Alert.Description>
                </Alert.Content>
              </Alert>
              <Interruptor titulo="Avisar a la familia" descripcion="Llega como notificación en la app" isSelected={avisar} onChange={setAvisar} />
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={registrar}>Registrar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Personal: asistencia y permisos ----------
export function Personal() {
  const { rol } = useApp()
  return rol === 'direccion' ? <PersonalDireccion /> : <MiAsistencia />
}

function MiAsistencia() {
  const { permisos, set } = useApp()
  const [salida, setSalida] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [tipo, setTipo] = useState('Personal')
  const [fecha, setFecha] = useState('2027-05-24')
  const [motivo, setMotivo] = useState('')
  const mios = permisos.filter((p) => p.persona === 'Carlos Mendoza')

  const solicitar = () => {
    set({ permisos: [{ id: `pm${Date.now()}`, persona: 'Carlos Mendoza', cargo: 'Docente de Matemática', tipo, fecha: fecha.split('-').reverse().slice(0, 2).join('/'), detalle: motivo || 'Sin detalle', estado: 'pendiente' }, ...permisos] })
    toast.success('Permiso solicitado', { description: 'Dirección lo revisará. Te avisaremos por la app.' })
    setNuevo(false)
    setMotivo('')
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Mi asistencia" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Hoy, lunes 17 de mayo</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white p-3">
            <p className="text-xs font-semibold text-muted">Entrada</p>
            <p className="text-xl font-extrabold tabular">7:21 a. m.</p>
          </div>
          <div className="rounded-2xl bg-white p-3">
            <p className="text-xs font-semibold text-muted">Salida</p>
            <p className="text-xl font-extrabold tabular">{salida ?? '—'}</p>
          </div>
        </div>
        <Button fullWidth size="lg" className="mt-3" isDisabled={!!salida} onPress={() => { setSalida('2:41 p. m.'); toast.success('Salida registrada', { description: '2:41 p. m. · Sede Central' }) }}>
          <Fingerprint className="size-5" /> {salida ? 'Salida marcada' : 'Marcar salida'}
        </Button>
        <p className="mt-2 text-xs text-muted">Se marca con el QR de la entrada o desde la app dentro del colegio.</p>
      </div>

      <Titulo>Esta semana y la anterior</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">
        {MARCACIONES.map((m, i) => (
          <div key={m.dia} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
            <span className="w-14 text-sm font-bold">{m.dia}</span>
            <span className="flex-1 text-sm tabular text-muted">{m.entrada} → {i === 0 && salida ? salida : m.salida}</span>
            <Chip size="sm" variant="soft" color={m.estado === 'tardanza' ? 'warning' : 'success'}>{m.estado === 'tardanza' ? 'Tardanza' : 'A tiempo'}</Chip>
          </div>
        ))}
      </div>

      <div className="mb-3 mt-6 flex items-center justify-between">
        <h2 className="text-[17px] font-bold">Mis permisos</h2>
        <Button size="sm" onPress={() => setNuevo(true)}><Plus className="size-4" /> Solicitar</Button>
      </div>
      <div className="flex flex-col gap-2">
        {mios.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{p.tipo} · {p.fecha}</span>
              <span className="block truncate text-sm text-muted">{p.detalle}</span>
            </span>
            <Chip size="sm" variant="soft" color={p.estado === 'aprobado' ? 'success' : p.estado === 'rechazado' ? 'danger' : 'warning'} className="capitalize">{p.estado}</Chip>
          </div>
        ))}
      </div>

      <Modal.Backdrop isOpen={nuevo} onOpenChange={setNuevo}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Solicitar permiso</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <Select fullWidth value={tipo} onChange={(v) => setTipo(String(v))}>
                <Label>Tipo</Label>
                <Select.Trigger className="h-12"><Select.Value /><Select.Indicator /></Select.Trigger>
                <Select.Popover>
                  <ListBox>{['Personal', 'Salud', 'Capacitación', 'Licencia'].map((t) => <ListBox.Item key={t} id={t} textValue={t}>{t}<ListBox.ItemIndicator /></ListBox.Item>)}</ListBox>
                </Select.Popover>
              </Select>
              <TextField fullWidth id="perm-fecha" type="date" value={fecha} onChange={setFecha}>
                <Label>Fecha</Label>
                <Input className="h-12 text-base" />
              </TextField>
              <TextField fullWidth id="perm-motivo" value={motivo} onChange={setMotivo}>
                <Label>Motivo</Label>
                <TextArea className="min-h-20 text-base" placeholder="Breve explicación" />
                <Description>Indica quién puede cubrir tus clases, si lo sabes.</Description>
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={solicitar}>Enviar solicitud</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

function PersonalDireccion() {
  const { permisos, set } = useApp()
  const h = PERSONAL_HOY
  const pendientes = permisos.filter((p) => p.estado === 'pendiente')
  const decidir = (id: string, estado: 'aprobado' | 'rechazado') => {
    const p = permisos.find((x) => x.id === id)
    set({ permisos: permisos.map((x) => (x.id === id ? { ...x, estado } : x)) })
    toast.success(estado === 'aprobado' ? 'Permiso aprobado' : 'Permiso rechazado', { description: `${p?.persona} recibió la respuesta.` })
  }
  return (
    <Pantalla encabezado={<Encabezado titulo="Personal" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Personal en el colegio hoy</p>
        <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{h.presentes} de {h.total}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { t: 'Tardanzas', v: h.tardanzas, c: 'bg-peach-100 text-peach-700' },
            { t: 'Con permiso', v: h.permiso, c: 'bg-white text-lav-600' },
            { t: 'Sin marcar', v: h.sinMarcar, c: 'bg-coral-100 text-coral-700' },
          ].map((x) => (
            <div key={x.t} className={`rounded-2xl py-2.5 ${x.c}`}>
              <p className="text-xl font-extrabold tabular">{x.v}</p>
              <p className="text-[11px] font-semibold">{x.t}</p>
            </div>
          ))}
        </div>
      </div>

      <Titulo>Permisos por aprobar</Titulo>
      <div className="flex flex-col gap-2">
        {pendientes.length === 0 && <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">No hay permisos pendientes.</p>}
        {pendientes.map((p) => (
          <div key={p.id} className="rounded-[22px] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Chip size="sm" variant="soft" color="accent">{p.tipo}</Chip>
              <span className="text-sm text-muted">{p.fecha}</span>
            </div>
            <p className="mt-1.5 font-semibold">{p.persona}</p>
            <p className="text-sm text-muted">{p.cargo} · {p.detalle}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="secondary" className="flex-1" onPress={() => decidir(p.id, 'rechazado')}>Rechazar</Button>
              <Button size="sm" className="flex-1" onPress={() => decidir(p.id, 'aprobado')}>Aprobar</Button>
            </div>
          </div>
        ))}
      </div>

      <Titulo>Sin marcar entrada</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">
        {[
          { n: 'Rosa Medina', c: 'Educación Religiosa · primera clase 9:30' },
          { n: 'Raúl Benites', c: 'Ciencias Sociales · primera clase 11:20' },
        ].map((x, i) => (
          <div key={x.n} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
            <Clock3 className="size-5 text-coral-700" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{x.n}</span>
              <span className="block text-sm text-muted">{x.c}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">La asistencia del personal sirve para planillas y para cubrir clases a tiempo.</p>
    </Pantalla>
  )
}

// ---------- Ambientes e inventario ----------
const DIAS = ['Mar 18', 'Mié 19', 'Jue 20', 'Vie 21']

export function Ambientes() {
  const { rol, reservas, set } = useApp()
  const [vista, setVista] = useState<'reservas' | 'inventario'>('reservas')
  const [amb, setAmb] = useState(AMBIENTES[0].id)
  const [dia, setDia] = useState(DIAS[0])
  const [pidiendo, setPidiendo] = useState<string | null>(null)
  const a = AMBIENTES.find((x) => x.id === amb)!
  const esDireccion = rol === 'direccion'

  const reservar = () => {
    if (!pidiendo) return
    set({ reservas: [...reservas, { id: `rv${Date.now()}`, ambiente: amb, dia, bloque: pidiendo, quien: 'Carlos Mendoza · 4.° A' }] })
    toast.success('Ambiente reservado', { description: `${a.nombre} · ${dia}, ${pidiendo}` })
    setPidiendo(null)
  }

  return (
    <Pantalla encabezado={<Encabezado titulo={esDireccion ? 'Ambientes' : 'Reservar ambientes'} />}>
      {esDireccion && (
        <Tabs selectedKey={vista} onSelectionChange={(k) => setVista(k as typeof vista)} className="mb-4">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Vista" className="w-full">
              <Tabs.Tab id="reservas" className="flex-1">Reservas<Tabs.Indicator /></Tabs.Tab>
              <Tabs.Tab id="inventario" className="flex-1">Inventario<Tabs.Indicator /></Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
      )}

      {vista === 'inventario' && esDireccion ? (
        <div className="flex flex-col gap-2">
          {INVENTARIO.map((b) => {
            const falla = b.total - b.operativos
            return (
              <div key={b.bien} className="rounded-[22px] bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{b.bien}</p>
                    <p className="text-sm text-muted">{b.ubicacion}</p>
                  </div>
                  {falla > 0 ? <Chip size="sm" variant="soft" color="warning"><Wrench className="size-3.5" /> {falla} en reparación</Chip> : <Chip size="sm" variant="soft" color="success">Todo operativo</Chip>}
                </div>
                <ProgressBar aria-label={`${b.bien} operativos`} value={b.operativos} maxValue={b.total} size="sm" className="mt-3" color={falla ? 'warning' : 'success'}>
                  <Label className="text-sm text-muted">{b.operativos} de {b.total} operativos</Label>
                  <ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track>
                </ProgressBar>
              </div>
            )
          })}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ambiente">
            {AMBIENTES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={amb === x.id} onClick={() => setAmb(x.id)} className={`flex items-center gap-2 rounded-[20px] bg-white p-2.5 text-left shadow-sm outline-2 ${amb === x.id ? 'outline outline-accent' : 'outline-transparent'}`}>
                <IlusSede color={x.color} className="h-9 w-10 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-tight">{x.nombre}</span>
                  <span className="block text-xs text-muted">{x.capacidad} personas</span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Día">
            {DIAS.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={dia === d} onClick={() => setDia(d)} className={`flex flex-col items-center rounded-[18px] py-2.5 ${dia === d ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}>
                <span className={`text-xs font-semibold ${dia === d ? 'text-white/80' : 'text-muted'}`}>{d.split(' ')[0]}</span>
                <span className="text-lg font-extrabold tabular">{d.split(' ')[1]}</span>
              </button>
            ))}
          </div>
          <Titulo>{a.nombre}</Titulo>
          <div className="flex flex-col gap-2">
            {BLOQUES_DIA.map((b) => {
              const r = reservas.find((x) => x.ambiente === amb && x.dia === dia && x.bloque === b)
              return (
                <div key={b} className={`flex items-center gap-3 rounded-[20px] p-3.5 ${r ? 'bg-lav-50' : 'bg-white shadow-sm'}`}>
                  <span className="w-12 text-sm font-bold tabular">{b}</span>
                  <span className="min-w-0 flex-1 text-sm">{r ? <span className="font-semibold">{r.quien}</span> : <span className="text-muted">Libre</span>}</span>
                  {!r && !esDireccion && <Button size="sm" onPress={() => setPidiendo(b)}>Reservar</Button>}
                  {r && <Chip size="sm" variant="soft">Ocupado</Chip>}
                </div>
              )
            })}
          </div>
        </>
      )}

      <Modal.Backdrop isOpen={!!pidiendo} onOpenChange={(v) => !v && setPidiendo(null)}>
        <Modal.Container placement="center" size="sm">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>¿Reservar {a.nombre.toLowerCase()}?</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-[15px]">{dia}, bloque de las {pidiendo}, para 4.° A · Matemática.</p>
            </Modal.Body>
            <Modal.Footer className="flex gap-2">
              <Button variant="secondary" className="flex-1" slot="close">Cancelar</Button>
              <Button className="flex-1" onPress={reservar}>Reservar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Horarios ----------
const RESTRICCIONES = [
  { t: 'Máximo 2 horas seguidas de la misma área', on: true },
  { t: 'Educación Física no justo después del almuerzo', on: true },
  { t: 'Respetar el día libre de cada docente', on: true },
  { t: 'Matemática y Comunicación en las primeras horas', on: false },
]

export function Horarios() {
  const [generando, setGenerando] = useState(false)
  const [propuesta, setPropuesta] = useState(false)
  const [dia, setDia] = useState('L')
  const generar = () => {
    setGenerando(true)
    setTimeout(() => {
      setGenerando(false)
      setPropuesta(true)
      toast.success('Propuesta lista', { description: '0 cruces de horario y 2 avisos para revisar.' })
    }, 1200)
  }
  return (
    <Pantalla encabezado={<Encabezado titulo="Horarios" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold text-lav-600">Horario vigente</p>
            <p className="mt-1 text-[24px] font-extrabold leading-tight">Año escolar 2027</p>
            <p className="mt-1 text-sm text-muted">42 secciones · 112 docentes · sin cruces</p>
          </div>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600">
            <CalendarClock className="size-7" aria-hidden="true" />
          </span>
        </div>
        <Button fullWidth size="lg" className="mt-4" isPending={generando} onPress={generar}>
          <Sparkles className="size-5" /> Generar propuesta automática
        </Button>
      </div>

      {propuesta && (
        <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
          <p className="flex items-center gap-2 font-bold"><CircleCheck className="size-5 text-mint-700" aria-hidden="true" /> Propuesta lista para revisar</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
            <li>• Andrea Flores queda con 30 horas, su máximo.</li>
            <li>• 4.° B tiene dos bloques seguidos de Comunicación el jueves.</li>
          </ul>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" className="flex-1" onPress={() => setPropuesta(false)}>Descartar</Button>
            <Button size="sm" className="flex-1" onPress={() => { setPropuesta(false); toast.success('Horario publicado', { description: 'Docentes y familias lo verán desde el lunes 24.' }) }}>Publicar</Button>
          </div>
        </div>
      )}

      <Titulo>Reglas</Titulo>
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-4 shadow-sm">
        {RESTRICCIONES.map((r) => (
          <Interruptor key={r.t} titulo={<span className="text-sm">{r.t}</span>} defaultSelected={r.on} />
        ))}
      </div>

      <Titulo>Carga horaria semanal</Titulo>
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-4 shadow-sm">
        {CARGA_DOCENTE.map((c) => (
          <ProgressBar key={c.docente} aria-label={`Horas de ${c.docente}`} value={c.horas} maxValue={c.max} size="sm" color={c.horas >= c.max ? 'warning' : 'accent'}>
            <Label className="text-sm font-semibold">{c.docente} <span className="font-normal text-muted">· {c.area}</span></Label>
            <ProgressBar.Output>{c.horas} de {c.max} h</ProgressBar.Output>
            <ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track>
          </ProgressBar>
        ))}
      </div>

      <Titulo>Vista previa · 4.° A</Titulo>
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">
        {['L', 'M', 'X', 'J', 'V'].map((d) => (
          <button key={d} type="button" role="radio" aria-checked={dia === d} onClick={() => setDia(d)} className={`h-10 rounded-2xl text-sm font-bold ${dia === d ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}>{d}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        {(HORARIO_MATEO[dia] ?? []).map((b, i) => (
          <div key={i} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${b.color === 'gris' ? 'border-2 border-dashed border-border' : TONO[b.color].suave}`}>
            <span className="w-11 text-xs font-bold tabular text-muted">{b.inicio}</span>
            <span className={`flex-1 text-sm font-semibold ${b.color === 'gris' ? 'text-muted' : TONO[b.color].texto}`}>{b.area}</span>
            <span className="text-xs text-muted">{b.docente.split(' ')[0]}</span>
          </div>
        ))}
      </div>
    </Pantalla>
  )
}

// ---------- Reportes ----------
const COLOR_NIVEL: Record<Nivel, string> = { inicial: '#e5671f', primaria: '#6c5ce7', secundaria: '#00a888' }

function GraficoAsistencia({ niveles }: { niveles: Nivel[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(320)
  const [activo, setActivo] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setAncho(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const alto = 200
  const m = { t: 16, r: 74, b: 28, l: 32 }
  const min = 86
  const max = 98
  const x = (i: number) => m.l + (i * (ancho - m.l - m.r)) / (ASISTENCIA_MES.length - 1)
  const y = (v: number) => m.t + ((max - v) * (alto - m.t - m.b)) / (max - min)
  const marcas = [88, 92, 96]
  // etiquetas al final de cada línea sin chocar
  const finales = niveles.map((n) => ({ n, v: ASISTENCIA_MES[ASISTENCIA_MES.length - 1][n] })).sort((a, b) => b.v - a.v)
  const posY: Record<string, number> = {}
  finales.forEach((f, i) => {
    let yy = y(f.v)
    if (i > 0) yy = Math.max(yy, posY[finales[i - 1].n] + 16)
    posY[f.n] = yy
  })
  const elegir = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const px = clientX - r.left
    let mejor = 0
    ASISTENCIA_MES.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(mejor) - px)) mejor = i })
    setActivo(mejor)
  }
  return (
    <div ref={ref} className="relative" onPointerMove={(e) => elegir(e.clientX)} onPointerDown={(e) => elegir(e.clientX)} onPointerLeave={() => setActivo(null)}>
      <svg width={ancho} height={alto} role="img" aria-label={`Asistencia por mes: ${niveles.map((n) => `${NIVEL_NOMBRE[n]} ${ASISTENCIA_MES.map((d) => `${d.mes} ${d[n]}%`).join(', ')}`).join('; ')}`}>
        {marcas.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={ancho - m.r} y1={y(v)} y2={y(v)} stroke="#eeecf6" strokeWidth="1" />
            <text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b6880">{v}</text>
          </g>
        ))}
        {ASISTENCIA_MES.map((d, i) => (
          <text key={d.mes} x={x(i)} y={alto - 8} textAnchor="middle" fontSize="12" fill="#6b6880">{d.mes}</text>
        ))}
        {activo !== null && <line x1={x(activo)} x2={x(activo)} y1={m.t} y2={alto - m.b} stroke="#c3baff" strokeWidth="1" />}
        {niveles.map((n) => (
          <g key={n}>
            <polyline fill="none" stroke={COLOR_NIVEL[n]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={ASISTENCIA_MES.map((d, i) => `${x(i)},${y(d[n])}`).join(' ')} />
            {ASISTENCIA_MES.map((d, i) => (
              <circle key={i} cx={x(i)} cy={y(d[n])} r={activo === i ? 5 : 4} fill={COLOR_NIVEL[n]} stroke="#fff" strokeWidth="2" />
            ))}
            <text x={ancho - m.r + 10} y={posY[n] + 4} fontSize="12" fontWeight="600" fill="#1e1b39">{NIVEL_NOMBRE[n]}</text>
          </g>
        ))}
      </svg>
      {activo !== null && (
        <div className="pointer-events-none absolute top-0 rounded-xl bg-white px-3 py-2 text-xs shadow-lg" style={{ left: Math.min(Math.max(x(activo) - 60, 0), ancho - 130) }}>
          <p className="font-bold">{ASISTENCIA_MES[activo].mes} 2027</p>
          {niveles.map((n) => (
            <p key={n} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: COLOR_NIVEL[n] }} />
              {NIVEL_NOMBRE[n]} <b className="ml-auto pl-2 tabular">{ASISTENCIA_MES[activo][n]}%</b>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function Reportes() {
  const { config, multiSede } = useApp()
  const [tabla, setTabla] = useState(false)
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  return (
    <Pantalla encabezado={<Encabezado titulo="Reportes" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">I bimestre 2027</p>
        <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">91%</p>
        <p className="mt-1.5 text-sm text-muted">de alumnos aprobó todas las áreas · 9% necesita reforzamiento en al menos una</p>
      </div>

      <div className="mt-3 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold">Asistencia por nivel</p>
            <p className="text-sm text-muted">Porcentaje mensual · toca un mes para ver el detalle</p>
          </div>
          <Button size="sm" variant="ghost" onPress={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted" aria-hidden="true">
          {niveles.map((n) => (
            <span key={n} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: COLOR_NIVEL[n] }} />{NIVEL_NOMBRE[n]}</span>
          ))}
        </div>
        {tabla ? (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-muted"><th className="py-1.5 font-semibold">Mes</th>{niveles.map((n) => <th key={n} className="py-1.5 text-right font-semibold">{NIVEL_NOMBRE[n]}</th>)}</tr>
            </thead>
            <tbody>
              {ASISTENCIA_MES.map((d) => (
                <tr key={d.mes} className="border-t border-separator"><td className="py-1.5 font-semibold">{d.mes}</td>{niveles.map((n) => <td key={n} className="py-1.5 text-right tabular">{d[n]}%</td>)}</tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="mt-2"><GraficoAsistencia niveles={niveles} /></div>
        )}
      </div>

      <Titulo>Promedio por área</Titulo>
      <div className="rounded-[24px] bg-white p-4 shadow-sm">
        <p className="mb-3 text-sm text-muted">Primaria y secundaria · escala 0 a 20</p>
        <div className="flex flex-col gap-2.5" role="list">
          {PROMEDIO_AREA.map((p) => (
            <div key={p.area} role="listitem" className="grid grid-cols-[minmax(0,7.5rem)_1fr_2.5rem] items-center gap-2" title={`${p.area}: ${p.valor}`}>
              <span className="truncate text-sm font-semibold">{p.area}</span>
              <span className="h-3 overflow-hidden rounded-full bg-lav-50">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${(p.valor / 20) * 100}%` }} />
              </span>
              <span className="text-right text-sm font-bold tabular">{p.valor.toFixed(1)}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">Inglés y Matemática concentran a los alumnos en proceso: conviene reforzarlas en el II bimestre.</p>
      </div>

      {multiSede && (
        <>
          <Titulo>Asistencia por sede</Titulo>
          <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm">
            {config.sedes.map((s) => {
              const v = KPI_SEDE[s.id]?.asistencia ?? 94
              return (
                <div key={s.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_2.5rem] items-center gap-2">
                  <span className="truncate text-sm font-semibold">{s.nombre}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-lav-50">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${v}%` }} />
                  </span>
                  <span className="text-right text-sm font-bold tabular">{v}%</span>
                </div>
              )
            })}
          </div>
        </>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <Button variant="secondary" className="bg-white shadow-sm" onPress={() => toast('Exportar a Excel', { description: 'En la versión final se descarga el archivo.' })}>Exportar a Excel</Button>
        <Button variant="secondary" className="bg-white shadow-sm" onPress={() => toast('Reporte para la UGEL', { description: 'Resumen de asistencia y matrícula del mes.' })}>
          <Info className="size-4" /> Para la UGEL
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted">Datos de ejemplo.</p>
    </Pantalla>
  )
}
