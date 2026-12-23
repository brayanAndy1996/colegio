import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { ArrowLeft, ChevronRight, Eye, EyeOff, School, Sparkles } from 'lucide-react'
import { useApp } from '../store'
import { soloDigitos } from '../dominio/base'
import { ROSA, SOFIA } from '../dominio/poblacion'
import { CLAVE_PRUEBA, ingresar, perfilesDe } from '../dominio/reglas'
import type { Rol } from '../dominio/tipos'
import { IlusBienvenida, IlusDireccion, IlusDocente, IlusFamilia, IlusLibros, IlusMochila } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { Campo } from '../components/ui'

export function Bienvenida() {
  const { d, ir, nombreColegio, sesion } = useApp()
  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto">
      <div className="relative flex flex-1 items-end justify-center rounded-b-[40px] bg-lav-100 px-6 pb-6 pt-[72px]">
        <span className="absolute left-6 top-5"><Logo /></span>
        <IlusBienvenida className="w-full max-w-[min(340px,40dvh)]" />
      </div>
      <div className="flex flex-1 flex-col px-7 pb-7 pt-6">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-peach-700"><Sparkles className="size-4" aria-hidden="true" /> Año escolar {d.anio}</p>
        <h1 className="text-[32px] font-extrabold leading-[1.08] tracking-tight">Todo tu colegio en un solo lugar</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">Asistencia, notas, tareas y comunicados de {nombreColegio}, al día y desde el celular.</p>
        <div className="mt-auto flex flex-col gap-2.5 pt-6">
          <Button size="lg" fullWidth onPress={() => ir(sesion ? 'inicio' : 'ingreso')}>Ingresar</Button>
          <Button size="lg" fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => ir('postular')}>Matricular a un alumno nuevo</Button>
          <div className="flex justify-center gap-5"><button type="button" onClick={() => ir('seguimiento')} className="h-10 text-sm font-semibold text-lav-600">Consultar mi postulación</button><button type="button" onClick={() => ir('verificar')} className="h-10 text-sm font-semibold text-lav-600">Verificar un documento</button></div>
        </div>
      </div>
    </div>
  )
}

export const CUENTAS: { dni: string; rol: Rol; quien: string; que: string }[] = [
  { dni: ROSA.dni, rol: 'apoderado', quien: 'Rosa Quispe', que: 'Mamá de Mateo, Valentina y Sofía' },
  { dni: SOFIA, rol: 'alumno', quien: 'Sofía Huamán', que: 'Alumna de 2.° de secundaria' },
  { dni: '99200001', rol: 'docente', quien: 'Carlos Mendoza', que: 'Matemática, tutor de 4.° A' },
  { dni: '99200002', rol: 'docente', quien: 'Milagros Soto', que: 'Docente de inicial, 5 años' },
  { dni: '99300001', rol: 'secretaria', quien: 'Nelly Cáceres', que: 'Secretaría: matrícula y trámites' },
  { dni: '99300002', rol: 'direccion', quien: 'Patricia Salazar', que: 'Dirección del colegio' },
  { dni: '99300003', rol: 'topico', quien: 'Rocío Valdivia', que: 'Enfermera de tópico' },
  { dni: '99300006', rol: 'psicologia', quien: 'Teresa Valdez', que: 'Psicóloga y equipo de apoyo' },
  { dni: '99300004', rol: 'porteria', quien: 'Óscar Pumacahua', que: 'Portería: ingresos y recojo' },
  { dni: '98900076', rol: 'comedor', quien: 'Lidia Arce', que: 'Encargada del comedor y kiosko' },
  { dni: '98900073', rol: 'movilidad', quien: 'Gladys Torres', que: 'Acompañante de una movilidad' },
]

export function Ingreso() {
  const { d, ir, entrar, ver, nombreColegio } = useApp()
  const [dni, setDni] = useState('')
  const [clave, setClave] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [error, setError] = useState<{ dni?: string; clave?: string }>({})
  const [ayuda, setAyuda] = useState(false)

  const enviar = () => {
    const r = ingresar(d, dni, clave)
    if (r.error) return setError(/contraseña/.test(r.error) ? { clave: r.error } : { dni: r.error })
    if (r.roles!.length === 1) return entrar(dni, r.roles![0])
    ver({ param: dni })
    ir('perfil', dni)
  }
  // Las familias admitidas durante la prueba también tienen cuenta
  const nuevas = Object.entries(d.claves).filter(([x]) => d.apoderados[x]).slice(-3).map(([x, c]) => ({ dni: x, clave: c, quien: `${d.apoderados[x].nombres} ${d.apoderados[x].apellidos.split(' ')[0]}` }))

  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto px-6 pb-8 pt-5">
      <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => ir('bienvenida')} className="shrink-0 bg-white shadow-sm"><ArrowLeft className="size-5" /></Button>
      <h1 className="mt-6 text-[30px] font-extrabold leading-tight tracking-tight">Hola de nuevo</h1>
      <p className="mt-1.5 flex items-center gap-2 text-[15px] text-muted"><School className="size-4 text-lav-600" aria-hidden="true" /> {nombreColegio}</p>

      <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); enviar() }}>
        <Campo id="usuario" label="DNI" valor={dni} onChange={(v) => { setDni(soloDigitos(v, 8)); setError({}) }} modo="numeric" placeholder="8 dígitos" error={error.dni} />
        <div className="relative">
          <Campo id="codigo-acceso" label="Contraseña" valor={clave} onChange={(v) => { setClave(v); setError({}) }} tipo={mostrar ? 'text' : 'password'} error={error.clave} />
          <button type="button" onClick={() => setMostrar(!mostrar)} aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-1 top-[26px] flex size-11 items-center justify-center rounded-xl text-muted">
            {mostrar ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
        <Button type="submit" size="lg" fullWidth>Ingresar</Button>
        <button type="button" onClick={() => setAyuda(!ayuda)} className="self-center text-sm font-semibold text-lav-600">Olvidé mi contraseña</button>
        {ayuda && <p className="-mt-2 rounded-2xl bg-white p-3 text-sm text-muted shadow-sm">Secretaría te da una nueva con tu DNI. En esta prueba, las cuentas de ejemplo usan <b>{CLAVE_PRUEBA}</b>.</p>}
      </form>

      <div className="mt-6 rounded-[24px] bg-lav-100 p-4">
        <p className="font-bold">Cuentas de prueba</p>
        <p className="text-sm text-muted">Toca una para entrar. No uses datos ni contraseñas reales.</p>
        <div className="mt-3 flex flex-col gap-1.5">
          {CUENTAS.map((c) => (
            <button key={c.dni} type="button" onClick={() => entrar(c.dni, c.rol)} className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 text-left">
              <span className="min-w-0 flex-1"><b className="block text-sm">{c.quien}</b><span className="block truncate text-xs text-muted">{c.que}</span></span>
              <ChevronRight className="size-4 text-lav-600" aria-hidden="true" />
            </button>
          ))}
          {nuevas.map((c) => (
            <button key={c.dni} type="button" onClick={() => { setDni(c.dni); setClave(c.clave); setError({}) }} className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 text-left">
              <span className="min-w-0 flex-1"><b className="block text-sm">{c.quien}</b><span className="block truncate text-xs text-muted">DNI {c.dni} · clave {c.clave}</span></span>
              <Chip size="sm" variant="soft" color="success">Familia nueva</Chip>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-6 flex justify-center"><Logo antes="Hecho con" /></p>
    </div>
  )
}

const TARJETA: Record<Rol, { t: string; d: string; I: typeof IlusFamilia; f: string }> = {
  apoderado: { t: 'Familia', d: 'Apoderado o apoderada', I: IlusFamilia, f: 'bg-peach-100' },
  alumno: { t: 'Alumno', d: 'Tareas, notas y carné', I: IlusMochila, f: 'bg-sky-100' },
  docente: { t: 'Docente', d: 'Clases y registro', I: IlusDocente, f: 'bg-lav-100' },
  secretaria: { t: 'Secretaría', d: 'Matrícula y trámites', I: IlusLibros, f: 'bg-lav-100' },
  direccion: { t: 'Dirección', d: 'Panel del colegio', I: IlusDireccion, f: 'bg-mint-100' },
  topico: { t: 'Tópico', d: 'Salud escolar', I: IlusDocente, f: 'bg-coral-100' },
  porteria: { t: 'Portería', d: 'Ingresos y recojo', I: IlusLibros, f: 'bg-peach-100' },
  psicologia: { t: 'Psicología', d: 'Casos e inclusión', I: IlusDocente, f: 'bg-lav-100' },
  comedor: { t: 'Comedor', d: 'Almuerzos y kiosko', I: IlusLibros, f: 'bg-mint-100' },
  movilidad: { t: 'Movilidad', d: 'Ruta escolar', I: IlusMochila, f: 'bg-sky-100' },
}
/** Solo aparece si la persona tiene más de un perfil, por ejemplo docente y apoderado. */
export function Perfil() {
  const { d, dni, param, entrar, ir } = useApp()
  const quien = dni || param
  const roles = perfilesDe(d, quien)
  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto px-6 pb-8 pt-5">
      <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => ir('ingreso')} className="shrink-0 bg-white shadow-sm"><ArrowLeft className="size-5" /></Button>
      <h1 className="mt-6 text-[28px] font-extrabold leading-tight tracking-tight">¿Con qué perfil entras?</h1>
      <p className="mt-2 text-[15px] text-muted">Tu cuenta tiene más de un perfil en el colegio.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {roles.map((r) => {
          const { t, d: x, I, f } = TARJETA[r]
          return (
            <button key={r} type="button" onClick={() => entrar(quien, r)} className="flex flex-col items-start rounded-3xl bg-white p-3 text-left shadow-sm">
              <span className={`flex h-24 w-full items-center justify-center rounded-2xl ${f}`}><I className="h-full w-auto" /></span>
              <span className="mt-3 px-1"><span className="block font-bold">{t}</span><span className="block text-sm text-muted">{x}</span></span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
