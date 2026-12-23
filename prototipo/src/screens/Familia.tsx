import { useState } from 'react'
import { Accordion, Alert, Button, Chip } from '@heroui/react'
import {
  BookOpen, CalendarClock, Check, ChevronLeft, ChevronRight, ClipboardSignature, Clock3, Download, FileText, GraduationCap, IdCard, Info, Megaphone, UserPlus, Wallet,
} from 'lucide-react'
import { useApp } from '../store'
import { AvisoTutoria } from './Tutoria'
import { ajuste, apoyosLibreta } from '../dominio/inclusion'
import * as A from '../dominio/acciones'
import { diaSemana, esLectivo, fechaCorta, fechaLarga, fechaMedia, iso, lectivosEntre, mayus, mesEscolar, nombreMes, partes, relativa, siguienteLectivo, soles, sumarDias, sumarHabiles, ultimoDia } from '../dominio/base'
import { CONDUCTA, GRADO } from '../dominio/catalogo'
import { confirmarLibreta } from '../dominio/cierre'
import { tardanzasDe } from '../dominio/disciplina'
import {
  LETRA_TEXTO, NE, SITUACION, alumnoActual, areasDe, cierreDe, comentarioDe, conductaAnual, cuotas, dondeEstudia, fechasCierre, gradoDe, libretaRevisada, marcaDe, nombreCorto,
  nombrePeriodo, notaArea, notaDe, periodoActual, periodos, promedio, racha, recuperacionDe, resumenAsistencia, siguienteDe, situacionDe, ultimoCerrado, versionLibreta,
} from '../dominio/reglas'
import { leyo, meLlega, porResponder } from '../dominio/comunicados'
import { mensajesNuevos } from '../dominio/mensajes'
import { pendientesDe } from '../dominio/tareas'
import type { Alumno, Datos, EstadoAsistencia } from '../dominio/tipos'
import { CuentaCerrada } from './Pagos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusDiana, IlusFamilia } from '../components/Ilustraciones'
import { IconoComunicado, colorComunicado } from './Comunicados'
import { FichasPorConfirmar, UrgenteSalud } from './Ficha'
import { AvisoBiblioteca } from './Biblioteca'
import { AvisoMovilidad } from './Movilidad'
import { AvisoPuestos, EnlacePuestos } from './Puestos'
import { CarpetaFamilia, HijosDe2027 } from './Apertura'
import { Anillo, Archivo, Botonera, Campo, Encabezado, EtiquetaEstado, Fila, Hoja, LITERAL, Nota, Pantalla, Pastillas, SelectorHijo, TONO, Titulo, Vacio } from '../components/ui'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const ESTILO_DIA: Record<EstadoAsistencia, string> = {
  presente: 'bg-accent text-white',
  tardanza: 'bg-peach-400 text-ink',
  falta: 'bg-coral-400 text-white',
  justificada: 'bg-lav-100 text-lav-600 ring-2 ring-inset ring-lav-300',
}

// ---------- Inicio (familia) ----------
export function InicioFamilia() {
  const { d, alumno: a, yo, dni, rol, ir, esPrivada, hijos } = useApp()
  const post = d.postulaciones.filter((p) => p.apoderado.dni === dni && p.etapa !== 'matriculada')
  const saludo = (
    <>
      <p className="text-sm font-medium text-muted">{mayus(fechaLarga(d.hoy))}</p>
      <h1 className="mb-4 mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {yo.nombres.split(' ')[0]}</h1>
    </>
  )
  const postulaciones = post.map((p) => (
    <Fila key={p.codigo} icono={<UserPlus className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Postulación de ${p.alumno.nombres}`} detalle={`${GRADO[p.grado].nombre} · ${p.etapa === 'admitida' ? 'falta el pago' : 'en proceso'}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('seguimiento', p.codigo)} />
  ))
  if (!a) {
    return (
      <Pantalla encabezado={<Encabezado />}>
        {saludo}
        <CuentaCerrada />
        <HijosDe2027 />
        {post.length > 0 && <div className="mb-3 flex items-center gap-3 rounded-[28px] bg-lav-100 p-5"><div className="flex-1"><p className="text-xl font-extrabold leading-tight">Te damos la bienvenida</p><p className="mt-1 text-sm text-muted">Cuando se complete la matrícula verás aquí la asistencia, las notas y los pagos.</p></div><IlusFamilia className="h-24 w-24 shrink-0" /></div>}
        <div className="flex flex-col gap-2">{postulaciones}</div>
      </Pantalla>
    )
  }
  const pend = pendientesDe(d, a)
  const coms = d.comunicados.filter((c) => meLlega(d, c, dni, rol))
  const responder = coms.filter((c) => porResponder(d, c, dni))
  const mensajes = mensajesNuevos(d, dni)
  const sinLeer = coms.filter((c) => !leyo(d, c, dni))
  const debe = cuotas(d, a).find((c) => c.estado === 'vencido' || c.estado === 'pendiente')
  const lunes = sumarDias(d.hoy, 1 - (diaSemana(d.hoy) || 7))
  const semana = [0, 1, 2, 3, 4].map((n) => sumarDias(lunes, n))
  const hoy = marcaDe(d, a, d.hoy)
  const ultimo = ultimoCerrado(d, a.seccion)
  const cerrado = Math.max(0, ultimo)
  const libreta = ultimo >= 0 && a.ingreso <= periodos(d)[ultimo].hasta && !libretaRevisada(d, a, ultimo)
  const lit = gradoDe(d, a).escala === 'literal'
  const pr = promedio(d, a, cerrado)
  const empieza = a.ingreso > d.hoy
  const textoHoy = !esLectivo(d.hoy) ? 'Hoy no hay clases' : !hoy ? 'La asistencia de hoy aún no se registra' : hoy.e === 'presente' ? 'Hoy asistió' : hoy.e === 'tardanza' ? `Hoy llegó tarde, a las ${hoy.h}` : hoy.e === 'falta' ? 'Hoy no asistió' : 'Falta de hoy justificada'

  return (
    <Pantalla encabezado={<Encabezado />}>
      {saludo}
      <SelectorHijo />
      {/* Lo urgente va primero */}
      <div className="mt-4 flex flex-col gap-2 empty:hidden"><UrgenteSalud /><AvisoTutoria /><AvisoPuestos /><AvisoMovilidad /><AvisoBiblioteca /></div>
      {postulaciones.length > 0 && <div className="mt-3 flex flex-col gap-2">{postulaciones}</div>}
      {empieza ? (
        <div className="mt-4 flex items-center gap-3 rounded-[28px] bg-lav-100 p-5">
          <div className="flex-1"><p className="text-sm font-semibold text-lav-600">Matrícula completa</p><p className="mt-1 text-[24px] font-extrabold leading-tight">{a.nombres} empieza {relativa(a.ingreso, d.hoy) === 'mañana' ? 'mañana' : `el ${fechaMedia(a.ingreso)}`}</p><p className="mt-1.5 text-sm text-muted">{dondeEstudia(d, a)} · {a.matricula.codigo}</p></div>
          <IlusFamilia className="h-24 w-24 shrink-0" />
        </div>
      ) : (
        <button type="button" onClick={() => ir('asistencia')} className="mt-4 flex w-full items-center gap-2 rounded-[28px] bg-lav-100 p-5 text-left">
          <div className="flex-1"><p className="text-sm font-semibold text-lav-600">Racha de asistencia</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{racha(d, a)} {racha(d, a) === 1 ? 'día' : 'días'}</p><p className="mt-1.5 text-sm text-muted">de clases sin faltar</p></div>
          <IlusDiana className="h-24 w-28 shrink-0" />
        </button>
      )}
      <div className="mt-3 flex flex-col gap-2 empty:hidden"><FichasPorConfirmar /></div>
      <CarpetaFamilia />
      {(responder.length > 0 || mensajes > 0) && <div className="mt-3 flex flex-col gap-2">{responder.slice(0, 2).map((c) => <Fila key={c.id} icono={<IconoComunicado c={c} />} color={colorComunicado(c)} titulo={c.titulo} detalle={c.limite ? `Responde hasta el ${fechaMedia(c.limite)}` : c.tipo === 'reunion' ? 'Confirma si asistirás' : 'Confirma que lo leíste'} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('comunicados', c.id)} />)}{mensajes > 0 && <Fila icono={mensajes} titulo="Mensajes de docentes" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('comunicados', 'mensajes')} />}</div>}
      {libreta && (
        <button type="button" onClick={() => ir('notas')} className="mt-3 flex w-full items-center gap-3 rounded-[24px] bg-mint-100 p-4 text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-mint-700"><GraduationCap className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block font-bold">Libreta del {nombrePeriodo(d, ultimo)}</span><span className="block text-sm text-mint-700">{versionLibreta(d, a, ultimo) > 1 ? 'Se corrigió una nota: revísala otra vez' : 'Ya puedes revisarla'}</span></span><ChevronRight className="size-5 text-mint-700" aria-hidden="true" />
        </button>
      )}
      <div className="mt-3 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between"><p className="font-bold">Esta semana</p><p className="text-sm text-muted">{fechaCorta(semana[0])} – {fechaCorta(semana[4])}</p></div>
        <div className="grid grid-cols-5 gap-2">
          {semana.map((f, i) => {
            const m = marcaDe(d, a, f)
            return (
              <div key={f} className="flex flex-col items-center gap-1.5"><span className="text-xs font-semibold text-muted">{DIAS[i]}</span>
                <span className={`flex size-10 items-center justify-center rounded-full text-sm font-bold ${m ? ESTILO_DIA[m.e] : f === d.hoy ? 'ring-2 ring-accent' : 'bg-lav-50 text-muted'}`} aria-label={`${fechaLarga(f)}${m ? `: ${m.e}` : ''}`}>{partes(f).d}</span>
              </div>
            )
          })}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><Clock3 className="size-4 text-lav-600" aria-hidden="true" /> {empieza ? `Primer día: ${fechaMedia(a.ingreso)}` : textoHoy}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => ir('tareas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-peach-100 text-peach-700"><BookOpen className="size-5" aria-hidden="true" /></span><p className="mt-3 text-2xl font-extrabold tabular">{pend.length}</p><p className="text-sm text-muted">{pend.length === 1 ? 'tarea pendiente' : 'tareas pendientes'}</p></button>
        <button type="button" onClick={() => ir('notas')} className="rounded-[24px] bg-white p-4 text-left shadow-sm"><span className="flex size-10 items-center justify-center rounded-2xl bg-mint-100 text-mint-700"><GraduationCap className="size-5" aria-hidden="true" /></span><p className="mt-3 text-2xl font-extrabold tabular">{lit ? 'Ver' : (pr?.toFixed(1) ?? '—')}</p><p className="text-sm text-muted">{lit ? 'logros por área' : `promedio ${periodos(d)[cerrado].n} ${d.config.periodo}`}</p></button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {([{ t: 'Ficha y recojo', I: IdCard, r: 'ficha', c: 'bg-sky-100 text-sky-700' }, { t: 'Trámites', I: FileText, r: 'tramites', c: 'bg-lav-100 text-lav-600' }, { t: 'Horario', I: CalendarClock, r: 'horario', c: 'bg-mint-100 text-mint-700' }] as const).map(({ t, I, r, c }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="flex flex-col items-center gap-2 rounded-[22px] bg-white px-2 py-3.5 text-center shadow-sm"><span className={`flex size-10 items-center justify-center rounded-2xl ${c}`}><I className="size-5" aria-hidden="true" /></span><span className="text-xs font-semibold leading-tight">{t}</span></button>
        ))}
      </div>
      {esPrivada && debe && (
        <div className="mt-3 flex items-center gap-3 rounded-[24px] bg-white p-4 shadow-sm">
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${debe.estado === 'vencido' ? 'bg-coral-100 text-coral-700' : 'bg-lav-100 text-lav-600'}`}><Wallet className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{debe.concepto}</p><p className="text-sm text-muted">{soles(debe.monto)} · {debe.estado === 'vencido' ? `venció el ${fechaCorta(debe.vence)}` : `vence el ${fechaCorta(debe.vence)}`}</p></div>
          <Button size="sm" onPress={() => ir('pagos')}>Pagar</Button>
        </div>
      )}
      {d.anio === 2027 && hijos.some((h) => !d.ratificaciones[h.id] && h.ingreso < '2028') && (
        <button type="button" onClick={() => ir('matricula')} className="mt-3 flex w-full items-center gap-3 rounded-[24px] bg-peach-100 p-4 text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-peach-700"><ClipboardSignature className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block font-bold">Matrícula 2028</span><span className="block text-sm text-peach-700">Confirma quiénes continúan</span></span><ChevronRight className="size-5 text-peach-700" aria-hidden="true" />
        </button>
      )}
      <Titulo accion={{ texto: 'Ver todos', ruta: 'comunicados' }}>Comunicados</Titulo>
      <div className="flex flex-col gap-2">
        {(sinLeer.length ? sinLeer : coms).slice(0, 2).map((c) => (
          <Fila key={c.id} icono={<Megaphone className="size-5" />} color={c.tipo === 'importante' ? 'bg-coral-100 text-coral-700' : 'bg-sky-100 text-sky-700'} titulo={c.titulo} detalle={`${c.cargo.split(',')[0]} · ${relativa(c.fecha, d.hoy)}`} onPress={() => ir('comunicados', c.id)} derecha={!leyo(d, c, dni) && <span className="size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Sin leer" />} />
        ))}
        {!coms.length && <Vacio>Aún no hay comunicados.</Vacio>}
      </div>
      <HijosDe2027 />
      <button type="button" onClick={() => ir('postular')} className="mt-4 h-11 w-full text-sm font-semibold text-lav-600">Matricular a otro hijo</button>
    </Pantalla>
  )
}

// ---------- Asistencia (familia y alumno) ----------
export function AsistenciaFamilia() {
  const { d, alumno, hacer, rol } = useApp()
  const [mes, setMes] = useState(mesEscolar(d))
  const [falta, setFalta] = useState<string | null>(null)
  const [mas, setMas] = useState<string[]>([])
  const [aviso, setAviso] = useState(false)
  const [desdeAviso, setDesdeAviso] = useState('')
  const [hastaAviso, setHastaAviso] = useState('')
  const [motivo, setMotivo] = useState('')
  const [archivo, setArchivo] = useState('')
  const a = alumno!
  const primero = iso(d.anio, mes, 1)
  const fin = iso(d.anio, mes, ultimoDia(d.anio, mes))
  const r = resumenAsistencia(d, a, primero, fin)
  const dias = Array.from({ length: partes(fin).d }, (_, i) => iso(d.anio, mes, i + 1))
  const casos = dias.map((f) => ({ f, m: marcaDe(d, a, f) })).filter((x) => x.m && x.m.e !== 'presente').reverse()
  // Otros días que todavía se pueden justificar junto con el elegido
  const otros = casos.filter(({ f, m }) => (m!.e === 'falta' || (m!.e === 'tardanza' && !m!.j)) && d.hoy <= sumarHabiles(f, A.PLAZO_JUSTIFICAR) && !d.justificaciones.some((j) => j.alumno === a.id && A.fechasDe(j).includes(f))).map((x) => x.f)
  const proximas = desdeAviso && hastaAviso >= desdeAviso ? lectivosEntre(desdeAviso, hastaAviso) : []
  const tardes = tardanzasDe(d, a, periodoActual(d))
  const desde = Math.max(3, partes(a.ingreso).a === d.anio ? partes(a.ingreso).m : 3)

  return (
    <Pantalla encabezado={<Encabezado titulo="Asistencia" />}>
      <SelectorHijo />
      <div className="mt-4 rounded-[28px] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <Button isIconOnly size="sm" variant="ghost" aria-label="Mes anterior" isDisabled={mes <= desde} onPress={() => setMes(mes - 1)}><ChevronLeft className="size-5" /></Button>
          <p className="font-bold">{mayus(nombreMes(mes))} {d.anio}</p>
          <Button isIconOnly size="sm" variant="ghost" aria-label="Mes siguiente" isDisabled={mes >= mesEscolar(d)} onPress={() => setMes(mes + 1)}><ChevronRight className="size-5" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-y-2 text-center">
          {DIAS.map((x) => <span key={x} className="text-xs font-semibold text-muted">{x}</span>)}
          {Array.from({ length: (diaSemana(primero) || 7) - 1 }, (_, i) => <span key={`v${i}`} />)}
          {dias.map((f) => {
            const m = marcaDe(d, a, f)
            return <span key={f} className="flex justify-center"><span aria-label={`${fechaLarga(f)}${m ? `: ${m.e}` : ''}`} className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold tabular ${m ? ESTILO_DIA[m.e] : esLectivo(f) ? '' : 'text-muted/60'} ${f === d.hoy ? 'outline-2 outline-offset-2 outline-accent' : ''}`}>{partes(f).d}</span></span>
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-muted">
          {([['presente', 'Presente'], ['tardanza', 'Tardanza'], ['falta', 'Falta'], ['justificada', 'Justificada']] as const).map(([e, t]) => <span key={e} className="flex items-center gap-1.5"><span className={`size-3 rounded-full ${ESTILO_DIA[e]}`} /> {t} ({r[e]})</span>)}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-4 rounded-[24px] bg-white p-4 shadow-sm">
        <Anillo valor={r.pct} texto={`${r.pct}%`} etiqueta="Asistencia del mes" color="success" tam="4.25rem" />
        <div><p className="font-bold">{r.presente + r.tardanza} de {r.total} días</p><p className="text-sm text-muted">{r.total ? `asistió en ${nombreMes(mes)}` : 'Aún no hay días registrados'}</p></div>
      </div>
      {tardes >= 2 && gradoDe(d, a).nivel !== 'inicial' && <p className={`mt-3 rounded-[22px] p-4 text-sm ${tardes > 3 ? 'bg-coral-100 text-coral-700' : 'bg-peach-100 text-peach-700'}`}><b>{tardes} tardanzas sin justificar este {d.config.periodo}.</b> {tardes > 3 ? 'Ya es una falta grave: tutoría se comunicará contigo.' : 'Con más de tres pasa a falta grave.'}</p>}
      <Titulo>Faltas y tardanzas</Titulo>
      <div className="flex flex-col gap-2">
        {!casos.length && <Vacio>Sin faltas ni tardanzas este mes.</Vacio>}
        {casos.map(({ f, m }) => {
          const j = d.justificaciones.find((x) => x.alumno === a.id && A.fechasDe(x).includes(f))
          const limite = sumarHabiles(f, A.PLAZO_JUSTIFICAR)
          const libre = m!.e === 'falta' || (m!.e === 'tardanza' && !m!.j)
          const abre = libre && d.hoy <= limite && !j
          return (
            <div key={f} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-sm">
              <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-lav-50 leading-none"><span className="text-base font-extrabold tabular">{partes(f).d}</span><span className="text-[10px] font-semibold text-muted">{nombreMes(mes).slice(0, 3)}</span></span>
              <div className="min-w-0 flex-1"><EtiquetaEstado estado={m!.e} /><p className="mt-1 text-sm text-muted">{m!.s ? 'Suspensión' : m!.e === 'tardanza' ? `Ingresó a las ${m!.h}${m!.j ? ' · justificada' : ''}` : m!.e === 'justificada' ? 'Aceptada por tutoría' : j?.estado === 'rechazada' ? 'Justificación no aceptada' : abre ? `Justifica hasta el ${fechaCorta(limite)}` : 'Sin justificar'}</p></div>
              {j?.estado === 'enviada' ? <Chip size="sm" color="accent" variant="soft">En revisión</Chip> : abre && rol === 'apoderado' && <Button size="sm" variant="secondary" onPress={() => { setFalta(f); setMas([]); setMotivo(''); setArchivo('') }}>Justificar</Button>}
            </div>
          )
        })}
      </div>
      {rol === 'apoderado' && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => { setAviso(true); setDesdeAviso(siguienteLectivo(d.hoy)); setHastaAviso(siguienteLectivo(d.hoy)); setMotivo(''); setArchivo('') }}><CalendarClock className="size-4" /> Avisar una ausencia</Button>}
      <Hoja abierta={!!falta} cerrar={() => setFalta(null)} titulo="Justificar" detalle={falta ? `${nombreCorto(a)} · ${fechaLarga(falta)}` : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.justificar(x, a.id, [falta!, ...mas], motivo, archivo), 'Justificación enviada', 'La revisa el tutor o la tutora.')) setFalta(null) }}>Enviar justificación</Button>}>
        {otros.filter((x) => x !== falta).length > 0 && <div><p className="mb-2 text-sm font-medium">También para</p><div className="flex flex-wrap gap-2">{otros.filter((x) => x !== falta).map((x) => <button key={x} type="button" role="checkbox" aria-checked={mas.includes(x)} onClick={() => setMas(mas.includes(x) ? mas.filter((y) => y !== x) : [...mas, x])} className={`h-10 rounded-full px-4 text-sm font-semibold ${mas.includes(x) ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}>{fechaMedia(x)}</button>)}</div></div>}
        <Campo id="motivo" label="Motivo" area valor={motivo} onChange={setMotivo} placeholder="Ej.: cita médica en la posta" />
        <Archivo nombre="Certificado o constancia" ayuda={mas.length >= 2 ? 'Obligatorio para tres días o más' : 'Opcional'} valor={archivo} onChange={setArchivo} />
      </Hoja>
      <Hoja abierta={aviso} cerrar={() => setAviso(false)} titulo="Avisar una ausencia" detalle={nombreCorto(a)} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.justificar(x, a.id, proximas, motivo, archivo), 'Aviso enviado', 'Tutoría lo confirma y coordina las tareas.')) setAviso(false) }}>Enviar aviso</Button>}>
        <div className="grid grid-cols-2 gap-3"><Campo id="av-d" label="Desde" tipo="date" min={sumarDias(d.hoy, 1)} valor={desdeAviso} onChange={(v) => { setDesdeAviso(v); if (v > hastaAviso) setHastaAviso(v) }} /><Campo id="av-h" label="Hasta" tipo="date" min={desdeAviso} valor={hastaAviso} onChange={setHastaAviso} /></div>
        <p className="-mt-2 text-sm text-muted">{proximas.length ? `${proximas.length} ${proximas.length === 1 ? 'día' : 'días'} de clase` : 'Elige días de clase'}</p>
        <Campo id="av-m" label="Motivo" area valor={motivo} onChange={setMotivo} placeholder="Ej.: campeonato, operación programada" />
        <Archivo nombre="Documento" ayuda={proximas.length >= 3 ? 'Obligatorio para tres días o más' : 'Opcional'} valor={archivo} onChange={setArchivo} />
      </Hoja>
    </Pantalla>
  )
}

// ---------- Notas (familia y alumno) ----------
export function NotasFamilia() {
  const { d, alumno } = useApp()
  const antes = d.previo && alumnoActual(d.previo, alumno!.id)
  const [anio, setAnio] = useState(String(d.anio))
  const ver = antes && anio === '2027'
  return (
    <Pantalla encabezado={<Encabezado titulo="Notas" />}>
      <SelectorHijo />
      {antes && <div className="mt-3"><Botonera etiqueta="Año" cols={2} valor={anio} onChange={setAnio} opciones={[{ id: '2028', t: '2028' }, { id: '2027', t: '2027' }]} /></div>}
      <NotasAnio key={`${alumno!.id}${anio}`} d={ver ? d.previo! : d} a={ver ? antes : alumno!} archivo={!!ver} />
    </Pantalla>
  )
}
function NotasAnio({ d, a, archivo }: { d: Datos; a: Alumno; archivo: boolean }) {
  const { rol, hacer } = useApp()
  const ps = periodos(d)
  const cerradoUlt = ultimoCerrado(d, a.seccion)
  const [per, setPer] = useState(String(Math.max(0, cerradoUlt)))
  const [doc, setDoc] = useState<Doc | null>(null)
  const p = Math.min(Number(per), ps.length - 1)
  const lit = gradoDe(d, a).escala === 'literal'
  const areas = areasDe(d, a)
  const notas = areas.map((x) => notaArea(d, a, p, x))
  const hay = notas.some((n) => n !== null)
  const pr = promedio(d, a, p)
  const cerrado = !!cierreDe(d, p, a.seccion)
  const f = fechasCierre(d, p)
  const version = versionLibreta(d, a, p)
  const comentario = cerrado ? comentarioDe(d, a, p) : ''
  const apoyos = cerrado ? apoyosLibreta(d, a, p) : null
  const fin = situacionDe(d, a)
  const visto = d.recibidas[`${p}|${a.id}`]
  const sig = siguienteDe(d, a)
  const cn = notaDe(d, a, p, CONDUCTA.nombre, 0)
  const conducta = cn?.pub ? cn : null
  return (
    <>
      <div className="mt-3"><Pastillas etiqueta="Periodo" valor={String(p)} onChange={setPer} opciones={ps.map((x, i) => ({ id: String(i), t: `${x.n} ${d.config.periodo}` }))} /></div>
      {fin.estado !== 'pendiente' && p === ps.length - 1 && (
        <div className={`mt-3 rounded-[28px] p-5 ${fin.estado === 'promovido' ? 'bg-mint-100' : 'bg-peach-100'}`}>
          <p className={`text-sm font-semibold ${fin.estado === 'promovido' ? 'text-mint-700' : 'text-peach-700'}`}>Situación final {d.anio}</p>
          <p className="mt-1 text-[24px] font-extrabold leading-tight">{fin.estado === 'promovido' ? (sig ? `Pasa a ${sig.nombre}` : 'Concluyó la secundaria') : SITUACION[fin.estado].t}</p>
          {fin.estado === 'recuperacion' && <p className="mt-1.5 text-sm">Del {fechaMedia(recuperacionDe(d).desde)} al {fechaMedia(recuperacionDe(d).hasta)} de {d.anio + 1}: {fin.areas.join(', ')}.</p>}
          {fin.cargo && <p className="mt-1.5 text-sm">Debe subsanar {fin.cargo} hasta diciembre de {d.anio + 1}.</p>}
          {fin.condicional && <p className="mt-1.5 text-sm">Matrícula {d.anio + 1} condicional: {d.condicionales[a.id]?.motivo.toLowerCase() ?? `la conducta anual es ${conductaAnual(d, a)}`}. Tutoría coordinará un compromiso con la familia.</p>}
        </div>
      )}
      {!hay ? (
        <div className="mt-3"><Vacio dibujo>{d.hoy < ps[p].desde ? `Empieza el ${fechaMedia(ps[p].desde)}.` : a.ingreso > ps[p].hasta ? `${a.nombres} ingresó el ${fechaMedia(a.ingreso)}: no tiene notas de este periodo.` : 'Aún no hay notas publicadas.'}</Vacio></div>
      ) : (
        <>
          <div className="mt-3 flex items-center gap-4 rounded-[28px] bg-lav-100 p-5">
            {lit ? (
              <div className="flex-1"><p className="text-sm font-semibold text-lav-600">Logros por competencia</p><div className="mt-3 grid grid-cols-4 gap-2">{['AD', 'A', 'B', 'C'].map((l) => { const n = areas.flatMap((x) => x.competencias.map((_, i) => notaDe(d, a, p, x.nombre, i))).filter((x) => x?.pub && x.v === l).length; return <div key={l} className="flex flex-col items-center rounded-2xl bg-white py-2"><Nota valor={l} /><span className="mt-1 text-sm font-bold tabular">{n}</span></div> })}</div></div>
            ) : (
              <><div className="flex-1"><p className="text-sm font-semibold text-lav-600">{cerrado ? 'Promedio' : 'Promedio parcial'}</p><p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{pr?.toFixed(1) ?? '—'}</p><p className="mt-1.5 text-sm text-muted">{notas.filter((n) => typeof n === 'number').length} de {areas.length} áreas · de 0 a 20</p></div><Anillo valor={pr ?? 0} max={20} texto="/20" etiqueta="Promedio sobre 20" tam="5rem" /></>
            )}
          </div>
          {cerrado ? (
            <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3"><p className="font-bold">Libreta del {nombrePeriodo(d, p)}</p>{version > 1 && <Chip size="sm" variant="soft" color="warning">Versión {version}</Chip>}</div>
              {comentario && <p className="mt-1.5 text-sm"><span className="text-muted">Tutoría:</span> {comentario}</p>}
              {apoyos && <p className="mt-1.5 text-sm"><span className="text-muted">Apoyos que recibió:</span> {apoyos.ajustes.map((x) => ajuste(x).t).join(', ')}.{apoyos.texto && ` ${apoyos.texto}`}</p>}
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" className="flex-1" onPress={() => setDoc({ tipo: 'libreta', alumno: a.id, periodo: p, archivo })}><Download className="size-4" /> Ver libreta</Button>
                {rol === 'apoderado' && !visto && !archivo && <Button className="flex-1" onPress={() => hacer((x) => confirmarLibreta(x, a.id, p), 'Gracias por revisarla', 'El colegio ya lo sabe.')}><Check className="size-4" /> Ya la revisé</Button>}
              </div>
              {visto && <p className="mt-2 text-sm text-muted">La revisaste el {fechaMedia(visto)}.</p>}
            </div>
          ) : <Alert status="accent" className="mt-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>{d.hoy > f.fin ? `El colegio está cerrando el periodo. La libreta se entrega el ${fechaMedia(f.libretas)}.` : `Notas parciales: el periodo termina el ${fechaMedia(f.fin)} y la libreta se entrega el ${fechaMedia(f.libretas)}.`}</Alert.Description></Alert.Content></Alert>}
          {!archivo && <EnlacePuestos a={a} per={p} />}
          <Titulo>Áreas</Titulo>
          <Accordion className="flex flex-col gap-2" allowsMultipleExpanded hideSeparator>
            {areas.map((x, i) => {
              const t = TONO[x.color]
              return (
                <Accordion.Item key={x.nombre} id={x.nombre} className="rounded-[22px] bg-white shadow-sm">
                  <Accordion.Heading>
                    <Accordion.Trigger className="flex w-full items-center gap-3 p-3.5 text-left">
                      <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${t.suave} ${t.texto} text-sm font-extrabold`}>{x.corto}</span>
                      <span className="min-w-0 flex-1 font-semibold leading-snug">{x.nombre}</span><Nota valor={notas[i]} /><Accordion.Indicator />
                    </Accordion.Trigger>
                  </Accordion.Heading>
                  <Accordion.Panel>
                    <Accordion.Body className="flex flex-col gap-2 px-3.5 pb-3.5">
                      {x.competencias.map((c, k) => {
                        const n = notaDe(d, a, p, x.nombre, k)
                        return <div key={c} className="rounded-2xl bg-lav-50 p-3"><div className="flex items-center gap-3"><p className="flex-1 text-sm leading-snug">{c}</p><Nota valor={n?.pub ? n.v : null} /></div>{n?.pub && n.rec && <p className="mt-2 rounded-xl bg-white p-2.5 text-sm"><b>{n.v === NE ? 'No evaluado:' : 'Recomendación:'}</b> {n.rec}</p>}</div>
                      })}
                    </Accordion.Body>
                  </Accordion.Panel>
                </Accordion.Item>
              )
            })}
          </Accordion>
          <div className="mt-2"><Fila icono="Cn" color="bg-mint-100 text-mint-700" titulo="Conducta" detalle={conducta?.rec ?? 'De 0 a 20, aparte de las áreas'} derecha={<Nota valor={conducta?.v ?? null} />} /></div>
          <div className="mt-4 rounded-[24px] bg-white p-4 text-sm shadow-sm">
            <p className="mb-2 font-semibold">Cómo leer las notas</p>
            {lit ? Object.entries(LETRA_TEXTO).map(([k, v]) => <p key={k} className="flex items-center gap-3 py-1"><Nota valor={k} /> <span className="text-muted">{LITERAL[k] && v}</span></p>) : <p className="text-muted">La nota del área es el promedio redondeado de sus competencias. El mínimo aprobatorio es 11. Al terminar el año, cada competencia queda con la nota del último periodo en que se evaluó.</p>}
          </div>
        </>
      )}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
