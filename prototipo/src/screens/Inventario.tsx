// Inventario de bienes: el docente cuida y cuenta su aula; secretaría atiende averías; dirección aprueba bajas y abre la toma.
import { useMemo, useState } from 'react'
import { Button, Checkbox, Chip, SearchField } from '@heroui/react'
import { ChevronRight, ClipboardList, FileText, FlameKindling, PackagePlus, PackageX, Search, Wrench } from 'lucide-react'
import { useApp } from '../store'
import * as N from '../dominio/bienes'
import { diasEntre, fechaMedia, mayus, miles, relativa, sinTildes, sumarHabiles } from '../dominio/base'
import { empleado } from '../dominio/catalogo'
import { nombreCorto, todasSecciones } from '../dominio/reglas'
import type { Averia, Bien, EstadoBien, Toma } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const blanco = 'bg-white shadow-sm'
const flecha = <ChevronRight className="size-4 text-muted" />
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
const ESTADO: Record<EstadoBien, { t: string; c: 'success' | 'warning' | 'danger' }> = { bueno: { t: 'Bueno', c: 'success' }, regular: { t: 'Regular', c: 'warning' }, malo: { t: 'No funciona', c: 'danger' } }
function Estado({ b }: { b: Bien }) {
  const { d } = useApp()
  const a = N.averiaDe(d, b.codigo)
  if (b.baja) return <Chip size="sm" variant="soft">De baja</Chip>
  if (b.perdido) return <Chip size="sm" variant="soft" color="danger">No está</Chip>
  if (a) return <Chip size="sm" variant="soft" color="warning">{a.estado === 'reportada' ? 'Reportado' : 'En reparación'}</Chip>
  return <Chip size="sm" variant="soft" color={ESTADO[b.estado].c}>{ESTADO[b.estado].t}</Chip>
}
/** «Aula 203, 4.° A»: el número solo no dice de quién es. */
const useLugar = () => { const { d } = useApp(); return (sede: string, l: string) => { const s = todasSecciones(d).find((x) => x.sede === sede && x.aula === l); return s && !s.nombre.includes(l.replace('Aula ', '')) ? `${l}, ${s.nombre}` : l } }

export function Inventario() {
  const { rol } = useApp()
  return rol === 'docente' ? <Docente /> : <Gestion />
}

// ---------- Docente ----------
function Docente() {
  const { d, dni } = useApp()
  const mios = N.misLugares(d, dni)
  const [rep, setRep] = useState<{ sede: string; lugar: string } | null>(null)
  const sede = mios[0]?.sede ?? d.config.sedes[0].id
  const suyas = d.averias.filter((a) => a.por === dni)
  return (
    <Pantalla encabezado={<Encabezado titulo="Bienes de mi aula" />}>
      {mios.map((m) => { const t = N.tomaAbierta(d, m.sede); return (
        <section key={m.lugar} aria-label={m.lugar}>
          <Titulo>{`${m.lugar}, ${m.seccion}`}</Titulo>
          {t && !t.lugares[m.lugar] ? <Conteo toma={t} lugar={m.lugar} /> : <Lista l={N.enLugar(d, m.sede, m.lugar)} />}
        </section>
      ) })}
      {!mios.length && <Vacio>No tienes un aula a cargo. Puedes reportar una avería en cualquier ambiente.</Vacio>}
      <Button fullWidth className="mt-3" onPress={() => setRep({ sede, lugar: mios[0]?.lugar ?? 'Sala de cómputo' })}><Wrench className="size-4" /> Reportar una avería</Button>
      {suyas.length > 0 && <><Titulo>Tus reportes</Titulo><div className="flex flex-col gap-2">{suyas.map((a) => { const b = N.bienPor(d, a.bien); return b && <div key={a.id} className={caja}><div className="flex items-start justify-between gap-2"><p className="font-semibold leading-snug">{N.nombreBien(b)}</p><Chip size="sm" variant="soft" color={a.estado === 'resuelta' ? 'success' : a.estado === 'sin arreglo' ? 'danger' : 'warning'} className="shrink-0">{mayus(a.estado)}</Chip></div><p className="text-sm text-muted">{b.lugar} · {a.que}</p>{(a.nota || a.hasta) && <p className="mt-1 text-sm">{a.nota ?? `Vuelve hacia el ${fechaMedia(a.hasta!)}`}</p>}</div> })}</div></>}
      <Reportar abierta={rep} cerrar={() => setRep(null)} />
    </Pantalla>
  )
}
const Lista = ({ l, ver }: { l: Bien[]; ver?: (b: Bien) => void }) => (
  <div className="rounded-[24px] bg-white px-4 shadow-sm">{l.map((b, i) => {
    const c = <><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{N.nombreBien(b)}{b.cantidad > 1 ? ` · ${b.cantidad}` : ''}</span><span className="block text-sm text-muted">{b.codigo}</span></span><Estado b={b} /></>
    const cl = `flex w-full items-center gap-3 py-2.5 text-left ${i ? 'border-t border-separator' : ''}`
    return ver ? <button key={b.codigo} type="button" onClick={() => ver(b)} className={cl}>{c}</button> : <div key={b.codigo} className={cl}>{c}</div>
  })}{!l.length && <p className="py-4 text-sm text-muted">No hay bienes registrados aquí.</p>}</div>
)
function Reportar({ abierta, cerrar, codigo }: { abierta: { sede: string; lugar: string } | null; cerrar: () => void; codigo?: string }) {
  const { d, dni, hacer } = useApp()
  const nombre = useLugar()
  const [lugar, setLugar] = useState('')
  const [bien, setBien] = useState('')
  const [que, setQue] = useState('')
  const sede = abierta?.sede ?? ''
  const l = lugar || abierta?.lugar || ''
  const c = codigo ?? bien
  const fin = () => { setLugar(''); setBien(''); setQue(''); cerrar() }
  return (
    <Hoja abierta={!!abierta} cerrar={fin} titulo="Reportar una avería" detalle="Secretaría la atiende y te avisa" pie={<Button fullWidth size="lg" isDisabled={!c} onPress={() => { if (hacer((x) => N.reportarAveria(x, c, que, dni), 'Avería reportada')) fin() }}>Reportar</Button>}>
      {abierta && !codigo && <><Elegir label="Dónde" valor={l} onChange={(v) => { setLugar(v); setBien('') }} opciones={N.lugares(d, sede).map((x) => ({ id: x, t: nombre(sede, x) }))} /><Elegir label="Qué" valor={bien} onChange={setBien} opciones={N.enLugar(d, sede, l).filter((b) => !N.averiaDe(d, b.codigo)).map((b) => ({ id: b.codigo, t: N.nombreBien(b), d: b.codigo }))} /></>}
      <Campo id="av-q" area label="Qué le pasa" valor={que} onChange={setQue} placeholder="Prende, pero no muestra imagen" />
    </Hoja>
  )
}
/** Contar un lugar: cada bien está bien, no funciona o no está. */
function Conteo({ toma, lugar, listo }: { toma: Toma; lugar: string; listo?: () => void }) {
  const { d, dni, hacer } = useApp()
  const l = N.enLugar(d, toma.sede, lugar)
  const [m, setM] = useState<Record<string, 'bien' | 'malo' | 'falta'>>(() => Object.fromEntries(l.map((b) => [b.codigo, b.estado === 'malo' ? 'malo' : 'bien'])))
  const [sobra, setSobra] = useState('')
  const de = (x: string) => l.filter((b) => m[b.codigo] === x).map((b) => b.codigo)
  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-[22px] bg-lav-100 p-3.5 text-sm"><b>Toma de inventario.</b> Compara lo que ves con esta lista y cambia solo lo que no coincide.</p>
      {l.map((b) => <div key={b.codigo} className={caja}><p className="font-semibold leading-snug">{N.nombreBien(b)}{b.cantidad > 1 ? ` · ${b.cantidad}` : ''}</p><p className="text-sm text-muted">{b.codigo}{b.serie ? ` · serie ${b.serie}` : ''}</p><div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={b.codigo}>{([['bien', 'Está bien'], ['malo', 'No funciona'], ['falta', 'No está']] as const).map(([id, t]) => <button key={id} type="button" role="radio" aria-checked={m[b.codigo] === id} onClick={() => setM({ ...m, [b.codigo]: id })} className={`min-h-10 rounded-xl px-1 text-sm font-semibold ${m[b.codigo] === id ? (id === 'bien' ? 'bg-accent text-white' : 'bg-coral-700 text-white') : 'bg-lav-50'}`}>{t}</button>)}</div></div>)}
      <div className={caja}><Campo id={`so-${lugar}`} opcional label="Algo que no está en la lista" valor={sobra} onChange={setSobra} placeholder="Un ventilador que donó una familia" /></div>
      <Button size="lg" onPress={() => { if (hacer((x) => N.contar(x, toma.id, lugar, { faltan: de('falta'), malos: de('malo').filter((c) => N.bienPor(x, c)!.estado !== 'malo'), sobra }, dni), 'Conteo guardado', lugar)) listo?.() }}>Guardar conteo</Button>
    </div>
  )
}

// ---------- Secretaría y dirección ----------
type Vista = 'hacer' | 'bienes' | 'toma'
function Gestion() {
  const { d, param, ver, sede: s0, multiSede } = useApp()
  const vista: Vista = param === 'bienes' || param === 'toma' ? param : 'hacer'
  const [sede, setSede] = useState(s0 === 'todas' ? d.config.sedes[0].id : s0)
  return (
    <Pantalla encabezado={<Encabezado titulo="Inventario" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={(v) => ver({ param: v === 'hacer' ? '' : v })} opciones={[{ id: 'hacer', t: 'Por atender' }, { id: 'bienes', t: 'Bienes' }, { id: 'toma', t: 'Toma' }]} />
      {multiSede && <div className="mt-3"><Elegir compacto label="Local" className="w-44" valor={sede} onChange={setSede} opciones={d.config.sedes.map((s) => ({ id: s.id, t: s.nombre }))} /></div>}
      <div className="mt-3">{vista === 'hacer' ? <PorAtender key={sede} sede={sede} /> : vista === 'bienes' ? <Bienes key={sede} sede={sede} /> : <TomaInventario key={sede} sede={sede} />}</div>
    </Pantalla>
  )
}
function PorAtender({ sede }: { sede: string }) {
  const { d, rol, esPrivada, hacer } = useApp()
  const dir = rol === 'direccion'
  const nombre = useLugar()
  const [av, setAv] = useState<{ a: Averia; que: 'mandar' | 'ok' | 'no' } | null>(null)
  const [f, setF] = useState({ tecnico: '', hasta: '', nota: '' })
  const [baja, setBaja] = useState('')
  const [no, setNo] = useState('')
  const [ext, setExt] = useState<string[]>([])
  const [abre, setAbre] = useState(false)
  const [cert, setCert] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const l = N.averiasAbiertas(d, sede)
  const bajas = N.bajas(d).filter((x) => ['pedida', 'ugel'].includes(x.estado) && N.bienPor(d, x.bien)?.sede === sede)
  const rec = N.porRecargar(d, sede)
  const perd = N.perdidosBienes(d, sede)
  const b = d.bajas.find((x) => x.id === baja)
  const nada = !l.length && !bajas.length && !rec.length && !perd.length
  return (
    <>
      {nada && <Vacio dibujo>Nada por atender en este local.</Vacio>}
      {l.length > 0 && <><Titulo>Averías</Titulo><div className="flex flex-col gap-2">{l.map((a) => { const x = N.bienPor(d, a.bien)!; return (
        <div key={a.id} className={caja}>
          <div className="flex items-start justify-between gap-2"><p className="font-semibold leading-snug">{N.nombreBien(x)}</p><Chip size="sm" variant="soft" color={a.estado === 'reportada' ? 'danger' : 'warning'} className="shrink-0">{a.estado === 'reportada' ? 'Nueva' : 'En reparación'}</Chip></div>
          <p className="text-sm text-muted">{nombre(sede, x.lugar)} · {a.bien}</p><p className="mt-1 text-sm">{a.que}. <span className="text-muted">{quien(a.por)}, {relativa(a.fecha, d.hoy)}</span></p>
          {a.tecnico && <p className={`mt-1 text-sm ${a.hasta! < d.hoy ? 'font-semibold text-coral-700' : ''}`}>{a.tecnico}, para el {fechaMedia(a.hasta!)}</p>}
          <div className="mt-3 flex flex-wrap gap-2">{a.estado === 'reportada' && <Button size="sm" onPress={() => { setAv({ a, que: 'mandar' }); setF({ tecnico: '', hasta: sumarHabiles(d.hoy, 5), nota: '' }) }}>Mandar a reparar</Button>}<Button size="sm" variant={a.estado === 'reportada' ? 'secondary' : 'primary'} onPress={() => { setAv({ a, que: 'ok' }); setF({ tecnico: '', hasta: '', nota: '' }) }}>Ya funciona</Button><Button size="sm" variant="ghost" onPress={() => { setAv({ a, que: 'no' }); setF({ tecnico: '', hasta: '', nota: '' }) }}>Sin arreglo</Button></div>
        </div>) })}</div></>}
      {bajas.length > 0 && <><Titulo>Bajas</Titulo><div className="flex flex-col gap-2">{bajas.map((x) => { const y = N.bienPor(d, x.bien)!; return <div key={x.id} className={caja}><p className="font-semibold leading-snug">{N.nombreBien(y)}</p><p className="text-sm text-muted">{x.bien} · {N.causal(x.causal).t}</p><p className="mt-1 text-sm">{x.sustento}</p>{x.estado === 'ugel' && <p className="mt-2 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">En la UGEL desde el {fechaMedia(x.resuelta!)}. Hasta que la apruebe, el bien no sale del colegio.</p>}<div className="mt-3 flex flex-wrap gap-2">{dir && x.estado === 'pedida' && <Button size="sm" onPress={() => { setBaja(x.id); setNo('') }}>Revisar</Button>}{!dir && x.estado === 'pedida' && <Chip size="sm" variant="soft" color="warning">Espera a dirección</Chip>}<Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'ficha-baja', id: x.id })}><FileText className="size-4" /> Ficha</Button></div></div> })}</div></>}
      {rec.length > 0 && <><Titulo>Extintores por recargar</Titulo><div className="flex flex-col gap-2">{rec.map((x) => { const n = diasEntre(d.hoy, x.vence!); return <Fila key={x.codigo} icono={<FlameKindling className="size-5" />} color={n < 0 ? 'bg-coral-100 text-coral-700' : 'bg-peach-100 text-peach-700'} titulo={x.codigo} detalle={`${x.lugar} · ${n < 0 ? 'venció' : 'vence'} ${relativa(x.vence!, d.hoy)}`} /> })}</div><Button fullWidth variant="secondary" className={`mt-2 ${blanco}`} onPress={() => { setExt(rec.map((x) => x.codigo)); setCert(''); setAbre(true) }}>Registrar la recarga</Button></>}
      {perd.length > 0 && <><Titulo>No se encontraron</Titulo><div className="flex flex-col gap-2">{perd.map((x) => <Fila key={x.codigo} icono={<Search className="size-5" />} color="bg-coral-100 text-coral-700" titulo={N.nombreBien(x)} detalle={`${x.codigo}, de ${nombre(sede, x.lugar)}`} derecha={<Button size="sm" variant="secondary" onPress={() => hacer((y) => N.aparecio(y, x.codigo), 'Bien encontrado')}>Apareció</Button>} />)}</div><p className="mt-2 text-sm text-muted">Si no aparece, pide su baja desde Bienes, con la denuncia.</p></>}
      <Hoja abierta={!!av} cerrar={() => setAv(null)} titulo={av?.que === 'mandar' ? 'Mandar a reparar' : av?.que === 'ok' ? 'Ya funciona' : 'No tiene arreglo'} detalle={av ? N.nombreBien(N.bienPor(d, av.a.bien)!) : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => (av!.que === 'mandar' ? N.mandarReparar(x, av!.a.id, f) : N.cerrarAveria(x, av!.a.id, av!.que === 'ok', f.nota)), av!.que === 'mandar' ? 'En reparación' : av!.que === 'ok' ? 'Avería resuelta' : 'Marcado sin arreglo', av!.que === 'no' ? 'Puedes pedir su baja desde Bienes' : undefined)) setAv(null) }}>Guardar</Button>}>
        {av?.que === 'mandar' ? <><Campo id="at-t" label="Quién lo repara" valor={f.tecnico} onChange={(tecnico) => setF({ ...f, tecnico })} /><Campo id="at-h" label="Para cuándo" tipo="date" valor={f.hasta} min={d.hoy} onChange={(hasta) => setF({ ...f, hasta })} /></> : <Campo id="at-n" area label={av?.que === 'ok' ? 'Qué se hizo' : 'Por qué no tiene arreglo'} valor={f.nota} onChange={(nota) => setF({ ...f, nota })} />}
      </Hoja>
      <Hoja abierta={!!b} cerrar={() => setBaja('')} titulo="Baja de un bien" detalle={b ? `${N.nombreBien(N.bienPor(d, b.bien)!)}, ${b.bien}` : ''} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => { if (hacer((x) => N.resolverBaja(x, baja, false, no), 'Baja no aprobada')) setBaja('') }}>No aprobar</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => N.resolverBaja(x, baja, true, no), esPrivada ? 'Baja aprobada' : 'Enviada a la UGEL', esPrivada ? 'Ya no cuenta en el inventario' : 'Responde en unos diez días hábiles')) setBaja('') }}>{esPrivada ? 'Aprobar' : 'Enviar a la UGEL'}</Button></>}>
        {b && <><Datos2 filas={[['Motivo', N.causal(b.causal).t], ['Sustento', b.sustento], ['Documento', b.informe ?? ''], ['Lo pide', quien(b.por)]]} />{N.tipoBien(N.bienPor(d, b.bien)!.tipo).raee && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Es un aparato electrónico: se entrega a un operador autorizado, no va a la basura.</p>}<Campo id="bj-r" opcional label="Comentario" valor={no} onChange={setNo} /></>}
      </Hoja>
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="Recarga de extintores" detalle="Quedan vigentes por un año" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => N.recargar(x, ext, cert), 'Recarga registrada')) setAbre(false) }}>Guardar</Button>}>
        {rec.map((x) => <Checkbox key={x.codigo} isSelected={ext.includes(x.codigo)} onChange={(v) => setExt(v ? [...ext, x.codigo] : ext.filter((y) => y !== x.codigo))}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>{x.codigo}, {x.lugar}</Checkbox.Content></Checkbox>)}
        <Archivo nombre="Certificado de recarga" valor={cert} onChange={setCert} />
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function Bienes({ sede }: { sede: string }) {
  const { d, dni, rol, hacer } = useApp()
  const nombre = useLugar()
  const [q, setQ] = useState('')
  const [tipo, setTipo] = useState('todos')
  const [cod, setCod] = useState('')
  const [modo, setModo] = useState<'' | 'mover' | 'baja' | 'averia'>('')
  const [lugar, setLugar] = useState('')
  const [bj, setBj] = useState({ causal: '', sustento: '', informe: '' })
  const [nuevo, setNuevo] = useState(false)
  const vacio = { tipo: 'proyector', lugar: '', cantidad: '1', marca: '', serie: '', origen: 'Compra', documento: '' }
  const [f, setF] = useState(vacio)
  const [mas, setMas] = useState(false)
  const res = useMemo(() => N.resumenBienes(d, sede), [d, sede])
  const l = N.enUso(d, sede).filter((b) => (tipo === 'todos' || b.tipo === tipo) && sinTildes(`${b.codigo} ${N.nombreBien(b)} ${b.lugar} ${b.serie ?? ''}`).includes(sinTildes(q)))
  const b = N.bienPor(d, cod)
  const cerrar = () => { setCod(''); setModo('') }
  const c = b ? N.causalesDe(b).find((x) => x.id === bj.causal) : undefined
  const pedida = b && d.bajas.some((x) => x.bien === b.codigo && ['pedida', 'ugel'].includes(x.estado))
  const historia = b ? d.averias.filter((a) => a.bien === b.codigo) : []
  return (
    <>
      <div className={caja}><p className="font-bold">Cuántos funcionan</p><ul className="mt-3 flex flex-col gap-2.5">{res.map((x) => <li key={x.t.id}><button type="button" onClick={() => setTipo(tipo === x.t.id ? 'todos' : x.t.id)} aria-pressed={tipo === x.t.id} className="w-full text-left"><span className="flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{x.t.varios}</span><span className="text-muted"><b className="text-ink">{miles(x.sirven)}</b> de {miles(x.hay)}</span></span><span className="mt-1 block h-2 rounded-full bg-lav-50"><span className={`block h-full rounded-full ${x.sirven === x.hay ? 'bg-accent' : 'bg-peach-400'}`} style={{ width: `${(x.sirven / x.hay) * 100}%` }} /></span></button></li>)}</ul></div>
      <div className="mt-3 flex flex-col gap-3">
        <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar un bien"><SearchField.Group className="h-12 bg-white"><SearchField.SearchIcon /><SearchField.Input placeholder="Código, serie o lugar" className="text-base" /><SearchField.ClearButton /></SearchField.Group></SearchField>
        <Elegir compacto label="Tipo" className="w-64" valor={tipo} onChange={setTipo} opciones={[{ id: 'todos', t: 'Todos los bienes' }, ...res.map((x) => ({ id: x.t.id, t: x.t.varios }))]} />
        <Lista l={mas ? l : l.slice(0, 12)} ver={(x) => { setCod(x.codigo); setModo(''); setLugar(''); setBj({ causal: '', sustento: '', informe: '' }) }} />
        {l.length > 12 && <Button variant="ghost" onPress={() => setMas(!mas)}>{mas ? 'Ver menos' : `Ver los ${l.length}`}</Button>}
        <Button variant="secondary" className={blanco} onPress={() => { setF(vacio); setNuevo(true) }}><PackagePlus className="size-4" /> Registrar un bien</Button>
      </div>
      <Hoja abierta={!!b && modo !== 'averia'} cerrar={cerrar} titulo={b ? (modo === 'mover' ? 'Cambiar de lugar' : modo === 'baja' ? 'Pedir la baja' : N.nombreBien(b)) : ''} detalle={b?.codigo} pie={!b ? undefined : modo === 'mover' ? <Button fullWidth size="lg" isDisabled={!lugar} onPress={() => { if (hacer((x) => N.moverBien(x, cod, lugar), 'Cambio registrado', nombre(sede, lugar))) cerrar() }}>Guardar</Button> : modo === 'baja' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => N.pedirBaja(x, cod, bj, dni), 'Baja pedida', rol === 'direccion' ? 'Revísala en Por atender' : 'Dirección la revisa')) cerrar() }}>Pedir la baja</Button> : undefined}>
        {b && !modo && <>
          <Datos2 filas={[['Lugar', nombre(sede, b.lugar)], ['Responde', quien(N.responsable(d, sede, b.lugar))], ['Cantidad', b.cantidad > 1 ? b.cantidad : ''], ['Serie', b.serie ?? ''], ['Origen', `${b.origen}, ${b.anio}`], ['Recarga vence', b.vence ? fechaMedia(b.vence) : '']]} />
          <div><Estado b={b} /></div>
          {historia.map((a) => <p key={a.id} className="rounded-2xl bg-lav-50 p-3 text-sm"><b>{mayus(fechaMedia(a.fecha))}:</b> {a.que}{a.nota ? `. ${a.nota}` : ''}</p>)}
          {pedida ? <p className="text-sm font-semibold text-peach-700">Su baja está en trámite.</p> : <div className="flex flex-wrap gap-2"><Button variant="secondary" onPress={() => setModo('mover')}>Cambiar de lugar</Button>{!N.averiaDe(d, b.codigo) && <Button variant="secondary" onPress={() => setModo('averia')}><Wrench className="size-4" /> Avería</Button>}<Button variant="ghost" onPress={() => setModo('baja')}><PackageX className="size-4" /> Pedir la baja</Button></div>}
        </>}
        {b && modo === 'mover' && <Elegir label="Nuevo lugar" valor={lugar} onChange={setLugar} opciones={N.lugares(d, sede).filter((x) => x !== b.lugar).map((x) => ({ id: x, t: nombre(sede, x) }))} />}
        {b && modo === 'baja' && <><Elegir label="Motivo" valor={bj.causal} onChange={(causal) => setBj({ ...bj, causal })} opciones={N.causalesDe(b).map((x) => ({ id: x.id, t: x.t }))} /><Campo id="bj-s" area label="Explica el motivo" valor={bj.sustento} onChange={(sustento) => setBj({ ...bj, sustento })} />{c?.pide && <Archivo nombre={c.pide} valor={bj.informe} onChange={(informe) => setBj({ ...bj, informe })} />}</>}
      </Hoja>
      <Reportar abierta={b && modo === 'averia' ? { sede, lugar: b.lugar } : null} codigo={cod} cerrar={cerrar} />
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Registrar un bien" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => N.altaBien(x, { ...f, sede }), 'Bien registrado', (k) => `Pégale la etiqueta ${k}`)) setNuevo(false) }}>Registrar</Button>}>
        <Elegir label="Qué es" valor={f.tipo} onChange={(x) => setF({ ...f, tipo: x })} opciones={N.TIPOS_BIEN.map((x) => ({ id: x.id, t: x.t }))} />
        <Elegir label="Dónde estará" valor={f.lugar} onChange={(x) => setF({ ...f, lugar: x })} opciones={N.lugares(d, sede).map((x) => ({ id: x, t: nombre(sede, x) }))} />
        {N.tipoBien(f.tipo).raee || f.tipo === 'microscopio' ? <div className="grid grid-cols-2 gap-3"><Campo id="nb-m" label="Marca" valor={f.marca} onChange={(marca) => setF({ ...f, marca })} /><Campo id="nb-s" label="Serie" valor={f.serie} onChange={(serie) => setF({ ...f, serie })} /></div> : <Campo id="nb-c" label="Cantidad" modo="numeric" valor={f.cantidad} onChange={(cantidad) => setF({ ...f, cantidad })} />}
        <Elegir label="Cómo llegó" valor={f.origen} onChange={(origen) => setF({ ...f, origen })} opciones={N.ORIGENES.map((x) => ({ id: x, t: x }))} />
        <Archivo nombre={f.origen === 'Compra' ? 'Comprobante' : f.origen === 'PECOSA del Minedu' ? 'PECOSA' : 'Acta de entrega'} valor={f.documento} onChange={(documento) => setF({ ...f, documento })} />
        {d.config.gestion === 'publica' && f.origen === 'Donación' && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">En el colegio público, la UGEL aprueba la donación antes de recibirla.</p>}
      </Hoja>
    </>
  )
}
function TomaInventario({ sede }: { sede: string }) {
  const { d, rol, dni, esPrivada, hacer } = useApp()
  const nombre = useLugar()
  const [cuenta, setCuenta] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const t = N.tomaAbierta(d, sede)
  const hechas = d.inventarios.filter((x) => x.sede === sede && x.cierra)
  if (t && cuenta) return <><Button size="sm" variant="ghost" onPress={() => setCuenta('')}>Volver a la toma</Button><Titulo>{nombre(sede, cuenta)}</Titulo><Conteo key={cuenta} toma={t} lugar={cuenta} listo={() => setCuenta('')} /></>
  const a = t ? N.avanceToma(d, t) : null
  const r = t ? N.resultadoToma(d, t) : null
  return (
    <>
      {!t && <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-[22px] font-extrabold leading-tight">{N.tocaInventario(d, sede) ? 'Toca el inventario anual' : 'Toma de inventario'}</p><p className="mt-1.5 text-sm">{esPrivada ? 'Cada tutor cuenta su aula y secretaría los ambientes comunes. Hazla al menos una vez al año.' : 'El inventario del Estado se cierra el 31 de diciembre. La UGEL avisa hasta cuándo se entrega.'}</p>{rol === 'direccion' ? <Button className="mt-4" onPress={() => hacer((x) => N.abrirToma(x, sede), 'Toma de inventario abierta', 'Avisamos a los tutores y a secretaría')}><ClipboardList className="size-4" /> Empezar la toma</Button> : <p className="mt-3 text-sm font-semibold">La abre dirección.</p>}</div>}
      {t && a && r && <>
        <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">Desde el {fechaMedia(t.abre)}</p><p className="mt-1 text-[32px] font-extrabold leading-none">{a.hechos} de {a.total}</p><p className="mt-1.5 text-sm text-muted">lugares contados</p><div className="mt-3 h-2 rounded-full bg-white"><div className="h-full rounded-full bg-accent" style={{ width: `${(a.hechos / a.total) * 100}%` }} /></div><p className="mt-3 text-sm">No están: {r.faltan.length} · No funcionan: {r.malos.length} · Sin registrar: {r.sobran.length}</p></div>
        {a.faltan.length > 0 && <><Titulo>Falta contar</Titulo><div className="flex flex-col gap-2">{a.faltan.map((x) => { const e = N.responsable(d, sede, x); const mio = e === dni || (rol === 'secretaria' && e === '99300001') || (rol === 'direccion' && e === '99300002'); return <Fila key={x} titulo={nombre(sede, x)} detalle={quien(e)} derecha={mio || rol === 'direccion' ? flecha : undefined} onPress={mio || rol === 'direccion' ? () => setCuenta(x) : undefined} /> })}</div></>}
        {rol === 'direccion' && <Button fullWidth size="lg" className="mt-4" isDisabled={a.faltan.length > 0} onPress={() => hacer((x) => N.cerrarToma(x, t.id), 'Inventario cerrado', 'Lo que no apareció pasa a Por atender')}>Cerrar el inventario</Button>}
      </>}
      {hechas.length > 0 && <><Titulo>Anteriores</Titulo><div className="flex flex-col gap-2">{hechas.map((x) => { const y = N.resultadoToma(d, x); return <Fila key={x.id} icono={<ClipboardList className="size-5" />} titulo={mayus(fechaMedia(x.cierra!))} detalle={`${y.faltan.length} no estaban, ${y.malos.length} no funcionaban`} derecha={<Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'acta-inventario', id: x.id })}><FileText className="size-4" /> Acta</Button>} /> })}</div></>}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

export function AvisoInventario() {
  const { d, dni, rol, ir } = useApp()
  if (rol === 'docente') {
    const m = N.misLugares(d, dni).find((x) => { const t = N.tomaAbierta(d, x.sede); return t && !t.lugares[x.lugar] })
    return m ? <Fila icono={<ClipboardList className="size-5" />} titulo={`Cuenta los bienes de ${m.lugar}`} detalle="Toma de inventario" derecha={flecha} onPress={() => ir('inventario')} /> : null
  }
  if (rol === 'secretaria') {
    const n = N.averiasAbiertas(d).filter((a) => a.estado === 'reportada').length
    return n ? <Fila icono={n} color="bg-peach-100 text-peach-700" titulo="Averías nuevas" derecha={flecha} onPress={() => ir('inventario')} /> : null
  }
  const b = N.bajas(d).filter((x) => x.estado === 'pedida').length
  const e = N.extintores(d).filter((x) => x.vence! < d.hoy).length
  return <>{b > 0 && <Fila icono={b} color="bg-peach-100 text-peach-700" titulo="Bajas de bienes por revisar" derecha={flecha} onPress={() => ir('inventario')} />}{e > 0 && <Fila icono={e} color="bg-coral-100 text-coral-700" titulo="Extintores vencidos" derecha={flecha} onPress={() => ir('inventario')} />}</>
}
