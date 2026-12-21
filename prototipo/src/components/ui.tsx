import { createContext, useContext, useState, type ReactNode } from 'react'
import { Avatar, Badge, Button, Chip, Drawer, Label, ListBox, ProgressCircle, Select, Separator, Switch, type SwitchProps } from '@heroui/react'
import {
  ArrowLeft, Bell, BookOpen, CalendarCheck, CalendarClock, ChevronRight, ClipboardCheck, GraduationCap, House,
  ClipboardSignature, FileText, IdCard, LayoutDashboard, LogOut, Megaphone, Menu, PenLine, Repeat2, Settings, ShieldAlert, Sparkles,
  UserPlus, Users, Wallet, Library, UtensilsCrossed, Bus, DoorOpen, Fingerprint, HeartPulse, ChartColumn, type LucideIcon,
} from 'lucide-react'
import { useApp, type Ruta } from '../store'
import { APODERADO, DIRECTORA, DOCENTE, type Rol } from '../data'

// ---------- Colores de apoyo ----------
export type Tono = 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral' | 'gris'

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

export const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// ---------- Menú lateral ----------
/** Abre las opciones de la demo (solo se usa en el celular). */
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

interface ItemNav { ruta: Ruta; texto: string; icono: LucideIcon; grupo?: string }

const g = (grupo: string, items: ItemNav[]) => items.map((x) => ({ ...x, grupo }))

export function itemsDeRol(rol: Rol, esPrivada: boolean): { nav: ItemNav[]; menu: ItemNav[] } {
  if (rol === 'alumno') {
    const nav: ItemNav[] = [
      { ruta: 'inicio', texto: 'Inicio', icono: House },
      { ruta: 'tareas', texto: 'Tareas', icono: BookOpen },
      { ruta: 'notas', texto: 'Notas', icono: GraduationCap },
      { ruta: 'horario', texto: 'Horario', icono: CalendarClock },
    ]
    return {
      nav,
      menu: [
        ...g('Día a día', [...nav, { ruta: 'comunicados', texto: 'Comunicados', icono: Megaphone }]),
        ...g('Servicios', [
          { ruta: 'carne', texto: 'Carné digital', icono: IdCard },
          { ruta: 'biblioteca', texto: 'Biblioteca', icono: Library },
          { ruta: 'comedor', texto: esPrivada ? 'Comedor y kiosko' : 'Alimentación', icono: UtensilsCrossed },
          { ruta: 'movilidad', texto: 'Movilidad', icono: Bus },
        ]),
      ],
    }
  }
  if (rol === 'docente') {
    const nav: ItemNav[] = [
      { ruta: 'inicio', texto: 'Inicio', icono: House },
      { ruta: 'asistencia', texto: 'Asistencia', icono: ClipboardCheck },
      { ruta: 'registro', texto: 'Notas', icono: PenLine },
      { ruta: 'tareas', texto: 'Tareas', icono: BookOpen },
    ]
    return {
      nav,
      menu: [
        ...g('Mis clases', [
          ...nav,
          { ruta: 'alumnos', texto: 'Mis alumnos', icono: Users },
          { ruta: 'horario', texto: 'Mi horario', icono: CalendarClock },
        ]),
        ...g('Colegio', [
          { ruta: 'convivencia', texto: 'Convivencia', icono: ShieldAlert },
          { ruta: 'comunicados', texto: 'Comunicados', icono: Megaphone },
          { ruta: 'ambientes', texto: 'Reservar ambientes', icono: DoorOpen },
          { ruta: 'personal', texto: 'Mi asistencia y permisos', icono: Fingerprint },
        ]),
      ],
    }
  }
  if (rol === 'direccion') {
    const nav: ItemNav[] = [
      { ruta: 'inicio', texto: 'Panel', icono: LayoutDashboard },
      { ruta: 'alumnos', texto: 'Alumnos', icono: Users },
      esPrivada ? { ruta: 'cobranza', texto: 'Cobranza', icono: Wallet } : { ruta: 'convivencia', texto: 'Convivencia', icono: ShieldAlert },
      { ruta: 'reportes', texto: 'Reportes', icono: ChartColumn },
    ]
    const menu: ItemNav[] = [
      ...g('Alumnos y familias', [
        { ruta: 'inicio', texto: 'Panel', icono: LayoutDashboard },
        { ruta: 'alumnos', texto: 'Alumnos', icono: Users },
        { ruta: 'admision', texto: 'Admisión 2028', icono: UserPlus },
        ...(esPrivada ? [{ ruta: 'cobranza' as Ruta, texto: 'Cobranza y reclamos', icono: Wallet }] : []),
        { ruta: 'convivencia', texto: 'Convivencia', icono: ShieldAlert },
        { ruta: 'topico', texto: 'Tópico', icono: HeartPulse },
        { ruta: 'comunicados', texto: 'Comunicados', icono: Megaphone },
      ]),
      ...g('Gestión', [
        { ruta: 'personal', texto: 'Personal', icono: Fingerprint },
        { ruta: 'horarios', texto: 'Horarios', icono: CalendarClock },
        { ruta: 'ambientes', texto: 'Ambientes e inventario', icono: DoorOpen },
        { ruta: 'reportes', texto: 'Reportes', icono: ChartColumn },
        { ruta: 'configuracion', texto: 'Configuración', icono: Settings },
      ]),
    ]
    return { nav, menu }
  }
  const nav: ItemNav[] = [
    { ruta: 'inicio', texto: 'Inicio', icono: House },
    { ruta: 'asistencia', texto: 'Asistencia', icono: CalendarCheck },
    { ruta: 'notas', texto: 'Notas', icono: GraduationCap },
    { ruta: 'tareas', texto: 'Tareas', icono: BookOpen },
  ]
  const menu: ItemNav[] = [
    ...g('Día a día', [
      ...nav,
      { ruta: 'comunicados', texto: 'Comunicados', icono: Megaphone },
      { ruta: 'horario', texto: 'Horario', icono: CalendarClock },
    ]),
    ...g('Servicios', [
      ...(esPrivada ? [{ ruta: 'pagos' as Ruta, texto: 'Pagos', icono: Wallet }] : []),
      { ruta: 'comedor', texto: esPrivada ? 'Comedor y kiosko' : 'Alimentación', icono: UtensilsCrossed },
      { ruta: 'movilidad', texto: 'Movilidad', icono: Bus },
      { ruta: 'ficha', texto: 'Ficha y recojo', icono: IdCard },
    ]),
    ...g('Gestiones', [
      { ruta: 'tramites', texto: 'Trámites', icono: FileText },
      { ruta: 'matricula', texto: 'Matrícula 2028', icono: ClipboardSignature },
    ]),
  ]
  return { nav, menu }
}

export function persona(rol: Rol, hijo?: { nombre: string; apellidos: string; grado: string; seccion: string }) {
  if (rol === 'alumno' && hijo) {
    return { nombre: hijo.nombre, apellidos: hijo.apellidos, iniciales: `${hijo.nombre[0]}${hijo.apellidos[0]}`, cargo: `Estudiante de ${hijo.grado} ${hijo.seccion}` }
  }
  if (rol === 'docente') return { ...DOCENTE, cargo: `Docente de ${DOCENTE.area}` }
  if (rol === 'direccion') return { ...DIRECTORA }
  return { ...APODERADO, cargo: 'Apoderada' }
}

export function SelectorSede({ compacto }: { compacto?: boolean }) {
  const { config, sedeActual, set, multiSede } = useApp()
  if (!multiSede) return null
  return (
    <Select
      aria-label="Sede"
      className={compacto ? 'w-44' : 'w-full'}
      value={sedeActual}
      onChange={(v) => set({ sedeActual: String(v) })}
      variant="secondary"
    >
      {!compacto && <Label>Sede</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          <ListBox.Item id="todas" textValue="Todas las sedes">
            Todas las sedes
            <ListBox.ItemIndicator />
          </ListBox.Item>
          {config.sedes.map((s) => (
            <ListBox.Item key={s.id} id={s.id} textValue={s.nombre}>
              {s.nombre}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

export function MenuLateral() {
  const { abierto, cerrar } = useMenu()
  const abrirDemo = useContext(DemoCtx)
  const { rol, ruta, ir, esPrivada, nombreColegio, multiSede, hijo } = useApp()
  const p = persona(rol, hijo)
  const { menu } = itemsDeRol(rol, esPrivada)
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
                <Drawer.Heading className="text-lg font-bold">{p.nombre} {p.apellidos.split(' ')[0]}</Drawer.Heading>
                <p className="text-sm text-muted">{p.cargo}</p>
              </div>
            </div>
            {multiSede && (rol === 'docente' || rol === 'direccion') && (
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
              <button type="button" onClick={() => navegar('perfil')} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold hover:bg-lav-50">
                <Repeat2 className="size-5" aria-hidden="true" /> Cambiar de perfil
              </button>
              <button type="button" onClick={() => { cerrar(); abrirDemo() }} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold text-lav-600 hover:bg-lav-50 lg:hidden">
                <Sparkles className="size-5" aria-hidden="true" /> Opciones de la demo
              </button>
              <button type="button" onClick={() => navegar('bienvenida')} className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold text-coral-700 hover:bg-coral-100">
                <LogOut className="size-5" aria-hidden="true" /> Cerrar sesión
              </button>
            </div>
          </Drawer.Body>
          <Drawer.Footer className="flex-col items-start gap-0 pb-6">
            <p className="text-sm font-semibold">{nombreColegio}</p>
            <p className="text-xs text-muted">Año escolar 2027</p>
          </Drawer.Footer>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

// ---------- Estructura de pantalla ----------
export function Encabezado({ titulo, atras, derecha }: { titulo?: ReactNode; atras?: Ruta; derecha?: ReactNode }) {
  const { abrir } = useMenu()
  const { ir, comunicados, rol, hijo } = useApp()
  const sinLeer = comunicados.filter((c) => !c.leido).length
  const p = persona(rol, hijo)
  return (
    <header className="flex items-center gap-3 px-5 pb-3 pt-5">
      {atras ? (
        <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => ir(atras)} className="bg-white shadow-sm">
          <ArrowLeft className="size-5" />
        </Button>
      ) : (
        <Button isIconOnly variant="ghost" aria-label="Abrir menú" onPress={abrir} className="bg-white shadow-sm">
          <Menu className="size-5" />
        </Button>
      )}
      <div className="min-w-0 flex-1 truncate text-lg font-bold">{titulo}</div>
      {derecha}
      <Badge.Anchor>
        <Button isIconOnly variant="ghost" aria-label={`Comunicados, ${sinLeer} sin leer`} onPress={() => ir('comunicados')} className="bg-white shadow-sm">
          <Bell className="size-5" />
        </Button>
        {sinLeer > 0 && <Badge color="danger" size="sm">{sinLeer}</Badge>}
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
  const { rol, ruta, ir, esPrivada } = useApp()
  const { abrir } = useMenu()
  const { nav } = itemsDeRol(rol, esPrivada)
  return (
    <nav aria-label="Navegación principal" className="absolute inset-x-0 bottom-0 z-10 rounded-t-[28px] bg-white px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_rgba(30,27,57,0.07)]">
      <ul className="flex items-stretch justify-around">
        {nav.map((n) => {
          const activo = n.ruta === ruta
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
  const { hijos, hijo, set, rol } = useApp()
  if (hijos.length < 2 || rol === 'alumno') return null
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label="Elegir hijo">
      {hijos.map((h) => {
        const activo = h.id === hijo.id
        const t = TONO[h.color]
        return (
          <button
            key={h.id}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => set({ hijoId: h.id })}
            className={`flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold transition-colors ${activo ? 'bg-ink text-white' : 'bg-white text-foreground shadow-sm'}`}
          >
            <span className={`flex size-8 items-center justify-center rounded-full ${t.suave} ${t.texto} text-xs font-bold`}>{h.nombre[0]}</span>
            {h.nombre}
            <span className={activo ? 'text-white/70' : 'text-muted'}>· {h.grado}</span>
          </button>
        )
      })}
    </div>
  )
}

export function EtiquetaEstado({ estado }: { estado: 'presente' | 'tardanza' | 'falta' | 'justificada' }) {
  const m = {
    presente: { c: 'success' as const, t: 'Presente' },
    tardanza: { c: 'warning' as const, t: 'Tardanza' },
    falta: { c: 'danger' as const, t: 'Falta' },
    justificada: { c: 'accent' as const, t: 'Justificada' },
  }[estado]
  return <Chip size="sm" variant="soft" color={m.c}>{m.t}</Chip>
}
