import { useState } from 'react'
import { Button, Description, Input, Label, TextField } from '@heroui/react'
import { ArrowLeft, Check, Eye, EyeOff, School, Sparkles } from 'lucide-react'
import { useApp } from '../store'
import type { Rol } from '../data'
import { IlusBienvenida, IlusDireccion, IlusDocente, IlusFamilia, IlusSede } from '../components/Ilustraciones'

export function Bienvenida() {
  const { ir, nombreColegio } = useApp()
  return (
    <div className="flex h-full flex-col overflow-y-auto no-scrollbar">
      <div className="relative flex flex-[1.1] items-end justify-center rounded-b-[40px] bg-lav-100 px-6 pb-6 pt-10">
        <IlusBienvenida className="w-full max-w-[340px]" />
      </div>
      <div className="flex flex-1 flex-col px-7 pb-8 pt-7">
        <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-peach-700">
          <Sparkles className="size-4" aria-hidden="true" /> Año escolar 2027
        </p>
        <h1 className="text-[32px] font-extrabold leading-[1.08] tracking-tight">Todo tu colegio en un solo lugar</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Asistencia, notas, tareas y comunicados de {nombreColegio}, al día y desde el celular.
        </p>
        <button type="button" onClick={() => ir('postular')} className="mt-4 self-start text-sm font-semibold text-lav-600">
          ¿Familia nueva? Postula para 2028
        </button>
        <div className="mt-auto flex items-center justify-between gap-4 pt-8">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="h-2 w-6 rounded-full bg-accent" />
            <span className="size-2 rounded-full bg-lav-200" />
            <span className="size-2 rounded-full bg-lav-200" />
          </div>
          <Button size="lg" onPress={() => ir('ingreso')} className="px-8">
            Empezar
          </Button>
        </div>
      </div>
    </div>
  )
}

export function Ingreso() {
  const { ir, nombreColegio } = useApp()
  const [ver, setVer] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [usuario, setUsuario] = useState('45781236')
  const [clave, setClave] = useState('colegio2027')
  const entrar = () => {
    setCargando(true)
    setTimeout(() => {
      setCargando(false)
      ir('perfil')
    }, 700)
  }
  return (
    <div className="flex h-full flex-col overflow-y-auto no-scrollbar px-6 pb-8 pt-5">
      <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => ir('bienvenida')} className="bg-white shadow-sm">
        <ArrowLeft className="size-5" />
      </Button>
      <h1 className="mt-8 text-[30px] font-extrabold leading-tight tracking-tight">Hola de nuevo</h1>
      <p className="mt-2 text-[15px] text-muted">Ingresa con el usuario que te dio el colegio.</p>

      <div className="mt-6 flex items-center gap-3 rounded-3xl bg-white p-4 shadow-sm">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-lav-100 text-lav-600">
          <School className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{nombreColegio}</p>
          <p className="text-sm text-muted">Código: AMN-2027</p>
        </div>
        <Check className="size-5 text-mint-700" aria-label="Colegio verificado" />
      </div>

      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          entrar()
        }}
      >
        <TextField fullWidth value={usuario} onChange={setUsuario} name="usuario" id="usuario">
          <Label>DNI o usuario</Label>
          <Input inputMode="numeric" className="h-12 text-base" placeholder="Número de DNI" />
        </TextField>
        <TextField fullWidth value={clave} onChange={setClave} name="clave" type={ver ? 'text' : 'password'} id="clave">
          <Label>Contraseña</Label>
          <div className="relative">
            <Input className="h-12 w-full pr-12 text-base" placeholder="Tu contraseña" />
            <button
              type="button"
              onClick={() => setVer(!ver)}
              aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted"
            >
              {ver ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          <Description>Datos de ejemplo ya cargados para la demo.</Description>
        </TextField>
        <button type="button" className="self-end text-sm font-semibold text-lav-600">¿Olvidaste tu contraseña?</button>
        <Button type="submit" size="lg" fullWidth isPending={cargando} className="mt-2">
          Ingresar
        </Button>
      </form>
      <p className="mt-auto pt-8 text-center text-xs leading-relaxed text-muted">
        Tus datos y los de tus hijos se protegen según la Ley 29733 de Protección de Datos Personales.
      </p>
    </div>
  )
}

const ROLES: { id: Rol; titulo: string; texto: string; Ilus: typeof IlusFamilia; fondo: string }[] = [
  { id: 'apoderado', titulo: 'Familia', texto: 'Apoderado o apoderada', Ilus: IlusFamilia, fondo: 'bg-peach-100' },
  { id: 'docente', titulo: 'Docente', texto: 'Clases y registro', Ilus: IlusDocente, fondo: 'bg-lav-100' },
  { id: 'direccion', titulo: 'Dirección', texto: 'Panel del colegio', Ilus: IlusDireccion, fondo: 'bg-mint-100' },
]

export function Perfil() {
  const { ir, set, rol, multiSede, config, sedeActual } = useApp()
  const [elegido, setElegido] = useState<Rol>(rol)
  const [paso, setPaso] = useState<'rol' | 'sede'>('rol')
  const [sede, setSede] = useState<string>(sedeActual)

  const finalizar = (s: string) => set({ rol: elegido, sedeActual: s, ruta: 'inicio' })
  const continuar = () => {
    if (multiSede && elegido !== 'apoderado') {
      setSede(elegido === 'direccion' ? 'todas' : sede === 'todas' ? config.sedes[0].id : sede)
      setPaso('sede')
      return
    }
    finalizar('todas')
  }

  if (paso === 'sede') {
    const opciones = elegido === 'direccion' ? [{ id: 'todas', nombre: 'Todas las sedes', distrito: `${config.sedes.length} sedes`, alumnos: config.sedes.reduce((a, s) => a + s.alumnos, 0), color: 'sky' as const }, ...config.sedes] : config.sedes
    const actual = sede
    return (
      <div className="flex h-full flex-col overflow-y-auto no-scrollbar px-6 pb-8 pt-5">
        <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => setPaso('rol')} className="bg-white shadow-sm">
          <ArrowLeft className="size-5" />
        </Button>
        <h1 className="mt-6 text-[28px] font-extrabold leading-tight tracking-tight">¿En qué sede trabajas hoy?</h1>
        <p className="mt-2 text-[15px] text-muted">Puedes cambiarla luego desde el menú.</p>
        <div className="mt-6 flex flex-col gap-3" role="radiogroup" aria-label="Sedes">
          {opciones.map((s) => {
            const activo = actual === s.id
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => setSede(s.id)}
                className={`flex items-center gap-4 rounded-3xl bg-white p-3 pr-5 text-left shadow-sm outline-2 transition ${activo ? 'outline outline-accent' : 'outline-transparent'}`}
              >
                <IlusSede color={s.color} className="h-14 w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{s.nombre}</span>
                  <span className="block text-sm text-muted">{s.distrito} · {s.alumnos.toLocaleString('es-PE')} alumnos</span>
                </span>
                <span className={`flex size-6 items-center justify-center rounded-full ${activo ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>
                  {activo && <Check className="size-4" aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
        <Button size="lg" fullWidth onPress={() => finalizar(sede)} className="mt-auto">
          Continuar
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto no-scrollbar px-6 pb-8 pt-5">
      <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => ir('ingreso')} className="bg-white shadow-sm">
        <ArrowLeft className="size-5" />
      </Button>
      <h1 className="mt-6 text-[28px] font-extrabold leading-tight tracking-tight">¿Con qué perfil entras?</h1>
      <p className="mt-2 text-[15px] text-muted">Una misma persona puede tener varios perfiles, por ejemplo docente y apoderada.</p>
      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Perfiles">
        {ROLES.map(({ id, titulo, texto, Ilus, fondo }) => {
          const activo = elegido === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => setElegido(id)}
              className={`relative flex rounded-3xl bg-white p-3 text-left shadow-sm outline-2 transition ${activo ? 'outline outline-accent' : 'outline-transparent'} ${id === 'direccion' ? 'col-span-2 flex-row items-center gap-4' : 'flex-col items-start'}`}
            >
              <span className={`flex items-center justify-center rounded-2xl ${fondo} ${id === 'direccion' ? 'h-24 w-32 shrink-0' : 'h-28 w-full'}`}>
                <Ilus className="h-full w-auto" />
              </span>
              <span className={id === 'direccion' ? 'min-w-0 flex-1' : 'mt-3 px-1'}>
                <span className="block font-bold">{titulo}</span>
                <span className="block text-sm text-muted">{texto}</span>
              </span>
              {activo && (
                <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-accent text-white">
                  <Check className="size-4" aria-hidden="true" />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <Button size="lg" fullWidth onPress={continuar} className="mt-auto">
        Continuar
      </Button>
    </div>
  )
}
