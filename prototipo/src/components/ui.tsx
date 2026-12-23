import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Avatar, Badge, Button, Chip, Description, Drawer, FieldError, Input, Label, ListBox, Modal, ProgressCircle, SearchField, Select, Separator, Switch, TextArea, TextField, type SwitchProps,
} from '@heroui/react'
import { ArrowLeft, Bell, Check, ChevronRight, FileUp, LogOut, Menu, Repeat2, Sparkles, type LucideIcon } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import { buscarAlumnos, dondeEstudia, gradoDe, iniciales, nombreCorto, perfilesDe } from '../dominio/reglas'
import { itemsDeRol } from './menus'
import { IlusVacio } from './Ilustraciones'
import type { Alumno, EstadoAsistencia, Tono } from '../dominio/tipos'

// ---------- Colores de apoyo ----------
export const TONO: Record<Tono, { suave: string; texto: string; solido: string; borde: string }> = {
  lav: { suave: 'bg-lav-100', texto: 'text-lav-600', solido: 'bg-lav-500', borde: 'border-lav-200' },
  peach: { suave: 'bg-peach-100', texto: 'text-peach-700', solido: 'bg-peach-400', borde: 'border-peach-100' },
  mint: { suave: 'bg-mint-100', texto: 'text-mint-700', solido: 'bg-mint-400', borde: 'border-mint-100' },
  sky: { suave: 'bg-sky-100', texto: 'text-sky-700', solido: 'bg-sky-400', borde: 'border-sky-100' },
  rose: { suave: 'bg-rose-100', texto: 'text-rose-700', solido: 'bg-rose-400', borde: 'border-rose-100' },
  coral: { suave: 'bg-coral-100', texto: 'text-coral-700', solido: 'bg-coral-400', borde: 'border-coral-100' },
  gris: { suave: 'bg-default', texto: 'text-muted', solido: 'bg-muted', borde: 'border-border' },
}

// ---------- Notas ----------
export function tonoNota(n: number): Tono {
  if (n >= 18) return 'mint'
  if (n >= 14) return 'lav'
  if (n >= 11) return 'peach'
  return 'coral'
}
export const LITERAL: Record<string, { tono: Tono; texto: string }> = {
  AD: { tono: 'mint', texto: 'Logro destacado' },
  A: { tono: 'lav', texto: 'Logro esperado' },
  B: { tono: 'peach', texto: 'En proceso' },
  C: { tono: 'coral', texto: 'En inicio' },
}

export function Nota({ valor, grande }: { valor: number | string | null; grande?: boolean }) {
  if (valor === null || valor === undefined) {
    return <span className={`tabular inline-flex items-center justify-center rounded-xl bg-default text-muted ${grande ? 'h-12 min-w-12 text-lg' : 'h-9 min-w-9 text-sm'} px-2 font-semibold`}>–</span>
  }
  const tono = typeof valor === 'number' ? tonoNota(valor) : LITERAL[valor]?.tono ?? 'gris'
  const t = TONO[tono]
  const txt = typeof valor === 'number' ? String(valor).padStart(2, '0') : valor
  return (
    <span className={`tabular inline-flex items-center justify-center rounded-xl ${t.suave} ${t.texto} ${grande ? 'h-12 min-w-12 text-lg' : 'h-9 min-w-9 text-sm'} px-2 font-bold`}>
      {txt}
    </span>
  )
}

/** ProgressCircle de HeroUI en tamaño grande, con el valor escrito al centro. */
export function Anillo({ valor, max = 100, texto, etiqueta, color = 'accent', tam = '4.5rem' }: {
  valor: number; max?: number; texto: ReactNode; etiqueta: string; color?: 'accent' | 'success' | 'warning'; tam?: string
}) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ ['--anillo' as string]: tam }}>
      <ProgressCircle aria-label={etiqueta} value={valor} maxValue={max} color={color} className="anillo">
        <ProgressCircle.Track>
          <ProgressCircle.TrackCircle strokeWidth={3} />
          <ProgressCircle.FillCircle strokeWidth={3} />
        </ProgressCircle.Track>
      </ProgressCircle>
      <span className="absolute text-[13px] font-extrabold tabular" aria-hidden="true">{texto}</span>
    </span>
  )
}

/** Switch de HeroUI con título y descripción a la izquierda y el control a la derecha. */
export function Interruptor({ titulo, descripcion, ...props }: { titulo: ReactNode; descripcion?: ReactNode } & Omit<SwitchProps, 'children'>) {
  return (
    <Switch {...props} className="w-full">
      <Switch.Content className="w-full justify-between gap-4">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-semibold leading-snug">{titulo}</span>
          {descripcion && <span className="text-sm font-normal text-muted">{descripcion}</span>}
        </span>
        <Switch.Control><Switch.Thumb /></Switch.Control>
      </Switch.Content>
    </Switch>
  )
}

/** Botón con forma de tarjeta: ícono arriba y texto debajo. */
export function AccionTarjeta({ icono: Icono, texto, color, onPress }: { icono: LucideIcon; texto: string; color: string; onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className="flex min-h-24 flex-col items-start gap-2 rounded-[22px] bg-white p-4 text-left shadow-sm">
      <Icono className={`size-5 ${color}`} aria-hidden="true" />
      <span className="text-sm font-semibold leading-snug">{texto}</span>
    </button>
  )
}

/** Campo con validación: el error aparece debajo y reemplaza a la ayuda. */
export function Campo({ id, label, valor, onChange, error, ayuda, tipo, placeholder, modo, area, min, max, opcional }: {
  id: string; label: string; valor: string; onChange: (v: string) => void; error?: string; ayuda?: string; tipo?: string; placeholder?: string
  modo?: 'numeric' | 'tel' | 'email' | 'text' | 'decimal'; area?: boolean; min?: string; max?: string; opcional?: boolean
}) {
  return (
    <TextField fullWidth id={id} name={id} value={valor} onChange={onChange} type={tipo} isInvalid={!!error} validationBehavior="aria" autoComplete="off">
      <Label>{label}{opcional && <span className="font-normal text-muted"> (opcional)</span>}</Label>
      {area ? <TextArea className="min-h-24 text-base" placeholder={placeholder} /> : <Input className="h-12 text-base" placeholder={placeholder} inputMode={modo} min={min} max={max} />}
      {error ? <FieldError>{error}</FieldError> : ayuda ? <Description>{ayuda}</Description> : null}
    </TextField>
  )
}

export function Elegir({ label, valor, onChange, opciones, compacto, className }: {
  label: string; valor: string; onChange: (v: string) => void; opciones: { id: string; t: string; d?: string }[]; compacto?: boolean; className?: string
}) {
  return (
    <Select aria-label={label} fullWidth={!compacto} className={className} value={valor || null} placeholder="Elige una opción" onChange={(v) => v !== null && onChange(String(v))} variant={compacto ? 'secondary' : 'primary'}>
      {!compacto && <Label>{label}</Label>}
      <Select.Trigger className={compacto ? 'bg-white' : 'min-h-12 items-center'}>
        <Select.Value className="whitespace-normal text-left" />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {opciones.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.t}>
              <span>{o.t}{o.d && <span className="block text-xs text-muted">{o.d}</span>}</span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

/** Fila de opciones en pastillas. */
export function Pastillas<T extends string>({ opciones, valor, onChange, etiqueta }: { opciones: { id: T; t: string }[]; valor: T; onChange: (v: T) => void; etiqueta: string }) {
  // La opción elegida siempre queda a la vista
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const x = caja.current?.querySelector<HTMLElement>('[aria-checked=true]')
    if (x && caja.current) caja.current.scrollLeft = x.offsetLeft - (caja.current.clientWidth - x.clientWidth) / 2
  }, [valor])
  return (
    <div ref={caja} className="no-scrollbar relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} onClick={() => onChange(o.id)} className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${valor === o.id ? 'bg-ink text-white' : 'bg-white shadow-sm'}`}>
          {o.t}
        </button>
      ))}
    </div>
  )
}
/** Botones de opción en cuadrícula (fechas, horas, montos). */
export function Botonera<T extends string>({ opciones, valor, onChange, etiqueta, cols = 3 }: { opciones: { id: T; t: string; off?: boolean }[]; valor: T; onChange: (v: T) => void; etiqueta: string; cols?: number }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{etiqueta}</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="radiogroup" aria-label={etiqueta}>
        {opciones.map((o) => (
          <button key={o.id} type="button" role="radio" disabled={o.off} aria-checked={valor === o.id} onClick={() => onChange(o.id)} className={`min-h-11 rounded-2xl px-1 py-1.5 text-sm font-semibold leading-tight disabled:opacity-40 ${valor === o.id ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}>
            {o.t}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Adjuntar un archivo. En la prueba solo se guarda el nombre. */
export function Archivo({ nombre, ayuda, valor, onChange }: { nombre: string; ayuda?: string; valor: string; onChange: (v: string) => void }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-[20px] p-3.5 ${valor ? 'bg-mint-100' : 'border-2 border-dashed border-lav-200 bg-white'}`}>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${valor ? 'bg-mint-400 text-white' : 'bg-lav-100 text-lav-600'}`}>
        {valor ? <Check className="size-5" aria-hidden="true" /> : <FileUp className="size-5" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug">{nombre}</span>
        <span className="block truncate text-sm text-muted">{valor || ayuda || 'Foto o PDF'}</span>
      </span>
      <input type="file" accept="image/*,.pdf,audio/*" aria-label={nombre} className="sr-only" onChange={(e) => onChange(e.target.files?.[0]?.name ?? '')} />
    </label>
  )
}

/** Hoja inferior de HeroUI con cabecera, contenido y pie. */
export function Hoja({ abierta, cerrar, titulo, detalle, pie, children }: { abierta: boolean; cerrar: () => void; titulo?: ReactNode; detalle?: ReactNode; pie?: ReactNode; children?: ReactNode }) {
  return (
    <Modal.Backdrop isOpen={abierta} onOpenChange={(v) => !v && cerrar()}>
      <Modal.Container placement="bottom">
        <Modal.Dialog className="rounded-t-[28px]" aria-label={typeof titulo === 'string' ? titulo : 'Detalle'}>
          <Modal.CloseTrigger />
          {titulo && (
            <Modal.Header className="pr-10">
              <Modal.Heading className="text-xl font-bold leading-snug">{titulo}</Modal.Heading>
              {detalle && <div className="text-sm text-muted">{detalle}</div>}
            </Modal.Header>
          )}
          <Modal.Body className="flex flex-col gap-4 text-ink">{children}</Modal.Body>
          {pie && <Modal.Footer className="flex gap-2">{pie}</Modal.Footer>}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export const Vacio = ({ children, dibujo }: { children: ReactNode; dibujo?: boolean }) =>
  dibujo ? (
    <div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center shadow-sm"><IlusVacio className="h-28" /><p className="mt-3 text-sm text-muted">{children}</p></div>
  ) : <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">{children}</p>

/** Fila de lista: ícono o iniciales, dos líneas y algo a la derecha. */
export function Fila({ icono, color = 'bg-lav-100 text-lav-600', titulo, detalle, derecha, onPress, etiqueta }: { icono?: ReactNode; color?: string; titulo: ReactNode; detalle?: ReactNode; derecha?: ReactNode; onPress?: () => void; etiqueta?: string }) {
  const c = (
    <>
      {icono && <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${color}`}>{icono}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{titulo}</span>
        {detalle && <span className="block text-sm text-muted">{detalle}</span>}
      </span>
      {derecha}
    </>
  )
  const clase = 'flex w-full items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm'
  return onPress ? <button type="button" onClick={onPress} aria-label={etiqueta} className={clase}>{c}</button> : <div className={clase}>{c}</div>
}
export const Datos2 = ({ filas }: { filas: [string, ReactNode][] }) => (
  <dl className="flex flex-col gap-1.5 rounded-2xl bg-lav-50 p-3.5 text-sm">
    {filas.filter(([, v]) => v !== '' && v !== undefined && v !== null).map(([k, v]) => (
      <div key={k} className="flex justify-between gap-4"><dt className="shrink-0 text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
    ))}
  </dl>
)

/** Busca entre los alumnos por nombre, apellido o DNI. */
export function BuscarAlumno({ alumnos, valor, onChange, etiqueta = 'Alumno' }: { alumnos: Alumno[]; valor: string; onChange: (id: string) => void; etiqueta?: string }) {
  const { d } = useApp()
  const [q, setQ] = useState('')
  const elegido = alumnos.find((a) => a.id === valor)
  if (elegido) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium">{etiqueta}</p>
        <div className="flex items-center gap-3 rounded-2xl bg-lav-100 p-3">
          <span className="min-w-0 flex-1"><b className="block text-sm">{elegido.nombres} {elegido.apellidos}</b><span className="text-sm text-muted">{dondeEstudia(d, elegido)}</span></span>
          <Button size="sm" variant="secondary" className="bg-white" onPress={() => { onChange(''); setQ('') }}>Cambiar</Button>
        </div>
      </div>
    )
  }
  const r = q.trim().length > 1 ? buscarAlumnos(alumnos, q).slice(0, 5) : []
  return (
    <div>
      <SearchField fullWidth value={q} onChange={setQ}>
        <Label>{etiqueta}</Label>
        <SearchField.Group className="h-12"><SearchField.SearchIcon /><SearchField.Input placeholder="Nombre, apellido o DNI" className="text-base" /><SearchField.ClearButton /></SearchField.Group>
      </SearchField>
      {q.trim().length > 1 && (
        <div className="mt-1.5 overflow-hidden rounded-2xl bg-lav-50">
          {r.map((a) => (
            <button key={a.id} type="button" onClick={() => onChange(a.id)} className="block w-full px-3.5 py-2.5 text-left text-sm hover:bg-lav-100"><b>{a.nombres} {a.apellidos}</b> <span className="text-muted">· {dondeEstudia(d, a)}</span></button>
          ))}
          {!r.length && <p className="px-3.5 py-2.5 text-sm text-muted">Sin resultados</p>}
        </div>
      )}
    </div>
  )
}

// ---------- Menú lateral ----------
/** Abre las opciones de la prueba (solo se usa en el celular). */
export const DemoCtx = createContext<() => void>(() => {})

const MenuCtx = createContext<{ abierto: boolean; abrir: () => void; cerrar: () => void }>({ abierto: false, abrir: () => {}, cerrar: () => {} })
export const useMenu = () => useContext(MenuCtx)

export function MenuProvider({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <MenuCtx.Provider value={{ abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false) }}>
      {children}
    </MenuCtx.Provider>
  )
}

export function SelectorSede({ compacto }: { compacto?: boolean }) {
  const { d, sede, ver, multiSede } = useApp()
  if (!multiSede) return null
  return <Elegir label="Sede" compacto={compacto} className={compacto ? 'w-44' : ''} valor={sede} onChange={(v) => ver({ sede: v })} opciones={[{ id: 'todas', t: 'Todas las sedes' }, ...d.config.sedes.map((s) => ({ id: s.id, t: s.nombre }))]} />
}

export function MenuLateral() {
  const { abierto, cerrar } = useMenu()
  const abrirDemo = useContext(DemoCtx)
  const { d, rol, dni, ruta, ir, salir, esPrivada, nombreColegio, multiSede, yo: p, hijos, alumno } = useApp()
  const menu = itemsDeRol(rol, esPrivada, d.anio, hijos.length > 0).menu.filter((x) => x.ruta !== 'puestos' || d.config.puestos.activo)
  const varios = perfilesDe(d, dni).length > 1
  const navegar = (r: Ruta) => {
    cerrar()
    ir(r)
  }
  return (
    <Drawer.Backdrop isOpen={abierto} onOpenChange={(v) => !v && cerrar()}>
      <Drawer.Content placement="left" className="max-w-[300px]">
        <Drawer.Dialog aria-label="Menú principal" className="h-full rounded-r-[28px]">
          <Drawer.Header className="pt-8">
            <div className="flex items-center gap-3">
              <Avatar size="lg" color="accent" variant="soft">
                <Avatar.Fallback>{p.iniciales}</Avatar.Fallback>
              </Avatar>
              <div>
                <Drawer.Heading className="text-lg font-bold">{nombreCorto(p)}</Drawer.Heading>
                <p className="text-sm text-muted">{rol === 'alumno' && alumno ? dondeEstudia(d, alumno) : p.cargo}</p>
              </div>
            </div>
            {multiSede && (rol === 'secretaria' || rol === 'direccion') && (
              <div className="mt-4">
                <SelectorSede />
              </div>
            )}
          </Drawer.Header>
          <Drawer.Body className="px-3">
            <nav className="flex flex-col gap-0.5">
              {menu.map((m, i) => {
                const activo = m.ruta === ruta
                const Icono = m.icono
                const titulo = m.grupo && m.grupo !== menu[i - 1]?.grupo ? m.grupo : null
                return (
                  <div key={m.ruta}>
                  {titulo && <p className={`px-3 pb-1 text-xs font-semibold text-muted ${i ? 'pt-4' : ''}`}>{titulo}</p>}
                  <button
                    type="button"
                    onClick={() => navegar(m.ruta)}
                    className={`flex h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold transition-colors ${activo ? 'bg-accent text-white' : 'text-foreground hover:bg-lav-50'}`}
                  >
                    <Icono className="size-5" aria-hidden="true" />
                    {m.texto}
                  </button>
                  </div>
                )
              })}
            </nav>
            <Separator className="my-4" />
            <div className="flex flex-col gap-1">
              {varios && <button type="button" onClick={() => navegar('perfil')} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold hover:bg-lav-50">
                <Repeat2 className="size-5" aria-hidden="true" /> Cambiar de perfil
              </button>}
              <button type="button" onClick={() => { cerrar(); abrirDemo() }} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold text-lav-600 hover:bg-lav-50 lg:hidden">
                <Sparkles className="size-5" aria-hidden="true" /> Opciones de la prueba
              </button>
              <button type="button" onClick={() => { cerrar(); salir() }} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold text-coral-700 hover:bg-coral-100">
                <LogOut className="size-5" aria-hidden="true" /> Cerrar sesión
              </button>
            </div>
          </Drawer.Body>
          <Drawer.Footer className="flex-col items-start gap-0 pb-6">
            <p className="text-sm font-semibold">{nombreColegio}</p>
            <p className="text-xs text-muted">Año escolar {d.anio}</p>
          </Drawer.Footer>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

// ---------- Estructura de pantalla ----------
export function Encabezado({ titulo, atras, derecha }: { titulo?: ReactNode; atras?: Ruta | (() => void); derecha?: ReactNode }) {
  const { abrir } = useMenu()
  const { ir, avisos, yo: p } = useApp()
  const sinLeer = avisos.filter((a) => !a.leido).length
  return (
    <header className="flex items-center gap-3 px-5 pb-3 pt-5">
      {atras ? (
        <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => (typeof atras === 'function' ? atras() : ir(atras))} className="bg-white shadow-sm">
          <ArrowLeft className="size-5" />
        </Button>
      ) : (
        <Button isIconOnly variant="ghost" aria-label="Abrir menú" onPress={abrir} className="bg-white shadow-sm">
          <Menu className="size-5" />
        </Button>
      )}
      {typeof titulo === 'string' ? <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{titulo}</h1> : <div className="min-w-0 flex-1 truncate text-lg font-bold">{titulo}</div>}
      {derecha}
      <Badge.Anchor>
        <Button isIconOnly variant="ghost" aria-label={`Avisos, ${sinLeer} sin leer`} onPress={() => ir('avisos')} className="bg-white shadow-sm">
          <Bell className="size-5" />
        </Button>
        {sinLeer > 0 && <Badge color="danger" size="sm">{sinLeer > 9 ? '9+' : sinLeer}</Badge>}
      </Badge.Anchor>
      <button type="button" aria-label="Abrir menú y perfil" onClick={abrir} className="rounded-full">
        <Avatar size="sm" color="accent" variant="soft">
          <Avatar.Fallback>{p.iniciales}</Avatar.Fallback>
        </Avatar>
      </button>
    </header>
  )
}

export function NavInferior() {
  const { d, rol, ruta, ir, esPrivada, hijos } = useApp()
  const { abrir } = useMenu()
  const { nav } = itemsDeRol(rol, esPrivada, d.anio, hijos.length > 0)
  return (
    <nav aria-label="Navegación principal" className="absolute inset-x-0 bottom-0 z-10 rounded-t-[28px] bg-white px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_rgba(30,27,57,0.07)]">
      <ul className="flex items-stretch justify-around">
        {nav.map((n) => {
          // Tópico y portería tienen su pantalla como inicio
          const activo = n.ruta === ruta || (n.ruta === 'inicio' && ((rol === 'topico' && ruta === 'topico') || (rol === 'porteria' && ruta === 'recojo') || (rol === 'comedor' && ruta === 'comedor') || (rol === 'movilidad' && ruta === 'movilidad')))
          const Icono = n.icono
          return (
            <li key={n.ruta} className="flex-1">
              <button
                type="button"
                onClick={() => ir(n.ruta)}
                aria-current={activo ? 'page' : undefined}
                className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold"
              >
                <span className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${activo ? 'bg-accent text-white' : 'text-muted'}`}>
                  <Icono className="size-5" aria-hidden="true" />
                </span>
                <span className={activo ? 'text-lav-600' : 'text-muted'}>{n.texto}</span>
              </button>
            </li>
          )
        })}
        <li className="flex-1">
          <button type="button" onClick={abrir} className="flex h-14 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted">
            <span className="flex h-8 w-12 items-center justify-center rounded-full">
              <Menu className="size-5" aria-hidden="true" />
            </span>
            Más
          </button>
        </li>
      </ul>
    </nav>
  )
}

/** Pantalla de la app con encabezado, contenido desplazable y navegación inferior. */
export function Pantalla({ children, encabezado, sinNav }: { children: ReactNode; encabezado?: ReactNode; sinNav?: boolean }) {
  return (
    <div className="relative flex h-full flex-col">
      {encabezado}
      <main id="pantalla" className={`no-scrollbar flex-1 overflow-y-auto px-5 ${sinNav ? 'pb-8' : 'pb-28'}`}>
        {children}
      </main>
      {!sinNav && <NavInferior />}
      <MenuLateral />
    </div>
  )
}

export function Titulo({ children, accion }: { children: ReactNode; accion?: { texto: string; ruta: Ruta } }) {
  const { ir } = useApp()
  return (
    <div className="mb-3 mt-6 flex items-center justify-between">
      <h2 className="text-[17px] font-bold">{children}</h2>
      {accion && (
        <button type="button" onClick={() => ir(accion.ruta)} className="flex items-center gap-0.5 text-sm font-semibold text-lav-600">
          {accion.texto} <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** Selector de hijo (apoderado con varios hijos). */
export function SelectorHijo() {
  const { d, hijos, alumno, ver, rol } = useApp()
  if (hijos.length < 2 || rol === 'alumno') return null
  const tonos: Tono[] = ['lav', 'peach', 'mint', 'sky']
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label="Elegir hijo">
      {hijos.map((h, i) => {
        const activo = h.id === alumno?.id
        const t = TONO[tonos[i % 4]]
        return (
          <button key={h.id} type="button" role="radio" aria-checked={activo} onClick={() => ver({ hijo: h.id })} className={`flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold transition-colors ${activo ? 'bg-ink text-white' : 'bg-white text-foreground shadow-sm'}`}>
            <span className={`flex size-8 items-center justify-center rounded-full ${t.suave} ${t.texto} text-xs font-bold`}>{h.nombres[0]}</span>
            {h.nombres.split(' ')[0]}
            <span className={activo ? 'text-white/70' : 'text-muted'}>· {gradoDe(d, h).nivel === 'inicial' ? gradoDe(d, h).nombre : `${gradoDe(d, h).corto} ${gradoDe(d, h).nivel === 'primaria' ? 'prim.' : 'sec.'}`}</span>
          </button>
        )
      })}
    </div>
  )
}
export const Cara = ({ a, alerta, tam = 'sm' }: { a: { nombres: string; apellidos: string }; alerta?: boolean; tam?: 'sm' | 'lg' }) => (
  <Avatar size={tam} variant="soft" color={alerta ? 'warning' : 'accent'}><Avatar.Fallback>{iniciales(a)}</Avatar.Fallback></Avatar>
)

export function EtiquetaEstado({ estado }: { estado: EstadoAsistencia }) {
  const m = {
    presente: { c: 'success' as const, t: 'Presente' },
    tardanza: { c: 'warning' as const, t: 'Tardanza' },
    falta: { c: 'danger' as const, t: 'Falta' },
    justificada: { c: 'accent' as const, t: 'Justificada' },
  }[estado]
  return <Chip size="sm" variant="soft" color={m.c}>{m.t}</Chip>
}
