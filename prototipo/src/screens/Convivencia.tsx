// Convivencia: Libro de Incidencias, medidas y protocolos para el colegio; lo que ve cada familia y cada alumno de su propio caso.
import { useMemo, useState } from 'react'
import { Alert, Button, Chip } from '@heroui/react'
import { Award, Check, ChevronRight, CircleAlert, FileText, Info, MessageSquareQuote, NotebookPen, Plus, ShieldAlert, X } from 'lucide-react'
import { useApp } from '../store'
import { fechaCorta, fechaMedia, mayus, relativa, sumarDias, sumarHabiles } from '../dominio/base'
import * as C from '../dominio/disciplina'
import { FALTAS, MEDIDAS, faltaPor, protocoloPor, SIN_PLAZO } from '../dominio/faltas'
import { alumnoPor, alumnosDelAnio, dondeEstudia, nombreCorto, plazo, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { Gravedad, Incidencia, Papel, TipoMedida } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const COLOR: Record<Gravedad, 'warning' | 'danger'> = { leve: 'warning', grave: 'danger', 'muy grave': 'danger' }
const PAPEL: Record<Papel, string> = { responsable: 'Responsable', afectado: 'Afectado', testigo: 'Testigo' }
const LUGARES = ['Aula', 'Patio', 'Pasillo o escalera', 'Baños', 'Losa deportiva', 'Laboratorio', 'Entrada o salida', 'Redes o mensajes', 'Otro lugar']
const reloj = (v: string) => `${+v.slice(0, 2) % 12 || 12}:${v.slice(3)} ${+v.slice(0, 2) < 12 ? 'a. m.' : 'p. m.'}`

function Etiqueta({ i }: { i: Incidencia }) {
  const g = C.gravedadDe(i)
  if (i.tipo === 'reporte') return <Chip size="sm" variant="soft" color="accent">Reporte</Chip>
  if (i.duda) return <Chip size="sm" variant="soft">Por clasificar</Chip>
  if (g) return <Chip size="sm" variant={g === 'muy grave' ? 'primary' : 'soft'} color={COLOR[g]}>{mayus(g)}</Chip>
  return <Chip size="sm" variant="soft" color={i.tipo === 'violencia' ? 'danger' : 'default'}>{i.tipo === 'violencia' ? 'Violencia' : mayus(i.tipo)}</Chip>
}

export function Convivencia() {
  const { d, rol, param } = useApp()
  if (rol === 'apoderado' || rol === 'alumno') return <MiConvivencia />
  if (param.startsWith('nuevo')) return <Nuevo key={param} />
  const i = param.startsWith('caso:') ? C.casoPor(d, param.slice(5)) : undefined
  return i ? <Caso key={i.id} i={i} /> : <Libro />
}

// ---------- Libro de Registro ----------
function Libro() {
  const { d, rol, dni, yo, hacer, ir } = useApp()
  const quien = nombreCorto(yo)
  const docente = rol === 'docente'
  const [filtro, setFiltro] = useState<'abiertas' | 'cerradas'>('abiertas')
  const [merito, setMerito] = useState(false)
  const [m, setM] = useState({ alumno: '', texto: '' })
  const { visibles, alumnos, repite } = useMemo(() => {
    const mias = seccionesDocente(d, dni)
    const alumnos = alumnosDelAnio(d).filter((a) => !docente || mias.some((s) => s.id === a.seccion))
    const tutoria = docente ? alumnos.filter((a) => mias.some((s) => s.id === a.seccion && s.tutor === dni)) : alumnos
    return {
      alumnos, repite: C.porReiteracion(d, tutoria),
      visibles: d.incidencias.filter((i) => seccionPor(d, i.seccion) && (!docente || (i.tipo !== 'reporte' && (i.registra === quien || (!C.reservado(i) && mias.some((s) => s.id === i.seccion)))))),
    }
  }, [d, dni, docente, quien])
  const abiertas = visibles.filter((i) => i.estado !== 'cerrada').map((i) => ({ i, p: C.pendientesDe(d, i) })).sort((x, y) => (x.p[0]?.limite ?? '9').localeCompare(y.p[0]?.limite ?? '9'))
  const tarde = abiertas.filter((x) => x.p.some((y) => y.tarde)).length
  const ver = filtro === 'abiertas' ? abiertas : visibles.filter((i) => i.estado === 'cerrada').sort((x, y) => y.fecha.localeCompare(x.fecha)).map((i) => ({ i, p: [] as C.Pendiente[] }))
  return (
    <Pantalla encabezado={<Encabezado titulo="Convivencia" />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">Libro de Registro de Incidencias</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular">{abiertas.length} {abiertas.length === 1 ? 'caso abierto' : 'casos abiertos'}</p><p className="mt-1.5 text-sm text-muted">{tarde ? `${tarde} con plazos vencidos` : 'Ningún plazo vencido'}</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700"><NotebookPen className="size-7" aria-hidden="true" /></span></div>
        <div className="mt-4 flex gap-2"><Button size="lg" className="flex-1" onPress={() => ir('convivencia', 'nuevo')}><ShieldAlert className="size-5" /> Registrar hecho</Button><Button size="lg" variant="secondary" className="bg-white" onPress={() => setMerito(true)}><Award className="size-5" /> Reconocer</Button></div>
      </div>
      {repite.length > 0 && (
        <><Titulo>Faltas por reiteración ({repite.length})</Titulo><p className="-mt-1.5 mb-2.5 text-sm text-muted">Pasan a falta grave. Conversa antes con el estudiante y su familia.</p><div className="flex flex-col gap-2">{repite.slice(0, 5).map((x) => <Fila key={x.a.id + x.falta} titulo={nombreCorto(x.a)} detalle={<>{x.motivo}<span className="block text-xs">{dondeEstudia(d, x.a)}</span></>} derecha={<Button size="sm" variant="secondary" onPress={() => ir('convivencia', `nuevo:${x.falta}:${x.a.id}`)}>Registrar</Button>} />)}</div>{repite.length > 5 && <p className="mt-2 text-sm text-muted">Y {repite.length - 5} más.</p>}</>
      )}
      <div className="mt-5"><Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'abiertas', t: `Abiertos (${abiertas.length})` }, { id: 'cerradas', t: 'Cerrados' }]} /></div>
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio>No hay casos en esta lista.</Vacio>}
        {ver.map(({ i, p }) => (
          <button key={i.id} type="button" onClick={() => ir('convivencia', `caso:${i.id}`)} className="rounded-[22px] bg-white p-4 text-left shadow-sm">
            <span className="flex flex-wrap items-center gap-2"><Etiqueta i={i} />{i.protocolo && <Chip size="sm" variant="soft" color="danger">Protocolo {i.protocolo}</Chip>}<span className="ml-auto text-xs text-muted">{relativa(i.fecha, d.hoy)}</span></span>
            <span className="mt-2 block font-semibold leading-snug">{C.tituloCaso(i)}</span>
            <span className="mt-0.5 block text-sm text-muted">{i.tipo === 'reporte' || C.reservado(i) ? 'Identidad reservada' : i.alumnos.map((x) => alumnoPor(d, x)).filter(Boolean).map((a) => a!.nombres).join(' y ')} · {seccionPor(d, i.seccion)!.nombre}</span>
            {p[0] && <span className={`mt-2 block text-sm font-semibold ${p.some((x) => x.tarde) ? 'text-coral-700' : 'text-lav-600'}`}>{p[0].t}{p[0].limite ? ` · ${plazo(d.hoy, p[0].limite).toLowerCase()}` : ''}</span>}
            {i.estado !== 'cerrada' && !p.length && <span className="mt-2 block text-sm font-semibold text-mint-700">Listo para cerrar</span>}
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Información confidencial. Cada familia ve solo lo de su hijo, sin nombres de otros estudiantes.</p>
      <Hoja abierta={merito} cerrar={() => setMerito(false)} titulo="Reconocer a un estudiante" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.reconocer(x, m.alumno, m.texto, quien), 'Reconocimiento enviado', 'La familia ya lo ve.')) { setMerito(false); setM({ alumno: '', texto: '' }) } }}>Enviar</Button>}>
        <BuscarAlumno alumnos={alumnos} valor={m.alumno} onChange={(v) => setM({ ...m, alumno: v })} />
        <Campo id="me-t" label="Qué hizo bien" area valor={m.texto} onChange={(v) => setM({ ...m, texto: v })} placeholder="Ej.: ayudó a un compañero nuevo a ponerse al día" />
      </Hoja>
    </Pantalla>
  )
}

// ---------- Registrar un hecho ----------
const ADULTO = [{ id: '5', t: 'Castigo físico o humillante de un trabajador del colegio' }, { id: '6', t: 'Violencia sexual de un trabajador del colegio' }, { id: '7', t: 'Violencia en la familia o en su entorno' }]
function Nuevo() {
  const { d, rol, dni, yo, hacer, ir, param } = useApp()
  const [, x1, x2] = param.split(':')
  const previo = C.casoPor(d, x1)
  const falta0 = faltaPor(x1)?.id ?? ''
  const mias = seccionesDocente(d, dni)
  const alumnos = alumnosDelAnio(d).filter((a) => rol !== 'docente' || mias.some((s) => s.id === a.seccion))
  const [tipo, setTipo] = useState<'conducta' | 'violencia' | 'accidente' | 'otro'>('conducta')
  const [grado, setGrado] = useState<Gravedad | 'duda'>(faltaPor(falta0)?.g ?? 'leve')
  const [falta, setFalta] = useState(falta0)
  const [adulto, setAdulto] = useState('5')
  const [papeles, setPapeles] = useState<Record<string, Papel>>(previo ? previo.papeles : x2 ? { [x2]: 'responsable' } : {})
  const [f, setF] = useState({ fecha: previo?.fecha ?? d.hoy, hora: '10:30', lugar: LUGARES.includes(previo?.lugar ?? '') ? previo!.lugar : 'Aula', descripcion: previo?.descripcion ?? (falta0 ? `${C.porReiteracion(d, alumnos.filter((a) => a.id === x2))[0]?.motivo ?? ''}, informadas a la familia.` : ''), medidas: '' })
  const ids = Object.keys(papeles)
  const conPapel = tipo === 'conducta'
  const opciones = FALTAS.filter((x) => (grado === 'duda' ? x.g !== 'leve' : x.g === grado))
  const elegida = opciones.some((x) => x.id === falta) ? falta : ''
  const pr = tipo === 'conducta' ? (grado === 'duda' ? {} : C.protocoloDe(d, elegida, { alumnos: ids, papeles })) : tipo === 'violencia' ? { n: +adulto } : {}
  const p = protocoloPor(pr.n)
  const agregar = (v: string) => v && setPapeles({ ...papeles, [v]: !conPapel ? 'afectado' : Object.values(papeles).includes('responsable') ? 'afectado' : 'responsable' })
  const guardar = () => {
    const pap = conPapel ? papeles : Object.fromEntries(ids.map((x) => [x, 'afectado' as const]))
    const r = hacer((x) => C.registrarCaso(x, { tipo, falta: tipo === 'conducta' ? elegida || undefined : undefined, duda: tipo === 'conducta' && grado === 'duda', protocolo: tipo === 'violencia' ? +adulto : undefined, alumnos: ids, papeles: pap, ...f, hora: reloj(f.hora), registra: nombreCorto(yo), reporte: previo?.id }), 'Hecho registrado', (c) => `${c}${pr.n ? ' · dirección recibió el aviso' : ''}`)
    if (r) ir('convivencia')
  }
  return (
    <Pantalla encabezado={<Encabezado titulo={previo ? 'Clasificar reporte' : 'Registrar hecho'} atras={() => ir('convivencia', previo ? `caso:${previo.id}` : '')} />}>
      <div className="flex flex-col gap-4">
        <Botonera etiqueta="Tipo" cols={2} valor={tipo} onChange={setTipo} opciones={[{ id: 'conducta', t: 'Falta de un estudiante' }, { id: 'violencia', t: 'Violencia de un adulto' }, { id: 'accidente', t: 'Accidente' }, { id: 'otro', t: 'Otro hecho' }]} />
        {tipo === 'conducta' && (
          <>
            <Botonera etiqueta="Gravedad" cols={2} valor={grado} onChange={(v) => { setGrado(v); setFalta('') }} opciones={[{ id: 'leve', t: 'Leve' }, { id: 'grave', t: 'Grave' }, { id: 'muy grave', t: 'Muy grave' }, { id: 'duda', t: 'No estoy seguro' }]} />
            <Elegir label={grado === 'duda' ? 'Lo más parecido' : 'Falta'} valor={elegida} onChange={setFalta} opciones={opciones.map((x) => ({ id: x.id, t: x.t }))} />
            {grado === 'duda' && <p className="-mt-2 text-sm text-muted">El Comité de Gestión del Bienestar decide en 3 días hábiles.</p>}
          </>
        )}
        {tipo === 'violencia' && <Elegir label="Situación" valor={adulto} onChange={setAdulto} opciones={ADULTO} />}
        <div className="flex flex-col gap-2">
          {ids.map((x) => { const a = alumnoPor(d, x); return a && (
            <div key={x} className="rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex items-center gap-2"><span className="min-w-0 flex-1"><b className="block truncate text-sm">{a.nombres} {a.apellidos}</b><span className="text-sm text-muted">{dondeEstudia(d, a)}</span></span><Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar a ${a.nombres}`} onPress={() => { const q = { ...papeles }; delete q[x]; setPapeles(q) }}><X className="size-4" /></Button></div>
              {conPapel && <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={`Papel de ${a.nombres}`}>{(Object.keys(PAPEL) as Papel[]).map((k) => <button key={k} type="button" role="radio" aria-checked={papeles[x] === k} onClick={() => setPapeles({ ...papeles, [x]: k })} className={`h-9 rounded-xl text-xs font-semibold ${papeles[x] === k ? 'bg-accent text-white' : 'bg-lav-50'}`}>{PAPEL[k]}</button>)}</div>}
            </div>
          ) })}
          {ids.length < 6 && <BuscarAlumno key={ids.length} alumnos={alumnosDelAnio(d).filter((a) => !ids.includes(a.id) && (rol !== 'docente' || ids.length > 0 || alumnos.includes(a)))} etiqueta={ids.length ? 'Agregar a otro estudiante' : 'Estudiante'} valor="" onChange={agregar} />}
        </div>
        <div className="grid grid-cols-2 gap-3"><Campo id="cv-f" label="Fecha" tipo="date" max={d.hoy} min={sumarDias(d.hoy, -30)} valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} /><Campo id="cv-h" label="Hora" tipo="time" valor={f.hora} onChange={(v) => setF({ ...f, hora: v })} /></div>
        <Elegir label="Lugar" valor={f.lugar} onChange={(v) => setF({ ...f, lugar: v })} opciones={LUGARES.map((x) => ({ id: x, t: x }))} />
        <Campo id="cv-d" label="Qué pasó" area valor={f.descripcion} onChange={(v) => setF({ ...f, descripcion: v })} ayuda="Hechos en orden, sin opiniones ni calificativos" />
        <Campo id="cv-m" label="Qué se hizo en el momento" area opcional valor={f.medidas} onChange={(v) => setF({ ...f, medidas: v })} />
        {(p || pr.nota) && <Alert status={p ? 'warning' : 'accent'}><Alert.Indicator><CircleAlert className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>{p && <><b>Se activa el protocolo {p.n}: {p.corto.toLowerCase()}.</b> {p.dias ? `${p.dias} días hábiles para cumplirlo. ` : ''}{p.nota} </>}{pr.nota}</Alert.Description></Alert.Content></Alert>}
        <Button fullWidth size="lg" onPress={guardar}>{previo ? 'Clasificar' : 'Registrar'}</Button>
      </div>
    </Pantalla>
  )
}

// ---------- Un caso ----------
type HojaCaso = '' | 'version' | 'medida' | 'acuerdos' | 'nota' | 'cerrar' | 'clasificar' | 'reconsidera' | 'tarea'
function Caso({ i }: { i: Incidencia }) {
  const { d, rol, yo, hacer, ir } = useApp()
  const quien = nombreCorto(yo)
  const dir = rol === 'direccion'
  const [hoja, setHoja] = useState<HojaCaso>('')
  const [texto, setTexto] = useState('')
  const [de, setDe] = useState('')
  const [con, setCon] = useState('Estudiante')
  const [tarea, setTarea] = useState(0)
  const [doc, setDoc] = useState<Doc | null>(null)
  const g = C.gravedadDe(i)
  const abierta = i.estado !== 'cerrada'
  const pend = C.pendientesDe(d, i)
  const resp = C.conPapel(i, 'responsable')
  const pr = protocoloPor(i.protocolo)
  const sep = C.separacionDe(i)
  const puedeDecidir = dir || (g === 'leve' && rol === 'docente')
  const puedeCerrar = dir || g === 'leve' || i.tipo === 'accidente' || i.tipo === 'otro'
  const abre = (h: HojaCaso, a = '') => { setTexto(''); setDe(a || resp[0] || i.alumnos[0]); setCon('Estudiante'); setHoja(h) }
  const cierra = () => setHoja('')
  const nombre = (x: string) => alumnoPor(d, x)?.nombres ?? 'Estudiante retirado'
  const t = pr?.tareas.find((x) => x.n === tarea)
  return (
    <Pantalla encabezado={<Encabezado titulo={i.codigo} atras={() => ir('convivencia')} />}>
      <div className={`rounded-[28px] p-5 ${!abierta ? 'bg-mint-100' : g === 'leve' || !g ? 'bg-lav-100' : 'bg-coral-100'}`}>
        <div className="flex flex-wrap items-center gap-2"><Etiqueta i={i} />{!abierta && <Chip size="sm" color="success">Cerrado</Chip>}</div>
        <p className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight">{C.tituloCaso(i)}</p>
        <p className="mt-1.5 text-sm text-muted">{mayus(fechaMedia(i.fecha))}{i.hora && `, ${i.hora}`}{i.lugar && ` · ${i.lugar}`}<br />Registró: {i.registra}</p>
        {i.tipo === 'reporte' && dir && <Button fullWidth size="lg" className="mt-4" onPress={() => ir('convivencia', `nuevo:${i.id}`)}>Revisar y clasificar</Button>}
        {i.duda && dir && <Button fullWidth size="lg" className="mt-4" onPress={() => { setTexto(''); setDe(i.falta ?? ''); setHoja('clasificar') }}>Definir la gravedad</Button>}
      </div>
      {pend.length > 0 && <><Titulo>Falta hacer</Titulo><ul className={`flex flex-col gap-2 text-sm ${caja}`}>{pend.slice(0, 5).map((x) => <li key={x.t} className="flex items-start justify-between gap-3"><span>{x.t}</span>{x.limite && <span className={`shrink-0 font-semibold ${x.tarde ? 'text-coral-700' : 'text-muted'}`}>{x.tarde ? `venció el ${fechaCorta(x.limite)}` : `hasta el ${fechaCorta(x.limite)}`}</span>}</li>)}{pend.length > 5 && <li className="text-muted">Y {pend.length - 5} más.</li>}</ul></>}

      <Titulo>Hechos</Titulo>
      <div className={caja}>
        <p className="text-[15px] leading-relaxed">{i.descripcion}</p>
        {i.medidas && <p className="mt-2 text-sm text-muted"><b className="text-foreground">En el momento:</b> {i.medidas}</p>}
        <div className="mt-3 flex flex-col gap-1.5 border-t border-separator pt-3 text-sm">{i.alumnos.map((x) => { const h = C.historial(d, x); return <div key={x} className="flex items-start justify-between gap-3"><span><b>{C.etiquetaAlumno(d, x)}</b>{i.papeles[x] === 'responsable' && <span className="block text-muted">{C.textoHistorial(h)} en el año{d.condicionales[x] ? ' · matrícula condicional' : ''}</span>}</span><span className="shrink-0 text-muted">{i.tipo === 'reporte' ? 'Quien reporta' : PAPEL[i.papeles[x]]}</span></div> })}</div>
      </div>

      {g && !C.reservado(i) && (
        <>
          <Titulo>Versiones</Titulo>
          <div className="flex flex-col gap-2">
            {i.versiones.map((v, k) => <div key={k} className={`text-sm ${caja}`}><p className="flex gap-2"><MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-lav-600" aria-hidden="true" /><span>{v.texto}</span></p><p className="mt-1 text-muted">{nombre(v.alumno)} · {v.quien.toLowerCase()} · {fechaCorta(v.fecha)}</p></div>)}
            {abierta && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => abre('version')}><Plus className="size-4" /> Registrar versión</Button>}
          </div>
          <Titulo>Medidas</Titulo>
          <div className="flex flex-col gap-2">
            {i.decisiones.map((m, k) => <Fila key={k} icono={<Check className="size-5" />} color={MEDIDAS[m.tipo].sancion ? 'bg-coral-100 text-coral-700' : 'bg-mint-100 text-mint-700'} titulo={`${nombre(m.alumno)}: ${MEDIDAS[m.tipo].t.toLowerCase()}`} detalle={<>{m.dias ? `${m.dias.map(fechaCorta).join(', ')}. ` : ''}{m.detalle}<span className="block">{m.por}, {fechaCorta(m.fecha)}</span></>} />)}
            {abierta && resp.map((x) => alumnoPor(d, x)?.estado === 'matriculado' && (puedeDecidir ? <Button key={x} fullWidth variant={i.decisiones.some((m) => m.alumno === x) ? 'secondary' : 'primary'} className={i.decisiones.some((m) => m.alumno === x) ? 'bg-white shadow-sm' : ''} onPress={() => abre('medida', x)}>{i.decisiones.some((m) => m.alumno === x) ? 'Otra medida' : 'Decidir medida'} para {nombre(x)}</Button> : <p key={x} className="text-sm text-muted">En faltas graves y muy graves decide dirección.</p>))}
          </div>
        </>
      )}
      {sep && <Separacion i={i} abrir={() => { setTexto(''); setHoja('reconsidera') }} />}
      {i.reunion && <><Titulo>Reunión con la familia</Titulo><div className={caja}><p className="font-semibold">{mayus(fechaMedia(i.reunion.fecha))}, {i.reunion.hora}</p>{i.reunion.acuerdos ? <p className="mt-1 text-sm">{i.reunion.acuerdos}</p> : <Button fullWidth variant="secondary" className="mt-3" isDisabled={!dir} onPress={() => abre('acuerdos')}>Registrar acuerdos</Button>}</div></>}

      {pr && (
        <>
          <Titulo>Protocolo {pr.n}: {pr.corto.toLowerCase()}</Titulo>
          {pr.nota && <p className="-mt-1.5 mb-2.5 text-sm text-muted">{pr.nota}</p>}
          <ol className="rounded-[24px] bg-white px-4 shadow-sm">
            {pr.tareas.map((x, k) => {
              const h = i.tareas[x.n]
              const lim = C.limiteTarea(i, x)
              const espera = d.hoy < C.abreTarea(i, x)
              return (
                <li key={x.n} className={k ? 'border-t border-separator' : ''}>
                  {x.etapa !== pr.tareas[k - 1]?.etapa && <p className="pt-3 text-xs font-bold text-lav-600">{x.etapa}</p>}
                  <button type="button" disabled={!!h || !dir || !abierta || espera || x.etapa === 'Cierre'} onClick={() => { setTexto(''); setTarea(x.n); setHoja('tarea') }} aria-label={`${h ? 'Hecha' : 'Marcar'}: ${x.t}`} className="flex w-full items-start gap-3 py-3 text-left">
                    <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${h ? 'bg-mint-400 text-white' : 'border-2 border-lav-200 text-muted'}`}>{h ? <Check className="size-3.5" /> : x.n}</span>
                    <span className="min-w-0 flex-1 text-sm"><span className={`block leading-snug ${h ? 'text-muted' : 'font-semibold'}`}>{x.t}</span><span className={`block ${!h && lim && d.hoy > lim ? 'font-semibold text-coral-700' : 'text-muted'}`}>{h ? `${h.nota} · ${fechaCorta(h.fecha)}` : espera ? `Desde el ${fechaCorta(C.abreTarea(i, x))}` : x.hasta >= SIN_PLAZO ? 'Permanente' : lim && d.hoy > lim ? `Venció el ${fechaCorta(lim)}` : `Hasta el ${fechaCorta(lim!)}`}</span></span>
                  </button>
                </li>
              )
            })}
          </ol>
        </>
      )}
      {i.seguimiento.length > 0 && <><Titulo>Seguimiento</Titulo><ol className={`flex flex-col gap-2 text-sm ${caja}`}>{i.seguimiento.map((s, k) => <li key={k}><b>{s.texto}</b><span className="block text-muted">{fechaMedia(s.fecha)} · {s.quien}</span></li>)}</ol></>}
      <div className="mt-4 flex flex-col gap-2">
        {i.tipo !== 'reporte' && <div className="grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'acta-caso', id: i.id })}><FileText className="size-4" /> Ver acta</Button>{abierta && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => abre('nota')}><Plus className="size-4" /> Seguimiento</Button>}</div>}
        {abierta && puedeCerrar && i.tipo !== 'reporte' && <Button fullWidth size="lg" isDisabled={pend.length > 0} onPress={() => abre('cerrar')}>Cerrar caso</Button>}
      </div>

      <Hoja abierta={hoja === 'version'} cerrar={cierra} titulo="Registrar versión" detalle="Se escucha antes de decidir la medida" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.darVersion(x, i.id, de, con, texto), 'Versión registrada')) cierra() }}>Guardar</Button>}>
        {i.alumnos.length > 1 && <Botonera etiqueta="De quién" cols={2} valor={de} onChange={setDe} opciones={i.alumnos.map((x) => ({ id: x, t: nombre(x) }))} />}
        <Botonera etiqueta="Quién la da" cols={1} valor={con} onChange={setCon} opciones={['Estudiante', 'Estudiante, con su mamá, papá o apoderado', 'No quiso dar su versión'].map((x) => ({ id: x, t: x }))} />
        <Campo id="ve-t" label={con.startsWith('No') ? 'Observación' : 'Con sus palabras'} area valor={texto} onChange={setTexto} />
        {g !== 'leve' && <p className="text-sm text-muted">En faltas graves y muy graves tiene derecho a estar acompañado de su familia.</p>}
      </Hoja>
      <DecidirMedida i={i} alumno={de} abierta={hoja === 'medida'} cerrar={cierra} />
      <Hoja abierta={hoja === 'acuerdos'} cerrar={cierra} titulo="Acuerdos de la reunión" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.guardarAcuerdos(x, i.id, texto, quien), 'Acuerdos registrados')) cierra() }}>Guardar</Button>}><Campo id="ac-t" label="Compromisos claros y verificables" area valor={texto} onChange={setTexto} /></Hoja>
      <Hoja abierta={hoja === 'nota'} cerrar={cierra} titulo="Agregar seguimiento" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.anotar(x, i.id, quien, texto), 'Seguimiento guardado')) cierra() }}>Guardar</Button>}><Campo id="in-s" label="Qué se hizo o se acordó" area valor={texto} onChange={setTexto} /></Hoja>
      <Hoja abierta={hoja === 'cerrar'} cerrar={cierra} titulo="Cerrar caso" detalle={i.codigo} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.cerrarCaso(x, i.id, texto, quien), 'Caso cerrado', pr ? 'Las familias recibieron el aviso.' : undefined)) cierra() }}>Cerrar</Button>}><Campo id="ci-t" label="Cómo termina" area valor={texto} onChange={setTexto} placeholder={pr ? 'Ej.: la violencia cesó y ambos muestran avances' : ''} /></Hoja>
      <Hoja abierta={hoja === 'clasificar'} cerrar={cierra} titulo="Definir la gravedad" detalle="Decisión del Comité de Gestión del Bienestar" pie={<Button fullWidth size="lg" isDisabled={!de} onPress={() => { if (hacer((x) => C.clasificar(x, i.id, de, quien), 'Falta clasificada')) cierra() }}>Guardar</Button>}><Elegir label="Falta" valor={de} onChange={setDe} opciones={FALTAS.map((x) => ({ id: x.id, t: x.t, d: mayus(x.g) }))} /></Hoja>
      <Hoja abierta={hoja === 'reconsidera'} cerrar={cierra} titulo="Resolver la reconsideración" detalle={sep?.reconsidera && `Hasta el ${fechaMedia(sep.reconsidera.limite)}`} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => { if (hacer((x) => C.resolverReconsideracion(x, i.id, 'confirma', texto), 'Decisión confirmada')) cierra() }}>Confirmar</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => C.resolverReconsideracion(x, i.id, 'revoca', texto), 'Continúa en el colegio')) cierra() }}>Dejar sin efecto</Button></>}><p className="text-[15px]">“{sep?.reconsidera?.texto}”</p><Campo id="rc-t" label="Decisión del comité" area valor={texto} onChange={setTexto} /></Hoja>
      <Hoja abierta={hoja === 'tarea' && !!t} cerrar={cierra} titulo={`Tarea ${tarea}`} detalle={t?.t} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.hacerTarea(x, i.id, tarea, texto, quien), 'Tarea cumplida')) cierra() }}>Marcar como hecha</Button>}>
        {t && <><p className="text-sm text-muted">Documento: {t.acta}.</p>{t.siseve ? <><Campo id="ta-t" label="Código del reporte en SíseVe" valor={texto} onChange={(v) => setTexto(v.toUpperCase())} ayuda="Para probar: SV-2027-000123" /></> : <Campo id="ta-t" label="Qué se hizo" area valor={texto} onChange={setTexto} />}</>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

function Separacion({ i, abrir }: { i: Incidencia; abrir: () => void }) {
  const { d, rol, yo, hacer } = useApp()
  const m = C.separacionDe(i)!
  const e = C.estadoSeparacion(d, m)
  const a = alumnoPor(d, m.alumno)
  const dir = rol === 'direccion'
  const salio = a?.estado !== 'matriculado'
  return (
    <>
      <Titulo>Separación definitiva</Titulo>
      <div className={caja}>
        <Datos2 filas={[['Estado', { 'en plazo': `La familia puede reconsiderar hasta el ${fechaCorta(C.plazoReconsiderar(m))}`, 'por resolver': 'Reconsideración por resolver', firme: 'Firme', revocada: 'Sin efecto' }[e]], ['UGEL', m.ugel ? `Informada el ${fechaCorta(m.ugel)}` : e === 'revocada' ? '' : 'Falta informar'], ['Respuesta', m.reconsidera?.respuesta]]} />
        {dir && e !== 'revocada' && !salio && (
          <div className="mt-3 flex flex-col gap-2">
            {e === 'por resolver' && <Button fullWidth onPress={abrir}>Resolver la reconsideración</Button>}
            {!m.ugel && <Button fullWidth variant="secondary" onPress={() => hacer((x) => C.avisarUgel(x, i.id, nombreCorto(yo)), 'UGEL informada', 'Para asegurar que siga estudiando.')}>Informar a la UGEL</Button>}
            <Button fullWidth variant="danger" isDisabled={e !== 'firme' || !m.ugel} onPress={() => hacer((x) => C.ejecutarSeparacion(x, i.id), 'Salida registrada')}>Registrar la salida</Button>
          </div>
        )}
        {salio && <p className="mt-2 text-sm text-muted">Salió del colegio el {fechaCorta(a!.baja!)}.</p>}
      </div>
    </>
  )
}

function DecidirMedida({ i, alumno, abierta, cerrar }: { i: Incidencia; alumno: string; abierta: boolean; cerrar: () => void }) {
  const { d, rol, yo, hacer } = useApp()
  const [f, setF] = useState({ tipo: '' as TipoMedida | '', detalle: '', dias: '1', desde: '', familia: false, dia: '', hora: '4:00 p. m.' })
  const a = alumnoPor(d, alumno)
  if (!a) return null
  const g = C.gravedadDe(i)
  const dias = [1, 2, 3].map((n) => sumarHabiles(d.hoy, n))
  const tipos = (Object.keys(MEDIDAS) as TipoMedida[]).filter((t) => rol === 'direccion' || !MEDIDAS[t].sancion).map((t) => ({ t, no: C.impide(d, i, alumno, t, rol) }))
  const causas = C.causasCondicional(d, a)
  const cita = g !== 'leve' && !i.reunion
  const guardar = () => {
    const r = hacer((x) => C.decidir(x, i.id, alumno, { tipo: f.tipo as TipoMedida, detalle: f.detalle, dias: +f.dias, desde: dias.includes(f.desde) ? f.desde : dias[0], familia: f.familia, reunion: cita ? { fecha: dias.includes(f.dia) ? f.dia : dias[0], hora: f.hora } : undefined }, nombreCorto(yo), rol), 'Medida registrada', 'La familia recibió el aviso.')
    if (r) { cerrar(); setF({ ...f, tipo: '', detalle: '' }) }
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={`Medida para ${a.nombres}`} detalle={faltaPor(i.falta)?.t} pie={<Button fullWidth size="lg" isDisabled={!f.tipo} onPress={guardar}>Aplicar medida</Button>}>
      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Medida">
        {tipos.map(({ t, no }) => <button key={t} type="button" role="radio" aria-checked={f.tipo === t} disabled={!!no} onClick={() => setF({ ...f, tipo: t })} className={`rounded-2xl px-3.5 py-2.5 text-left ${f.tipo === t ? 'bg-accent text-white' : no ? 'bg-default/60 text-muted' : 'bg-lav-50'}`}><span className="block text-sm font-semibold">{MEDIDAS[t].t}</span><span className={`block text-xs ${f.tipo === t ? 'text-white/85' : 'text-muted'}`}>{no || MEDIDAS[t].d}</span></button>)}
      </div>
      {causas.length > 0 && !d.condicionales[alumno] && f.tipo !== 'condicional' && rol === 'direccion' && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>También corresponde matrícula condicional:</b> {causas.join('; ')}.</p>}
      {f.tipo === 'suspension' && <><Botonera etiqueta="Días" valor={f.dias} onChange={(v) => setF({ ...f, dias: v })} opciones={['1', '2', '3'].map((x) => ({ id: x, t: x }))} /><Botonera etiqueta="Desde" valor={dias.includes(f.desde) ? f.desde : dias[0]} onChange={(v) => setF({ ...f, desde: v })} opciones={dias.map((x) => ({ id: x, t: fechaMedia(x) }))} /></>}
      {f.tipo === 'condicional' && (causas.length ? <p className="rounded-2xl bg-lav-50 p-3 text-sm"><b>Causa:</b> {causas.join('; ')}</p> : <button type="button" role="checkbox" aria-checked={f.familia} onClick={() => setF({ ...f, familia: !f.familia })} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-3 text-left text-sm"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${f.familia ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{f.familia && <Check className="size-3.5" />}</span>No hay apoyo ni compromiso de la familia</button>)}
      {f.tipo && f.tipo !== 'verbal' && <Campo id="md-d" label={f.tipo === 'reparacion' ? 'Cómo reparará el daño' : 'Motivo'} area valor={f.detalle} onChange={(v) => setF({ ...f, detalle: v })} />}
      {f.tipo && cita && <><Botonera etiqueta="Reunión con la familia" valor={dias.includes(f.dia) ? f.dia : dias[0]} onChange={(v) => setF({ ...f, dia: v })} opciones={dias.map((x) => ({ id: x, t: fechaMedia(x) }))} /><Botonera etiqueta="Hora" valor={f.hora} onChange={(v) => setF({ ...f, hora: v })} opciones={['8:00 a. m.', '2:30 p. m.', '4:00 p. m.'].map((x) => ({ id: x, t: x }))} /></>}
      <p className="text-xs leading-relaxed text-muted">Considera su edad, su historial, las circunstancias, el daño y si busca reparar. Nunca se le quita el refrigerio, el baño ni el descanso, ni se le impide entrar al colegio.</p>
    </Hoja>
  )
}

// ---------- Familia y alumno ----------
function MiConvivencia() {
  const { d, alumno, rol, dni, hacer } = useApp()
  const a = alumno!
  const familia = rol === 'apoderado'
  const [id, setId] = useState('')
  const [modo, setModo] = useState<'' | 'version' | 'reconsidera' | 'reportar'>('')
  const [texto, setTexto] = useState('')
  const [r, setR] = useState({ papel: 'afectado' as Papel, lugar: 'Aula', texto: '' })
  const [doc, setDoc] = useState<Doc | null>(null)
  const casos = C.casosDeFamilia(d, a.id)
  const i = casos.find((x) => x.id === id)
  const h = C.historial(d, a.id)
  const meritos = d.meritos.filter((m) => m.alumno === a.id)
  const mios = d.incidencias.filter((x) => x.reporta === dni)
  const g = i && C.gravedadDe(i)
  const mis = i?.decisiones.filter((m) => m.alumno === a.id) ?? []
  const sep = i && C.separacionDe(i)
  const puedeRec = familia && sep?.alumno === a.id && C.estadoSeparacion(d, sep) === 'en plazo'
  const total = h.anio.leves + h.anio.graves + h.anio.muyGraves
  return (
    <Pantalla encabezado={<Encabezado titulo="Convivencia" />}>
      <SelectorHijo />
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-[24px] bg-mint-100 p-4"><p className="text-[28px] font-extrabold leading-none tabular">{h.meritos}</p><p className="mt-1.5 text-sm font-semibold text-mint-700">{h.meritos === 1 ? 'Reconocimiento' : 'Reconocimientos'}</p></div>
        <div className="rounded-[24px] bg-lav-100 p-4"><p className="text-[28px] font-extrabold leading-none tabular">{total}</p><p className="mt-1.5 text-sm font-semibold text-lav-600">{total === 1 ? 'Falta en el año' : 'Faltas en el año'}</p></div>
      </div>
      {d.condicionales[a.id] && <p className="mt-3 rounded-[22px] bg-peach-100 p-4 text-sm text-peach-700"><b>Matrícula 2028 condicional.</b> {d.condicionales[a.id].motivo}. Tutoría coordinará un compromiso.</p>}
      {meritos.length > 0 && <><Titulo>Reconocimientos</Titulo><div className="flex flex-col gap-2">{meritos.map((m) => <Fila key={m.id} icono={<Award className="size-5" />} color="bg-mint-100 text-mint-700" titulo={m.texto} detalle={`${m.por}, ${fechaCorta(m.fecha)}`} />)}</div></>}
      <Titulo>Registros</Titulo>
      <div className="flex flex-col gap-2">
        {!casos.length && <Vacio>Sin registros este año.</Vacio>}
        {casos.map((x) => <Fila key={x.id} titulo={C.tituloCaso(x)} detalle={`${fechaCorta(x.fecha)} · ${x.papeles[a.id] === 'afectado' ? 'fue la persona afectada' : x.decisiones.filter((m) => m.alumno === a.id).map((m) => MEDIDAS[m.tipo].t.toLowerCase()).join(', ') || 'en revisión'}`} derecha={<><Etiqueta i={x} /><ChevronRight className="size-5 shrink-0 text-muted" /></>} onPress={() => { setId(x.id); setModo('') }} />)}
      </div>
      <Titulo>¿Pasó algo?</Titulo>
      <div className={caja}>
        <p className="font-semibold">Cuéntaselo a dirección</p><p className="mt-0.5 text-sm text-muted">Tu identidad se mantiene en reserva. En una emergencia, llama gratis a la Línea 100.</p>
        <Button fullWidth variant="secondary" className="mt-3" onPress={() => setModo('reportar')}><ShieldAlert className="size-4" /> Reportar un hecho</Button>
        {mios.map((x) => <p key={x.id} className="mt-3 border-t border-separator pt-3 text-sm"><b>{x.codigo}</b> <span className="text-muted">· {x.estado === 'cerrada' ? 'atendido' : x.tipo === 'reporte' ? 'dirección lo está revisando' : 'en atención'}</span></p>)}
      </div>
      <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'normas-disciplina' })}><FileText className="size-4" /> Normas de disciplina</Button>

      <Hoja abierta={!!i && !doc} cerrar={() => setId('')} titulo={i && C.tituloCaso(i)} detalle={i && `${i.codigo} · ${fechaMedia(i.fecha)}, ${i.hora}`} pie={i && (modo === 'version' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.darVersion(x, i.id, a.id, 'Familia', texto), 'Versión enviada', 'Se leerá antes de decidir.')) { setModo(''); setTexto('') } }}>Enviar versión</Button> : modo === 'reconsidera' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.pedirReconsideracion(x, i.id, texto), 'Solicitud enviada', 'Responden en 5 días hábiles.')) { setModo(''); setTexto('') } }}>Enviar solicitud</Button> : <><Button size="lg" variant="secondary" className="flex-1" onPress={() => setDoc({ tipo: 'acta-caso', id: i.id, para: a.id })}>Ver copia</Button>{puedeRec ? <Button size="lg" className="flex-1" onPress={() => setModo('reconsidera')}>Reconsiderar</Button> : familia && i.estado !== 'cerrada' && g && !i.versiones.some((v) => v.alumno === a.id && v.quien === 'Familia') && <Button size="lg" className="flex-1" onPress={() => setModo('version')}>Dar versión</Button>}</>)}>
        {i && (modo ? <Campo id="fa-t" label={modo === 'version' ? `Cómo lo cuenta ${a.nombres}` : 'Por qué pides cambiar la decisión'} area valor={texto} onChange={setTexto} /> : (
          <>
            <p className="text-[15px] leading-relaxed">{C.sinNombres(d, i, a.id)}</p>
            <Datos2 filas={[['Lugar', i.lugar], ['Registró', i.registra], ['Gravedad', g ? mayus(g) : i.duda ? 'La define el comité' : ''], ['Estado', i.estado === 'cerrada' ? 'Cerrado' : 'En atención'], ['Reunión', i.reunion ? `${fechaMedia(i.reunion.fecha)}, ${i.reunion.hora}` : ''], ['Acuerdos', i.reunion?.acuerdos]]} />
            {mis.map((m, k) => <div key={k} className="rounded-2xl bg-lav-50 p-3.5 text-sm"><b>{MEDIDAS[m.tipo].t}</b>{m.dias && <span className="block">No asiste: {m.dias.map(fechaMedia).join(', ')}</span>}{m.detalle && <span className="block text-muted">{m.detalle}</span>}</div>)}
            {sep?.alumno === a.id && <Alert status="warning"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>{{ 'en plazo': `Puedes pedir una reconsideración hasta el ${fechaMedia(C.plazoReconsiderar(sep))}.`, 'por resolver': `El comité responde hasta el ${fechaMedia(sep.reconsidera?.limite ?? sep.fecha)}.`, firme: 'La decisión es firme. La UGEL ayuda a encontrar otro colegio.', revocada: 'La decisión quedó sin efecto.' }[C.estadoSeparacion(d, sep)]}</Alert.Description></Alert.Content></Alert>}
          </>
        ))}
      </Hoja>
      <Hoja abierta={modo === 'reportar'} cerrar={() => setModo('')} titulo="Reportar un hecho" detalle="Solo lo lee dirección" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.reportar(x, { alumno: a.id, dni, de: familia ? 'Familia' : 'Estudiante', ...r }), 'Reporte enviado', (c) => `Código ${c}`)) { setModo(''); setR({ papel: 'afectado', lugar: 'Aula', texto: '' }) } }}>Enviar</Button>}>
        <Botonera etiqueta={familia ? `¿Le pasó a ${a.nombres}?` : '¿Te pasó a ti?'} cols={2} valor={r.papel} onChange={(v) => setR({ ...r, papel: v })} opciones={[{ id: 'afectado', t: 'Sí' }, { id: 'testigo', t: familia ? 'Lo vio o lo supo' : 'Lo vi o lo supe' }]} />
        <Elegir label="Dónde" valor={r.lugar} onChange={(v) => setR({ ...r, lugar: v })} opciones={LUGARES.map((x) => ({ id: x, t: x }))} />
        <Campo id="re-t" label="Qué pasó" area valor={r.texto} onChange={(v) => setR({ ...r, texto: v })} />
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
