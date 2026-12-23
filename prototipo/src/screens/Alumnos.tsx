import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, SearchField, Tabs } from '@heroui/react'
import { FileText, HeartPulse, Pencil, Plus, QrCode, ShieldCheck, Trash2 } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { INICIO_CLASES, fechaCorta, fechaDoc, fechaMedia, iso, miles, soles, soloDigitos, titulo, validar, mesEscolar } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import {
  alertas, alumnoActual, alumnosDelAnio, apoderadoPor, areasEnRiesgo, buscarAlumnos, cuotas, deuda, dondeEstudia, gradoDe, nombreCorto, nombreLista, periodos, promedio, resumenAsistencia, saludDe, seccionPor, seccionesDocente, situacionDe, SITUACION, ultimoPeriodo,
} from '../dominio/reglas'
import { historial, textoHistorial } from '../dominio/disciplina'
import type { Alumno, Nivel, Salud } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { QrEjemplo } from '../components/QrEjemplo'
import { USOS_IMAGEN, imagenDe, permitirImagen } from '../dominio/comunicados'
import { Campo, Cara, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Nota, Pantalla, Pastillas, SelectorHijo, SelectorSede, Titulo, Vacio } from '../components/ui'

const PARENTESCO = ['Abuelo o abuela', 'Tío o tía', 'Hermano mayor de edad', 'Movilidad escolar', 'Otro']

// ---------- Ficha del alumno (familia) ----------
export function FichaFamilia() {
  const { d, alumno, dni, hacer } = useApp()
  const a = alumno!
  const apo = apoderadoPor(d, dni)!
  const autor = [{ id: 'yo', nombre: `${apo.nombres} ${apo.apellidos}`, parentesco: apo.parentesco, dni: apo.dni, celular: apo.celular, estado: 'validado' as const }, ...(d.autorizados[dni] ?? [])]
  const [recoge, setRecoge] = useState('yo')
  const [qr, setQr] = useState(false)
  const [nuevo, setNuevo] = useState(false)
  const [f, setF] = useState({ nombre: '', dni: '', parentesco: PARENTESCO[0], celular: '' })
  const [visto, setVisto] = useState(false)
  const salud = saludDe(d, a)
  const [edita, setEdita] = useState<Salud | null>(null)
  const quien = autor.find((x) => x.id === recoge) ?? autor[0]
  const e = { nombre: validar.texto(f.nombre, 'el nombre completo'), dni: validar.dni(f.dni) || (autor.some((x) => x.dni === f.dni) ? 'Esa persona ya está autorizada' : ''), celular: validar.celular(f.celular) }
  const agregar = () => {
    setVisto(true)
    if (Object.values(e).some(Boolean)) return
    hacer((x) => ({ ...x, autorizados: { ...x.autorizados, [dni]: [...(x.autorizados[dni] ?? []), { id: A.nuevoId('a'), nombre: titulo(f.nombre), dni: f.dni, parentesco: f.parentesco, celular: f.celular, estado: 'por validar' }] } }), 'Persona agregada', 'Secretaría valida su DNI antes del primer recojo.')
    setNuevo(false); setVisto(false); setF({ nombre: '', dni: '', parentesco: PARENTESCO[0], celular: '' })
  }
  const foto = imagenDe(d, a)
  const atenciones = d.atenciones.filter((x) => x.alumno === a.id)
  return (
    <Pantalla encabezado={<Encabezado titulo="Ficha del alumno" />}>
      <SelectorHijo />
      <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-center gap-2"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">Recojo seguro</p><p className="mt-1 text-[22px] font-extrabold leading-tight">¿Quién recoge hoy a {a.nombres.split(' ')[0]}?</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600"><ShieldCheck className="size-7" aria-hidden="true" /></span></div>
        <div className="mt-3"><Elegir label="Persona" valor={quien.id} onChange={setRecoge} opciones={autor.filter((x) => x.estado === 'validado').map((x) => ({ id: x.id, t: x.nombre, d: x.parentesco }))} /></div>
        <Button fullWidth size="lg" className="mt-3" onPress={() => setQr(true)}><QrCode className="size-5" /> Generar QR de recojo</Button>
      </div>
      <Titulo>Personas autorizadas</Titulo>
      <div className="flex flex-col gap-2">
        {autor.map((x) => <Fila key={x.id} icono={x.nombre.split(' ').slice(0, 2).map((y) => y[0]).join('')} color={x.estado === 'validado' ? undefined : 'bg-peach-100 text-peach-700'} titulo={x.nombre} detalle={`${x.parentesco} · DNI ••••${x.dni.slice(-4)}${x.estado === 'validado' ? '' : ' · por validar'}`} derecha={x.id !== 'yo' && <Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar a ${x.nombre}`} onPress={() => { if (recoge === x.id) setRecoge('yo'); hacer((y) => ({ ...y, autorizados: { ...y.autorizados, [dni]: y.autorizados[dni].filter((z) => z.id !== x.id) } }), `${x.nombre} ya no está autorizado`) }}><Trash2 className="size-4" /></Button>} />)}
        <Button variant="secondary" fullWidth onPress={() => setNuevo(true)} className="bg-white shadow-sm"><Plus className="size-4" /> Agregar persona</Button>
      </div>
      <div className="mb-3 mt-6 flex items-center justify-between"><h2 className="text-[17px] font-bold">Salud</h2><Button size="sm" variant="secondary" onPress={() => setEdita({ ...salud, emergencia: salud.emergencia || apo.celular })}><Pencil className="size-4" /> Editar</Button></div>
      <Datos2 filas={[['Grupo sanguíneo', salud.sangre || 'Por completar'], ['Alergias', salud.alergias || 'Ninguna registrada'], ['Condiciones', salud.condiciones || 'Ninguna registrada'], ['Seguro', salud.seguro || 'Por completar'], ['Emergencia', salud.emergencia || apo.celular]]} />
      <Titulo>Fotos de {a.nombres}</Titulo>
      <div className="rounded-[24px] bg-white p-4 shadow-sm">
        <p className="text-sm text-muted">{foto ? `Decidiste el ${fechaMedia(d.imagen[a.id].fecha)}. Puedes cambiarlo cuando quieras.` : 'El colegio no publica fotos sin tu permiso. Elige dónde sí.'}</p>
        <div className="mt-3 flex flex-col gap-4">{USOS_IMAGEN.map((u) => <Interruptor key={u.id} titulo={u.t} isSelected={!!foto?.[u.id]} onChange={(v) => hacer((x) => permitirImagen(x, a.id, USOS_IMAGEN.map((y) => y.id).filter((y) => (y === u.id ? v : foto?.[y])), dni), v ? 'Permiso registrado' : 'Permiso retirado', v ? u.t : `Ya no se publicará en: ${u.t.toLowerCase()}`)} />)}</div>
        {!foto && <Button fullWidth variant="secondary" className="mt-4" onPress={() => hacer((x) => permitirImagen(x, a.id, [], dni), 'Respuesta registrada', 'No se publicarán sus fotos.')}>No autorizo ninguno</Button>}
      </div>
      <Titulo>Atenciones en tópico</Titulo>
      <div className="flex flex-col gap-2">{!atenciones.length && <Vacio>Sin atenciones este año.</Vacio>}{atenciones.map((x) => <Fila key={x.id} icono={<HeartPulse className="size-5" />} color="bg-coral-100 text-coral-700" titulo={x.motivo} detalle={`${fechaCorta(x.fecha)}, ${x.hora} · ${x.accion}`} />)}</div>
      <Titulo>Matrícula</Titulo>
      <Datos2 filas={[['Código', a.matricula.codigo], ['Sección', dondeEstudia(d, a)], ['Nacimiento', fechaDoc(a.nacimiento)], ['DNI', a.id], ['Por regularizar', a.docsPendientes?.join(', ')]]} />

      <Hoja abierta={qr} cerrar={() => setQr(false)} titulo="QR de recojo" detalle={`${nombreCorto(a)} · ${dondeEstudia(d, a)}`}>
        <div className="flex flex-col items-center text-center"><div className="rounded-[24px] bg-lav-100 p-4"><QrEjemplo semilla={`${a.id}${quien.dni}${d.hoy}`} className="size-48" /></div><p className="mt-3 font-bold">{quien.nombre}</p><p className="text-sm text-muted">Válido solo el {fechaMedia(d.hoy)}, con su DNI en portería.</p></div>
      </Hoja>
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Agregar persona autorizada" pie={<Button fullWidth size="lg" onPress={agregar}>Agregar</Button>}>
        <Campo id="aut-n" label="Nombres y apellidos" valor={f.nombre} onChange={(v) => setF({ ...f, nombre: v })} error={visto ? e.nombre : ''} />
        <Campo id="aut-d" label="DNI" modo="numeric" valor={f.dni} onChange={(v) => setF({ ...f, dni: soloDigitos(v, 8) })} error={visto ? e.dni : ''} />
        <Campo id="aut-c" label="Celular" modo="tel" valor={f.celular} onChange={(v) => setF({ ...f, celular: soloDigitos(v, 9) })} error={visto ? e.celular : ''} />
        <Elegir label="Parentesco" valor={f.parentesco} onChange={(v) => setF({ ...f, parentesco: v })} opciones={PARENTESCO.map((x) => ({ id: x, t: x }))} />
      </Hoja>
      <Hoja abierta={!!edita} cerrar={() => setEdita(null)} titulo="Ficha médica" detalle={nombreCorto(a)} pie={<Button fullWidth size="lg" isDisabled={!!edita && !!validar.celular(edita.emergencia)} onPress={() => { hacer((x) => ({ ...x, salud: { ...x.salud, [a.id]: edita! } }), 'Ficha actualizada', 'Tópico y tutoría ya la ven.'); setEdita(null) }}>Guardar</Button>}>
        {edita && (
          <>
            <Elegir label="Grupo sanguíneo" valor={edita.sangre || 'O+'} onChange={(v) => setEdita({ ...edita, sangre: v })} opciones={['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((x) => ({ id: x, t: x }))} />
            <Campo id="s-al" label="Alergias" opcional valor={edita.alergias} onChange={(v) => setEdita({ ...edita, alergias: v })} placeholder="Medicinas o alimentos" />
            <Campo id="s-co" label="Condiciones" opcional valor={edita.condiciones} onChange={(v) => setEdita({ ...edita, condiciones: v })} placeholder="Ej.: asma, usa lentes" />
            <Elegir label="Seguro" valor={edita.seguro || 'EsSalud'} onChange={(v) => setEdita({ ...edita, seguro: v })} opciones={['EsSalud', 'SIS', 'Seguro privado', 'Ninguno'].map((x) => ({ id: x, t: x }))} />
            <Campo id="s-em" label="Celular de emergencia" modo="tel" valor={edita.emergencia} onChange={(v) => setEdita({ ...edita, emergencia: soloDigitos(v, 9) })} error={edita.emergencia.length === 9 ? validar.celular(edita.emergencia) : ''} />
          </>
        )}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Directorio (docente, secretaría y dirección) ----------
export function Directorio() {
  const { d, sede, multiSede, rol, dni, param, secciones, ver } = useApp()
  const [q, setQ] = useState('')
  const [nivel, setNivel] = useState<'todos' | 'alerta' | Nivel>('todos')
  const [sec, setSec] = useState('todas')
  const [tope, setTope] = useState(30)
  const [id, setId] = useState(param)
  const docente = rol === 'docente'
  const mias = seccionesDocente(d, dni).map((x) => x.id)
  const base = useMemo(() => alumnosDelAnio(d).filter((a) => { const s = seccionPor(d, a.seccion)!; return docente ? mias.includes(s.id) : sede === 'todas' || s.sede === sede }), [d, sede, docente, mias.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const enAlerta = useMemo(() => new Map(alertas(d, base).map((x) => [x.a.id, x.motivo])), [d, base])
  const lista = useMemo(() => buscarAlumnos(base, q).filter((a) => (nivel === 'todos' ? true : nivel === 'alerta' ? enAlerta.has(a.id) : gradoDe(d, a).nivel === nivel) && (sec === 'todas' || a.seccion === sec)).sort((x, y) => nombreLista(x).localeCompare(nombreLista(y), 'es')), [d, base, q, nivel, sec, enAlerta])
  useEffect(() => setTope(30), [q, nivel, sec, sede])
  const secs = secciones.filter((s) => (docente ? mias.includes(s.id) : (sede === 'todas' || s.sede === sede) && (nivel === 'todos' || nivel === 'alerta' || GRADO[s.grado].nivel === nivel)))
  return (
    <Pantalla encabezado={<Encabezado titulo={docente ? 'Mis alumnos' : 'Alumnos'} />}>
      <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar alumno"><SearchField.Group className="h-12 bg-white"><SearchField.SearchIcon /><SearchField.Input placeholder="Nombre, apellido o DNI" className="text-base" /><SearchField.ClearButton /></SearchField.Group></SearchField>
      <div className="mt-3"><Pastillas etiqueta="Filtrar" valor={nivel} onChange={(v) => { setNivel(v); setSec('todas') }} opciones={[{ id: 'todos', t: 'Todos' }, { id: 'alerta', t: `Con alerta (${enAlerta.size})` }, ...(docente ? [] : NIVELES.filter((n) => d.config.niveles[n]).map((n) => ({ id: n, t: NIVEL_NOMBRE[n] })))]} /></div>
      <div className="mt-2 flex gap-2">{multiSede && !docente && <SelectorSede compacto />}<Elegir label="Sección" compacto className="min-w-0 flex-1" valor={secs.some((s) => s.id === sec) ? sec : 'todas'} onChange={setSec} opciones={[{ id: 'todas', t: 'Todas las secciones' }, ...secs.map((s) => ({ id: s.id, t: `${s.nombre} · ${GRADO[s.grado].nivel}`, d: docente ? undefined : d.config.sedes.find((x) => x.id === s.sede)?.nombre }))]} /></div>
      <p className="mb-2 mt-3 text-sm text-muted">{miles(lista.length)} {lista.length === 1 ? 'alumno' : 'alumnos'}</p>
      <div className="flex flex-col gap-2">
        {lista.slice(0, tope).map((a) => (
          <button key={a.id} type="button" onClick={() => setId(a.id)} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm">
            <Cara a={a} alerta={enAlerta.has(a.id)} />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{nombreLista(a)}</span><span className="block truncate text-sm text-muted">{dondeEstudia(d, a)}{multiSede && !docente ? ` · ${d.config.sedes.find((s) => s.id === seccionPor(d, a.seccion)!.sede)?.nombre.replace('Sede ', '')}` : ''}</span></span>
            {!a.ejemplo ? <Chip size="sm" color="accent">Nuevo</Chip> : enAlerta.has(a.id) && <Chip size="sm" variant="soft" color="warning">Alerta</Chip>}
          </button>
        ))}
        {!lista.length && <Vacio>No hay alumnos con ese filtro.</Vacio>}
        {lista.length > tope && <Button variant="secondary" className="bg-white shadow-sm" onPress={() => setTope(tope + 50)}>Ver más ({miles(lista.length - tope)})</Button>}
      </div>
      <FichaAlumno id={id} cerrar={() => { setId(''); ver({ param: '' }) }} alerta={enAlerta.get(id)} />
    </Pantalla>
  )
}

function FichaAlumno({ id, cerrar, alerta }: { id: string; cerrar: () => void; alerta?: string }) {
  const { d, rol, esPrivada, hacer, ir } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const a: Alumno | undefined = alumnosDelAnio(d).find((x) => x.id === id)
  if (!a) return null
  const per = ultimoPeriodo(d)
  const fin = situacionDe(d, a)
  const mes = resumenAsistencia(d, a, iso(d.anio, mesEscolar(d), 1), d.hoy)
  const anio = resumenAsistencia(d, a, INICIO_CLASES[d.anio], d.hoy)
  const apo = apoderadoPor(d, a.apoderado)!
  const s = saludDe(d, a)
  const pr = promedio(d, a, per)
  const riesgo = areasEnRiesgo(d, a, per)
  const debe = deuda(d, a)
  const h = historial(d, a.id)
  const oficina = rol === 'secretaria' || rol === 'direccion'
  return (
    <>
      <Hoja abierta={!!id && !doc} cerrar={cerrar} titulo={`${a.nombres} ${a.apellidos}`} detalle={`${dondeEstudia(d, a)} · DNI ${a.id}`}>
        {alerta && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Alerta:</b> {alerta}</p>}
        <Tabs>
          <Tabs.ListContainer><Tabs.List aria-label="Ficha" className="w-full">{['Resumen', 'Familia', 'Salud', ...(oficina ? ['Matrícula'] : [])].map((t) => <Tabs.Tab key={t} id={t} className="flex-1 px-2">{t}<Tabs.Indicator /></Tabs.Tab>)}</Tabs.List></Tabs.ListContainer>
          <Tabs.Panel id="Resumen" className="pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-lav-50 p-3"><p className="text-xl font-extrabold tabular">{anio.total ? `${anio.pct}%` : '—'}</p><p className="text-xs font-semibold text-muted">Asistencia del año</p></div>
              <div className="rounded-2xl bg-lav-50 p-3">{pr !== null ? <p className="text-xl font-extrabold tabular">{pr.toFixed(1)}</p> : <Nota valor={null} />}<p className="text-xs font-semibold text-muted">Promedio {periodos(d)[per].n} {d.config.periodo}</p></div>
            </div>
            <div className="mt-2"><Datos2 filas={[['Este mes', `${mes.falta} faltas · ${mes.tardanza} tardanzas`], ['Por debajo de 11', riesgo.length ? riesgo.map((x) => x.nombre).join(', ') : 'Ninguna área'], ['Situación final', fin.estado === 'pendiente' ? '' : `${SITUACION[fin.estado].t}${fin.condicional ? ', matrícula condicional' : ''}`], ['Inclusión', a.nee ? 'Requiere apoyos' : ''], ...(rol === 'docente' || rol === 'direccion' ? [['Convivencia', `${textoHistorial(h)}${h.meritos ? ` · ${h.meritos} ${h.meritos === 1 ? 'reconocimiento' : 'reconocimientos'}` : ''}`] as [string, string]] : []), ...(oficina && esPrivada ? [['Pensiones', debe ? `${soles(debe)} vencidos` : 'Al día'] as [string, string]] : [])]} /></div>
            {d.anio === 2028 && <Button fullWidth variant="secondary" className="mt-3" onPress={() => setDoc({ tipo: 'trayectoria', alumno: a.id })}><FileText className="size-4" /> {d.previo && alumnoActual(d.previo, a.id) ? 'Cómo le fue en 2027' : 'Ficha de llegada'}</Button>}
          </Tabs.Panel>
          <Tabs.Panel id="Familia" className="pt-3"><Datos2 filas={[['Apoderado', `${apo.nombres} ${apo.apellidos}`], ['Parentesco', apo.parentesco], ['Celular', <a key="t" className="text-lav-600" href={`tel:+51${apo.celular}`}>{apo.celular}</a>], ['Correo', apo.correo], ['Fotos', (() => { const f = imagenDe(d, a); const l = USOS_IMAGEN.filter((u) => f?.[u.id]).map((u) => ({ web: 'web', redes: 'redes', impreso: 'impresos' })[u.id]); return l.length ? `Sí: ${l.join(', ')}` : f ? 'No autoriza' : 'Sin respuesta' })()], ...(oficina ? [['Dirección', apo.direccion] as [string, string]] : [])]} /></Tabs.Panel>
          <Tabs.Panel id="Salud" className="pt-3"><Datos2 filas={[['Alergias', s.alergias || 'Ninguna registrada'], ['Condiciones', s.condiciones || 'Ninguna registrada'], ['Sangre', s.sangre || 'Por completar'], ['Seguro', s.seguro || 'Por completar'], ['Emergencia', s.emergencia || apo.celular]]} /><p className="mt-2 text-xs text-muted">Información reservada: la ven dirección, tutoría, secretaría y tópico.</p></Tabs.Panel>
          {oficina && (
            <Tabs.Panel id="Matrícula" className="flex flex-col gap-2 pt-3">
              <Datos2 filas={[['Código', a.matricula.codigo], ['Fecha', fechaMedia(a.matricula.fecha)], ['Tipo', a.matricula.tipo], ['Primer día', fechaMedia(a.ingreso)], ['SIAGIE', a.siagie.estado], ...(esPrivada ? [['Cuotas pagadas', `${cuotas(d, a).filter((x) => x.pago).length} de ${cuotas(d, a).length}`] as [string, string]] : [])]} />
              {esPrivada && <Button fullWidth variant="secondary" onPress={() => ir('cobranza', `cuenta:${a.id}`)}>Ver cuenta y pagos</Button>}
              {a.docsPendientes?.map((x) => <Fila key={x} titulo={<span className="text-sm">{x}</span>} detalle="Por regularizar" derecha={<Button size="sm" onPress={() => hacer((y) => A.regularizarDoc(y, a.id, x), 'Documento regularizado')}>Entregó</Button>} />)}
              <div className="grid grid-cols-2 gap-2">{([['constancia-matricula', 'Constancia'], ['ficha-matricula', 'Ficha única'], ['constancia-estudios', 'Estudios'], ['certificado', 'Certificado']] as const).map(([t, n]) => <Button key={t} size="sm" variant="secondary" onPress={() => setDoc({ tipo: t, alumno: a.id })}><FileText className="size-4" /> {n}</Button>)}</div>
            </Tabs.Panel>
          )}
        </Tabs>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
