import { useState, type ReactNode } from 'react'
import {
  Alert, Button, Checkbox, Chip, Description, Input, Label, ListBox, Modal, ProgressBar, Select, Tabs, TextField, toast,
} from '@heroui/react'
import {
  ArrowLeft, Check, CircleCheck, FileUp, Link2, UserPlus,
} from 'lucide-react'
import { useApp, type Ruta } from '../store'
import { HIJOS, NIVEL_NOMBRE, PENSION_NIVEL, VACANTES, type EtapaPostulante, type Nivel } from '../data'
import { IlusExito, IlusSede } from '../components/Ilustraciones'
import { AccionTarjeta, Anillo, Encabezado, Pantalla, Titulo, soles } from '../components/ui'

// ---------- Asistente de pasos (postulación y ratificación) ----------
interface Paso { titulo: string; contenido: ReactNode; listo?: boolean }

function Asistente({ titulo, subtitulo, pasos, volver, alTerminar, textoFinal }: {
  titulo: string; subtitulo?: string; pasos: Paso[]; volver: Ruta; alTerminar: () => void; textoFinal: string
}) {
  const { ir } = useApp()
  const [i, setI] = useState(0)
  const paso = pasos[i]
  const ultimo = i === pasos.length - 1
  return (
    <div className="flex h-full flex-col">
      <header className="px-5 pb-2 pt-5">
        <div className="flex items-center gap-3">
          <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => (i ? setI(i - 1) : ir(volver))} className="bg-white shadow-sm">
            <ArrowLeft className="size-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight">{titulo}</p>
            {subtitulo && <p className="truncate text-sm text-muted">{subtitulo}</p>}
          </div>
        </div>
        <ProgressBar aria-label="Avance" value={((i + 1) / pasos.length) * 100} size="sm" className="mt-4">
          <Label className="text-sm text-muted">Paso {i + 1} de {pasos.length}</Label>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <h1 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight">{paso.titulo}</h1>
      </header>
      <main id="pantalla" className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6 pt-2">{paso.contenido}</main>
      <footer className="bg-background px-5 pb-6 pt-2">
        <Button fullWidth size="lg" isDisabled={paso.listo === false} onPress={() => (ultimo ? alTerminar() : setI(i + 1))}>
          {ultimo ? textoFinal : 'Continuar'}
        </Button>
      </footer>
    </div>
  )
}

function Hecho({ titulo, texto, codigo, boton, ruta }: { titulo: string; texto: string; codigo: string; boton: string; ruta: Ruta }) {
  const { ir } = useApp()
  return (
    <div className="flex h-full flex-col items-center px-7 pb-8 pt-16 text-center">
      <IlusExito className="h-40" />
      <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight">{titulo}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{texto}</p>
      <p className="mt-5 rounded-2xl bg-lav-100 px-5 py-3 text-sm">
        Código <b className="tabular">{codigo}</b>
      </p>
      <Button fullWidth size="lg" className="mt-auto" onPress={() => ir(ruta)}>{boton}</Button>
    </div>
  )
}

function Campo({ id, label, ...rest }: { id: string; label: string; defaultValue?: string; placeholder?: string; type?: string; inputMode?: 'numeric' | 'tel' | 'email' | 'text'; description?: string }) {
  return (
    <TextField fullWidth id={id} name={id} defaultValue={rest.defaultValue} type={rest.type}>
      <Label>{label}</Label>
      <Input className="h-12 text-base" placeholder={rest.placeholder} inputMode={rest.inputMode} />
      {rest.description && <Description>{rest.description}</Description>}
    </TextField>
  )
}

function Documento({ nombre, ayuda }: { nombre: string; ayuda: string }) {
  const [archivo, setArchivo] = useState('')
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-[20px] p-3.5 ${archivo ? 'bg-mint-100' : 'bg-white shadow-sm'}`}>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${archivo ? 'bg-mint-400 text-white' : 'bg-lav-100 text-lav-600'}`}>
        {archivo ? <Check className="size-5" aria-hidden="true" /> : <FileUp className="size-5" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{nombre}</span>
        <span className="block truncate text-sm text-muted">{archivo || ayuda}</span>
      </span>
      <input type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => setArchivo(e.target.files?.[0]?.name ?? '')} />
    </label>
  )
}

function Aceptar({ children, valor, onChange }: { children: ReactNode; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <Checkbox isSelected={valor} onChange={onChange} className="rounded-[20px] bg-white p-3.5 shadow-sm">
      <Checkbox.Content className="items-start">
        <Checkbox.Control className="mt-0.5"><Checkbox.Indicator /></Checkbox.Control>
        <span className="text-sm leading-snug">{children}</span>
      </Checkbox.Content>
    </Checkbox>
  )
}

const GRADOS: Record<Nivel, string[]> = {
  inicial: ['3 años', '4 años', '5 años'],
  primaria: ['1.° grado', '2.° grado', '3.° grado', '4.° grado', '5.° grado', '6.° grado'],
  secundaria: ['1.° año', '2.° año', '3.° año', '4.° año', '5.° año'],
}

/** Postulación de un alumno nuevo (pública, sin ingresar). */
export function Postular() {
  const { config, esPrivada, multiSede, nombreColegio } = useApp()
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  const [grado, setGrado] = useState(`${niveles[0]}|${GRADOS[niveles[0]][0]}`)
  const [sede, setSede] = useState(config.sedes[0]?.id)
  const [reglamento, setReglamento] = useState(false)
  const [datos, setDatos] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [nivel, gradoTxt] = grado.split('|') as [Nivel, string]

  if (enviado) {
    return <Hecho titulo="¡Postulación recibida!" texto={`Te escribiremos al celular registrado para coordinar la evaluación de ingreso en ${nombreColegio}.`} codigo="ADM-2028-0157" boton="Volver al inicio" ruta="bienvenida" />
  }

  const pasos: Paso[] = [
    {
      titulo: 'Datos del alumno',
      contenido: (
        <div className="flex flex-col gap-4">
          <Campo id="pos-nombres" label="Nombres" placeholder="Ej.: Renata Lucía" />
          <Campo id="pos-apellidos" label="Apellidos" placeholder="Ej.: Flores Ccama" />
          <div className="grid grid-cols-2 gap-3">
            <Campo id="pos-dni" label="DNI" placeholder="8 dígitos" inputMode="numeric" />
            <Campo id="pos-nac" label="Nacimiento" type="date" defaultValue="2024-06-12" />
          </div>
          <Select fullWidth value={grado} onChange={(v) => setGrado(String(v))}>
            <Label>Grado al que postula (2028)</Label>
            <Select.Trigger className="h-12">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {niveles.flatMap((n) =>
                  GRADOS[n].map((g) => (
                    <ListBox.Item key={`${n}|${g}`} id={`${n}|${g}`} textValue={`${g} de ${NIVEL_NOMBRE[n].toLowerCase()}`}>
                      {g} · {NIVEL_NOMBRE[n]}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  )),
                )}
              </ListBox>
            </Select.Popover>
          </Select>
          {multiSede && (
            <div>
              <p className="mb-2 text-sm font-medium">Sede</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Sede">
                {config.sedes.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={sede === s.id}
                    onClick={() => setSede(s.id)}
                    className={`flex flex-col items-center rounded-[20px] bg-white p-2 pb-3 text-center shadow-sm outline-2 ${sede === s.id ? 'outline outline-accent' : 'outline-transparent'}`}
                  >
                    <IlusSede color={s.color} className="h-12 w-14" />
                    <span className="text-sm font-semibold leading-tight">{s.nombre.replace('Sede ', '')}</span>
                    <span className="text-xs text-muted">{s.distrito}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      titulo: 'Datos del apoderado',
      contenido: (
        <div className="flex flex-col gap-4">
          <Campo id="pos-apo" label="Nombres y apellidos" placeholder="Quien será responsable" />
          <div className="grid grid-cols-2 gap-3">
            <Campo id="pos-apo-dni" label="DNI" placeholder="8 dígitos" inputMode="numeric" />
            <Campo id="pos-apo-cel" label="Celular" placeholder="9 dígitos" inputMode="tel" />
          </div>
          <Campo id="pos-apo-mail" label="Correo" placeholder="nombre@correo.com" inputMode="email" description="Aquí llegan el código de postulante y los avisos." />
          <Campo id="pos-procedencia" label="Colegio de procedencia (opcional)" placeholder="Si viene de otro colegio" />
        </div>
      ),
    },
    {
      titulo: 'Documentos',
      contenido: (
        <div className="flex flex-col gap-2.5">
          <p className="mb-1 text-[15px] text-muted">Toma una foto o sube un PDF. Puedes completar los que falten después.</p>
          <Documento nombre="DNI del alumno" ayuda="Ambas caras" />
          <Documento nombre="DNI del apoderado" ayuda="Ambas caras" />
          {nivel !== 'inicial' && <Documento nombre="Libreta o informe de progreso" ayuda="Del último año cursado" />}
          {nivel !== 'inicial' && <Documento nombre="Código del estudiante (SIAGIE)" ayuda="Si viene de otro colegio" />}
          <Documento nombre="Foto tamaño carné" ayuda="Fondo blanco" />
        </div>
      ),
    },
    {
      titulo: 'Revisa y confirma',
      listo: reglamento && datos,
      contenido: (
        <div className="flex flex-col gap-3">
          <div className="rounded-[24px] bg-white p-4 shadow-sm">
            <p className="text-sm text-muted">Postula a</p>
            <p className="text-lg font-bold">{gradoTxt} de {NIVEL_NOMBRE[nivel].toLowerCase()}</p>
            {multiSede && <p className="text-sm text-muted">{config.sedes.find((s) => s.id === sede)?.nombre}</p>}
          </div>
          {esPrivada ? (
            <div className="rounded-[24px] bg-lav-100 p-4">
              <p className="font-bold">Costos 2028</p>
              <div className="mt-2 flex flex-col gap-1.5 text-sm">
                <div className="flex justify-between"><span>Cuota de ingreso (una sola vez)</span><b className="tabular">{soles(1500)}</b></div>
                <div className="flex justify-between"><span>Matrícula</span><b className="tabular">{soles(PENSION_NIVEL[nivel] + 20)}</b></div>
                <div className="flex justify-between"><span>Pensión mensual (10 meses)</span><b className="tabular">{soles(PENSION_NIVEL[nivel] + 20)}</b></div>
              </div>
              <p className="mt-2 text-xs text-muted">Montos de ejemplo. El colegio debe informar los costos antes de la matrícula.</p>
            </div>
          ) : (
            <Alert status="success">
              <Alert.Indicator><CircleCheck className="size-5" /></Alert.Indicator>
              <Alert.Content>
                <Alert.Title>Matrícula gratuita</Alert.Title>
                <Alert.Description>Las vacantes se asignan según el cronograma de matrícula.</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
          <Aceptar valor={reglamento} onChange={setReglamento}>Leí el reglamento interno{esPrivada ? ' y la información de costos' : ''}.</Aceptar>
          <Aceptar valor={datos} onChange={setDatos}>Autorizo el uso de los datos del alumno para la admisión (Ley 29733).</Aceptar>
        </div>
      ),
    },
  ]
  return <Asistente titulo="Admisión 2028" subtitulo={nombreColegio} pasos={pasos} volver="bienvenida" textoFinal="Enviar postulación" alTerminar={() => setEnviado(true)} />
}

const SIGUIENTE: Record<string, string> = {
  '4.° grado': '5.° grado', '5 años': '1.° grado de primaria', '2.° año': '3.° año de secundaria',
}

/** Ratificación (reserva de vacante) para el año siguiente, desde la cuenta de la familia. */
export function Ratificacion() {
  const { hijos, esPrivada } = useApp()
  const [elegidos, setElegidos] = useState<string[]>(hijos.map((h) => h.id))
  const [reglamento, setReglamento] = useState(false)
  const [listo, setListo] = useState(false)
  const lista = HIJOS.filter((h) => elegidos.includes(h.id) && hijos.some((x) => x.id === h.id))

  if (listo) {
    return <Hecho titulo="Vacantes reservadas" texto={`${lista.map((h) => h.nombre).join(', ')} ${lista.length > 1 ? 'tienen' : 'tiene'} su vacante para 2028. Te avisaremos cuando abra el pago de matrícula en enero.`} codigo="RAT-2028-0831" boton="Volver al inicio" ruta="inicio" />
  }

  const pasos: Paso[] = [
    {
      titulo: '¿Quiénes continúan en 2028?',
      listo: elegidos.length > 0,
      contenido: (
        <div className="flex flex-col gap-2.5">
          {hijos.map((h) => {
            const on = elegidos.includes(h.id)
            return (
              <Checkbox
                key={h.id}
                isSelected={on}
                onChange={(v) => setElegidos(v ? [...elegidos, h.id] : elegidos.filter((x) => x !== h.id))}
                className={`rounded-[22px] p-4 shadow-sm ${on ? 'bg-lav-100' : 'bg-white'}`}
              >
                <Checkbox.Content className="w-full">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{h.nombre} {h.apellidos.split(' ')[0]}</span>
                    <span className="block text-sm text-muted">{h.grado} → {SIGUIENTE[h.grado] ?? 'siguiente grado'}</span>
                  </span>
                  <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                </Checkbox.Content>
              </Checkbox>
            )
          })}
          <p className="mt-2 text-sm text-muted">Si alguno no continúa, el colegio libera su vacante y puede pedirte una breve encuesta.</p>
        </div>
      ),
    },
    {
      titulo: 'Confirma tus datos',
      contenido: (
        <div className="flex flex-col gap-4">
          <Campo id="rat-dir" label="Dirección" defaultValue="Av. Las Begonias 412, San Borja" />
          <div className="grid grid-cols-2 gap-3">
            <Campo id="rat-cel" label="Celular" defaultValue="987 654 321" inputMode="tel" />
            <Campo id="rat-cel2" label="Otro contacto" defaultValue="976 543 210" inputMode="tel" />
          </div>
          <Campo id="rat-mail" label="Correo" defaultValue="rosa.quispe@correo.pe" inputMode="email" />
          <p className="text-sm text-muted">Los datos de salud y las personas autorizadas para el recojo se revisan en Ficha del alumno.</p>
        </div>
      ),
    },
    {
      titulo: 'Revisa y confirma',
      listo: reglamento,
      contenido: (
        <div className="flex flex-col gap-3">
          {esPrivada && (
            <div className="rounded-[24px] bg-lav-100 p-4">
              <p className="font-bold">Costos 2028</p>
              <div className="mt-2 flex flex-col gap-1.5 text-sm">
                {lista.map((h) => (
                  <div key={h.id} className="flex justify-between gap-2">
                    <span>{h.nombre} · pensión mensual</span>
                    <b className="tabular">{soles(PENSION_NIVEL[h.nivel === 'inicial' ? 'primaria' : h.nivel] + 20)}</b>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Montos de ejemplo. La matrícula no supera una pensión.</p>
            </div>
          )}
          <Aceptar valor={reglamento} onChange={setReglamento}>Leí el reglamento interno 2028{esPrivada ? ' y la información de costos' : ''}.</Aceptar>
        </div>
      ),
    },
  ]
  return <Asistente titulo="Matrícula 2028" pasos={pasos} volver="inicio" textoFinal="Reservar vacantes" alTerminar={() => setListo(true)} />
}

// ---------- Admisión (dirección) ----------
const ETAPAS: { id: EtapaPostulante; t: string; siguiente?: string }[] = [
  { id: 'inscrito', t: 'Inscritos', siguiente: 'Pasar a evaluación' },
  { id: 'evaluacion', t: 'Evaluación', siguiente: 'Admitir' },
  { id: 'admitido', t: 'Admitidos', siguiente: 'Registrar matrícula' },
  { id: 'matriculado', t: 'Matriculados' },
]

export function Admision() {
  const { postulantes, set, config, sedeActual, multiSede, ir } = useApp()
  const [etapa, setEtapa] = useState<EtapaPostulante>('inscrito')
  const [abierto, setAbierto] = useState<string | null>(null)
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  const visibles = postulantes.filter((p) => config.niveles[p.nivel] && (!multiSede || sedeActual === 'todas' || p.sede === sedeActual))
  const vacantes = VACANTES.filter((v) => config.niveles[v.nivel])
  const total = vacantes.reduce((a, v) => a + v.total, 0)
  const ocupadas = vacantes.reduce((a, v) => a + v.ocupadas, 0)
  const p = postulantes.find((x) => x.id === abierto)
  const idx = p ? ETAPAS.findIndex((e) => e.id === p.etapa) : -1

  const avanzar = () => {
    if (!p || idx < 0 || idx >= ETAPAS.length - 1) return
    const nueva = ETAPAS[idx + 1].id
    set({ postulantes: postulantes.map((x) => (x.id === p.id ? { ...x, etapa: nueva } : x)) })
    toast.success(`${p.nombre.split(' ')[0]}: ${ETAPAS[idx + 1].t.toLowerCase()}`, { description: 'Se avisó a la familia por la app y por correo.' })
    setAbierto(null)
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText('https://colegio.pe/admision-2028')
      toast.success('Enlace copiado', { description: 'Compártelo en redes o por WhatsApp.' })
    } catch {
      toast('Enlace de postulación', { description: 'colegio.pe/admision-2028' })
    }
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Admisión 2028" />}>
      <div className="flex items-center gap-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex-1">
          <p className="text-sm font-semibold text-lav-600">Vacantes ocupadas</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{ocupadas} de {total}</p>
          <p className="mt-1.5 text-sm text-muted">{visibles.length} postulantes en proceso · {niveles.map((n) => NIVEL_NOMBRE[n]).join(', ')}</p>
        </div>
        <Anillo valor={ocupadas} max={total} texto={`${Math.round((ocupadas / total) * 100)}%`} etiqueta="Vacantes ocupadas" tam="4.5rem" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <AccionTarjeta icono={Link2} color="text-lav-600" texto="Copiar enlace de postulación" onPress={copiar} />
        <AccionTarjeta icono={UserPlus} color="text-mint-700" texto="Ver formulario de las familias" onPress={() => ir('postular')} />
      </div>

      <Titulo>Vacantes por grado</Titulo>
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-4 shadow-sm">
        {vacantes.map((v) => (
          <ProgressBar key={v.grado} aria-label={`Vacantes de ${v.grado}`} value={v.ocupadas} maxValue={v.total} size="sm" color={v.ocupadas / v.total > 0.8 ? 'warning' : 'accent'}>
            <Label className="text-sm font-semibold">{v.grado}</Label>
            <ProgressBar.Output>{v.ocupadas} de {v.total}</ProgressBar.Output>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        ))}
      </div>

      <Titulo>Postulantes</Titulo>
      <Tabs selectedKey={etapa} onSelectionChange={(k) => setEtapa(k as EtapaPostulante)}>
        <Tabs.ListContainer className="no-scrollbar -mx-5 overflow-x-auto px-5">
          <Tabs.List aria-label="Etapa de admisión">
            {ETAPAS.map((e) => (
              <Tabs.Tab key={e.id} id={e.id} className="whitespace-nowrap">
                {e.t} ({visibles.filter((x) => x.etapa === e.id).length})
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <div className="mt-3 flex flex-col gap-2">
        {visibles.filter((x) => x.etapa === etapa).length === 0 && <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">Nadie en esta etapa.</p>}
        {visibles.filter((x) => x.etapa === etapa).map((x) => (
          <button key={x.id} type="button" onClick={() => setAbierto(x.id)} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sm font-extrabold text-sky-700">{x.nombre[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{x.nombre}</span>
              <span className="block text-sm text-muted">{x.grado} · desde el {x.fecha}</span>
            </span>
            {x.hermano && <Chip size="sm" variant="soft" color="success">Hermano</Chip>}
          </button>
        ))}
      </div>

      <Modal.Backdrop isOpen={!!p} onOpenChange={(v) => !v && setAbierto(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {p && (
              <>
                <Modal.Header>
                  <Modal.Heading className="text-xl">{p.nombre}</Modal.Heading>
                  <p className="text-sm text-muted">{p.grado} · {config.sedes.find((s) => s.id === p.sede)?.nombre ?? 'Sede Central'}</p>
                </Modal.Header>
                <Modal.Body>
                  <ol className="flex flex-col gap-2">
                    {ETAPAS.map((e, k) => (
                      <li key={e.id} className="flex items-center gap-3">
                        <span className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${k <= idx ? 'bg-accent text-white' : 'bg-lav-50 text-muted'}`}>
                          {k < idx ? <Check className="size-4" aria-hidden="true" /> : k + 1}
                        </span>
                        <span className={k === idx ? 'font-bold' : k < idx ? 'text-muted' : ''}>{e.t.replace(/s$/, '')}</span>
                      </li>
                    ))}
                  </ol>
                  {p.hermano && <p className="mt-3 rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">Tiene un hermano en el colegio: prioridad según el reglamento de admisión.</p>}
                </Modal.Body>
                <Modal.Footer>
                  {ETAPAS[idx]?.siguiente ? (
                    <Button fullWidth size="lg" onPress={avanzar}>{ETAPAS[idx].siguiente}</Button>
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
