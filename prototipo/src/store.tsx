// Estado de la prueba. Los datos viven en el navegador (localStorage) y se comparten entre pestañas;
// la sesión y la pantalla abierta son de cada pestaña (sessionStorage), así se puede ser docente en una y familia en otra.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from '@heroui/react'
import { empleado } from './dominio/catalogo'
import { VERSION, datosIniciales } from './dominio/inicio'
import { MATEO } from './dominio/poblacion'
import { alumnoActual, apoderadoPor, avisosDe, hijosDe, iniciales, todasSecciones } from './dominio/reglas'
import type { Alumno, Aviso, Config, Datos, Persona, Rol, Seccion } from './dominio/tipos'

const PERMISOS = {
  bienvenida: null, ingreso: null, perfil: null, postular: null, seguimiento: null, verificar: null,
  inicio: ['apoderado', 'alumno', 'docente', 'secretaria', 'direccion', 'comedor', 'movilidad', 'psicologia'],
  avisos: ['apoderado', 'alumno', 'docente', 'secretaria', 'direccion', 'comedor', 'movilidad', 'psicologia'],
  comunicados: ['apoderado', 'alumno', 'docente', 'secretaria', 'direccion', 'topico', 'porteria', 'psicologia'],
  tutoria: ['apoderado', 'alumno', 'docente', 'direccion'], inclusion: ['docente', 'direccion', 'psicologia'],
  asistencia: ['apoderado', 'alumno', 'docente', 'secretaria', 'direccion'],
  notas: ['apoderado', 'alumno'],
  tareas: ['apoderado', 'alumno', 'docente', 'direccion'], visitas: ['docente', 'direccion'],
  horario: ['apoderado', 'alumno', 'docente'],
  pagos: ['apoderado'], ficha: ['apoderado'], matricula: ['apoderado'],
  tramites: ['apoderado', 'docente', 'secretaria', 'direccion'],
  biblioteca: ['apoderado', 'alumno', 'docente', 'secretaria', 'direccion'], inventario: ['docente', 'secretaria', 'direccion'], comedor: ['apoderado', 'alumno', 'secretaria', 'direccion', 'comedor'], movilidad: ['apoderado', 'alumno', 'movilidad'],
  carne: ['alumno'], puestos: ['apoderado', 'alumno', 'docente', 'direccion'],
  registro: ['docente'], cierre: ['docente', 'secretaria', 'direccion'],
  alumnos: ['docente', 'secretaria', 'direccion'], convivencia: ['apoderado', 'alumno', 'docente', 'direccion'],
  admision: ['secretaria', 'direccion'], cobranza: ['secretaria', 'direccion'],
  topico: ['topico', 'direccion'], recojo: ['porteria', 'secretaria', 'direccion'], acompanamiento: ['docente', 'direccion'], personal: ['secretaria', 'direccion'], 'mi-trabajo': ['docente', 'secretaria', 'topico', 'porteria', 'psicologia'], ambientes: ['docente', 'direccion'],
  apertura: ['docente', 'secretaria', 'direccion'], horarios: ['direccion'], plan: ['direccion'], reportes: ['direccion'], informes: ['apoderado', 'docente', 'secretaria', 'topico', 'porteria', 'psicologia', 'direccion'], configuracion: ['direccion'],
} satisfies Record<string, Rol[] | null>
export type Ruta = keyof typeof PERMISOS
const esRuta = (x: string): x is Ruta => x in PERMISOS
const puede = (r: Ruta, rol: Rol | undefined) => !PERMISOS[r] || (!!rol && (PERMISOS[r] as Rol[]).includes(rol))

interface Vista { sesion: { dni: string; rol: Rol } | null; ruta: Ruta; param: string; hijo: string; sede: string }
const VISTA: Vista = { sesion: null, ruta: 'bienvenida', param: '', hijo: '', sede: 'todas' }
const K_DATOS = 'colegio-prueba-datos'
const K_VISTA = 'colegio-prueba-vista'

function leerDe<T>(donde: () => Storage, k: string): T | null {
  try {
    return JSON.parse(donde().getItem(k) ?? 'null') as T | null
  } catch {
    return null
  }
}
function guardarEn(donde: () => Storage, k: string, v: unknown) {
  try {
    donde().setItem(k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
const cargarDatos = () => {
  const g = leerDe<Datos>(() => localStorage, K_DATOS)
  return g?.version === VERSION ? g : datosIniciales()
}

type Accion<T> = (d: Datos) => Datos | [Datos, T]
interface Ctx extends Vista {
  d: Datos
  /** Ejecuta una acción. Si una regla la impide, muestra el motivo y devuelve null. */
  hacer: <T = true>(f: Accion<T>, listo?: string | ((r: T) => string), detalle?: string | ((r: T) => string)) => T | null
  ir: (r: Ruta, param?: string) => void
  entrar: (dni: string, rol: Rol) => void
  salir: () => void
  reiniciar: () => void
  ver: (v: Partial<Pick<Vista, 'hijo' | 'sede' | 'param'>>) => void
  configurar: (c: Partial<Config>) => void
  rol: Rol
  dni: string
  yo: Persona & { cargo: string; iniciales: string }
  hijos: Alumno[]
  alumno: Alumno | undefined
  avisos: Aviso[]
  secciones: Seccion[]
  multiSede: boolean
  esPrivada: boolean
  nombreColegio: string
}
const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Datos>(cargarDatos)
  const [v, setV] = useState<Vista>(() => {
    const g = { ...VISTA, ...(leerDe<Vista>(() => sessionStorage, K_VISTA) ?? {}) }
    const h = window.location.hash.slice(1)
    if (esRuta(h)) g.ruta = h
    if (!esRuta(g.ruta)) g.ruta = 'bienvenida'
    if (!puede(g.ruta, g.sesion?.rol)) g.ruta = g.sesion ? 'inicio' : 'ingreso'
    return g
  })
  const ultimo = useRef(d)

  const guardar = useCallback((x: Datos) => {
    ultimo.current = x
    setD(x)
    guardarEn(() => localStorage, K_DATOS, x)
  }, [])

  // Lo que se hace en otra pestaña se ve aquí al instante
  useEffect(() => {
    const f = (e: StorageEvent) => {
      if (e.key !== K_DATOS) return
      const x = cargarDatos()
      ultimo.current = x
      setD(x)
    }
    window.addEventListener('storage', f)
    return () => window.removeEventListener('storage', f)
  }, [])

  useEffect(() => {
    guardarEn(() => sessionStorage, K_VISTA, v)
    if (window.location.hash.slice(1) !== v.ruta) {
      try { history.replaceState(null, '', `#${v.ruta}`) } catch { /* algunos visores no lo permiten */ }
    }
  }, [v])
  useEffect(() => {
    // Se lee el destino de cada cambio: con dos seguidos, la dirección actual ya sería la del último
    const f = (e: HashChangeEvent) => {
      const h = e.newURL.split('#')[1] ?? ''
      if (esRuta(h)) setV((x) => (puede(h, x.sesion?.rol) ? { ...x, ruta: h, param: x.ruta === h ? x.param : '' } : x))
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  const hacer = useCallback(<T,>(f: Accion<T>, listo?: string | ((r: T) => string), detalle?: string | ((r: T) => string)): T | null => {
    try {
      const r = f(ultimo.current)
      const [x, extra] = Array.isArray(r) ? r : [r, true as T]
      guardar(x)
      const txt = (t?: string | ((r: T) => string)) => (typeof t === 'function' ? t(extra) : t)
      if (listo) toast.success(txt(listo)!, { description: txt(detalle) })
      return extra
    } catch (e) {
      toast.warning((e as Error).message)
      return null
    }
  }, [guardar])

  const ir = useCallback((ruta: Ruta, param = '') => {
    setV((x) => (puede(ruta, x.sesion?.rol) ? { ...x, ruta, param } : { ...x, ruta: x.sesion ? 'inicio' : 'ingreso', param: '' }))
    document.getElementById('pantalla')?.scrollTo({ top: 0 })
  }, [])
  const entrar = useCallback((dni: string, rol: Rol) => setV((x) => ({ ...x, sesion: { dni, rol }, ruta: 'inicio', param: '', hijo: '', sede: 'todas' })), [])
  const salir = useCallback(() => setV({ ...VISTA }), [])
  const reiniciar = useCallback(() => { guardar(datosIniciales()); setV((x) => ({ ...VISTA, sesion: x.sesion && empleado(x.sesion.dni) ? x.sesion : null, ruta: x.sesion && empleado(x.sesion.dni) ? 'inicio' : 'bienvenida' })); toast.success('Datos restablecidos', { description: 'La prueba volvió al lunes 17 de mayo de 2027.' }) }, [guardar])
  const ver = useCallback((x: Partial<Vista>) => setV((y) => ({ ...y, ...x })), [])
  const configurar = useCallback((c: Partial<Config>) => guardar({ ...ultimo.current, config: { ...ultimo.current.config, ...c } }), [guardar])

  const valor = useMemo<Ctx>(() => {
    const dni = v.sesion?.dni ?? ''
    const rol = v.sesion?.rol ?? 'apoderado'
    const hijos = rol === 'apoderado' ? hijosDe(d, dni) : []
    const alumno = rol === 'alumno' ? alumnoActual(d, dni) : (hijos.find((h) => h.id === v.hijo) ?? hijos.find((h) => h.id === MATEO) ?? hijos[0])
    const p = empleado(dni) ?? (rol === 'alumno' && alumno ? { dni, nombres: alumno.nombres, apellidos: alumno.apellidos, celular: '', correo: '' } : apoderadoPor(d, dni)) ?? { dni, nombres: 'Invitado', apellidos: '', celular: '', correo: '' }
    const cargo = empleado(dni)?.cargo ?? (rol === 'alumno' ? 'Estudiante' : (apoderadoPor(d, dni)?.parentesco ?? ''))
    const privada = d.config.gestion === 'privada'
    return {
      ...v, d, hacer, ir, entrar, salir, reiniciar, ver, configurar, rol, dni, hijos, alumno,
      yo: { ...p, cargo, iniciales: iniciales(p) },
      avisos: avisosDe(d, dni, rol === 'apoderado' ? hijos : rol === 'alumno' && alumno ? [alumno] : []),
      secciones: todasSecciones(d),
      multiSede: d.config.sedes.length > 1,
      esPrivada: privada,
      nombreColegio: privada ? d.config.colegio : d.config.colegio.replace(/^Colegio /, 'I.E. '),
    }
  }, [d, v, hacer, ir, entrar, salir, reiniciar, ver, configurar])

  // Si la cuenta dejó de existir (por ejemplo, al restablecer los datos en otra pestaña), se cierra la sesión
  const sinCuenta = !!v.sesion && !empleado(v.sesion.dni) && !apoderadoPor(d, v.sesion.dni) && !alumnoActual(d, v.sesion.dni)
  useEffect(() => { if (sinCuenta) salir() }, [sinCuenta, salir])

  return <AppCtx.Provider value={valor}>{children}</AppCtx.Provider>
}

export function useApp() {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp fuera de AppProvider')
  return c
}
