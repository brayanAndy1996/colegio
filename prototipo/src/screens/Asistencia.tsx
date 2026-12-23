// Asistencia del colegio para secretaría y dirección: el día, las ausencias seguidas y el registro mensual en SIAGIE.
import { useMemo, useState } from 'react'
import { Button, Chip, toast } from '@heroui/react'
import { Check, ChevronRight, DoorOpen, Download, LogIn, Phone, Send } from 'lucide-react'
import { useApp } from '../store'
import { esLectivo, fechaCorta, fechaLarga, fechaMedia, mayus, mesEscolar, miles, nombreMes, relativa, sumarHabiles } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import * as S from '../dominio/asistencia'
import { alumnoPor, alumnosDe2027, apoderadoPor, dondeEstudia, marcaDe, nombreCorto, seccionPor } from '../dominio/reglas'
import type { TipoSeguimiento } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { BuscarAlumno, Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

type Vista = 'hoy' | 'ausencias' | 'mes'
export function AsistenciaColegio() {
  const { d, sede, multiSede, param, ver } = useApp()
  const aus = S.ausencias(d, sede)
  const vista: Vista = (['ausencias', 'mes'] as const).find((x) => x === param) ?? 'hoy'
  return (
    <Pantalla encabezado={<Encabezado titulo="Asistencia" />}>
      <Pastillas etiqueta="Sección" valor={vista} onChange={(v) => ver({ param: v })} opciones={[{ id: 'hoy', t: 'Hoy' }, { id: 'ausencias', t: aus.length ? `Ausencias (${aus.length})` : 'Ausencias' }, { id: 'mes', t: 'Registro mensual' }]} />
      {multiSede && <div className="mt-3"><SelectorSede compacto /></div>}
      <div className="mt-4">{vista === 'hoy' ? <Hoy /> : vista === 'ausencias' ? <Ausencias /> : <Mes />}</div>
    </Pantalla>
  )
}

function Hoy() {
  const { d, sede, yo, hacer } = useApp()
  const quien = nombreCorto(yo)
  const [hoja, setHoja] = useState<'' | 'ingreso' | 'salida'>('')
  const [al, setAl] = useState('')
  const [hora, setHora] = useState('08:20')
  const [recoge, setRecoge] = useState('')
  const [motivo, setMotivo] = useState('')
  const [todas, setTodas] = useState(false)
  const secs = useMemo(() => S.hoyPorSeccion(d, sede), [d, sede])
  const faltan = secs.filter((x) => x.falta)
  const listas = secs.filter((x) => !x.falta)
  const suma = (k: 'total' | 'faltas' | 'tardanzas') => listas.reduce((n, x) => n + x[k], 0)
  const total = suma('total')
  const pct = total ? Math.round(((total - suma('faltas')) / total) * 1000) / 10 : 0
  const alumnos = alumnosDe2027(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)
  const a = al ? alumnoPor(d, al) : undefined
  const apo = a && apoderadoPor(d, a.apoderado)
  const personas = apo ? [{ id: `${apo.nombres} ${apo.apellidos}`, t: `${apo.nombres} ${apo.apellidos}`, d: apo.parentesco }, ...(d.autorizados[apo.dni] ?? []).filter((x) => x.estado === 'validado').map((x) => ({ id: x.nombre, t: x.nombre, d: x.parentesco }))] : []
  const salidas = d.salidas.filter((x) => x.fecha === d.hoy && alumnoPor(d, x.alumno))
  const validar = Object.entries(d.autorizados).flatMap(([dni, l]) => l.filter((x) => x.estado === 'por validar').map((x) => ({ dni, x })))
  const abrir = (h: typeof hoja) => { setAl(''); setRecoge(''); setMotivo(''); setHoja(h) }
  if (!esLectivo(d.hoy)) return <Vacio dibujo>Hoy no hay clases.</Vacio>
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p>
        <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{total ? `${pct}%` : '—'}</p>
        <p className="mt-1.5 text-sm text-muted">{miles(total - suma('faltas'))} de {miles(total)} alumnos · {suma('tardanzas')} tardanzas · {suma('faltas')} faltas</p>
        <div className="mt-4 flex gap-2"><Button size="lg" className="flex-1" onPress={() => abrir('ingreso')}><LogIn className="size-5" /> Ingreso tarde</Button><Button size="lg" variant="secondary" className="flex-1 bg-white" onPress={() => abrir('salida')}><DoorOpen className="size-5" /> Salida</Button></div>
      </div>
      {faltan.length > 0 && <><Titulo>Falta tomar asistencia</Titulo><div className="flex flex-col gap-2">{faltan.map(({ s }) => <Fila key={s.id} titulo={`${s.nombre} · ${NIVEL_NOMBRE[GRADO[s.grado].nivel].toLowerCase()}`} detalle={d.config.sedes.find((x) => x.id === s.sede)?.nombre} />)}<Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => hacer(S.recordarAsistencia, 'Recordatorio enviado', (n) => `${n} ${n === 1 ? 'docente' : 'docentes'}`)}><Send className="size-4" /> Recordar</Button></div></>}
      {validar.length > 0 && <><Titulo>Personas por validar</Titulo><p className="-mt-1.5 mb-2.5 text-sm text-muted">Compara su DNI antes del primer recojo.</p><div className="flex flex-col gap-2">{validar.map(({ dni, x }) => <Fila key={x.id} titulo={x.nombre} detalle={`${x.parentesco} · DNI ${x.dni}`} derecha={<Button size="sm" onPress={() => hacer((y) => ({ ...y, autorizados: { ...y.autorizados, [dni]: y.autorizados[dni].map((z) => (z.id === x.id ? { ...z, estado: 'validado' } : z)) } }), 'Persona validada', 'Ya puede recoger al alumno.')}>Validar</Button>} />)}</div></>}
      {salidas.length > 0 && <><Titulo>Salidas antes de hora</Titulo><div className="flex flex-col gap-2">{salidas.map((x) => <Fila key={x.id} titulo={nombreCorto(alumnoPor(d, x.alumno)!)} detalle={`${x.hora} con ${x.recoge} · ${x.motivo}`} />)}</div></>}
      <Titulo>Por nivel</Titulo>
      <Datos2 filas={NIVELES.filter((n) => d.config.niveles[n]).map((n) => { const l = listas.filter((x) => GRADO[x.s.grado].nivel === n); const t = l.reduce((k, x) => k + x.total, 0); const f = l.reduce((k, x) => k + x.faltas, 0); return [NIVEL_NOMBRE[n], `${t ? (((t - f) / t) * 100).toFixed(1) : '—'}% · ${f} faltas`] })} />
      <Titulo>Secciones con más faltas</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">{[...listas].sort((x, y) => y.faltas - x.faltas).slice(0, todas ? undefined : 5).map((x, i) => <div key={x.s.id} className={`flex items-center gap-3 py-2.5 text-sm ${i ? 'border-t border-separator' : ''}`}><span className="min-w-0 flex-1"><b>{x.s.nombre}</b> <span className="text-muted">· {d.config.sedes.find((y) => y.id === x.s.sede)?.nombre.replace('Sede ', '')}</span></span><span className="tabular text-muted">{x.tardanzas} T</span><b className="w-16 text-right tabular">{x.faltas} de {x.total}</b></div>)}</div>
      <Button fullWidth variant="ghost" className="mt-1" onPress={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver las ${listas.length} secciones`}</Button>

      <Hoja abierta={hoja === 'ingreso'} cerrar={() => setHoja('')} titulo="Ingreso tarde" detalle="La falta de hoy pasa a tardanza y se avisa a la familia" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => S.registrarIngreso(x, al, hora, quien), 'Ingreso registrado', 'La familia recibió el aviso.')) setHoja('') }}>Registrar ingreso</Button>}>
        <BuscarAlumno alumnos={alumnos} valor={al} onChange={setAl} />
        {a && marcaDe(d, a, d.hoy) && <p className="text-sm text-muted">Hoy figura: {({ presente: 'presente', tardanza: 'tardanza', falta: 'falta', justificada: 'ausencia justificada' })[marcaDe(d, a, d.hoy)!.e]}.</p>}
        <Campo id="ig-h" label="Hora de ingreso" tipo="time" min="08:01" max="13:30" valor={hora} onChange={setHora} />
        <p className="text-xs text-muted">Por ley, ningún alumno se queda afuera por llegar tarde.</p>
      </Hoja>
      <Hoja abierta={hoja === 'salida'} cerrar={() => setHoja('')} titulo="Salida antes de hora" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => S.registrarSalida(x, { alumno: al, motivo, recoge }, quien), 'Salida registrada', 'Se avisó a la familia y a tutoría.')) setHoja('') }}>Registrar salida</Button>}>
        <BuscarAlumno alumnos={alumnos} valor={al} onChange={(v) => { setAl(v); setRecoge('') }} />
        {a && <><Elegir label="Quién lo recoge" valor={recoge} onChange={setRecoge} opciones={personas} /><p className="-mt-2 text-xs text-muted">Solo personas validadas. Pide el QR del día y el DNI.</p></>}
        <Campo id="sa-m" label="Motivo" valor={motivo} onChange={setMotivo} />
      </Hoja>
    </>
  )
}

const COLOR = { seguir: 'warning', demuna: 'danger', retiro: 'danger' } as const
function Ausencias() {
  const { d, sede, yo, hacer } = useApp()
  const l = S.ausencias(d, sede)
  const [id, setId] = useState('')
  const [tipo, setTipo] = useState<TipoSeguimiento>('llamada')
  const [texto, setTexto] = useState('')
  const dias = [1, 2, 3].map((n) => sumarHabiles(d.hoy, n))
  const [vuelve, setVuelve] = useState('')
  const x = l.find((y) => y.a.id === id)
  const dia = dias.includes(vuelve) ? vuelve : dias[0]
  return (
    <>
      <p className="mb-3 text-sm text-muted">Tres o más días seguidos sin justificar.</p>
      <div className="flex flex-col gap-2">
        {!l.length && <Vacio dibujo>Nadie falta hace tres días o más.</Vacio>}
        {l.slice(0, 20).map((y) => {
          const apo = apoderadoPor(d, y.a.apoderado)!
          return (
            <div key={y.a.id} className="rounded-[22px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{nombreCorto(y.a)}</p><p className="text-sm text-muted">{dondeEstudia(d, y.a)} · desde el {fechaCorta(y.desde)}</p></div><Chip size="sm" variant="soft" color={COLOR[y.etapa]}>{y.dias} días</Chip></div>
              {y.gestiones.map((g) => <p key={g.id} className="mt-2 text-sm"><b>{S.SEGUIMIENTO[g.tipo]}</b> <span className="text-muted">· {relativa(g.fecha, d.hoy)}, {g.por}</span><span className="block">{g.texto}</span></p>)}
              <p className={`mt-2 text-sm font-semibold ${y.etapa === 'seguir' ? 'text-lav-600' : 'text-coral-700'}`}>{S.siguienteAusencia(y)}</p>
              <div className="mt-3 flex gap-2"><a href={`tel:+51${apo.celular}`} className="flex h-9 items-center gap-1.5 rounded-xl bg-lav-50 px-3 text-sm font-semibold text-lav-600"><Phone className="size-4" aria-hidden="true" /> {apo.celular}</a><Button size="sm" className="flex-1" onPress={() => { setId(y.a.id); setTexto(''); setTipo(y.etapa !== 'seguir' && y.gestiones.some((g) => g.tipo !== 'demuna') && !y.gestiones.some((g) => g.tipo === 'demuna') ? 'demuna' : 'llamada') }}>Registrar gestión</Button></div>
            </div>
          )
        })}
        {l.length > 20 && <p className="text-sm text-muted">Y {l.length - 20} más.</p>}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Sin respuesta de la familia: a los 15 días se informa a la DEMUNA y, pasados 60, procede el retiro en SIAGIE.</p>
      <Hoja abierta={!!x} cerrar={() => setId('')} titulo="Registrar gestión" detalle={x && `${nombreCorto(x.a)} · ${x.dias} días sin venir`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => S.seguirAusencia(y, id, tipo, texto, nombreCorto(yo), tipo === 'retorno' ? dia : undefined), tipo === 'retiro' ? 'Retiro registrado' : 'Gestión registrada', tipo === 'retorno' ? `Vuelve el ${fechaMedia(dia)}` : undefined)) setId('') }}>Guardar</Button>}>
        <Botonera etiqueta="Qué se hizo" cols={2} valor={tipo} onChange={setTipo} opciones={(Object.keys(S.SEGUIMIENTO) as TipoSeguimiento[]).map((t) => ({ id: t, t: S.SEGUIMIENTO[t] }))} />
        {tipo === 'retorno' && <Botonera etiqueta="Vuelve el" valor={dia} onChange={setVuelve} opciones={dias.map((f) => ({ id: f, t: fechaMedia(f) }))} />}
        <Campo id="au-t" label={tipo === 'demuna' ? 'Número de oficio o detalle' : 'Resultado'} area valor={texto} onChange={setTexto} />
      </Hoja>
    </>
  )
}

function Mes() {
  const { d, sede, rol, hacer, secciones } = useApp()
  const pend = S.mesesPorRegistrar(d, sede)
  const [mes, setMes] = useState(String(pend[0]?.mes ?? mesEscolar(d.hoy)))
  const mias = secciones.filter((s) => sede === 'todas' || s.sede === sede)
  const [sid, setSid] = useState('')
  const s = mias.find((x) => x.id === sid) ?? mias[0]
  const [doc, setDoc] = useState<Doc | null>(null)
  const m = +mes
  const h = useMemo(() => (s ? S.hojaMensual(d, s.id, m) : null), [d, s, m])
  if (!s || !h) return <Vacio>No hay secciones activas.</Vacio>
  const reg = S.enSiagieMes(d, s.id, m)
  const cierra = d.hoy > (m === 12 ? '2027-12-17' : S.finDeMes(m))
  const faltan = pend.find((x) => x.mes === m)?.secs ?? []
  const t = (k: 'faltas' | 'justificadas' | 'tardanzas') => h.filas.reduce((n, f) => n + f[k], 0)
  const bajar = () => {
    const url = URL.createObjectURL(new Blob([`\ufeff${S.csvAsistencia(d, s.id, m)}`], { type: 'text/csv;charset=utf-8' }))
    const x = document.createElement('a')
    x.href = url
    x.download = `asistencia-${s.id}-${nombreMes(m)}.csv`
    x.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success('Archivo descargado', { description: 'Ábrelo con Excel.' })
  }
  return (
    <>
      {pend.length > 0 && <div className="mb-4 rounded-[28px] bg-peach-100 p-5"><p className="text-sm font-semibold text-peach-700">Por registrar en SIAGIE</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{pend.map((x) => `${mayus(nombreMes(x.mes))}: ${x.secs.length} secciones`).join(' · ')}</p></div>}
      <div className="flex flex-col gap-3">
        <Elegir label="Mes" valor={mes} onChange={setMes} opciones={Array.from({ length: mesEscolar(d.hoy) - 2 }, (_, i) => ({ id: String(i + 3), t: mayus(nombreMes(i + 3)) }))} />
        <Elegir label="Sección" valor={s.id} onChange={setSid} opciones={mias.map((x) => ({ id: x.id, t: `${x.nombre} · ${NIVEL_NOMBRE[GRADO[x.grado].nivel].toLowerCase()}`, d: d.config.sedes.find((y) => y.id === x.sede)?.nombre }))} />
      </div>
      <div className="mt-3"><Datos2 filas={[['Días de clase', h.dias.length], ['Faltas', t('faltas')], ['Justificadas', t('justificadas')], ['Tardanzas', t('tardanzas')], ['SIAGIE', reg ? `Registrado el ${fechaCorta(reg)}` : cierra ? 'Por registrar' : 'El mes sigue abierto']]} /></div>
      <div className="mt-3 flex gap-2"><Button variant="secondary" className="flex-1 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'asistencia-mes', seccion: s.id, mes: m })}>Ver cuadro <ChevronRight className="size-4" /></Button><Button variant="secondary" className="flex-1 bg-white shadow-sm" onPress={bajar}><Download className="size-4" /> Descargar</Button></div>
      {rol === 'secretaria' && faltan.length > 0 && <Button fullWidth size="lg" className="mt-3" onPress={() => hacer((x) => S.registrarMes(x, m, faltan.map((y) => y.id)), 'Mes registrado en SIAGIE', `${faltan.length} secciones de ${nombreMes(m)}`)}><Check className="size-5" /> Marcar {nombreMes(m)} como registrado</Button>}
      <p className="mt-4 text-xs leading-relaxed text-muted">El registro en SIAGIE es mensual. La carga es simulada: el archivo es una tabla propia, no el formato oficial.</p>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
