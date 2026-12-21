import { useMemo, useState } from 'react'
import { Avatar, Button, Chip, Input, Label, ListBox, Modal, SearchField, Select, Tabs, TextField, toast } from '@heroui/react'
import { HeartPulse, Phone, Plus, QrCode, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { useApp } from '../store'
import { ESTUDIANTES, NIVEL_NOMBRE, SALUD, type Estudiante, type Nivel } from '../data'
import { Encabezado, Nota, Pantalla, SelectorHijo, SelectorSede, Titulo, soles } from '../components/ui'

// ---------- Código QR de ejemplo (dibujo, no se puede leer) ----------
function QrEjemplo({ semilla, className }: { semilla: string; className?: string }) {
  const n = 25
  const celdas = useMemo(() => {
    let h = 0
    for (const c of semilla) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const r: [number, number][] = []
    const enBuscador = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        h = (h * 1103515245 + 12345) >>> 0
        if (!enBuscador(x, y) && (h >>> 16) % 2 === 0) r.push([x, y])
      }
    return r
  }, [semilla])
  const buscador = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1.6" fill="#1E1B39" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="1" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx=".6" fill="#6C5CE7" />
    </g>
  )
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className={className} role="img" aria-label="Código QR de ejemplo">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} rx="2" fill="#fff" />
      {celdas.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" rx=".25" fill="#1E1B39" />)}
      {buscador(0, 0)}
      {buscador(n - 7, 0)}
      {buscador(0, n - 7)}
    </svg>
  )
}

const ATENCIONES: Record<string, { fecha: string; motivo: string; accion: string }[]> = {
  mateo: [{ fecha: '7 may', motivo: 'Golpe leve en la rodilla', accion: 'Se aplicó hielo. Volvió a clase.' }],
  valentina: [{ fecha: '11 may', motivo: 'Dificultad para respirar', accion: 'Usó su inhalador. Se llamó a la mamá.' }],
  sofia: [],
}

// ---------- Ficha del alumno (familia) ----------
export function FichaFamilia() {
  const { hijo, autorizados, set } = useApp()
  const [recoge, setRecoge] = useState(autorizados[0]?.id ?? '')
  const [qr, setQr] = useState(false)
  const [nuevo, setNuevo] = useState(false)
  const [form, setForm] = useState({ nombre: '', dni: '', parentesco: 'Tío o tía', celular: '' })
  const salud = SALUD[hijo.id]
  const quien = autorizados.find((a) => a.id === recoge)

  const agregar = () => {
    if (!form.nombre.trim() || form.dni.length !== 8) {
      toast.warning('Completa el nombre y un DNI de 8 dígitos')
      return
    }
    set({ autorizados: [...autorizados, { id: `a${Date.now()}`, nombre: form.nombre.trim(), dni: form.dni, parentesco: `${form.parentesco} · por validar`, celular: form.celular }] })
    toast.success('Persona agregada', { description: 'Secretaría validará su DNI antes del primer recojo.' })
    setNuevo(false)
    setForm({ nombre: '', dni: '', parentesco: 'Tío o tía', celular: '' })
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Ficha del alumno" />}>
      <SelectorHijo />

      <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <p className="text-sm font-semibold text-lav-600">Recojo seguro</p>
            <p className="mt-1 text-[22px] font-extrabold leading-tight">¿Quién recoge hoy a {hijo.nombre}?</p>
          </div>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </span>
        </div>
        <Select fullWidth value={recoge} onChange={(v) => setRecoge(String(v))} aria-label="Persona que recoge" className="mt-4">
          <Select.Trigger className="h-12 bg-white">
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {autorizados.map((a) => (
                <ListBox.Item key={a.id} id={a.id} textValue={a.nombre}>
                  {a.nombre} · {a.parentesco.split(' · ')[0]}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        <Button fullWidth size="lg" className="mt-3" onPress={() => setQr(true)}>
          <QrCode className="size-5" /> Generar QR de recojo
        </Button>
      </div>

      <Titulo>Personas autorizadas</Titulo>
      <div className="flex flex-col gap-2">
        {autorizados.map((a) => (
          <div key={a.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <Avatar size="sm" variant="soft" color={a.parentesco.includes('validar') ? 'warning' : 'accent'}>
              <Avatar.Fallback>{a.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')}</Avatar.Fallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{a.nombre}</span>
              <span className="block text-sm text-muted">{a.parentesco} · DNI ••••{a.dni.slice(-4)}</span>
            </span>
            {autorizados.length > 1 && a.id !== 'a1' && (
              <Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar a ${a.nombre}`} onPress={() => set({ autorizados: autorizados.filter((x) => x.id !== a.id) })}>
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        ))}
        <Button variant="secondary" fullWidth onPress={() => setNuevo(true)} className="bg-white shadow-sm">
          <Plus className="size-4" /> Agregar persona
        </Button>
      </div>

      <Titulo>Salud</Titulo>
      <div className="rounded-[24px] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { t: 'Sangre', v: salud.sangre },
            { t: 'Peso', v: salud.peso },
            { t: 'Talla', v: salud.talla },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl bg-lav-50 py-2.5">
              <p className="text-lg font-extrabold tabular">{x.v}</p>
              <p className="text-xs font-semibold text-muted">{x.t}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3 text-sm">
          <div>
            <p className="font-semibold">Alergias</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {salud.alergias.length ? salud.alergias.map((a) => <Chip key={a} size="sm" variant="soft" color="danger">{a}</Chip>) : <span className="text-muted">Ninguna registrada</span>}
            </div>
          </div>
          <div className="flex justify-between gap-3"><span className="text-muted">Seguro</span><span className="font-semibold">{salud.seguro}</span></div>
          <div className="flex justify-between gap-3"><span className="text-muted">Condiciones</span><span className="text-right font-semibold">{salud.condiciones}</span></div>
        </div>
        <Button variant="secondary" size="sm" className="mt-4" onPress={() => toast('Ficha médica', { description: 'Aquí la familia actualiza la ficha y adjunta certificados.' })}>
          Actualizar ficha médica
        </Button>
      </div>

      <Titulo>Atenciones en tópico</Titulo>
      {(ATENCIONES[hijo.id] ?? []).length === 0 ? (
        <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">Sin atenciones este año.</p>
      ) : (
        (ATENCIONES[hijo.id] ?? []).map((a) => (
          <div key={a.fecha} className="flex gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-coral-100 text-coral-700">
              <HeartPulse className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{a.motivo}</span>
              <span className="block text-sm text-muted">{a.fecha} · {a.accion}</span>
            </span>
          </div>
        ))
      )}

      {/* QR de recojo */}
      <Modal.Backdrop isOpen={qr} onOpenChange={setQr}>
        <Modal.Container placement="center" size="sm">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header className="items-center text-center">
              <Modal.Heading>QR de recojo</Modal.Heading>
              <p className="text-sm text-muted">{hijo.nombre} · {hijo.grado} {hijo.seccion}</p>
            </Modal.Header>
            <Modal.Body className="flex flex-col items-center">
              <div className="rounded-[24px] bg-lav-100 p-4">
                <QrEjemplo semilla={`${hijo.id}-${recoge}`} className="size-48" />
              </div>
              <p className="mt-3 font-bold">{quien?.nombre}</p>
              <p className="text-sm text-muted">Válido solo hoy, hasta las 2:30 p. m.</p>
              <p className="mt-3 rounded-2xl bg-lav-50 px-4 py-2 text-center text-sm">Muéstralo en portería junto con tu DNI. QR de ejemplo.</p>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth slot="close" variant="secondary">Listo</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Nueva persona autorizada */}
      <Modal.Backdrop isOpen={nuevo} onOpenChange={setNuevo}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Agregar persona autorizada</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <TextField fullWidth id="aut-nombre" value={form.nombre} onChange={(v) => setForm({ ...form, nombre: v })}>
                <Label>Nombres y apellidos</Label>
                <Input className="h-12 text-base" placeholder="Como figura en su DNI" />
              </TextField>
              <div className="grid grid-cols-2 gap-3">
                <TextField fullWidth id="aut-dni" value={form.dni} onChange={(v) => setForm({ ...form, dni: v.replace(/\D/g, '').slice(0, 8) })}>
                  <Label>DNI</Label>
                  <Input className="h-12 text-base" inputMode="numeric" placeholder="8 dígitos" />
                </TextField>
                <TextField fullWidth id="aut-cel" value={form.celular} onChange={(v) => setForm({ ...form, celular: v })}>
                  <Label>Celular</Label>
                  <Input className="h-12 text-base" inputMode="tel" placeholder="9 dígitos" />
                </TextField>
              </div>
              <Select fullWidth value={form.parentesco} onChange={(v) => setForm({ ...form, parentesco: String(v) })}>
                <Label>Parentesco</Label>
                <Select.Trigger className="h-12">
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {['Abuelo o abuela', 'Tío o tía', 'Hermano mayor de edad', 'Movilidad escolar', 'Otro'].map((p) => (
                      <ListBox.Item key={p} id={p} textValue={p}>{p}<ListBox.ItemIndicator /></ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" onPress={agregar}>Agregar</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Directorio de alumnos (dirección y docentes) ----------
export function Directorio() {
  const { config, sedeActual, multiSede, rol, esPrivada } = useApp()
  const [q, setQ] = useState('')
  const [nivel, setNivel] = useState<'todos' | Nivel>('todos')
  const [abierto, setAbierto] = useState<Estudiante | null>(null)
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const lista = ESTUDIANTES.filter(
    (e) =>
      config.niveles[e.nivel] &&
      (nivel === 'todos' || e.nivel === nivel) &&
      (!multiSede || sedeActual === 'todas' || e.sede === sedeActual) &&
      (!q || norm(`${e.nombre} ${e.apellidos} ${e.grado}`).includes(norm(q))),
  )
  const verDeuda = rol === 'direccion' && esPrivada

  return (
    <Pantalla encabezado={<Encabezado titulo="Alumnos" />}>
      <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar alumno">
        <SearchField.Group className="h-12 bg-white">
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Buscar por nombre o grado" className="text-base" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Filtrar por nivel">
        {(['todos', ...niveles] as const).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={nivel === n}
            onClick={() => setNivel(n)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${nivel === n ? 'bg-ink text-white' : 'bg-white shadow-sm'}`}
          >
            {n === 'todos' ? 'Todos' : NIVEL_NOMBRE[n]}
          </button>
        ))}
      </div>
      {multiSede && rol === 'direccion' && (
        <div className="mt-3">
          <SelectorSede compacto />
        </div>
      )}
      <p className="mb-2 mt-4 text-sm text-muted">{lista.length} alumnos de ejemplo</p>
      <div className="flex flex-col gap-2">
        {lista.map((e) => (
          <button key={e.id} type="button" onClick={() => setAbierto(e)} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
            <Avatar size="sm" variant="soft" color={e.alerta ? 'warning' : 'accent'}>
              <Avatar.Fallback>{e.nombre[0]}{e.apellidos[0]}</Avatar.Fallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{e.nombre} {e.apellidos}</span>
              <span className="block truncate text-sm text-muted">
                {e.grado} · {NIVEL_NOMBRE[e.nivel]}{multiSede ? ` · ${config.sedes.find((s) => s.id === e.sede)?.nombre.replace('Sede ', '') ?? ''}` : ''}
              </span>
            </span>
            {e.alerta ? <Chip size="sm" variant="soft" color="warning">Alerta</Chip> : <span className="text-sm font-bold tabular text-muted">{e.asistencia}%</span>}
          </button>
        ))}
        {lista.length === 0 && <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">No hay alumnos con ese filtro.</p>}
      </div>

      <Modal.Backdrop isOpen={!!abierto} onOpenChange={(v) => !v && setAbierto(null)}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            {abierto && (
              <>
                <Modal.Header className="pr-12">
                  <div className="flex items-center gap-3">
                    <Avatar size="lg" variant="soft" color="accent">
                      <Avatar.Fallback>{abierto.nombre[0]}{abierto.apellidos[0]}</Avatar.Fallback>
                    </Avatar>
                    <div>
                      <Modal.Heading className="text-xl">{abierto.nombre} {abierto.apellidos}</Modal.Heading>
                      <p className="text-sm text-muted">{abierto.grado} · {NIVEL_NOMBRE[abierto.nivel]}</p>
                    </div>
                  </div>
                </Modal.Header>
                <Modal.Body>
                  <Tabs>
                    <Tabs.ListContainer>
                      <Tabs.List aria-label="Ficha" className="w-full">
                        <Tabs.Tab id="resumen" className="flex-1">Resumen<Tabs.Indicator /></Tabs.Tab>
                        <Tabs.Tab id="familia" className="flex-1">Familia<Tabs.Indicator /></Tabs.Tab>
                        <Tabs.Tab id="salud" className="flex-1">Salud<Tabs.Indicator /></Tabs.Tab>
                      </Tabs.List>
                    </Tabs.ListContainer>
                    <Tabs.Panel id="resumen" className="pt-4">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-2xl bg-lav-50 p-3">
                          <p className="text-xl font-extrabold tabular">{abierto.asistencia}%</p>
                          <p className="text-xs font-semibold text-muted">Asistencia</p>
                        </div>
                        <div className="rounded-2xl bg-lav-50 p-3">
                          <Nota valor={abierto.promedio} />
                          <p className="mt-1 text-xs font-semibold text-muted">Promedio</p>
                        </div>
                        {verDeuda && (
                          <div className={`col-span-2 flex items-center justify-between gap-3 rounded-2xl p-3 ${abierto.deuda ? 'bg-peach-100' : 'bg-mint-100'}`}>
                            <p className="text-sm font-semibold">{abierto.deuda ? 'Pensiones vencidas' : 'Pensiones'}</p>
                            <p className="whitespace-nowrap font-extrabold tabular">{abierto.deuda ? soles(abierto.deuda) : 'Al día'}</p>
                          </div>
                        )}
                      </div>
                      {abierto.alerta && <p className="mt-3 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Alerta:</b> {abierto.alerta}</p>}
                    </Tabs.Panel>
                    <Tabs.Panel id="familia" className="pt-4">
                      <div className="flex items-center gap-3 rounded-2xl bg-lav-50 p-3">
                        <UserRound className="size-5 text-lav-600" aria-hidden="true" />
                        <span className="flex-1 text-sm">
                          <b className="block">Apoderado principal</b>
                          <span className="text-muted">Celular 987 654 321</span>
                        </span>
                        <Button size="sm" variant="secondary" onPress={() => toast('Llamar', { description: 'En el celular se abre la llamada al 987 654 321.' })}>
                          <Phone className="size-4" /> Llamar
                        </Button>
                      </div>
                      <p className="mt-2 text-xs text-muted">Datos de contacto de ejemplo.</p>
                    </Tabs.Panel>
                    <Tabs.Panel id="salud" className="pt-4 text-sm">
                      <p><b>Alergias:</b> {abierto.id in SALUD ? SALUD[abierto.id].alergias.join(', ') || 'ninguna' : 'ninguna registrada'}</p>
                      <p className="mt-1"><b>Seguro:</b> {abierto.id in SALUD ? SALUD[abierto.id].seguro : 'SIS'}</p>
                      <p className="mt-2 text-xs text-muted">Solo lo ven dirección, tutoría y tópico.</p>
                    </Tabs.Panel>
                  </Tabs>
                </Modal.Body>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}
