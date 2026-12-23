import { useState, type ReactNode } from 'react'
import { Button, Checkbox, Chip, ProgressBar, Label } from '@heroui/react'
import { ArrowLeft, Check, CircleAlert, CircleCheck, Mail, Wand2 } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import * as A from '../dominio/acciones'
import { enumerar, fechaCorta, fechaDoc, fechaMedia, mayus, semilla, soles, soloDigitos, validar } from '../dominio/base'
import { GRADO, GRADOS, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { cuadro2028, seccion2028De } from '../dominio/plan'
import {
  ETAPA, FECHAS_2028, apoderadoPor, costosAdmision, cuotas, dniOcupado, documentosPara, edadAl31Marzo, gradoDe, gradoSugerido, matriculaAbierta, nombreCorto, puedeEvaluarse, revisarGrado, siguienteDe, situacionDe, tarifa, vacantes,
} from '../dominio/reglas'
import type { Alumno, Anio, Apoderado, GradoId, Postulacion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusExito, IlusSede } from '../components/Ilustraciones'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Interruptor, Pantalla, Titulo } from '../components/ui'

// ---------- Asistente de pasos ----------
interface Paso { titulo: string; contenido: ReactNode; falta?: () => boolean }
function Asistente({ titulo, subtitulo, pasos, volver, alTerminar, textoFinal, extra }: { titulo: string; subtitulo?: string; pasos: Paso[]; volver: Ruta; alTerminar: () => void; textoFinal: string; extra?: ReactNode }) {
  const { ir } = useApp()
  const [i, setI] = useState(0)
  const paso = pasos[i]
  const ultimo = i === pasos.length - 1
  const seguir = () => {
    if (paso.falta?.()) {
      setTimeout(() => document.querySelector('#pantalla [data-invalid], #pantalla [data-error]')?.scrollIntoView({ block: 'center' }), 50)
      return
    }
    if (ultimo) return alTerminar()
    setI(i + 1)
    document.getElementById('pantalla')?.scrollTo({ top: 0 })
  }
  return (
    <div className="flex h-full flex-col">
      <header className="px-5 pb-2 pt-5">
        <div className="flex items-center gap-3">
          <Button isIconOnly variant="ghost" aria-label="Volver" onPress={() => (i ? setI(i - 1) : ir(volver))} className="bg-white shadow-sm"><ArrowLeft className="size-5" /></Button>
          <div className="min-w-0 flex-1"><p className="truncate text-lg font-bold leading-tight">{titulo}</p>{subtitulo && <p className="truncate text-sm text-muted">{subtitulo}</p>}</div>
          {i === 0 && extra}
        </div>
        <ProgressBar aria-label="Avance" value={((i + 1) / pasos.length) * 100} size="sm" className="mt-4">
          <Label className="text-sm text-muted">Paso {i + 1} de {pasos.length}</Label>
          <ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track>
        </ProgressBar>
        <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight">{paso.titulo}</h1>
      </header>
      <main id="pantalla" className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6 pt-2">{paso.contenido}</main>
      <footer className="bg-background px-5 pb-6 pt-2"><Button fullWidth size="lg" onPress={seguir}>{ultimo ? textoFinal : 'Continuar'}</Button></footer>
    </div>
  )
}
function Aceptar({ children, valor, onChange, error }: { children: ReactNode; valor: boolean; onChange: (v: boolean) => void; error?: boolean }) {
  return (
    <div data-error={error || undefined}>
      <Checkbox isSelected={valor} onChange={onChange} className={`rounded-[20px] bg-white p-3.5 shadow-sm ${error ? 'ring-2 ring-coral-400' : ''}`}>
        <Checkbox.Content className="items-start"><Checkbox.Control className="mt-0.5"><Checkbox.Indicator /></Checkbox.Control><span className="text-sm leading-snug">{children}</span></Checkbox.Content>
      </Checkbox>
      {error && <p className="mt-1 px-2 text-xs font-semibold text-coral-700">Necesitamos tu conformidad para continuar</p>}
    </div>
  )
}
const Mensaje = ({ tono, children, error }: { tono: 'bien' | 'aviso' | 'mal'; children: ReactNode; error?: boolean }) => (
  <p data-error={error || undefined} className={`flex items-start gap-2 rounded-2xl p-3 text-sm ${tono === 'bien' ? 'bg-mint-100 text-mint-700' : tono === 'aviso' ? 'bg-peach-100 text-peach-700' : 'bg-coral-100 text-coral-700'}`}>
    {tono === 'bien' ? <CircleCheck className="mt-0.5 size-4" aria-hidden="true" /> : <CircleAlert className="mt-0.5 size-4" aria-hidden="true" />}<span>{children}</span>
  </p>
)

const PARENTESCOS = ['Madre', 'Padre', 'Abuelo', 'Abuela', 'Tutor legal', 'Otro familiar']
const VACIO = { anio: '2027', nacimiento: '', grado: '', sede: '', procedencia: '', nombres: '', apellidos: '', dni: '', sexo: '', nee: false }

/** Formulario de matrícula de un alumno nuevo. Lo usan las familias desde la web y secretaría en ventanilla. */
export function Postular() {
  const { d, ir, hacer, sesion, rol, dni, multiSede, nombreColegio } = useApp()
  const oficina = !!sesion && (rol === 'secretaria' || rol === 'direccion')
  const conCuenta = sesion && rol === 'apoderado' ? apoderadoPor(d, dni) : undefined
  const [f, setF] = useState({ ...VACIO, anio: String(d.anio) })
  const [a, setA] = useState<Apoderado>(conCuenta ?? { dni: '', nombres: '', apellidos: '', parentesco: 'Madre', celular: '', correo: '', direccion: '' })
  const [archivos, setArchivos] = useState<Record<string, string>>({})
  const [acepta, setAcepta] = useState({ regl: false, datos: false })
  const [visto, setVisto] = useState<Record<number, boolean>>({})
  const [codigo, setCodigo] = useState('')
  const p = (x: Partial<typeof VACIO>) => setF({ ...f, ...x })

  const anio = Number(f.anio) as Anio
  const grados = GRADOS.filter((g) => d.config.niveles[g.nivel])
  const sede = f.sede || d.config.sedes[0].id
  const conFecha = /^\d{4}-\d{2}-\d{2}$/.test(f.nacimiento) && f.nacimiento > '2005-01-01' && f.nacimiento < d.hoy
  const sugerido = conFecha ? gradoSugerido(f.nacimiento, anio) : null
  const grado = (f.grado || (sugerido && grados.some((g) => g.id === sugerido) ? sugerido : '')) as GradoId | ''
  const rev = conFecha && grado ? revisarGrado(f.nacimiento, grado, anio) : {}
  const vac = grado ? vacantes(d, anio, sede, grado) : null
  const libres = vac ? vac.libres + (f.nee ? vac.inclusion : 0) : 0
  const costos = grado ? costosAdmision(d, grado, anio) : null
  const vieneDeOtro = !!grado && GRADO[grado].edad > 6
  const docs = grado ? documentosPara(grado, a.parentesco, f.nee) : []

  const e1 = {
    nacimiento: !f.nacimiento ? 'Indica la fecha de nacimiento' : !conFecha ? 'Revisa la fecha' : edadAl31Marzo(f.nacimiento, anio) < 3 ? (revisarGrado(f.nacimiento, 'I3', anio).error ?? '') : '',
    grado: !grado ? 'Elige el grado' : (rev.error ?? ''),
    procedencia: vieneDeOtro && f.procedencia.trim().length < 3 ? 'Indica de qué colegio viene' : '',
  }
  const e2 = {
    nombres: validar.texto(f.nombres, 'los nombres'), apellidos: f.apellidos.trim().split(/\s+/).length < 2 ? 'Escribe los dos apellidos' : validar.texto(f.apellidos, 'los apellidos'),
    dni: validar.dni(f.dni) || dniOcupado(d, f.dni), sexo: f.sexo ? '' : 'Elige una opción',
  }
  const e3 = {
    dni: validar.dni(a.dni) || (a.dni === f.dni ? 'No puede ser el mismo DNI del alumno' : ''), nombres: validar.texto(a.nombres, 'los nombres'), apellidos: validar.texto(a.apellidos, 'los apellidos'),
    celular: validar.celular(a.celular), correo: validar.correo(a.correo), direccion: a.direccion.trim().length < 6 ? 'Escribe la dirección' : '',
  }
  const falta = (n: number, e: Record<string, string>) => () => { setVisto((v) => ({ ...v, [n]: true })); return Object.values(e).some(Boolean) }
  const err = (n: number, t: string) => (visto[n] ? t : '')

  const ejemplo = () => {
    const n = d.corr.adm
    setF({ ...VACIO, anio: String(d.anio), nacimiento: `${d.anio - 10}-09-10`, grado: 'P4', sede: d.config.sedes[0].id, procedencia: 'I.E. San Gabriel', nombres: ['Lucía Belén', 'Mauricio', 'Ivanna', 'Rodrigo Said'][n % 4], apellidos: ['Torres Vega', 'Salinas Prado', 'Cueva Ramírez'][n % 3], dni: String(99600000 + n), sexo: n % 2 ? 'F' : 'M' })
    if (!conCuenta) setA({ dni: String(98600000 + n), nombres: 'Ana María', apellidos: 'Vega Ruiz', parentesco: 'Madre', celular: `9000200${String(n).padStart(2, '0')}`, correo: `ana.vega${n}@correo.example`, direccion: 'Av. San Luis 1840, San Borja' })
    setArchivos({ 'dni-alumno': 'dni-alumno.jpg', 'dni-apoderado': 'dni-apoderado.jpg' })
  }
  const enviar = () => {
    const c = hacer((x) => A.postular(x, {
      anio, grado: grado as GradoId, sede, procedencia: vieneDeOtro ? f.procedencia : '', nee: f.nee, archivos, apoderado: a, hermano: conCuenta ? dni : undefined,
      alumno: { dni: f.dni, nombres: f.nombres, apellidos: f.apellidos, sexo: f.sexo as 'F' | 'M', nacimiento: f.nacimiento },
    }, oficina ? 'secretaría' : 'web'))
    if (c) { if (oficina) ir('admision', c); else setCodigo(c) }
  }

  if (codigo) {
    return (
      <div className="no-scrollbar flex h-full flex-col items-center overflow-y-auto px-7 pb-8 pt-12 text-center">
        <IlusExito className="h-36" />
        <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight">Postulación enviada</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">Secretaría revisará los documentos y te escribirá a {a.correo}. Guarda este código:</p>
        <p className="mt-4 rounded-2xl bg-lav-100 px-6 py-3 text-xl font-extrabold tabular">{codigo}</p>
        <p className="mt-4 text-sm text-muted">Para seguir la prueba, entra como <b>Nelly Cáceres (Secretaría)</b> y abre Matrícula: la postulación ya está en su bandeja.</p>
        <div className="mt-auto flex w-full flex-col gap-2 pt-8">
          <Button fullWidth size="lg" onPress={() => ir('seguimiento', codigo)}>Ver el avance</Button>
          <Button fullWidth size="lg" variant="secondary" className="bg-white" onPress={() => ir(sesion ? 'inicio' : 'bienvenida')}>Volver al inicio</Button>
        </div>
      </div>
    )
  }

  const pasos: Paso[] = [
    {
      titulo: 'Año, edad y grado', falta: falta(1, e1),
      contenido: (
        <div className="flex flex-col gap-4">
          {d.anio === 2027 && <Botonera etiqueta="¿Cuándo empezaría?" cols={2} valor={f.anio} onChange={(v) => p({ anio: v, grado: '' })} opciones={[{ id: '2027', t: 'Este año (2027)' }, { id: '2028', t: 'Marzo de 2028' }]} />}
          <Campo id="m-nac" label="Fecha de nacimiento del alumno" tipo="date" valor={f.nacimiento} onChange={(v) => p({ nacimiento: v, grado: '' })} min="2008-01-01" max={d.hoy} error={err(1, e1.nacimiento)} ayuda={conFecha ? `Al 31 de marzo de ${anio} ${anio === 2027 ? 'tenía' : 'tendrá'} ${edadAl31Marzo(f.nacimiento, anio)} años.` : 'La edad se cuenta al 31 de marzo del año escolar.'} />
          <Elegir label={anio === d.anio ? 'Grado que cursa' : 'Grado para 2028'} valor={grado} onChange={(v) => p({ grado: v })} opciones={grados.map((g) => ({ id: g.id, t: g.nivel === 'inicial' ? `${g.nombre} de inicial` : g.nombre }))} />
          {(rev.error || (visto[1] && e1.grado)) && <Mensaje tono="mal" error>{e1.grado}</Mensaje>}
          {rev.aviso && <Mensaje tono="aviso">{rev.aviso}</Mensaje>}
          {vieneDeOtro && <Campo id="m-proc" label="Colegio de procedencia" valor={f.procedencia} onChange={(v) => p({ procedencia: v })} error={err(1, e1.procedencia)} placeholder="Nombre del colegio actual" />}
          {multiSede && (
            <div>
              <p className="mb-2 text-sm font-medium">Sede</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Sede">
                {d.config.sedes.map((s) => (
                  <button key={s.id} type="button" role="radio" aria-checked={sede === s.id} onClick={() => p({ sede: s.id })} className={`flex flex-col items-center rounded-[20px] bg-white p-2 pb-3 text-center shadow-sm outline-2 ${sede === s.id ? 'outline outline-accent' : 'outline-transparent'}`}>
                    <IlusSede color={s.color} className="h-12 w-14" /><span className="text-sm font-semibold leading-tight">{s.nombre.replace('Sede ', '')}</span><span className="text-xs text-muted">{s.distrito}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="rounded-[20px] bg-white p-3.5 shadow-sm"><Interruptor titulo="Requiere apoyos por discapacidad" descripcion="Cada aula reserva 2 vacantes para inclusión" isSelected={f.nee} onChange={(v) => p({ nee: v })} /></div>
          {vac && !rev.error && (libres > 0 ? <Mensaje tono="bien">{libres === 1 ? 'Queda 1 vacante' : `Hay ${libres} vacantes`} en {GRADO[grado as GradoId].nombre}.</Mensaje> : <Mensaje tono="aviso">No quedan vacantes en este grado y sede. Puedes postular y quedar en lista de espera.</Mensaje>)}
        </div>
      ),
    },
    {
      titulo: 'Datos del alumno', falta: falta(2, e2),
      contenido: (
        <div className="flex flex-col gap-4">
          <Campo id="m-nom" label="Nombres" valor={f.nombres} onChange={(v) => p({ nombres: v })} error={err(2, e2.nombres)} placeholder="Como figuran en el DNI" />
          <Campo id="m-ape" label="Apellidos" valor={f.apellidos} onChange={(v) => p({ apellidos: v })} error={err(2, e2.apellidos)} placeholder="Paterno y materno" />
          <Campo id="m-dni" label="DNI del alumno" valor={f.dni} onChange={(v) => p({ dni: soloDigitos(v, 8) })} modo="numeric" error={f.dni.length === 8 ? e2.dni : err(2, e2.dni)} placeholder="8 dígitos" />
          <div>
            <Botonera etiqueta="Sexo" cols={2} valor={f.sexo} onChange={(v) => p({ sexo: v })} opciones={[{ id: 'F', t: 'Femenino' }, { id: 'M', t: 'Masculino' }]} />
            {visto[2] && e2.sexo && <p data-error className="mt-1.5 text-xs font-semibold text-coral-700">{e2.sexo}</p>}
          </div>
        </div>
      ),
    },
    {
      titulo: 'Datos del apoderado', falta: conCuenta ? undefined : falta(3, e3),
      contenido: conCuenta ? (
        <div className="flex flex-col gap-3"><p className="text-[15px] text-muted">Usaremos los datos de tu cuenta.</p><Datos2 filas={[['Nombre', `${a.nombres} ${a.apellidos}`], ['DNI', a.dni], ['Celular', a.celular], ['Correo', a.correo]]} /></div>
      ) : (
        <div className="flex flex-col gap-4">
          <Elegir label="Parentesco" valor={a.parentesco} onChange={(v) => setA({ ...a, parentesco: v })} opciones={PARENTESCOS.map((x) => ({ id: x, t: x }))} />
          {!['Madre', 'Padre'].includes(a.parentesco) && <Mensaje tono="aviso">Pediremos un documento que acredite que representas al alumno.</Mensaje>}
          <Campo id="m-adni" label="DNI" valor={a.dni} onChange={(v) => setA({ ...a, dni: soloDigitos(v, 8) })} modo="numeric" error={err(3, e3.dni)} placeholder="8 dígitos" />
          <Campo id="m-anom" label="Nombres" valor={a.nombres} onChange={(v) => setA({ ...a, nombres: v })} error={err(3, e3.nombres)} />
          <Campo id="m-aape" label="Apellidos" valor={a.apellidos} onChange={(v) => setA({ ...a, apellidos: v })} error={err(3, e3.apellidos)} />
          <Campo id="m-acel" label="Celular" valor={a.celular} onChange={(v) => setA({ ...a, celular: soloDigitos(v, 9) })} modo="tel" error={err(3, e3.celular)} placeholder="9 dígitos" />
          <Campo id="m-acor" label="Correo" valor={a.correo} onChange={(v) => setA({ ...a, correo: v.trim() })} modo="email" error={err(3, e3.correo)} placeholder="nombre@correo.com" />
          <Campo id="m-adir" label="Dirección" valor={a.direccion} onChange={(v) => setA({ ...a, direccion: v })} error={err(3, e3.direccion)} placeholder="Calle, número y distrito" />
        </div>
      ),
    },
    {
      titulo: 'Documentos',
      contenido: (
        <div className="flex flex-col gap-2.5">
          <p className="text-[15px] text-muted">Si te falta alguno, puedes continuar: se firma una declaración jurada y se regulariza después.</p>
          {docs.map((x) => <Archivo key={x.id} nombre={x.nombre} valor={archivos[x.id] ?? ''} onChange={(v) => setArchivos({ ...archivos, [x.id]: v })} />)}
          <p className="mt-1 text-xs text-muted">En la prueba solo se guarda el nombre del archivo. No subas documentos reales.</p>
        </div>
      ),
    },
    {
      titulo: 'Revisa y confirma', falta: () => { setVisto((v) => ({ ...v, 5: true })); return !acepta.regl || !acepta.datos },
      contenido: grado ? (
        <div className="flex flex-col gap-3">
          <Datos2 filas={[
            ['Alumno', `${f.nombres} ${f.apellidos}`], ['DNI', f.dni], ['Nacimiento', conFecha ? fechaDoc(f.nacimiento) : ''], ['Grado', `${GRADO[grado].nombre} · ${anio}`], ['Sede', d.config.sedes.find((s) => s.id === sede)?.nombre], ['Viene de', vieneDeOtro ? f.procedencia : ''],
            ['Apoderado', `${a.nombres} ${a.apellidos}`], ['Contacto', a.celular], ['Documentos', `${docs.filter((x) => archivos[x.id]).length} de ${docs.length}`],
          ]} />
          {costos && !costos.informados ? <Mensaje tono="aviso">El colegio informa los costos 2028 por escrito hasta el {fechaMedia(FECHAS_2028.costos)}. Puedes postular desde ahora; pagas después, si eres admitido y cuando abra la matrícula.</Mensaje> : costos ? (
            <div className="rounded-[24px] bg-lav-100 p-4 text-sm">
              <p className="text-base font-bold">Costos {anio}</p>
              {([['Cuota de ingreso (una sola vez)', costos.ingreso], ['Matrícula', costos.matricula], ['Pensión mensual', costos.pension]] as const).map(([t, m]) => <p key={t} className="mt-1.5 flex justify-between gap-3"><span>{t}</span><b className="tabular">{soles(m)}</b></p>)}
              <p className="mt-2 text-xs text-muted">Se paga solo si es admitido. La matrícula no supera una pensión y no hay otros cobros obligatorios.</p>
            </div>
          ) : <Mensaje tono="bien">La matrícula en el colegio público es gratuita.</Mensaje>}
          <Mensaje tono="bien">{conFecha && puedeEvaluarse(grado, f.nacimiento, anio) ? 'Después de revisar los documentos habrá una prueba de ubicación.' : 'En inicial y 1.° de primaria no se evalúa al niño: solo hay una reunión informativa con la familia.'}</Mensaje>
          <Aceptar valor={acepta.regl} onChange={(v) => setAcepta({ ...acepta, regl: v })} error={visto[5] && !acepta.regl}>Leí el reglamento interno{costos?.informados ? ' y la información de costos' : ''}.</Aceptar>
          <Aceptar valor={acepta.datos} onChange={(v) => setAcepta({ ...acepta, datos: v })} error={visto[5] && !acepta.datos}>Autorizo el tratamiento de los datos del alumno para su matrícula (Ley 29733).</Aceptar>
        </div>
      ) : null,
    },
  ]
  return (
    <Asistente titulo="Alumno nuevo" subtitulo={oficina ? 'Registro en secretaría' : nombreColegio} pasos={pasos} volver={oficina ? 'admision' : sesion ? 'inicio' : 'bienvenida'} textoFinal={oficina ? 'Registrar postulación' : 'Enviar postulación'} alTerminar={enviar}
      extra={<Button size="sm" variant="secondary" className="bg-white" onPress={ejemplo}><Wand2 className="size-4" /> Ejemplo</Button>} />
  )
}

// ---------- Seguimiento de la postulación (familia) ----------
export function Pasos({ p }: { p: Postulacion }) {
  const { esPrivada } = useApp()
  const orden = ['recibida', 'citada', 'admitida', 'pagada', 'matriculada']
  const n = p.etapa === 'espera' ? 1 : orden.indexOf(p.etapa)
  const textos = ['Revisión de documentos', p.cita?.tipo === 'ubicacion' || puedeEvaluarse(p.grado, p.alumno.nacimiento, p.anio) ? 'Prueba de ubicación' : 'Reunión con la familia', 'Admisión', ...(esPrivada ? ['Pago de matrícula'] : []), 'Matrícula registrada']
  // Cuántos pasos están completos
  const hechos = n < 0 ? 0 : p.etapa === 'recibida' ? 0 : p.etapa === 'citada' || p.etapa === 'espera' ? 1 : p.etapa === 'admitida' ? 3 : p.etapa === 'pagada' ? (esPrivada ? 4 : 3) : textos.length
  return (
    <ol className="flex flex-col gap-2.5">
      {textos.map((t, i) => (
        <li key={t} className="flex items-center gap-3">
          <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i < hechos ? 'bg-accent text-white' : i === hechos ? 'bg-lav-200 text-lav-700' : 'bg-lav-50 text-muted'}`}>{i < hechos ? <Check className="size-4" aria-hidden="true" /> : i + 1}</span>
          <span className={i === hechos ? 'font-bold' : i < hechos ? 'text-muted' : ''}>{t}{i === 1 && p.cita && hechos === 1 ? <span className="block text-sm font-normal text-muted">{mayus(fechaMedia(p.cita.fecha))}, {p.cita.hora}</span> : null}</span>
        </li>
      ))}
    </ol>
  )
}

export function Seguimiento() {
  const { d, sesion, rol, dni, param, ir, hacer } = useApp()
  const [codigo, setCodigo] = useState(param)
  const [doc, setDoc] = useState('')
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState('')
  const [pagar, setPagar] = useState(false)
  const [info, setInfo] = useState<Doc | null>(null)
  // Con la sesión de la familia no hace falta escribir el código
  const mias = sesion && rol === 'apoderado' ? d.postulaciones.filter((x) => x.apoderado.dni === dni) : []
  const p = mias.find((x) => x.codigo === param) ?? mias[0] ?? d.postulaciones.find((x) => x.codigo === abierto)
  const buscar = () => {
    const x = d.postulaciones.find((y) => y.codigo === codigo.trim().toUpperCase() && y.apoderado.dni === doc)
    if (x) { setAbierto(x.codigo); setError('') } else setError('No encontramos una postulación con ese código y DNI')
  }
  const volver = () => (abierto ? setAbierto('') : ir(sesion ? 'inicio' : 'bienvenida'))
  const cab = (t: string) => (
    <header className="flex items-center gap-3 px-5 pb-3 pt-5"><Button isIconOnly variant="ghost" aria-label="Volver" onPress={volver} className="bg-white shadow-sm"><ArrowLeft className="size-5" /></Button><p className="text-lg font-bold">{t}</p></header>
  )
  if (!p) {
    return (
      <div className="flex h-full flex-col">
        {cab('Consultar postulación')}
        <form className="flex flex-col gap-4 px-5 pt-2" onSubmit={(e) => { e.preventDefault(); buscar() }}>
          <Campo id="s-cod" label="Código de postulación" valor={codigo} onChange={(v) => { setCodigo(v.toUpperCase()); setError('') }} placeholder="ADM-2027-0007" />
          <Campo id="s-dni" label="DNI del apoderado" valor={doc} onChange={(v) => { setDoc(soloDigitos(v, 8)); setError('') }} modo="numeric" placeholder="8 dígitos" error={error} />
          <Button type="submit" size="lg" fullWidth>Consultar</Button>
          <p className="text-sm text-muted">Ejemplo para la prueba: código <b>ADM-2027-0005</b> y DNI <b>98900005</b>.</p>
        </form>
      </div>
    )
  }
  const costos = costosAdmision(d, p.grado, p.anio)
  const abre = matriculaAbierta(d, p.anio)
  const correos = d.avisos.filter((x) => x.para === p.apoderado.dni && x.canal === 'correo')
  return (
    <div className="flex h-full flex-col">
      {cab('Mi postulación')}
      <main id="pantalla" className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">
        <div className="rounded-[28px] bg-lav-100 p-5">
          <Chip size="sm" variant="primary" color={ETAPA[p.etapa].c}>{ETAPA[p.etapa].t}</Chip>
          <p className="mt-2 text-[24px] font-extrabold leading-tight">{nombreCorto(p.alumno)}</p>
          <p className="text-sm text-muted">{GRADO[p.grado].nombre} · {p.anio} · {p.codigo}</p>
          {p.motivo && ['espera', 'no-admitida', 'desistida'].includes(p.etapa) && <p className="mt-2 text-sm">{p.motivo}</p>}
          {p.etapa === 'admitida' && costos && (abre.abierta ? <Button fullWidth size="lg" className="mt-4" onPress={() => setPagar(true)}>Pagar {soles(costos.total)}</Button> : <p className="mt-3 text-sm">Tu vacante está separada. {abre.motivo}</p>)}
          {d.plan.informado && p.anio > d.anio && <Button fullWidth variant="secondary" className="mt-3 bg-white" onPress={() => setInfo({ tipo: 'informacion-2028' })}>Ver la información 2028</Button>}
          {p.etapa === 'pagada' && <p className="mt-3 text-sm">Listo de tu lado. Secretaría asignará la sección y registrará la matrícula.</p>}
          {p.etapa === 'matriculada' && !sesion && <Button fullWidth size="lg" className="mt-4" onPress={() => ir('ingreso')}>Entrar con mi cuenta</Button>}
        </div>
        {!['no-admitida', 'desistida'].includes(p.etapa) && <><Titulo>Avance</Titulo><div className="rounded-[24px] bg-white p-4 shadow-sm"><Pasos p={p} /></div></>}
        <Titulo>Documentos</Titulo>
        <div className="flex flex-col gap-2">
          {p.docs.map((x) =>
            (x.estado === 'falta' || x.estado === 'observado') && !['matriculada', 'no-admitida', 'desistida'].includes(p.etapa) ? (
              <Archivo key={x.id} nombre={x.nombre} valor="" ayuda={x.estado === 'observado' ? `Observado: ${x.obs}` : 'Pendiente: puedes subirlo ahora'} onChange={(v) => v && hacer((y) => A.documento(y, p.codigo, x.id, 'entregado', 'Familia', { archivo: v }), 'Documento enviado')} />
            ) : (
              <div key={x.id} className="flex items-center gap-3 rounded-[20px] bg-white p-3.5 text-sm shadow-sm"><span className="flex-1 font-semibold">{x.nombre}</span><Chip size="sm" variant="soft" color={x.estado === 'validado' ? 'success' : x.estado === 'falta' ? 'warning' : 'default'}>{x.estado === 'validado' ? 'Conforme' : x.estado === 'falta' ? 'Por regularizar' : 'En revisión'}</Chip></div>
            ))}
        </div>
        {correos.length > 0 && (
          <>
            <Titulo>Correos que recibe la familia</Titulo>
            <div className="flex flex-col gap-2">
              {correos.map((x) => <div key={x.id} className="flex gap-3 rounded-[20px] bg-white p-3.5 shadow-sm"><Mail className="mt-0.5 size-5 text-lav-600" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm"><b className="block">{x.titulo}</b><span className="text-muted">{x.detalle}</span></span></div>)}
            </div>
            <p className="mt-2 text-xs text-muted">Simulación: en la prueba no se envían correos.</p>
          </>
        )}
      </main>
      <Documento doc={info} cerrar={() => setInfo(null)} />
      {costos && (
        <HojaPago abierta={pagar} cerrar={() => setPagar(false)} titulo="Cuota de ingreso y matrícula" detalle={`${nombreCorto(p.alumno)} · ${p.codigo}`} total={costos.total} codigo={String(10000000 + (semilla(p.codigo) % 89999999))}
          pagar={(m) => { if (hacer((x) => A.pagarAdmision(x, p.codigo, m), 'Pago registrado', (b) => `Boletas ${b.join(' y ')}`)) setPagar(false) }} />
      )}
    </div>
  )
}

// ---------- Ratificación 2028 (familia) ----------
function Costos28({ hijos }: { hijos: Alumno[] }) {
  const { d } = useApp()
  const l = hijos.map((h) => ({ h, g: siguienteDe(d, h) })).filter((x) => x.g)
  if (!l.length) return null
  return (
    <div className="rounded-[24px] bg-lav-100 p-4 text-sm"><p className="text-base font-bold">Costos 2028</p>
      {l.map(({ h, g }) => { const t = tarifa(d, g!.nivel, 2028); const hoy = tarifa(d, gradoDe(d, h).nivel, 2027).pension; return <div key={h.id} className="mt-2"><p className="flex justify-between gap-3"><span>{h.nombres} · {NIVEL_NOMBRE[g!.nivel].toLowerCase()}</span><b className="tabular">{soles(t.pension)} al mes</b></p><p className="text-xs text-muted">Matrícula {soles(t.matricula)}{t.pension !== hoy ? ` · hoy paga ${soles(hoy)}` : ''}</p></div> })}
      <p className="mt-2 text-xs text-muted">Son 10 pensiones, de marzo a diciembre. Quienes continúan no pagan cuota de ingreso.</p></div>
  )
}
export function Ratificacion() {
  const { d, hijos, dni, esPrivada, hacer, ir, ver } = useApp()
  const apo = apoderadoPor(d, dni)!
  const [si, setSi] = useState<Record<string, boolean>>(Object.fromEntries(hijos.map((h) => [h.id, d.ratificaciones[h.id]?.continua ?? true])))
  const [c, setC] = useState({ celular: apo.celular, correo: apo.correo, direccion: apo.direccion })
  const [ok, setOk] = useState(false)
  const [visto, setVisto] = useState<Record<number, boolean>>({})
  const hechas = hijos.filter((h) => d.ratificaciones[h.id])
  const [cambiar, setCambiar] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  const inf = !esPrivada || !!d.plan.costosInformados
  const abre = matriculaAbierta(d, 2028)
  const m28 = hijos.map((h) => ({ h, c: cuotas(d, h).find((x) => x.id === 'm28') }))
  const porMatricular = m28.filter((x) => x.c && !x.c.pago && x.c.estado !== 'cubierto').map((x) => x.h)
  const pagada = m28.some((x) => x.c?.pago)
  const conDeuda = hijos.filter((h) => si[h.id] && cuotas(d, h).some((x) => x.estado === 'vencido'))
  const e2 = { celular: validar.celular(c.celular), correo: validar.correo(c.correo), direccion: c.direccion.trim().length < 6 ? 'Escribe la dirección' : '' }

  if (d.anio > 2027) return <Pantalla encabezado={<Encabezado titulo="Matrícula" />}><div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center shadow-sm"><IlusExito className="h-28" /><p className="mt-3 text-xl font-extrabold">Año 2028 en curso</p><p className="mt-1 text-sm text-muted">La matrícula 2029 se abriría en noviembre, después de informar los costos. La prueba llega hasta el cierre de 2028.</p></div></Pantalla>
  if (hechas.length === hijos.length && hijos.length > 0 && !cambiar) {
    return (
      <Pantalla encabezado={<Encabezado titulo="Matrícula 2028" />}>
        <div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-7 text-center shadow-sm">
          <IlusExito className="h-28" />
          <p className="mt-3 text-xl font-extrabold">Decisión registrada</p>
          <p className="text-sm text-muted">Código {d.ratificaciones[hijos[0].id].codigo} · {fechaCorta(d.ratificaciones[hijos[0].id].fecha)}</p>
          <div className="mt-4 w-full"><Datos2 filas={hijos.map((h) => [h.nombres, d.ratificaciones[h.id].continua ? `Continúa en ${siguienteDe(d, h)?.nombre ?? 'egresa'}` : 'No continúa'])} /></div>
          <p className="mt-3 text-sm text-muted">{esPrivada ? (inf ? abre.motivo || (porMatricular.length ? 'La matrícula 2028 ya está abierta.' : 'Matrícula 2028 pagada.') : `El colegio informa los costos 2028 hasta el ${fechaMedia(FECHAS_2028.costos)}. Si no estás de acuerdo, puedes cambiar tu decisión.`) : `La matrícula es gratuita. ${abre.motivo}`}</p>
          {porMatricular.length > 0 && <Button fullWidth size="lg" className="mt-4" onPress={() => { ver({ hijo: porMatricular[0].id }); ir('pagos') }}>Pagar la matrícula de {porMatricular[0].nombres}</Button>}
          {!pagada && <Button className="mt-4" variant="secondary" onPress={() => setCambiar(true)}>Cambiar mi decisión</Button>}
        </div>
        {esPrivada && inf && <div className="mt-3"><Costos28 hijos={hijos.filter((h) => d.ratificaciones[h.id].continua)} /></div>}
        {d.plan.informado && (
          <>
            <Titulo>Su lugar en 2028</Titulo>
            <div className="flex flex-col gap-2">{hijos.map((h) => { const s = seccion2028De(d, h.id); if (!s) return null; const t = empleado(cuadro2028(d, s.sede).tutor[s.id]); return <Fila key={h.id} icono={h.nombres[0]} titulo={`${h.nombres}: ${GRADO[s.grado].nivel === 'inicial' ? s.nombre : `${GRADO[s.grado].nombre} ${s.letra}`}`} detalle={`${s.aula}${t && !t.dni.startsWith('plaza') ? ` · tutoría de ${nombreCorto(t)}` : ''}`} /> })}</div>
            <div className="mt-3 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => ir('horario')}>Ver horario</Button><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'informacion-2028' })}>Información 2028</Button></div>
          </>
        )}
        <Documento doc={doc} cerrar={() => setDoc(null)} />
      </Pantalla>
    )
  }
  const pasos: Paso[] = [
    {
      titulo: '¿Quiénes continúan en 2028?', falta: () => conDeuda.length > 0,
      contenido: (
        <div className="flex flex-col gap-2.5">
          {hijos.map((h) => {
            const sig = siguienteDe(d, h)
            return (
              <Checkbox key={h.id} isSelected={si[h.id]} isDisabled={!sig} onChange={(v) => setSi({ ...si, [h.id]: v })} className={`rounded-[22px] p-4 shadow-sm ${si[h.id] ? 'bg-lav-100' : 'bg-white'}`}>
                <Checkbox.Content className="w-full"><span className="min-w-0 flex-1"><span className="block font-bold">{nombreCorto(h)}</span><span className="block text-sm text-muted">{gradoDe(d, h).nombre} → {sig?.nombre ?? 'egresa este año'}{situacionDe(d, h).estado === 'recuperacion' ? ', si aprueba la recuperación' : situacionDe(d, h).condicional ? ', matrícula condicional' : ''}</span></span><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content>
              </Checkbox>
            )
          })}
          {conDeuda.length > 0 && <Mensaje tono="mal" error>{enumerar(conDeuda.map((h) => h.nombres))} {conDeuda.length > 1 ? 'tienen' : 'tiene'} pensiones vencidas. Para reservar 2028, paga o pide un acuerdo de pago; este año {conDeuda.length > 1 ? 'siguen' : 'sigue'} estudiando con normalidad. <button type="button" className="font-bold underline" onClick={() => { ver({ hijo: conDeuda[0].id }); ir('pagos') }}>Ir a Pagos</button></Mensaje>}
          <p className="text-sm text-muted">Si alguno no continúa, su vacante se libera para otra familia.</p>
        </div>
      ),
    },
    {
      titulo: 'Confirma tus datos', falta: () => { setVisto({ ...visto, 2: true }); return Object.values(e2).some(Boolean) },
      contenido: (
        <div className="flex flex-col gap-4">
          <Campo id="r-cel" label="Celular" valor={c.celular} onChange={(v) => setC({ ...c, celular: soloDigitos(v, 9) })} modo="tel" error={visto[2] ? e2.celular : ''} />
          <Campo id="r-cor" label="Correo" valor={c.correo} onChange={(v) => setC({ ...c, correo: v })} modo="email" error={visto[2] ? e2.correo : ''} />
          <Campo id="r-dir" label="Dirección" valor={c.direccion} onChange={(v) => setC({ ...c, direccion: v })} error={visto[2] ? e2.direccion : ''} />
        </div>
      ),
    },
    {
      titulo: 'Revisa y confirma', falta: () => { setVisto({ ...visto, 3: true }); return !ok },
      contenido: (
        <div className="flex flex-col gap-3">
          <Datos2 filas={hijos.map((h) => [h.nombres, si[h.id] ? (siguienteDe(d, h)?.nombre ?? '') : 'No continúa'])} />
          {esPrivada && !inf && <Mensaje tono="aviso">El colegio informa los costos 2028 por escrito hasta el {fechaMedia(FECHAS_2028.costos)}. Con esos montos podrás cambiar tu decisión.</Mensaje>}
          {esPrivada && inf && <Costos28 hijos={hijos.filter((h) => si[h.id])} />}
          <Aceptar valor={ok} onChange={setOk} error={visto[3] && !ok}>{inf && esPrivada ? 'Leí el reglamento interno y los costos 2028.' : 'Leí el reglamento interno.'}</Aceptar>
        </div>
      ),
    },
  ]
  return <Asistente titulo="Matrícula 2028" pasos={pasos} volver="inicio" textoFinal="Confirmar" alTerminar={() => { if (hacer((x) => A.ratificar(x, dni, si, c), 'Decisión registrada', (k) => `Código ${k}`)) { setCambiar(false); ir('matricula') } }} />
}
