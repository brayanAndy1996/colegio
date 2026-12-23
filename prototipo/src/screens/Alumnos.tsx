import { useEffect, useMemo, useState } from 'react'
import { Button, Chip, SearchField, Tabs } from '@heroui/react'
import { FileText } from 'lucide-react'
import { useApp } from '../store'
import { especiales } from '../dominio/tramites'
import * as A from '../dominio/acciones'
import { INICIO_CLASES, fechaMedia, iso, miles, soles, mesEscolar } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import {
  alertas, alumnoActual, alumnosDelAnio, apoderadoPor, areasEnRiesgo, buscarAlumnos, cuotas, deuda, dondeEstudia, gradoDe, nombreLista, periodos, promedio, resumenAsistencia, saludDe, seccionPor, seccionesDocente, situacionDe, SITUACION, ultimoPeriodo,
} from '../dominio/reglas'
import { historial, textoHistorial } from '../dominio/disciplina'
import type { Alumno, Nivel } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { alertaDocente } from '../dominio/salud'
import { ComoApoyar } from './Inclusion'
import { USOS_IMAGEN, imagenDe } from '../dominio/comunicados'
import { Cara, Datos2, Elegir, Encabezado, Fila, Hoja, Nota, Pantalla, Pastillas, SelectorSede, Vacio } from '../components/ui'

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
        {(() => { const e = especiales(d, a.id); return (e.exo.length > 0 || e.pro.length > 0) && <div className="flex flex-col gap-1.5 rounded-2xl bg-sky-100 p-3 text-sm">{e.exo.map((x) => <p key={x.id}><b>{x.tipo === 'parcial' ? 'Exoneración parcial' : 'Exoneración'} de {x.area}{x.anio > d.anio ? `, desde ${x.anio}` : x.hasta ? `, hasta el ${fechaMedia(x.hasta)}` : ''}.</b> {x.actividad}</p>)}{e.pro.map((x) => <p key={x.id}><b>{x.modo === 'adelantar' ? 'Adelanta' : 'Posterga'} sus evaluaciones del {fechaMedia(x.desde)} al {fechaMedia(x.hasta)}.</b> {x.causa}</p>)}</div> })()}
        {rol !== 'secretaria' && <ComoApoyar a={a} />}
        <Tabs>
          <Tabs.ListContainer><Tabs.List aria-label="Ficha" className="w-full">{['Resumen', 'Familia', 'Salud', ...(oficina ? ['Matrícula'] : [])].map((t) => <Tabs.Tab key={t} id={t} className="flex-1 px-2">{t}<Tabs.Indicator /></Tabs.Tab>)}</Tabs.List></Tabs.ListContainer>
          <Tabs.Panel id="Resumen" className="pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-lav-50 p-3"><p className="text-xl font-extrabold tabular">{anio.total ? `${anio.pct}%` : '—'}</p><p className="text-xs font-semibold text-muted">Asistencia del año</p></div>
              <div className="rounded-2xl bg-lav-50 p-3">{pr !== null ? <p className="text-xl font-extrabold tabular">{pr.toFixed(1)}</p> : <Nota valor={null} />}<p className="text-xs font-semibold text-muted">Promedio {periodos(d)[per].n} {d.config.periodo}</p></div>
            </div>
            <div className="mt-2"><Datos2 filas={[['Este mes', `${mes.falta} ${mes.falta === 1 ? 'falta' : 'faltas'} · ${mes.tardanza} ${mes.tardanza === 1 ? 'tardanza' : 'tardanzas'}`], ['Por debajo de 11', riesgo.length ? riesgo.map((x) => x.nombre).join(', ') : 'Ninguna área'], ['Situación final', fin.estado === 'pendiente' ? '' : `${SITUACION[fin.estado].t}${fin.condicional ? ', matrícula condicional' : ''}`], ['Inclusión', a.nee && rol === 'secretaria' ? 'Requiere apoyos' : ''], ...(rol === 'docente' || rol === 'direccion' ? [['Convivencia', `${textoHistorial(h)}${h.meritos ? ` · ${h.meritos} ${h.meritos === 1 ? 'reconocimiento' : 'reconocimientos'}` : ''}`] as [string, string]] : []), ...(oficina && esPrivada ? [['Pensiones', debe ? `${soles(debe)} vencidos` : 'Al día'] as [string, string]] : [])]} /></div>
            {d.anio === 2028 && <Button fullWidth variant="secondary" className="mt-3" onPress={() => setDoc({ tipo: 'trayectoria', alumno: a.id })}><FileText className="size-4" /> {d.previo && alumnoActual(d.previo, a.id) ? 'Cómo le fue en 2027' : 'Ficha de llegada'}</Button>}
          </Tabs.Panel>
          <Tabs.Panel id="Familia" className="pt-3"><Datos2 filas={[['Apoderado', `${apo.nombres} ${apo.apellidos}`], ['Parentesco', apo.parentesco], ['Celular', <a key="t" className="text-lav-600" href={`tel:+51${apo.celular}`}>{apo.celular}</a>], ['Correo', apo.correo], ['Fotos', (() => { const f = imagenDe(d, a); const l = USOS_IMAGEN.filter((u) => f?.[u.id]).map((u) => ({ web: 'web', redes: 'redes', impreso: 'impresos' })[u.id]); return l.length ? `Sí: ${l.join(', ')}` : f ? 'No autoriza' : 'Sin respuesta' })()], ...(oficina ? [['Dirección', apo.direccion] as [string, string]] : [])]} /></Tabs.Panel>
          <Tabs.Panel id="Salud" className="pt-3">{(() => {
            // Cada perfil ve solo lo que necesita: los docentes, cómo actuar; secretaría y dirección, además, seguro y contacto
            const x = alertaDocente(d, a)
            return <>{x ? <div className={`rounded-2xl p-3 text-sm ${x.grave ? 'bg-coral-100 text-coral-700' : 'bg-peach-100 text-peach-700'}`}><p className="font-semibold">{x.t}</p>{x.plan && <p className="mt-1"><b>En una crisis:</b> {x.plan}</p>}</div> : <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">Sin cuidados especiales.</p>}<div className="mt-2"><Datos2 filas={[['Emergencia', s.emergencia || apo.celular], ...(oficina ? [['Seguro', s.seguro || 'Por completar'], ['Centro de salud', s.centro ?? '']] as [string, string][] : [])]} /></div><p className="mt-2 text-xs text-muted">El detalle médico está en tópico.</p></>
          })()}</Tabs.Panel>
          {oficina && (
            <Tabs.Panel id="Matrícula" className="flex flex-col gap-2 pt-3">
              <Datos2 filas={[['Código', a.matricula.codigo], ['Fecha', fechaMedia(a.matricula.fecha)], ['Tipo', a.matricula.tipo], ['Primer día', fechaMedia(a.ingreso)], ['SIAGIE', a.siagie.estado], ...(esPrivada ? [['Cuotas pagadas', `${cuotas(d, a).filter((x) => x.pago).length} de ${cuotas(d, a).length}`] as [string, string]] : [])]} />
              {esPrivada && <Button fullWidth variant="secondary" onPress={() => ir('cobranza', `cuenta:${a.id}`)}>Ver cuenta y pagos</Button>}
              {a.docsPendientes?.map((x) => <Fila key={x} titulo={<span className="text-sm">{x}</span>} detalle="Por regularizar" derecha={<Button size="sm" onPress={() => hacer((y) => A.regularizarDoc(y, a.id, x), 'Documento regularizado')}>Entregó</Button>} />)}
              <div className="grid grid-cols-2 gap-2">{([['ficha-matricula', 'Ficha única'], ['certificado', 'Certificado'], ...(a.matricula.tipo === 'traslado' ? [['resolucion-traslado', 'Traslado']] : [])] as ['ficha-matricula', string][]).map(([t, n]) => <Button key={t} size="sm" variant="secondary" onPress={() => setDoc({ tipo: t, alumno: a.id })}><FileText className="size-4" /> {n}</Button>)}</div>
              {rol === 'secretaria' && <Button fullWidth variant="secondary" onPress={() => ir('tramites', `nuevo:${a.id}`)}>Iniciar un trámite</Button>}
            </Tabs.Panel>
          )}
        </Tabs>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
