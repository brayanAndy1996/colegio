import { useRef, useState } from 'react'
import { UNSAFE_PortalProvider } from 'react-aria'
import { Checkbox, CheckboxGroup, Drawer, Label, Toast, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { Sparkles } from 'lucide-react'
import { useApp, type Ruta } from './store'
import { NIVEL_NOMBRE, SEDES_BASE, type Nivel, type Rol } from './data'
import { DemoCtx, MenuProvider } from './components/ui'
import { Bienvenida, Ingreso, Perfil } from './screens/Acceso'
import { AsistenciaFamilia, InicioFamilia, NotasFamilia } from './screens/Familia'
import { Comunicados, Horario, Pagos, Tareas } from './screens/Gestiones'
import { InicioDocente, RegistroNotas, TomarAsistencia } from './screens/Docente'
import { Configuracion, InicioDireccion } from './screens/Direccion'
import { Admision, Postular, Ratificacion } from './screens/Matricula'
import { Directorio, FichaFamilia } from './screens/Alumnos'
import { Cobranza, Convivencia, Tramites } from './screens/Servicios'
import { Carne, InicioAlumno } from './screens/Alumno'
import { Biblioteca, Comedor, Movilidad } from './screens/Vida'
import { Ambientes, Horarios, Personal, Reportes, Topico } from './screens/Operacion'

function Ruteo() {
  const { ruta, rol } = useApp()
  switch (ruta) {
    case 'bienvenida': return <Bienvenida />
    case 'ingreso': return <Ingreso />
    case 'perfil': return <Perfil />
    case 'asistencia':
      if (rol === 'docente') return <TomarAsistencia />
      if (rol === 'apoderado' || rol === 'alumno') return <AsistenciaFamilia />
      return <InicioDireccion />
    case 'notas': return rol === 'apoderado' || rol === 'alumno' ? <NotasFamilia /> : <RegistroNotas />
    case 'registro': return <RegistroNotas />
    case 'tareas': return <Tareas />
    case 'pagos': return <Pagos />
    case 'comunicados': return <Comunicados />
    case 'horario': return <Horario />
    case 'configuracion': return <Configuracion />
    case 'postular': return <Postular />
    case 'matricula': return <Ratificacion />
    case 'ficha': return <FichaFamilia />
    case 'tramites': return <Tramites />
    case 'convivencia': return <Convivencia />
    case 'alumnos': return <Directorio />
    case 'admision': return <Admision />
    case 'cobranza': return <Cobranza />
    case 'carne': return <Carne />
    case 'biblioteca': return <Biblioteca />
    case 'comedor': return <Comedor />
    case 'movilidad': return <Movilidad />
    case 'topico': return <Topico />
    case 'personal': return <Personal />
    case 'ambientes': return <Ambientes />
    case 'horarios': return <Horarios />
    case 'reportes': return <Reportes />
    default:
      if (rol === 'docente') return <InicioDocente />
      if (rol === 'direccion') return <InicioDireccion />
      if (rol === 'alumno') return <InicioAlumno />
      return <InicioFamilia />
  }
}

const PANTALLAS: Record<Rol, { r: Ruta; t: string }[]> = {
  apoderado: [
    { r: 'inicio', t: 'Inicio' }, { r: 'asistencia', t: 'Asistencia' }, { r: 'notas', t: 'Notas y libreta' },
    { r: 'tareas', t: 'Tareas' }, { r: 'pagos', t: 'Pagos' }, { r: 'comunicados', t: 'Comunicados' }, { r: 'horario', t: 'Horario' },
    { r: 'ficha', t: 'Ficha y recojo' }, { r: 'tramites', t: 'Trámites' }, { r: 'matricula', t: 'Matrícula 2028' },
    { r: 'comedor', t: 'Comedor' }, { r: 'movilidad', t: 'Movilidad' },
  ],
  alumno: [
    { r: 'inicio', t: 'Inicio' }, { r: 'tareas', t: 'Tareas' }, { r: 'notas', t: 'Notas' }, { r: 'horario', t: 'Horario' },
    { r: 'carne', t: 'Carné digital' }, { r: 'biblioteca', t: 'Biblioteca' }, { r: 'comedor', t: 'Comedor' }, { r: 'movilidad', t: 'Movilidad' },
  ],
  docente: [
    { r: 'inicio', t: 'Inicio' }, { r: 'asistencia', t: 'Tomar asistencia' }, { r: 'registro', t: 'Registro de notas' },
    { r: 'tareas', t: 'Tareas' }, { r: 'comunicados', t: 'Comunicados' }, { r: 'horario', t: 'Mi horario' },
    { r: 'alumnos', t: 'Mis alumnos' }, { r: 'convivencia', t: 'Convivencia' }, { r: 'ambientes', t: 'Reservar ambientes' },
    { r: 'personal', t: 'Mi asistencia' },
  ],
  direccion: [
    { r: 'inicio', t: 'Panel' }, { r: 'alumnos', t: 'Alumnos' }, { r: 'admision', t: 'Admisión 2028' }, { r: 'cobranza', t: 'Cobranza y reclamos' },
    { r: 'convivencia', t: 'Convivencia' }, { r: 'topico', t: 'Tópico' }, { r: 'comunicados', t: 'Comunicados' },
    { r: 'personal', t: 'Personal' }, { r: 'horarios', t: 'Horarios' }, { r: 'ambientes', t: 'Ambientes' }, { r: 'reportes', t: 'Reportes' },
    { r: 'configuracion', t: 'Configuración' },
  ],
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-bold">{titulo}</p>
      {children}
    </div>
  )
}

/** Controles de la demo: perfil, tipo de colegio, sedes, niveles y atajos a cada pantalla. */
function PanelDemo({ alNavegar }: { alNavegar?: () => void }) {
  const { rol, set, config, setConfig, ruta, ir } = useApp()
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  const pantallasDeRol = PANTALLAS[rol].filter((p) => (p.r !== 'pagos' && p.r !== 'cobranza') || config.gestion === 'privada')
  const navegar = (r: Ruta) => {
    ir(r)
    alNavegar?.()
  }
  const grupo = '[&_.toggle-button:not([data-selected=true])]:bg-white'
  const boton = (activo: boolean) =>
    `rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${activo ? 'bg-accent text-white' : 'bg-white hover:bg-lav-100'}`

  return (
    <div className="flex flex-col gap-5">
      <Grupo titulo="Ver como">
        <ToggleButtonGroup
          fullWidth
          disallowEmptySelection
          className={grupo}
          selectedKeys={[rol]}
          onSelectionChange={(k) => {
            const v = [...k][0] as Rol
            set({ rol: v, ruta: ['bienvenida', 'ingreso', 'perfil', 'postular'].includes(ruta) ? ruta : 'inicio' })
          }}
          aria-label="Perfil"
        >
          <ToggleButton id="apoderado" className="px-2">Familia</ToggleButton>
          <ToggleButton id="alumno" className="px-2"><ToggleButtonGroup.Separator />Alumno</ToggleButton>
          <ToggleButton id="docente" className="px-2"><ToggleButtonGroup.Separator />Docente</ToggleButton>
          <ToggleButton id="direccion" className="px-2"><ToggleButtonGroup.Separator />Dirección</ToggleButton>
        </ToggleButtonGroup>
      </Grupo>
      <Grupo titulo="Tipo de colegio">
        <ToggleButtonGroup
          fullWidth
          disallowEmptySelection
          className={grupo}
          selectedKeys={[config.gestion]}
          onSelectionChange={(k) => setConfig({ gestion: [...k][0] as 'privada' | 'publica' })}
          aria-label="Tipo de gestión"
        >
          <ToggleButton id="privada">Privado</ToggleButton>
          <ToggleButton id="publica"><ToggleButtonGroup.Separator />Público</ToggleButton>
        </ToggleButtonGroup>
      </Grupo>
      <Grupo titulo="Sedes">
        <ToggleButtonGroup
          fullWidth
          disallowEmptySelection
          className={grupo}
          selectedKeys={[config.sedes.length > 1 ? 'varias' : 'una']}
          onSelectionChange={(k) => {
            const v = [...k][0]
            setConfig({ sedes: v === 'una' ? [SEDES_BASE[0]] : SEDES_BASE })
            set({ sedeActual: 'todas' })
          }}
          aria-label="Número de sedes"
        >
          <ToggleButton id="una">Una sede</ToggleButton>
          <ToggleButton id="varias"><ToggleButtonGroup.Separator />Varias sedes</ToggleButton>
        </ToggleButtonGroup>
      </Grupo>
      <CheckboxGroup
        value={niveles}
        onChange={(v) => {
          if (!v.length) return
          setConfig({ niveles: { inicial: v.includes('inicial'), primaria: v.includes('primaria'), secundaria: v.includes('secundaria') } })
        }}
      >
        <Label className="text-sm font-bold">Niveles</Label>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {(['inicial', 'primaria', 'secundaria'] as Nivel[]).map((n) => (
            <Checkbox key={n} value={n}>
              <Checkbox.Content>
                <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                {NIVEL_NOMBRE[n]}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
      <Grupo titulo="Pantallas">
        <div className="grid grid-cols-2 gap-1.5">
          {[{ r: 'bienvenida' as Ruta, t: 'Bienvenida' }, { r: 'ingreso' as Ruta, t: 'Ingreso' }, { r: 'perfil' as Ruta, t: 'Elegir perfil' }, { r: 'postular' as Ruta, t: 'Postular (nuevo)' }, ...pantallasDeRol].map((p) => (
            <button key={p.r} type="button" onClick={() => navegar(p.r)} className={boton(ruta === p.r)}>
              {p.t}
            </button>
          ))}
        </div>
      </Grupo>
      <p className="text-xs leading-relaxed text-muted">Datos de ejemplo. En el prototipo hoy es lunes 17 de mayo de 2027.</p>
    </div>
  )
}

export default function App() {
  const marco = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState(false)
  const { ruta } = useApp()
  const previo = ruta === 'bienvenida' || ruta === 'ingreso' || ruta === 'perfil'

  const app = (
    <UNSAFE_PortalProvider getContainer={() => marco.current}>
      <DemoCtx.Provider value={() => setPanel(true)}>
        <MenuProvider>
          <Ruteo />
        </MenuProvider>
      </DemoCtx.Provider>
      <Toast.Provider placement="top" width="min(360px, calc(100% - 24px))" />
    </UNSAFE_PortalProvider>
  )

  return (
    <div className="h-full lg:flex lg:items-center lg:justify-center lg:gap-14 lg:bg-lav-50 lg:p-6">
      {/* Panel lateral solo en pantallas grandes */}
      <aside className="no-scrollbar hidden max-h-[calc(100dvh-48px)] w-[360px] shrink-0 overflow-y-auto lg:block">
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-tight">Colegio app</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Prototipo navegable para definir el estilo: HeroUI con tema lavanda. Pensado para celular.
        </p>
        <div className="mt-6 rounded-[28px] bg-lav-100 p-5">
          <PanelDemo />
        </div>
      </aside>

      {/* Teléfono (en el celular ocupa toda la pantalla) */}
      <div className="h-full lg:h-[min(844px,calc(100dvh-48px))] lg:w-[390px] lg:shrink-0 lg:rounded-[52px] lg:bg-ink lg:p-2.5 lg:shadow-[0_30px_80px_rgba(30,27,57,0.25)]">
        <div ref={marco} className="marco relative h-full overflow-hidden bg-background lg:rounded-[44px]">
          {app}
        </div>
      </div>

      {/* Botón de la demo en el celular: antes de ingresar; dentro de la app está en el menú */}
      {previo && (
        <button
          type="button"
          onClick={() => setPanel(true)}
          className="fixed right-4 top-4 z-20 flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-lg lg:hidden"
        >
          <Sparkles className="size-4" aria-hidden="true" /> Demo
        </button>
      )}
      <Drawer.Backdrop isOpen={panel} onOpenChange={setPanel} className="lg:hidden">
        <Drawer.Content placement="bottom">
          <Drawer.Dialog aria-label="Opciones de la demo" className="max-h-[85dvh] rounded-t-[28px] bg-lav-50">
            <Drawer.Handle />
            <Drawer.Header>
              <Drawer.Heading className="text-lg font-extrabold">Opciones de la demo</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body className="pb-8">
              <PanelDemo alNavegar={() => setPanel(false)} />
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </div>
  )
}
