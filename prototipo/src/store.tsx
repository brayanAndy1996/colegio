import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ATENCIONES_HOY, AUTORIZADOS, COMUNICADOS, CONSUMOS, HIJOS, INCIDENCIAS, PAGOS_BASE, PERMISOS, POSTULANTES, PRESTAMOS, RECLAMOS,
  RESERVAS, SEDES_BASE, TAREAS, TRAMITES,
  type Atencion, type Autorizado, type Comunicado, type Consumo, type Permiso, type Prestamo, type Reserva, type Gestion, type Incidencia, type Nivel, type Pago, type Periodo, type Postulante,
  type Reclamo, type Rol, type Sede, type Tarea, type Tramite,
} from './data'

export type Ruta =
  | 'bienvenida' | 'ingreso' | 'perfil'
  | 'inicio' | 'asistencia' | 'notas' | 'tareas' | 'pagos' | 'comunicados' | 'horario'
  | 'registro' | 'configuracion'
  | 'postular' | 'matricula' | 'ficha' | 'tramites' | 'convivencia' | 'alumnos' | 'admision' | 'cobranza'
  | 'carne' | 'biblioteca' | 'comedor' | 'movilidad' | 'topico' | 'personal' | 'ambientes' | 'horarios' | 'reportes'

export const RUTAS: Ruta[] = [
  'bienvenida', 'ingreso', 'perfil', 'inicio', 'asistencia', 'notas', 'tareas', 'pagos', 'comunicados', 'horario', 'registro',
  'configuracion', 'postular', 'matricula', 'ficha', 'tramites', 'convivencia', 'alumnos', 'admision', 'cobranza',
  'carne', 'biblioteca', 'comedor', 'movilidad', 'topico', 'personal', 'ambientes', 'horarios', 'reportes',
]

export interface Config {
  colegio: string
  gestion: Gestion
  niveles: Record<Nivel, boolean>
  sedes: Sede[]
  periodo: Periodo
}

export interface Estado {
  ruta: Ruta
  rol: Rol
  hijoId: string
  sedeActual: string
  config: Config
  tareas: Tarea[]
  pagos: Record<string, Pago[]>
  comunicados: Comunicado[]
  tramites: Tramite[]
  incidencias: Incidencia[]
  autorizados: Autorizado[]
  postulantes: Postulante[]
  reclamos: Reclamo[]
  prestamos: Prestamo[]
  saldo: number
  consumos: Consumo[]
  atenciones: Atencion[]
  permisos: Permiso[]
  reservas: Reserva[]
}

export const ESTADO_INICIAL: Estado = {
  ruta: 'bienvenida',
  rol: 'apoderado',
  hijoId: 'mateo',
  sedeActual: 'todas',
  config: {
    colegio: 'Colegio Amanecer',
    gestion: 'privada',
    niveles: { inicial: true, primaria: true, secundaria: true },
    sedes: SEDES_BASE,
    periodo: 'bimestre',
  },
  tareas: TAREAS,
  pagos: PAGOS_BASE,
  comunicados: COMUNICADOS,
  tramites: TRAMITES,
  incidencias: INCIDENCIAS,
  autorizados: AUTORIZADOS,
  postulantes: POSTULANTES,
  reclamos: RECLAMOS,
  prestamos: PRESTAMOS,
  saldo: 37.5,
  consumos: CONSUMOS,
  atenciones: ATENCIONES_HOY,
  permisos: PERMISOS,
  reservas: RESERVAS,
}

interface Ctx extends Estado {
  ir: (r: Ruta) => void
  set: (p: Partial<Estado>) => void
  setConfig: (p: Partial<Config>) => void
  hijos: typeof HIJOS
  hijo: (typeof HIJOS)[number]
  multiSede: boolean
  esPrivada: boolean
  nombreColegio: string
}

const AppCtx = createContext<Ctx | null>(null)

function rutaDelHash(): Ruta | null {
  const h = window.location.hash.replace('#', '') as Ruta
  return RUTAS.includes(h) ? h : null
}

export function AppProvider({ children, inicial }: { children: ReactNode; inicial?: Partial<Estado> }) {
  const [estado, setEstado] = useState<Estado>(() => {
    const base = { ...ESTADO_INICIAL, ...inicial }
    const h = rutaDelHash()
    return h ? { ...base, ruta: h } : base
  })

  // El estado sobrevive a una nueva versión publicada (recarga del visor)
  useEffect(() => {
    const hot = (window as unknown as { claude?: { hot?: { snapshot?: (f: () => unknown) => void } } }).claude?.hot
    hot?.snapshot?.(() => estado)
  }, [estado])

  // Rutas en el hash (#inicio, #notas…) para poder compartir una pantalla
  useEffect(() => {
    if (window.location.hash.replace('#', '') !== estado.ruta) {
      history.replaceState(null, '', `#${estado.ruta}`)
    }
  }, [estado.ruta])

  useEffect(() => {
    const onHash = () => {
      const h = rutaDelHash()
      if (h) setEstado((e) => (e.ruta === h ? e : { ...e, ruta: h }))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const ir = useCallback((ruta: Ruta) => {
    setEstado((e) => ({ ...e, ruta }))
    document.getElementById('pantalla')?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [])
  const set = useCallback((p: Partial<Estado>) => setEstado((e) => ({ ...e, ...p })), [])
  const setConfig = useCallback((p: Partial<Config>) => setEstado((e) => ({ ...e, config: { ...e.config, ...p } })), [])

  const valor = useMemo<Ctx>(() => {
    const hijos = HIJOS.filter((h) => estado.config.niveles[h.nivel])
    // El perfil Alumno es el hijo mayor disponible (de preferencia en secundaria)
    const alumno = hijos.find((h) => h.nivel === 'secundaria') ?? hijos.find((h) => h.nivel === 'primaria') ?? hijos[0] ?? HIJOS[0]
    const hijo = estado.rol === 'alumno' ? alumno : hijos.find((h) => h.id === estado.hijoId) ?? hijos[0] ?? HIJOS[0]
    const esPrivada = estado.config.gestion === 'privada'
    return {
      ...estado,
      ir,
      set,
      setConfig,
      hijos,
      hijo,
      multiSede: estado.config.sedes.length > 1,
      esPrivada,
      nombreColegio: esPrivada ? estado.config.colegio : estado.config.colegio.replace(/^Colegio /, 'I.E. '),
    }
  }, [estado, ir, set, setConfig])

  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>
}

export function useApp() {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp fuera de AppProvider')
  return c
}
