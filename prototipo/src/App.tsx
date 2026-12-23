import { useEffect, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_PortalProvider } from 'react-aria'
import { Button, Checkbox, CheckboxGroup, Drawer, Spinner, Toast, ToggleButton, ToggleButtonGroup, toast } from '@heroui/react'
import { CalendarArrowUp, RotateCcw, Sparkles } from 'lucide-react'
import { useApp } from './store'
import { irADia, pasarDia } from './dominio/acciones'
import { pasosHasta2028 } from './dominio/apertura'
import { fechaCorta, fechaLarga, mayus, partes, sumarHabiles } from './dominio/base'
import { NIVELES, NIVEL_NOMBRE, SEDES_BASE } from './dominio/catalogo'
import { hitos, nivelesAbiertos, sedesAbiertas } from './dominio/reglas'
import { DemoCtx, MenuProvider } from './components/ui'
import { Bienvenida, CUENTAS, Ingreso, Perfil } from './screens/Acceso'
import { AsistenciaFamilia, InicioFamilia, NotasFamilia } from './screens/Familia'
import { Avisos } from './screens/Gestiones'
import { Comunicados } from './screens/Comunicados'
import { Tareas } from './screens/Tareas'
import { Visitas } from './screens/Visitas'
import { Pagos } from './screens/Pagos'
import { Cobranza } from './screens/Cobranza'
import { Horario, Horarios } from './screens/Horarios'
import { InicioDocente, RegistroNotas, TomarAsistencia } from './screens/Docente'
import { Cierre } from './screens/Cierre'
import { Configuracion, InicioDireccion } from './screens/Direccion'
import { Postular, Ratificacion, Seguimiento } from './screens/Matricula'
import { Apertura } from './screens/Apertura'
import { Plan } from './screens/Plan'
import { Admision, InicioSecretaria } from './screens/Secretaria'
import { Directorio } from './screens/Alumnos'
import { FichaFamilia } from './screens/Ficha'
import { Recojo } from './screens/Recojo'
import { Topico } from './screens/Topico'
import { Tramites, Verificar } from './screens/Tramites'
import { Convivencia } from './screens/Convivencia'
import { AsistenciaColegio } from './screens/Asistencia'
import { Carne, InicioAlumno } from './screens/Alumno'
import { Comedor } from './screens/Comedor'
import { Movilidad } from './screens/Movilidad'
import { Logo } from './components/Logo'
import { Tutoria } from './screens/Tutoria'
import { Inclusion } from './screens/Inclusion'
import { Psicologia } from './screens/Psicologia'
import { Puestos } from './screens/Puestos'
import { Biblioteca } from './screens/Biblioteca'
import { Inventario } from './screens/Inventario'
import { Ambientes } from './screens/Operacion'
import { Informes, Reportes } from './screens/Reportes'
import { Personal } from './screens/Personal'
import { MiTrabajo } from './screens/MiTrabajo'
import { Acompanamiento } from './screens/Acompana'

function Ruteo() {
  const { d, ruta, rol, alumno } = useApp()
  switch (ruta) {
    case 'bienvenida': return <Bienvenida />
    case 'ingreso': return <Ingreso />
    case 'perfil': return <Perfil />
    case 'postular': return <Postular />
    case 'seguimiento': return <Seguimiento />
    case 'avisos': return <Avisos />
    case 'comunicados': return <Comunicados />
  }
  // Una familia que recién postula todavía no tiene alumno matriculado
  if ((rol === 'apoderado' || rol === 'alumno') && !alumno && ruta !== 'tramites') return <InicioFamilia />
  switch (ruta) {
    case 'asistencia': return rol === 'docente' ? <TomarAsistencia /> : rol === 'secretaria' || rol === 'direccion' ? <AsistenciaColegio /> : <AsistenciaFamilia key={alumno?.id} />
    case 'notas': return <NotasFamilia />
    case 'registro': return <RegistroNotas />
    case 'cierre': return <Cierre />
    case 'apertura': return <Apertura />
    case 'plan': return d.anio === 2027 ? <Plan /> : <Apertura />
    case 'tareas': return <Tareas key={alumno?.id} />
    case 'visitas': return <Visitas />
    case 'pagos': return <Pagos key={alumno?.id} />
    case 'horario': return <Horario />
    case 'configuracion': return <Configuracion />
    case 'matricula': return <Ratificacion />
    case 'ficha': return <FichaFamilia key={alumno?.id} />
    case 'tramites': return <Tramites key={alumno?.id} />
    case 'verificar': return <Verificar />
    case 'convivencia': return <Convivencia />
    case 'alumnos': return <Directorio />
    case 'admision': return <Admision />
    case 'cobranza': return <Cobranza />
    case 'carne': return <Carne />
    case 'puestos': return <Puestos />
    case 'biblioteca': return <Biblioteca key={alumno?.id} />
    case 'inventario': return <Inventario />
    case 'comedor': return <Comedor />
    case 'movilidad': return <Movilidad />
    case 'topico': return <Topico />
    case 'tutoria': return <Tutoria key={alumno?.id} />
    case 'inclusion': return <Inclusion />
    case 'recojo': return <Recojo />
    case 'personal': return <Personal />
    case 'mi-trabajo': return <MiTrabajo />
    case 'acompanamiento': return <Acompanamiento />
    case 'ambientes': return <Ambientes />
    case 'horarios': return <Horarios />
    case 'reportes': return <Reportes />
    case 'informes': return <Informes />
    default:
      if (rol === 'docente') return <InicioDocente />
      if (rol === 'secretaria') return <InicioSecretaria />
      if (rol === 'direccion') return <InicioDireccion />
      if (rol === 'topico') return <Topico />
      if (rol === 'psicologia') return <Psicologia />
      if (rol === 'porteria') return <Recojo />
      if (rol === 'comedor') return <Comedor />
      if (rol === 'movilidad') return <Movilidad />
      if (rol === 'alumno') return <InicioAlumno />
      return <InicioFamilia />
  }
}

/** Hasta aquí llega el calendario de la prueba. */
const FIN_PRUEBA = '2029-02-16'
const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => <div className="flex flex-col gap-2"><p className="text-sm font-bold">{titulo}</p>{children}</div>

/** Controles de la prueba: con quién entrar, qué día es y qué tipo de colegio se simula. */
function PanelPrueba({ listo }: { listo?: () => void }) {
  const { d, dni, entrar, hacer, configurar, ir, reiniciar, sesion, ver } = useApp()
  const [seguro, setSeguro] = useState(false)
  const [preparando, setPreparando] = useState('')
  // El plan, los horarios y la matrícula se completan por partes para que la pantalla siga respondiendo
  const vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  const abrir2028 = () => {
    const t = pasosHasta2028(d)
    const seguir = () => {
      if (!vivo.current) return // se cerró el panel: no se cambia nada
      try {
        const x = t.next()
        if (!x.done) { setPreparando(x.value); setTimeout(seguir, 0); return }
        const ok = hacer((y) => { if (y !== d) throw new Error('Cambiaste algo mientras se preparaba el año. Inténtalo otra vez.'); return x.value }, 'Hoy es el primer día de clases de 2028', 'El año 2027 quedó archivado.')
        if (ok) { if (sesion) ir('inicio'); listo?.() }
      } catch (e) { toast.warning((e as Error).message) }
      setPreparando('')
    }
    setPreparando('Empezando')
    setTimeout(seguir, 30)
  }
  const c = d.config
  const niveles = NIVELES.filter((n) => c.niveles[n])
  const grupo = '[&_.toggle-button:not([data-selected=true])]:bg-white'
  const nuevas = Object.keys(d.claves).filter((x) => d.apoderados[x]).slice(-2)
  return (
    <div className="flex flex-col gap-5">
      <Grupo titulo="Entrar como">
        <div className="grid grid-cols-2 gap-1.5">
          {CUENTAS.map((x) => (
            <button key={x.dni} type="button" onClick={() => { entrar(x.dni, x.rol); listo?.() }} className={`rounded-xl px-3 py-2 text-left leading-tight ${dni === x.dni ? 'bg-accent text-white' : 'bg-white hover:bg-lav-200'}`}>
              <b className="block text-sm">{x.quien.split(' ')[0]}</b><span className={`text-xs ${dni === x.dni ? 'text-white/85' : 'text-muted'}`}>{{ apoderado: 'Familia', alumno: 'Alumna', docente: x.dni === '99200002' ? 'Docente inicial' : 'Docente', secretaria: 'Secretaría', direccion: 'Dirección', psicologia: 'Psicología', topico: 'Tópico', porteria: 'Portería', comedor: 'Comedor', movilidad: 'Movilidad' }[x.rol]}</span>
            </button>
          ))}
          {nuevas.map((x) => <button key={x} type="button" onClick={() => { entrar(x, 'apoderado'); listo?.() }} className={`rounded-xl px-3 py-2 text-left leading-tight ${dni === x ? 'bg-accent text-white' : 'bg-mint-100'}`}><b className="block text-sm">{d.apoderados[x].nombres.split(' ')[0]}</b><span className={`text-xs ${dni === x ? 'text-white/85' : 'text-mint-700'}`}>Familia nueva</span></button>)}
        </div>
      </Grupo>
      <Grupo titulo={mayus(fechaLarga(d.hoy))}>
        <Button variant="secondary" fullWidth className="bg-white" isDisabled={d.hoy >= FIN_PRUEBA || !!preparando} onPress={() => hacer(pasarDia, `Hoy es ${fechaLarga(sumarHabiles(d.hoy, 1))}`)}><CalendarArrowUp className="size-4" /> Pasar al siguiente día hábil</Button>
        {hitos(d).map((h) => (
          <button key={h.f} type="button" disabled={!!preparando} onClick={() => (h.completa ? abrir2028() : hacer((x) => irADia(x, h.f), `Hoy es ${fechaLarga(h.f)}`))} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 text-left text-sm hover:bg-lav-200 disabled:opacity-60">
            <span className="min-w-0"><span className="block font-semibold">{h.t}</span>{h.completa && <span className="block text-xs text-muted" role="status">{preparando ? `${preparando}…` : 'Completa solo lo que falte'}</span>}</span>
            {h.completa && preparando ? <Spinner size="sm" /> : <span className="shrink-0 text-muted">{fechaCorta(h.f)}{partes(h.f).a !== d.anio ? ` ${partes(h.f).a}` : ''}</span>}
          </button>
        ))}
      </Grupo>
      <Grupo titulo="Colegio">
        <ToggleButtonGroup fullWidth disallowEmptySelection className={grupo} selectedKeys={[c.gestion]} onSelectionChange={(k) => configurar({ gestion: [...k][0] as 'privada' })} aria-label="Tipo de gestión"><ToggleButton id="privada">Privado</ToggleButton><ToggleButton id="publica"><ToggleButtonGroup.Separator />Público</ToggleButton></ToggleButtonGroup>
        <ToggleButtonGroup fullWidth disallowEmptySelection className={grupo} selectedKeys={[c.sedes.length > 1 ? 'varias' : 'una']} onSelectionChange={(k) => { ver({ sede: 'todas' }); configurar({ sedes: [...k][0] === 'una' ? [SEDES_BASE[0]] : SEDES_BASE.filter((s) => !d.curso || sedesAbiertas(d).has(s.id)) }) }} aria-label="Sedes"><ToggleButton id="una">Una sede</ToggleButton><ToggleButton id="varias"><ToggleButtonGroup.Separator />Varias sedes</ToggleButton></ToggleButtonGroup>
        <CheckboxGroup aria-label="Niveles" value={niveles} onChange={(v) => v.length && configurar({ niveles: { inicial: v.includes('inicial'), primaria: v.includes('primaria'), secundaria: v.includes('secundaria') } })}>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">{nivelesAbiertos(d).map((n) => <Checkbox key={n} value={n}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>{NIVEL_NOMBRE[n]}</Checkbox.Content></Checkbox>)}</div>
        </CheckboxGroup>
      </Grupo>
      <Grupo titulo="Datos">
        {seguro ? <div className="flex gap-2"><Button variant="secondary" className="flex-1 bg-white" onPress={() => setSeguro(false)}>No</Button><Button variant="danger" className="flex-1" onPress={() => { reiniciar(); setSeguro(false); listo?.() }}>Sí, borrar</Button></div> : <Button variant="secondary" fullWidth className="bg-white" onPress={() => setSeguro(true)}><RotateCcw className="size-4" /> Empezar de cero</Button>}
        <p className="text-xs leading-relaxed text-muted">Lo que registres se guarda solo en este navegador. Personas y montos son ficticios: no ingreses datos reales.</p>
      </Grupo>
    </div>
  )
}

export default function App() {
  const marco = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState(false)
  const { ruta, sesion } = useApp()
  const previo = !sesion && (ruta === 'bienvenida' || ruta === 'ingreso')
  return (
    <div className="h-full lg:flex lg:items-center lg:justify-center lg:gap-14 lg:bg-lav-50 lg:p-6">
      <aside className="no-scrollbar hidden max-h-[calc(100dvh-48px)] w-[360px] shrink-0 overflow-y-auto lg:block">
        <h1><Logo grande /></h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">Versión de prueba. Lo que hace un perfil se ve en los demás: matricula a un alumno, toma asistencia o publica notas y entra con la otra cuenta.</p>
        <div className="mt-5 rounded-[28px] bg-lav-100 p-5"><PanelPrueba /></div>
      </aside>
      <div className="h-full lg:h-[min(844px,calc(100dvh-48px))] lg:w-[390px] lg:shrink-0 lg:rounded-[52px] lg:bg-ink lg:p-2.5 lg:shadow-[0_30px_80px_rgba(30,27,57,0.25)]">
        <div ref={marco} className="marco relative h-full overflow-hidden bg-background lg:rounded-[44px]">
          <UNSAFE_PortalProvider getContainer={() => marco.current}>
            <DemoCtx.Provider value={() => setPanel(true)}><MenuProvider><Ruteo key={`${sesion?.dni}${ruta}`} /></MenuProvider></DemoCtx.Provider>
            <Toast.Provider placement="top" width="min(360px, calc(100% - 24px))" />
          </UNSAFE_PortalProvider>
        </div>
      </div>
      {previo && <button type="button" onClick={() => setPanel(true)} className="fixed right-4 top-4 z-20 flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-lg lg:hidden"><Sparkles className="size-4" aria-hidden="true" /> Prueba</button>}
      <Drawer.Backdrop isOpen={panel} onOpenChange={setPanel} className="lg:hidden">
        <Drawer.Content placement="bottom">
          <Drawer.Dialog aria-label="Opciones de la prueba" className="max-h-[88dvh] rounded-t-[28px] bg-lav-100">
            <Drawer.Handle />
            <Drawer.Header><Drawer.Heading className="text-lg font-extrabold">Opciones de la prueba</Drawer.Heading></Drawer.Header>
            <Drawer.Body className="pb-8"><PanelPrueba listo={() => setPanel(false)} /></Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </div>
  )
}
