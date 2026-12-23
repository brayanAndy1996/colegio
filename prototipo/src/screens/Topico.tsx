// Tópico: atenciones, medicinas con receta, accidentes, contagios, campañas, fichas y botiquín. Lo usa la enfermera; dirección lo supervisa.
import { useMemo, useState, type ReactNode } from 'react'
import { Button, Chip } from '@heroui/react'
import { Activity, Check, ChevronRight, FileText, HeartPulse, Minus, Phone, Pill, Plus, Syringe, Thermometer, TriangleAlert, Users } from 'lucide-react'
import { useApp } from '../store'
import * as S from '../dominio/salud'
import { enumerar, esLectivo, fechaCorta, fechaDoc, fechaLarga, fechaMedia, mayus, relativa, siguienteLectivo, sumarDias } from '../dominio/base'
import { GRADO } from '../dominio/catalogo'
import { alumnoPor, alumnosDelAnio, apoderadoPor, dondeEstudia, finAislamiento, nombreCorto, nombreLista, saludDe, seccionPor } from '../dominio/reglas'
import type { Accidente, Alumno, Contagio, Destino, Medicina } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

type Vista = 'hoy' | 'medicinas' | 'accidentes' | 'contagios' | 'campanas' | 'fichas' | 'botiquin'
const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const nombreSec = (d: Parameters<typeof seccionPor>[0], id: string) => seccionPor(d, id)?.nombre ?? ''

export function Topico() {
  const { d, sede, multiSede, param, rol } = useApp()
  const [vista, setVista] = useState<Vista>((param as Vista) || 'hoy')
  const p = S.pendientesTopico(d, sede)
  const n = (x: number) => (x ? ` (${x})` : '')
  return (
    <Pantalla encabezado={<Encabezado titulo="Tópico" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hoy', t: 'Hoy' }, { id: 'medicinas', t: `Medicinas${n(p.recibir.length + p.dosis.length)}` }, { id: 'accidentes', t: `Accidentes${n(p.accidentes.length)}` }, { id: 'contagios', t: `Contagios${n(p.contagios.length)}` }, { id: 'campanas', t: 'Campañas' }, { id: 'fichas', t: `Fichas${n(p.entrevistas.length)}` }, { id: 'botiquin', t: 'Botiquín' }]} />
      <div className="mt-3">
        {vista === 'hoy' ? <Hoy ver={setVista} /> : vista === 'medicinas' ? <Medicinas /> : vista === 'accidentes' ? <Accidentes /> : vista === 'contagios' ? <Contagios /> : vista === 'campanas' ? <Campanas /> : vista === 'fichas' ? <Fichas /> : <Botiquin />}
      </div>
      {rol === 'direccion' && vista === 'hoy' && <p className="mt-4 text-xs text-muted">Son datos sensibles: los docentes solo ven los cuidados que necesitan para actuar.</p>}
    </Pantalla>
  )
}
/** Alergias, condición y plan de un alumno, siempre a la vista antes de atenderlo. */
export function Cuidado({ a }: { a: Alumno }) {
  const { d } = useApp()
  const s = saludDe(d, a)
  const apo = apoderadoPor(d, a.apoderado)
  const hay = S.tieneCuidados(s)
  return (
    <div className={`flex gap-2 rounded-2xl p-3 text-sm ${s.grave ? 'bg-coral-100 text-coral-700' : hay ? 'bg-peach-100 text-peach-700' : 'bg-mint-100 text-mint-700'}`}>
      {hay ? <TriangleAlert className="mt-0.5 size-4 shrink-0" /> : <Check className="mt-0.5 size-4 shrink-0" />}
      <span>{s.alergias && <b className="block">Alergia: {s.alergias}</b>}{s.condiciones && <span className="block">{s.condiciones}</span>}{s.limite && <span className="block">No puede: {s.limite}</span>}{s.plan && <span className="block"><b>En una crisis:</b> {s.plan}</span>}{!hay && 'Sin alergias ni condiciones registradas.'}<span className="block">Emergencia: {s.emergencia || apo?.celular} · {s.seguro || 'seguro por completar'}</span></span>
    </div>
  )
}

// ---------- Hoy ----------
function Hoy({ ver }: { ver: (v: Vista) => void }) {
  const { d, sede, rol } = useApp()
  const [nueva, setNueva] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  const p = S.pendientesTopico(d, sede)
  const mias = S.atenciones(d).filter((x) => { const a = alumnoPor(d, x.alumno); return a && (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) })
  const hoy = mias.filter((x) => x.fecha === d.hoy)
  const antes = mias.filter((x) => x.fecha !== d.hoy).slice(0, 12)
  const frec = S.frecuentes(d, sede)
  const avisos: [number, string, string, Vista][] = [[p.dosis.length, 'Medicinas por dar hoy', 'bg-lav-100 text-lav-600', 'medicinas'], [p.recibir.length, 'Medicinas por recibir', 'bg-sky-100 text-sky-700', 'medicinas'], [p.accidentes.length, 'Accidentes sin cerrar', 'bg-coral-100 text-coral-700', 'accidentes'], [p.contagios.length, 'Contagios por atender', 'bg-peach-100 text-peach-700', 'contagios']]
  const fila = (x: (typeof d.atenciones)[number]) => {
    const a = alumnoPor(d, x.alumno)!
    return (
      <div key={x.id} className={caja}>
        <p className="flex items-center justify-between gap-2"><b>{nombreCorto(a)}</b><span className="shrink-0 text-sm text-muted">{x.fecha === d.hoy ? x.hora : mayus(relativa(x.fecha, d.hoy))}</span></p>
        <p className="text-sm text-muted">{dondeEstudia(d, a)}</p>
        <p className="mt-2 text-sm"><b>{x.motivo}{x.temperatura ? `, ${x.temperatura} °C` : ''}.</b> {x.accion}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">{x.destino && <Chip size="sm" variant="soft" color={x.destino === 'clase' ? 'success' : x.destino === 'derivado' ? 'danger' : 'warning'}>{S.DESTINOS[x.destino].t}</Chip>}{x.familia && <Chip size="sm" variant="soft" color="default">Familia avisada</Chip>}{x.motivo === 'Golpe en la cabeza' && <button type="button" className="text-sm font-semibold text-lav-600" onClick={() => setDoc({ tipo: 'golpe-cabeza', atencion: x.id })}>Indicaciones para casa</button>}</div>
      </div>
    )
  }
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-start gap-3"><div className="flex-1"><p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{esLectivo(d.hoy) || hoy.length ? `${hoy.length} ${hoy.length === 1 ? 'atención' : 'atenciones'}` : 'Sin clases'}</p><p className="mt-1.5 text-sm text-muted">A cargo de Rocío Valdivia, enfermera</p></div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-coral-700"><HeartPulse className="size-7" aria-hidden="true" /></span></div>
        {rol === 'topico' && esLectivo(d.hoy) && <Button fullWidth size="lg" className="mt-4" onPress={() => setNueva(true)}><Plus className="size-5" /> Registrar atención</Button>}
      </div>
      {avisos.some(([n]) => n) && <div className="mt-3 flex flex-col gap-2">{avisos.filter(([n]) => n).map(([n, t, c, v]) => <Fila key={t} icono={n} color={c} titulo={t} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ver(v)} />)}</div>}
      <div className="mt-3 grid grid-cols-3 gap-2">{S.EMERGENCIAS.map((x) => <a key={x.n} href={`tel:${x.n}`} className="flex flex-col items-center rounded-[22px] bg-white px-2 py-3 text-center shadow-sm"><Phone className="size-4 text-coral-700" aria-hidden="true" /><b className="mt-1 text-lg tabular">{x.n}</b><span className="text-xs text-muted">{x.t}</span></a>)}</div>
      {frec.length > 0 && <><Titulo>Vienen seguido</Titulo><div className="flex flex-col gap-2">{frec.map(({ a, n }) => <Fila key={a.id} icono={n} color="bg-peach-100 text-peach-700" titulo={nombreCorto(a)} detalle={`${n} atenciones en 30 días. Conviene hablar con su familia y tutoría.`} />)}</div></>}
      {hoy.length > 0 && <><Titulo>Atenciones de hoy</Titulo><div className="flex flex-col gap-2">{hoy.map(fila)}</div></>}
      <Titulo>Días anteriores</Titulo>
      <div className="flex flex-col gap-2">{antes.length ? antes.map(fila) : <Vacio>Sin atenciones.</Vacio>}</div>
      {nueva && <NuevaAtencion cerrar={() => setNueva(false)} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function NuevaAtencion({ cerrar }: { cerrar: () => void }) {
  const { d, yo, hacer } = useApp()
  const [f, setF] = useState({ alumno: '', motivo: S.MOTIVOS[0], accion: '', temp: '', destino: 'clase' as Destino, familia: true, lugar: '', enfermedad: S.ENFERMEDADES[0] })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const a = f.alumno ? alumnoPor(d, f.alumno) : undefined
  const temp = f.temp ? Number(f.temp.replace(',', '.')) : undefined
  const obliga = S.debeAvisar(f.motivo, temp) || f.destino !== 'clase'
  const contagio = f.motivo === 'Signos de contagio'
  const guardar = () => {
    const ok = hacer((x) => {
      const r = S.atender(x, { alumno: f.alumno, motivo: f.motivo, accion: f.accion, temperatura: temp, destino: f.destino, familia: f.familia, lugar: f.lugar }, nombreCorto(yo))
      return contagio ? S.registrarContagio(r, f.alumno, f.enfermedad, nombreCorto(yo)) : r
    }, 'Atención registrada', f.destino === 'derivado' ? 'Se abrió el registro de emergencia.' : f.destino === 'recogen' ? 'La familia y portería recibieron el aviso.' : obliga || f.familia ? 'La familia recibió el aviso.' : 'Queda en su ficha.')
    if (ok) cerrar()
  }
  return (
    <Hoja abierta cerrar={cerrar} titulo="Registrar atención" pie={<Button fullWidth size="lg" onPress={guardar}>Registrar</Button>}>
      <BuscarAlumno alumnos={alumnosDelAnio(d)} valor={f.alumno} onChange={(v) => p({ alumno: v })} />
      {a && <Cuidado a={a} />}
      <Elegir label="Motivo" valor={f.motivo} onChange={(v) => p({ motivo: v, ...(v === 'Signos de contagio' && f.destino === 'clase' ? { destino: 'recogen' as const } : {}) })} opciones={S.MOTIVOS.map((m) => ({ id: m, t: m }))} />
      {contagio && <Elegir label="Posible enfermedad" valor={f.enfermedad} onChange={(v) => p({ enfermedad: v })} opciones={S.ENFERMEDADES.map((m) => ({ id: m, t: m }))} />}
      <Campo id="to-t" label="Temperatura" opcional={f.motivo !== 'Fiebre'} modo="decimal" valor={f.temp} onChange={(v) => p({ temp: v.replace(/[^\d.,]/g, '').slice(0, 4) })} placeholder="Ej.: 37.2" />
      <Campo id="to-a" label="Qué se hizo" area valor={f.accion} onChange={(v) => p({ accion: v })} placeholder="Ej.: reposo y agua" />
      <div><p className="mb-2 text-sm font-medium">Y ahora</p><div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Y ahora">{(Object.keys(S.DESTINOS) as Destino[]).map((k) => <button key={k} type="button" role="radio" aria-checked={f.destino === k} onClick={() => p({ destino: k })} className={`rounded-2xl px-3.5 py-2.5 text-left text-sm ${f.destino === k ? 'bg-accent text-white' : 'bg-lav-50'}`}><b className="block">{S.DESTINOS[k].t}</b><span className={f.destino === k ? 'text-white/85' : 'text-muted'}>{S.DESTINOS[k].d}</span></button>)}</div></div>
      {f.destino === 'derivado' && <Campo id="to-l" label="Dónde pasó" valor={f.lugar} onChange={(v) => p({ lugar: v })} placeholder="Ej.: losa deportiva" />}
      {obliga ? <p className="text-sm text-muted">En este caso siempre se avisa a la familia.</p> : <button type="button" role="checkbox" aria-checked={f.familia} onClick={() => p({ familia: !f.familia })} className="flex items-center gap-3 text-left text-sm font-semibold"><span className={`flex size-6 items-center justify-center rounded-full ${f.familia ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{f.familia && <Check className="size-3.5" />}</span>Avisar a la familia</button>}
      <p className="text-xs text-muted">Las medicinas se dan solo desde Medicinas, con la receta que mandó la familia.</p>
    </Hoja>
  )
}

// ---------- Medicinas ----------
function Medicinas() {
  const { d, sede, yo, rol, hacer } = useApp()
  const [ver, setVer] = useState<{ que: 'recibir' | 'dar' | 'observar'; m: Medicina } | null>(null)
  const [txt, setTxt] = useState('')
  const [n, setN] = useState('')
  const p = S.pendientesTopico(d, sede)
  const hoy = S.dosisDeHoy(d, sede)
  const vig = S.vigentes(d, sede)
  const abrir = (que: 'recibir' | 'dar' | 'observar', m: Medicina) => { setTxt(''); setN(''); setVer({ que, m }) }
  const a = ver && alumnoPor(d, ver.m.alumno)!
  const enf = rol === 'topico'
  const dar = (m: Medicina, si: boolean) => { if (hacer((x) => S.darDosis(x, m.id, si, txt, nombreCorto(yo)), si ? 'Dosis registrada' : 'Queda registrado', 'La familia recibió el aviso.')) setVer(null) }
  return (
    <>
      {p.recibir.length > 0 && <><Titulo>Por recibir</Titulo><div className="flex flex-col gap-2">{p.recibir.map((m) => { const x = alumnoPor(d, m.alumno)!; return <Fila key={m.id} icono={<Pill className="size-5" />} color="bg-sky-100 text-sky-700" titulo={m.nombre} detalle={`${nombreCorto(x)} · ${dondeEstudia(d, x)}`} derecha={enf ? <Button size="sm" onPress={() => abrir('recibir', m)}>Revisar</Button> : undefined} /> })}</div></>}
      <Titulo>Por dar hoy</Titulo>
      <div className="flex flex-col gap-2">
        {!hoy.length && <Vacio>Hoy no toca ninguna con hora fija.</Vacio>}
        {hoy.map(({ m, a: x, hecha, vino }) => <Fila key={m.id} icono={<span className="text-center text-xs leading-tight tabular">{m.hora.replace(/ [ap]\. m\./, '')}</span>} color={hecha?.dada ? 'bg-mint-100 text-mint-700' : 'bg-lav-100 text-lav-600'} titulo={nombreCorto(x)} detalle={`${m.nombre} · ${m.dosis}${hecha ? ` · ${hecha.dada ? `dada a las ${hecha.hora}` : `no se dio: ${hecha.nota}`}` : vino && !['presente', 'tardanza'].includes(vino.e) ? ' · no vino hoy' : ` · quedan ${m.unidades}`}`} derecha={!hecha && enf && (!vino || ['presente', 'tardanza'].includes(vino.e)) ? <Button size="sm" onPress={() => abrir('dar', m)}>Dar</Button> : hecha?.dada ? <Check className="size-5 text-mint-700" /> : undefined} />)}
      </div>
      <Titulo>En tópico</Titulo>
      <div className="flex flex-col gap-2">{vig.map((m) => { const x = alumnoPor(d, m.alumno)!; return <Fila key={m.id} icono={<Pill className="size-5" />} titulo={m.nombre} detalle={<>{nombreCorto(x)} · {m.hora || 'solo si la necesita'}<span className="block">Hasta el {fechaCorta(m.hasta)} · vence en {fechaDoc(m.caduca).split(' de ').slice(1).join(' de ')} · quedan {m.unidades}</span></>} derecha={!m.hora && enf ? <Button size="sm" variant="secondary" onPress={() => abrir('dar', m)}>Dar</Button> : undefined} /> })}{!vig.length && <Vacio>No hay medicinas de alumnos.</Vacio>}</div>
      <p className="mt-3 text-xs text-muted">Tópico solo da lo que envía la familia con su receta.</p>
      {ver && a && (
        <Hoja abierta cerrar={() => setVer(null)} titulo={ver.m.nombre} detalle={`${nombreCorto(a)} · ${dondeEstudia(d, a)}`}
          pie={ver.que === 'recibir' ? <><Button size="lg" variant="secondary" className="flex-1" onPress={() => { setTxt(''); setVer({ que: 'observar', m: ver.m }) }}>Falta algo</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => S.recibirMedicina(x, ver.m.id, Number(n), nombreCorto(yo)), 'Medicina recibida', 'La familia recibió el aviso.')) setVer(null) }}>Recibir</Button></>
            : ver.que === 'observar' ? <Button size="lg" fullWidth onPress={() => { if (hacer((x) => S.observarMedicina(x, ver.m.id, txt), 'Se avisó a la familia')) setVer(null) }}>Enviar</Button>
              : <><Button size="lg" variant="secondary" className="flex-1" onPress={() => dar(ver.m, false)}>No se dio</Button><Button size="lg" className="flex-1" onPress={() => dar(ver.m, true)}>Se dio</Button></>}>
          <Cuidado a={a} />
          <Datos2 filas={[['Dosis', ver.m.dosis], ['Hora', ver.m.hora || 'Solo si la necesita'], ['Motivo', ver.m.motivo], ['Tratamiento', `${fechaCorta(ver.m.desde)} al ${fechaMedia(ver.m.hasta)}`], ['Vence', fechaDoc(ver.m.caduca)], ['Receta', ver.m.receta], ['Autoriza', ver.m.firma]]} />
          {ver.que === 'recibir' && <><p className="text-sm">Compara la receta con el envase original: nombre, dosis y vencimiento.</p><Campo id="md-n" label="Dosis que trae el envase" modo="numeric" valor={n} onChange={(v) => setN(v.replace(/\D/g, '').slice(0, 3))} /></>}
          {ver.que === 'observar' && <Campo id="md-o" label="Qué falta" area valor={txt} onChange={setTxt} placeholder="Ej.: la receta no tiene fecha" />}
          {ver.que === 'dar' && <Campo id="md-d" label={ver.m.hora ? 'Observaciones' : 'Por qué la necesitó'} opcional={!!ver.m.hora} area valor={txt} onChange={setTxt} placeholder={ver.m.hora ? 'Reacciones, o por qué no se dio' : 'Ej.: le costaba respirar después de correr'} />}
        </Hoja>
      )}
    </>
  )
}

// ---------- Accidentes ----------
function Accidentes() {
  const { d, sede, param } = useApp()
  const [id, setId] = useState(param.startsWith('ac') ? param : '')
  const [doc, setDoc] = useState<Doc | null>(null)
  const l = d.accidentes.filter((x) => { const a = alumnoPor(d, x.alumno); return a && (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) })
  const x = l.find((y) => y.id === id)
  return (
    <>
      <div className="flex flex-col gap-2">
        {!l.length && <Vacio dibujo>Sin accidentes este año.</Vacio>}
        {l.map((y) => { const f = S.faltaAcc(y); return <Fila key={y.id} icono={<Activity className="size-5" />} color={y.cerrado ? 'bg-mint-100 text-mint-700' : 'bg-coral-100 text-coral-700'} titulo={nombreCorto(alumnoPor(d, y.alumno)!)} detalle={<>{y.codigo} · {fechaMedia(y.fecha)}, {y.lugar.toLowerCase()}<span className="block font-semibold">{y.cerrado ? 'Cerrado' : f ? f.t : 'Listo para cerrar'}</span></>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setId(y.id)} /> })}
      </div>
      <p className="mt-3 text-xs text-muted">Se abre solo cuando una atención termina en un centro de salud.</p>
      {x && !doc && <DetalleAccidente key={x.id} x={x} cerrar={() => setId('')} verDoc={() => setDoc({ tipo: 'accidente', id: x.id })} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function DetalleAccidente({ x, cerrar, verDoc }: { x: Accidente; cerrar: () => void; verDoc: () => void }) {
  const { d, yo, rol, hacer } = useApp()
  const a = alumnoPor(d, x.alumno)!
  const quien = nombreCorto(yo)
  const centros = S.centrosDe(seccionPor(d, a.seccion)!.sede)
  const [txt, setTxt] = useState('')
  const [t, setT] = useState({ medio: S.MEDIOS[0], lugar: centros[0], acompana: '', seguro: saludDe(d, a).seguro || 'SIS' })
  const sig = S.faltaAcc(x)?.id
  const Paso = ({ id, t: tit, children, extra }: { id: string; t: string; children?: ReactNode; extra?: ReactNode }) => { const ok = S.hechoAcc(x, id); return <li className="flex gap-3"><span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{ok && <Check className="size-3.5" />}</span><div className="min-w-0 flex-1"><p className="font-semibold">{tit}</p>{extra}{!x.cerrado && children}</div></li> }
  return (
    <Hoja abierta cerrar={cerrar} titulo={`${nombreCorto(a)} · ${x.codigo}`} detalle={`${mayus(fechaMedia(x.fecha))}, ${x.hora} · ${x.lugar}`} pie={x.cerrado ? <Button fullWidth size="lg" variant="secondary" onPress={verDoc}><FileText className="size-5" /> Ver el registro</Button> : !sig ? <Button fullWidth size="lg" onPress={() => { if (hacer((y) => S.cerrarAccidente(y, x.id), 'Accidente cerrado')) cerrar() }}>Cerrar el registro</Button> : undefined}>
      <p className="text-[15px]">{x.que}</p>
      <Cuidado a={a} />
      {!x.traslado && !x.cerrado && <div className="grid grid-cols-3 gap-2">{S.EMERGENCIAS.map((e) => <a key={e.n} href={`tel:${e.n}`} className="rounded-2xl bg-coral-100 py-2 text-center text-xs text-coral-700"><b className="block text-base">{e.n}</b>{e.t}</a>)}</div>}
      <ol className="flex flex-col gap-4 text-sm">
        {Paso({ id: 'familia', t: 'Hablar con la familia', extra: x.llamadas.map((l) => <p key={l.hora + l.texto} className="text-muted">{fechaCorta(l.fecha)}, {l.hora} {l.texto}</p>), children: sig === 'familia' && <div className="mt-2 flex flex-col gap-2"><Campo id="ac-l" label="Con quién hablaste y qué dijo" area valor={txt} onChange={setTxt} /><Button size="sm" onPress={() => { if (hacer((y) => S.llamarPorAccidente(y, x.id, txt, quien), 'Llamada registrada')) setTxt('') }}>Guardar llamada</Button></div> })}
        {Paso({ id: 'traslado', t: 'Traslado', extra: x.traslado && <p className="text-muted">{x.traslado.hora}, {x.traslado.medio.toLowerCase()} a {x.traslado.lugar}, con {x.traslado.acompana}. Seguro: {x.traslado.seguro}</p>, children: sig === 'traslado' && <div className="mt-2 flex flex-col gap-3"><Elegir label="Cómo va" valor={t.medio} onChange={(v) => setT({ ...t, medio: v })} opciones={S.MEDIOS.map((m) => ({ id: m, t: m }))} /><Elegir label="A dónde" valor={t.lugar} onChange={(v) => setT({ ...t, lugar: v })} opciones={centros.map((m) => ({ id: m, t: m }))} /><Campo id="ac-c" label="Quién lo acompaña" valor={t.acompana} onChange={(v) => setT({ ...t, acompana: v })} /><Elegir label="Seguro" valor={t.seguro} onChange={(v) => setT({ ...t, seguro: v })} opciones={['EsSalud', 'SIS', 'Seguro privado', 'Ninguno'].map((m) => ({ id: m, t: m }))} /><Button onPress={() => hacer((y) => S.trasladar(y, x.id, t), 'Traslado registrado', 'La familia sabe a dónde va.')}>Registrar traslado</Button></div> })}
        {Paso({ id: 'informe', t: 'Copia del informe médico', extra: x.informe && <p className="text-muted">{x.informe}</p>, children: sig === 'informe' && <div className="mt-2"><Archivo nombre="Informe médico" ayuda="Lo entrega la familia" valor="" onChange={(v) => v && hacer((y) => S.adjuntarInforme(y, x.id, v), 'Informe adjuntado')} /></div> })}
        {Paso({ id: 'medida', t: 'Qué se corrige', extra: x.medida && <p className="text-muted">{x.medida.texto} ({x.medida.por})</p>, children: sig === 'medida' && (rol === 'direccion' ? <div className="mt-2 flex flex-col gap-2"><Campo id="ac-m" label="Para que no se repita" area valor={txt} onChange={setTxt} placeholder="Ej.: se reparó el piso de la losa" /><Button size="sm" onPress={() => { if (hacer((y) => S.corregirCausa(y, x.id, txt, quien), 'Medida registrada')) setTxt('') }}>Guardar</Button></div> : <p className="text-muted">Lo decide dirección.</p>) })}
      </ol>
    </Hoja>
  )
}

// ---------- Contagios ----------
function Contagios() {
  const { d, sede, rol } = useApp()
  const [id, setId] = useState('')
  const l = d.contagios.filter((c) => { const a = alumnoPor(d, c.alumno); return a && (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) })
  const c = l.find((x) => x.id === id)
  return (
    <>
      <div className="flex flex-col gap-2">
        {!l.length && <Vacio dibujo>Sin casos este año.</Vacio>}
        {l.map((x) => { const n = S.grupoDe(d, x).length; const falta = S.PASOS_CONT.find((p) => !S.hechoCont(x, p.id)); const casa = S.enCasa(d, x); return <Fila key={x.id} icono={<Thermometer className="size-5" />} color={x.estado === 'descartado' ? 'bg-lav-50 text-muted' : casa ? 'bg-peach-100 text-peach-700' : 'bg-mint-100 text-mint-700'} titulo={x.enfermedad} detalle={<>{nombreCorto(alumnoPor(d, x.alumno)!)} · {nombreSec(d, x.seccion)}, {fechaCorta(x.fecha)}{n > 1 ? ` · ${n} casos en la sección` : ''}<span className="block font-semibold">{x.estado === 'descartado' ? 'Descartado' : falta ? falta.t : casa ? 'En casa hasta el alta' : 'Ya volvió'}</span></>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setId(x.id)} /> })}
      </div>
      <p className="mt-3 text-xs text-muted">{rol === 'topico' ? 'Se abre desde una atención con signos de contagio.' : 'Dirección coordina con el centro de salud y la UGEL.'} El resto del colegio sigue con clases.</p>
      {c && <DetalleContagio key={c.id} c={c} cerrar={() => setId('')} />}
    </>
  )
}
function DetalleContagio({ c, cerrar }: { c: Contagio; cerrar: () => void }) {
  const { d, hacer, ir } = useApp()
  const a = alumnoPor(d, c.alumno)!
  const [alta, setAlta] = useState('')
  const [vuelve, setVuelve] = useState(siguienteLectivo(sumarDias(d.hoy, -1)))
  const n = S.grupoDe(d, c)
  const casa = S.enCasa(d, c)
  const acciones = { centro: () => hacer((x) => S.avisarContagio(x, c.id, 'centro'), 'Aviso registrado'), ugel: () => hacer((x) => S.avisarContagio(x, c.id, 'ugel'), 'Comunicación registrada'), familias: () => hacer((x) => S.orientarFamilias(x, c.id), 'Familias orientadas', 'El comunicado no dice quién enfermó.') }
  return (
    <Hoja abierta cerrar={cerrar} titulo={c.enfermedad} detalle={`${nombreCorto(a)} · ${nombreSec(d, c.seccion)} · desde el ${fechaMedia(c.fecha)}`}>
      {n.length > 1 && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700"><b>{n.length} casos en {nombreSec(d, c.seccion)}</b> en dos semanas. El centro de salud indica si la sección pasa a clases a distancia.</p>}
      <Botonera etiqueta="Diagnóstico" valor={c.estado} onChange={(v) => hacer((x) => S.estadoContagio(x, c.id, v), 'Actualizado')} opciones={[{ id: 'sospecha', t: 'Sospecha' }, { id: 'confirmado', t: 'Confirmado' }, { id: 'descartado', t: 'Descartado' }]} />
      {c.estado !== 'descartado' && (
        <>
          <ul className="flex flex-col gap-2">{S.PASOS_CONT.map((p) => { const ok = S.hechoCont(c, p.id); const f = p.id === 'centro' ? c.centro : p.id === 'ugel' ? c.ugel : ''; return <li key={p.id} className="flex min-h-12 items-center gap-3 rounded-2xl bg-lav-50 px-3 py-2 text-sm"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-mint-400 text-white' : 'border-2 border-lav-200 bg-white'}`}>{ok && <Check className="size-3.5" />}</span><span className="flex-1 font-semibold">{p.t}{f && <span className="block font-normal text-muted">{mayus(fechaMedia(f))}</span>}</span>{!ok ? <Button size="sm" onPress={acciones[p.id]}>{p.id === 'familias' ? 'Enviar' : 'Registrar'}</Button> : p.id === 'familias' && <Button size="sm" variant="ghost" onPress={() => ir('comunicados', c.comunicado)}>Ver</Button>}</li> })}</ul>
          {casa ? (
            <div className="flex flex-col gap-3"><p className="text-sm font-bold">Volver a clases</p><p className="-mt-2 text-sm text-muted">Mientras tanto, sus faltas quedan justificadas.</p><Archivo nombre="Alta o constancia médica" ayuda="La trae la familia" valor={alta} onChange={setAlta} /><Campo id="cg-v" label="Vuelve el" tipo="date" min={d.hoy} valor={vuelve} onChange={setVuelve} /><Button onPress={() => { if (hacer((x) => S.darAlta(x, c.id, alta, vuelve), 'Alta registrada', 'Tutoría ya lo sabe.')) cerrar() }}>Registrar el alta</Button></div>
          ) : <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">Volvió el {fechaMedia(finAislamiento(d, c))}{c.alta ? `, con ${c.alta.archivo}` : ''}.</p>}
        </>
      )}
    </Hoja>
  )
}

// ---------- Campañas ----------
function Campanas() {
  const { d, dni, rol, secciones, sede, hacer, ir } = useApp()
  const [id, setId] = useState('')
  const [nueva, setNueva] = useState(false)
  const [f, setF] = useState({ titulo: '', que: '', fecha: '', centro: S.centrosDe('central')[0], grado: 'P1' })
  const c = d.campanas.find((x) => x.id === id)
  const l = c ? S.consentimientos(d, c) : []
  const grados = [...new Set(secciones.map((s) => s.grado))]
  const elegidas = secciones.filter((s) => s.grado === f.grado && (sede === 'todas' ? s.sede === secciones[0].sede : s.sede === sede)).map((s) => s.id)
  return (
    <>
      {rol === 'topico' && <Button fullWidth size="lg" className="mb-3" onPress={() => setNueva(true)}><Plus className="size-5" /> Nueva campaña</Button>}
      <div className="flex flex-col gap-2">{!d.campanas.length && <Vacio dibujo>No hay campañas programadas.</Vacio>}{d.campanas.map((x) => { const k = S.consentimientos(d, x); return <Fila key={x.id} icono={<Syringe className="size-5" />} titulo={x.titulo} detalle={<>{mayus(fechaMedia(x.fecha))} · {x.centro}<span className="block">{k.filter((y) => y.r === 'si').length} de {k.length} con consentimiento</span></>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setId(x.id)} /> })}</div>
      {c && (
        <Hoja abierta cerrar={() => setId('')} titulo={c.titulo} detalle={`${mayus(fechaMedia(c.fecha))} · ${c.centro}`} pie={c.fecha === d.hoy && rol === 'topico' ? <Button fullWidth size="lg" onPress={() => hacer((x) => S.aplicarTodos(x, c.id), (n) => `${n} registrados`, 'Quienes faltaron quedan anotados.')}>Registrar a quienes autorizaron</Button> : undefined}>
          <p className="text-sm">{c.que}</p>
          <Datos2 filas={[['Con consentimiento', String(l.filter((x) => x.r === 'si').length)], ['No autorizan', String(l.filter((x) => x.r === 'no').length)], ['Sin responder', String(l.filter((x) => !x.r).length)], ['Atendidos', l.some((x) => x.hecho) ? String(l.filter((x) => x.hecho === 'aplicado').length) : '']]} />
          <Button size="sm" variant="secondary" className="shrink-0 self-start" onPress={() => ir('comunicados', c.comunicado)}>Ver respuestas y recordar</Button>
          <ul className="text-sm">{[...l].sort((x, y) => nombreLista(x.a).localeCompare(nombreLista(y.a), 'es')).map(({ a, r, hecho }) => <li key={a.id} className="flex min-h-10 items-center justify-between gap-2 border-b border-separator py-1.5"><span className="min-w-0">{nombreLista(a)}{saludDe(d, a).alergias && <span className="block text-xs text-peach-700">Alergia: {saludDe(d, a).alergias}</span>}</span><span className={`shrink-0 ${hecho === 'aplicado' ? 'text-mint-700' : r === 'no' ? 'text-coral-700' : r === 'si' ? '' : 'text-muted'}`}>{hecho ? mayus(hecho) : r === 'si' ? 'Autoriza' : r === 'no' ? 'No autoriza' : 'Falta'}</span></li>)}</ul>
        </Hoja>
      )}
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Nueva campaña" detalle="Las familias reciben el pedido de consentimiento" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => S.crearCampana(x, { titulo: f.titulo, que: f.que, fecha: f.fecha, centro: f.centro, secciones: elegidas }, dni), 'Campaña creada', 'El consentimiento ya llegó a las familias.')) setNueva(false) }}>Crear y pedir consentimiento</Button>}>
        <Campo id="cm-t" label="Nombre" valor={f.titulo} onChange={(v) => setF({ ...f, titulo: v })} placeholder="Ej.: Despistaje de anemia" />
        <Campo id="cm-q" label="Para qué sirve y qué molestias puede dar" area valor={f.que} onChange={(v) => setF({ ...f, que: v })} />
        <Elegir label="Grado" valor={f.grado} onChange={(v) => setF({ ...f, grado: v })} opciones={grados.map((g) => ({ id: g, t: GRADO[g].nombre }))} />
        <Elegir label="Quién la hace" valor={f.centro} onChange={(v) => setF({ ...f, centro: v })} opciones={Object.values(S.CENTROS).flat().filter((x) => /Centro/.test(x)).map((x) => ({ id: x, t: x }))} />
        <Campo id="cm-f" label="Fecha" tipo="date" min={sumarDias(d.hoy, 7)} valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} />
      </Hoja>
    </>
  )
}

// ---------- Fichas ----------
function Fichas() {
  const { d, sede, rol, yo, hacer } = useApp()
  const [id, setId] = useState('')
  const [f, setF] = useState({ escuela: '', hogar: '', docentes: '' })
  const porHacer = S.porEntrevistar(d, sede)
  const hechas = Object.keys(d.historias).map((x) => alumnoPor(d, x)).filter((a): a is Alumno => !!a)
  const { con, graves } = useMemo(() => { const l = alumnosDelAnio(d).filter((a) => (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) && S.tieneCuidados(saludDe(d, a))); return { con: l.length, graves: l.filter((a) => saludDe(d, a).grave) } }, [d, sede])
  const a = id ? alumnoPor(d, id) : undefined
  const abrir = (x: Alumno) => { const h = d.historias[x.id]; const s = saludDe(d, x); setF({ escuela: h?.escuela ?? '', hogar: h?.hogar ?? '', docentes: h?.docentes ?? [s.alergias && `Alergia: ${s.alergias}`, s.plan].filter(Boolean).join('. ') }); setId(x.id) }
  const ats = a ? S.atencionesDe(d, a.id) : []
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5"><div className={caja}><p className="text-2xl font-extrabold tabular">{con}</p><p className="text-sm text-muted">alumnos con algún cuidado</p></div><div className={caja}><p className="text-2xl font-extrabold tabular">{graves.length}</p><p className="text-sm text-muted">con riesgo grave</p></div></div>
      {porHacer.length > 0 && <><Titulo>Falta conversar con la familia</Titulo><div className="flex flex-col gap-2">{porHacer.map((x) => <Fila key={x.id} icono={<Users className="size-5" />} color="bg-peach-100 text-peach-700" titulo={nombreCorto(x)} detalle={[saludDe(d, x).alergias && `Alergia: ${saludDe(d, x).alergias}`, saludDe(d, x).condiciones].filter(Boolean).join(' · ')} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => abrir(x)} />)}</div></>}
      <Titulo>Buscar una ficha</Titulo>
      <BuscarAlumno alumnos={alumnosDelAnio(d)} valor="" onChange={(v) => { const x = v && alumnoPor(d, v); if (x) abrir(x) }} />
      {hechas.length > 0 && <><Titulo>Historias abiertas</Titulo><div className="flex flex-col gap-2">{hechas.map((x) => <Fila key={x.id} icono={<FileText className="size-5" />} titulo={nombreCorto(x)} detalle={`${dondeEstudia(d, x)} · ${fechaMedia(d.historias[x.id].fecha)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => abrir(x)} />)}</div></>}
      {a && (
        <Hoja abierta cerrar={() => setId('')} titulo={nombreCorto(a)} detalle={`${dondeEstudia(d, a)}${d.historias[a.id] ? ` · historia del ${fechaMedia(d.historias[a.id].fecha)}` : ''}`} pie={rol === 'topico' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => S.guardarHistoria(x, a.id, f, nombreCorto(yo)), 'Historia guardada', 'Tutoría recibió los cuidados.')) setId('') }}>Guardar</Button> : undefined}>
          <Cuidado a={a} />
          <Campo id="hi-e" label="Cuidados en el colegio" area valor={f.escuela} onChange={(v) => setF({ ...f, escuela: v })} ayuda="Lo ven tópico y dirección" />
          <Campo id="hi-h" label="Cuidados en casa" opcional area valor={f.hogar} onChange={(v) => setF({ ...f, hogar: v })} ayuda="Lo recibe la familia" />
          <Campo id="hi-d" label="Qué deben saber sus docentes" area valor={f.docentes} onChange={(v) => setF({ ...f, docentes: v })} ayuda="Cómo actuar, sin diagnósticos" />
          {ats.length > 0 && <div className="text-sm"><p className="font-bold">Atenciones</p>{ats.map((x) => <p key={x.id} className="mt-1.5"><span className="text-muted">{fechaCorta(x.fecha)}.</span> {x.motivo}. {x.accion}</p>)}</div>}
        </Hoja>
      )}
    </>
  )
}

// ---------- Botiquín ----------
function Botiquin() {
  const { d, sede, yo, rol, hacer } = useApp()
  const s = d.config.sedes.find((x) => x.id === sede) ?? d.config.sedes[0]
  const [id, setId] = useState('')
  const [f, setF] = useState({ n: 0, vence: '' })
  const l = S.estadoBotiquin(d, s.id)
  const x = l.find((y) => y.id === id)
  const rev = d.botiquinRevisado[s.id]
  const toca = S.tocaBotiquin(d, s.id)
  return (
    <>
      <div className={`rounded-[28px] p-5 ${toca ? 'bg-peach-100' : 'bg-mint-100'}`}><p className={`text-sm font-semibold ${toca ? 'text-peach-700' : 'text-mint-700'}`}>{s.nombre}</p><p className="mt-1 text-[24px] font-extrabold leading-tight">{toca ? 'Falta la revisión del mes' : 'Revisado este mes'}</p><p className="mt-1 text-sm text-muted">{rev ? `Última: ${fechaMedia(rev.fecha)}, ${rev.por}` : 'Todavía no se revisa'}</p>{toca && rol === 'topico' && <Button fullWidth size="lg" className="mt-4" onPress={() => hacer((y) => S.revisarBotiquin(y, s.id, nombreCorto(yo)), 'Revisión registrada')}>Todo revisado</Button>}</div>
      <div className="mt-3 rounded-[24px] bg-white px-4 shadow-sm">{l.map((y, i) => <button key={y.id} type="button" disabled={rol !== 'topico'} onClick={() => { setF({ n: y.cantidad, vence: y.vence ?? '' }); setId(y.id) }} className={`flex w-full items-center gap-3 py-3 text-left text-sm ${i ? 'border-t border-separator' : ''}`}><span className="min-w-0 flex-1"><b className="block font-semibold">{y.t}</b><span className="text-muted">{y.cantidad} de {y.n}{y.vence ? ` · vence el ${fechaCorta(y.vence)} ${y.vence.slice(0, 4)}` : ''}</span></span>{y.mal && <Chip size="sm" variant="soft" color={y.mal === 'Vencido' ? 'danger' : 'warning'}>{y.mal}</Chip>}</button>)}</div>
      <p className="mt-3 text-xs text-muted">Lista basada en la que recomienda el Minsa, sin medicinas: esas se dan solo con receta.</p>
      {x && <Hoja abierta cerrar={() => setId('')} titulo={x.t} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => S.reponer(y, s.id, x.id, f.n, f.vence || undefined), 'Botiquín actualizado')) setId('') }}>Guardar</Button>}>
        <div className="flex items-center justify-center gap-5"><Button isIconOnly size="lg" variant="secondary" aria-label="Quitar uno" onPress={() => setF({ ...f, n: Math.max(0, f.n - 1) })}><Minus className="size-5" /></Button><span className="w-16 text-center text-[34px] font-extrabold tabular">{f.n}</span><Button isIconOnly size="lg" variant="secondary" aria-label="Agregar uno" onPress={() => setF({ ...f, n: f.n + 1 })}><Plus className="size-5" /></Button></div>
        {x.caduca && <Campo id="bo-v" label="Vencimiento" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.vence} onChange={(v) => setF({ ...f, vence: v })} />}
      </Hoja>}
    </>
  )
}

/** Lo de salud que espera a cada quien, en su inicio. */
export function AvisoSalud() {
  const { d, dni, rol, ir } = useApp()
  const [ver, setVer] = useState(false)
  if (rol === 'docente') {
    const l = S.cuidadosDocente(d, dni)
    if (!l.length) return null
    return (
      <>
        <Fila icono={l.length} color="bg-sky-100 text-sky-700" titulo="Alumnos con cuidados de salud" detalle="Qué hacer si pasa algo" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setVer(true)} />
        <Hoja abierta={ver} cerrar={() => setVer(false)} titulo="Cuidados de salud" detalle="No los compartas con otras familias"><div className="flex flex-col gap-2">{l.map(({ a, t, grave, plan }) => <div key={a.id} className={`rounded-2xl p-3 text-sm ${grave ? 'bg-coral-100' : 'bg-lav-50'}`}><p className="font-semibold">{nombreCorto(a)} <span className="font-normal text-muted">· {nombreSec(d, a.seccion)}</span></p><p className="mt-0.5">{t}</p>{plan && <p className="mt-0.5"><b>En una crisis:</b> {plan}</p>}</div>)}</div></Hoja>
      </>
    )
  }
  const acc = S.accidentesAbiertos(d)
  const con = d.contagios.filter((c) => c.estado !== 'descartado' && S.PASOS_CONT.some((p) => !S.hechoCont(c, p.id)))
  return <>{acc.length > 0 && <Fila icono={<Activity className="size-5" />} color="bg-coral-100 text-coral-700" titulo={acc.length === 1 ? `Accidente de ${nombreCorto(alumnoPor(d, acc[0].alumno)!)}` : `${acc.length} accidentes sin cerrar`} detalle={S.faltaAcc(acc[0])?.t ?? 'Listo para cerrar'} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('topico', 'accidentes')} />}{con.length > 0 && <Fila icono={<Thermometer className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`${con[0].enfermedad} en ${nombreSec(d, con[0].seccion)}`} detalle={enumerar(S.PASOS_CONT.filter((p) => !S.hechoCont(con[0], p.id)).map((p, i) => (i ? p.t[0].toLowerCase() + p.t.slice(1) : p.t)))} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('topico', 'contagios')} />}</>
}
