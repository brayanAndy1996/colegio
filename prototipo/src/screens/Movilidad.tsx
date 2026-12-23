// Movilidad escolar: la familia pide su lugar y sigue el viaje; el acompañante marca quién sube y quién baja.
import { useState } from 'react'
import { Button, Checkbox, Chip } from '@heroui/react'
import { Bus, Check, ChevronRight, CircleCheck, FileText, Phone, Plus, TriangleAlert, UserRound, X } from 'lucide-react'
import { useApp } from '../store'
import * as M from '../dominio/movilidad'
import { docsMovil, personasDe, puedeSolo } from '../dominio/recojo'
import { esLectivo, fechaCorta, fechaMedia, mayus, relativa, soloDigitos } from '../dominio/base'
import { alumnoPor, apoderadoPor, dondeEstudia, nombreCorto } from '../dominio/reglas'
import type { Alumno, Movil, Tramo } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const SENTIDO = { ida: 'Ida al colegio', vuelta: 'Vuelta a casa' }
const Llamar = ({ n, a }: { n: string; a: string }) => <a href={`tel:+51${n}`} aria-label={`Llamar a ${a}`} className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><Phone className="size-5" /></a>
const Papeles = ({ m }: { m: Movil }) => { const { d } = useApp(); return <div className="mt-2 flex flex-wrap gap-1.5">{docsMovil(d, m).map((x) => <Chip key={x.id} size="sm" variant="soft" color={x.mal ? 'danger' : x.pronto ? 'warning' : 'success'}>{x.t}: {x.mal ? 'venció' : 'hasta'} {fechaCorta(x.vence)}</Chip>)}</div> }

export function Movilidad() {
  const { rol, alumno } = useApp()
  return rol === 'movilidad' ? <Acompanante /> : <Familia key={alumno?.id} a={alumno!} />
}

// ---------- Familia y alumno ----------
function Familia({ a }: { a: Alumno }) {
  const { d, dni, rol, hacer } = useApp()
  const m = M.movilDe(d, a.id)
  const mia = rol === 'apoderado'
  const ped = M.pedidoDe(d, a.id)
  const [pide, setPide] = useState('')
  const [no, setNo] = useState<M.Sentido | null>(null)
  const [motivo, setMotivo] = useState('')
  const [deja, setDeja] = useState(false)
  const p = m?.paraderos.find((x) => x.id === m.en[a.id].paradero)
  const va = (['ida', 'vuelta'] as const).filter((s) => m && M.pasosDe(d, a, s).length)
  const hoy = esLectivo(d.hoy)
  return (
    <Pantalla encabezado={<Encabezado titulo="Movilidad" />}>
      <SelectorHijo />
      {ped && (ped.estado === 'enviado' || (ped.estado === 'rechazado' && ped.fecha >= d.hoy)) && <div className="mt-3 rounded-[22px] bg-peach-100 p-4 text-sm"><b className="text-peach-700">{ped.estado === 'enviado' ? 'Pedido enviado' : 'No se pudo aceptar'}</b><p>{ped.estado === 'enviado' ? `${d.moviles.find((x) => x.id === ped.movil)!.auxiliar} te responderá. Pediste ${M.TRAMOS.find((x) => x.id === ped.tramo)!.t.toLowerCase()}.` : ped.respuesta}</p></div>}
      {m && p ? <>
        {hoy ? va.map((s) => { const f = M.motivoNoVa(d, a, s); const l = M.pasosDe(d, a, s); const listo = l.at(-1)!.hecho; const mal = l.some((x) => x.mal); return (
          <section key={s} aria-label={SENTIDO[s]} className={`mt-3 rounded-[28px] p-5 ${f ? 'bg-default' : mal ? 'bg-coral-100' : listo ? 'bg-mint-100' : 'bg-lav-100'}`}>
            <p className={`text-sm font-semibold ${f ? 'text-muted' : mal ? 'text-coral-700' : listo ? 'text-mint-700' : 'text-lav-600'}`}>{SENTIDO[s]}, hoy</p>
            {f ? <><p className="mt-1 text-[20px] font-extrabold">No va en la movilidad</p><p className="text-sm">{f}</p></> : <ol className="mt-3">{l.map((x, i) => <li key={x.t} className="flex gap-3"><div className="flex flex-col items-center"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${x.mal ? 'bg-coral-400 text-ink' : x.hecho ? 'bg-mint-400 text-ink' : x.ahora ? 'bg-accent text-white' : 'border-2 border-lav-300 bg-white'}`}>{x.mal ? <X className="size-4" /> : x.hecho ? <Check className="size-4" /> : x.ahora ? <Bus className="size-4" /> : null}</span>{i < l.length - 1 && <span className="my-0.5 min-h-4 w-0.5 flex-1 bg-lav-300" />}</div><div className="flex-1 pb-3"><p className={`leading-tight ${x.ahora || x.hecho ? 'font-bold' : ''}`}>{x.t}</p>{x.hora && <p className="text-sm text-muted tabular">{x.hora}{!x.hecho && !x.ahora ? ', programado' : ''}</p>}</div></li>)}</ol>}
          </section>
        ) }) : <div className="mt-3 rounded-[28px] bg-lav-100 p-5"><p className="text-[22px] font-extrabold">Hoy no hay ruta</p></div>}
        <Titulo>Su lugar</Titulo>
        <div className={caja}><Datos2 filas={[['Paradero', p.nombre], ['Viaje', M.TRAMOS.find((x) => x.id === m.en[a.id].tramo)!.t], ['Lo recoge', m.en[a.id].tramo === 'vuelta' ? undefined : p.ida], ['Lo deja', m.en[a.id].tramo === 'ida' ? undefined : p.vuelta]]} />
          {mia && <div className="mt-3 grid grid-cols-1 gap-2">{va.map((s) => { const f = M.proximo(d, m, s); const x = d.noVan[`${f}|${a.id}|${s}`]; const cuando = f === d.hoy ? 'hoy' : `el ${fechaMedia(f)}`; return <Button key={s} fullWidth variant="secondary" onPress={() => (x ? hacer((y) => M.siVa(y, dni, a.id, s), 'Sí va en la movilidad') : (setMotivo(''), setNo(s)))}>{x ? `Sí va ${cuando} (${s})` : `No va ${cuando} (${s})`}</Button> })}</div>}
        </div>
        {mia && ped?.estado !== 'enviado' && <div className="mt-2 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setPide(m.id)}>Cambiar lugar</Button><Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDeja(true)}>Dejarla</Button></div>}
        <Titulo>Vehículo</Titulo>
        <Fila icono={<Bus className="size-5" />} titulo={`${m.placa} · ${m.ruta}`} detalle={<>Conduce {m.conductor}<span className="block">Acompaña {m.auxiliar}</span></>} derecha={<Llamar n={m.celular} a={m.auxiliar} />} />
        <Papeles m={m} />
        <p className="mt-3 text-xs text-muted">Puedes comprobar la placa y la credencial del conductor en la página de la ATU, gratis.</p>
      </> : <>
        <p className="mt-3 text-sm text-muted">{mia ? `${a.nombres} no viaja en movilidad. Estas están registradas en el colegio:` : 'No viajas en movilidad. La pide tu familia.'}</p>
        {mia && <div className="mt-3 flex flex-col gap-3">{d.moviles.filter((x) => x.sede === d.config.sedes[0].id).map((x) => { const imp = M.impideCircular(d, x); const n = M.libres(x, 'ambos'); return (
          <div key={x.id} className={caja}><div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><Bus className="size-5" /></span><div className="min-w-0 flex-1"><p className="font-bold">{x.ruta}</p><p className="text-sm text-muted">{x.placa} · {x.conductor} y {x.auxiliar}</p></div><Chip size="sm" variant="soft" color={imp ? 'danger' : n > 0 ? 'success' : 'default'}>{imp ? 'No circula' : n > 0 ? `${n} asientos` : 'Llena'}</Chip></div>
            {imp ? <p className="mt-2 text-sm text-coral-700">{imp}</p> : <Papeles m={x} />}
            {!imp && ped?.estado !== 'enviado' && <Button fullWidth className="mt-3" isDisabled={M.libres(x, 'ida') < 1 && M.libres(x, 'vuelta') < 1} onPress={() => setPide(x.id)}>Pedir un lugar</Button>}
          </div>
        ) })}</div>}
      </>}
      {mia && <p className="mt-3 text-xs text-muted">El servicio y su pago se acuerdan con la movilidad. El colegio revisa sus documentos y registra quién sube y quién baja.</p>}
      {pide && <Pedir key={pide} a={a} m={d.moviles.find((x) => x.id === pide)!} cerrar={() => setPide('')} />}
      <Hoja abierta={!!no} cerrar={() => setNo(null)} titulo={`${a.nombres} no va: ${no ?? ''}`} detalle={no === 'vuelta' ? 'Ese día lo recoge su familia. Puedes cambiar quién en Ficha y recojo' : 'La movilidad no lo espera. Si no irá al colegio, justifica también la falta'} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => M.avisarNoVa(x, dni, a.id, no!, motivo), 'La movilidad ya lo sabe')) setNo(null) }}>Avisar</Button>}><Campo id="nv-m" label="Motivo" valor={motivo} onChange={setMotivo} /></Hoja>
      <Hoja abierta={deja} cerrar={() => setDeja(false)} titulo="¿Dejar la movilidad?" detalle={`${a.nombres} pierde su asiento. Desde hoy lo recoge su familia`} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => setDeja(false)}>Seguir</Button><Button size="lg" variant="danger" className="flex-1" onPress={() => { hacer((x) => M.dejarMovil(x, dni, a.id), 'Dejó la movilidad'); setDeja(false) }}>Dejarla</Button></>} />
    </Pantalla>
  )
}
function Pedir({ a, m, cerrar }: { a: Alumno; m: Movil; cerrar: () => void }) {
  const { dni, hacer } = useApp()
  const [p, setP] = useState(m.en[a.id]?.paradero ?? '')
  const [t, setT] = useState<Tramo>(m.en[a.id]?.tramo ?? 'ambos')
  return (
    <Hoja abierta cerrar={cerrar} titulo={m.en[a.id] ? 'Cambiar paradero o viaje' : `Lugar para ${a.nombres}`} detalle={`${m.placa} · ${m.ruta}`} pie={<Button fullWidth size="lg" isDisabled={!p} onPress={() => { if (hacer((x) => M.pedirMovil(x, dni, { alumno: a.id, movil: m.id, paradero: p, tramo: t }), 'Pedido enviado', `${m.auxiliar} te responderá.`)) cerrar() }}>Enviar pedido</Button>}>
      <Botonera etiqueta="Viaje" valor={t} onChange={setT} opciones={M.TRAMOS.map((x) => ({ ...x, off: !m.en[a.id] && M.libres(m, x.id) < 1 }))} />
      <Elegir label="Paradero" valor={p} onChange={setP} opciones={m.paraderos.map((x) => ({ id: x.id, t: x.nombre, d: `Ida ${x.ida} · vuelta ${x.vuelta}` }))} />
    </Hoja>
  )
}

// ---------- Acompañante ----------
function Acompanante() {
  const { d, dni, param } = useApp()
  const m = d.moviles.find((x) => x.auxiliarDni === dni)
  const ped = d.pedidosMovil.filter((p) => p.movil === m?.id && p.estado === 'enviado')
  const [vista, setVista] = useState<'ruta' | 'lista' | 'pedidos'>(param === 'lista' || param === 'pedidos' ? param : 'ruta')
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!m) return <Pantalla encabezado={<Encabezado titulo="Mi ruta" />}><Vacio>No tienes una movilidad a cargo.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo={`Movilidad ${m.placa}`} />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'ruta', t: 'Ruta de hoy' }, { id: 'lista', t: 'Alumnos' }, { id: 'pedidos', t: ped.length ? `Pedidos (${ped.length})` : 'Pedidos' }]} />
      {vista === 'ruta' && <Ruta m={m} />}
      {vista === 'lista' && <>
        <p className="mt-3 text-sm text-muted">{m.asientos} asientos con cinturón. Quedan {M.libres(m, 'ida')} de ida y {M.libres(m, 'vuelta')} de vuelta.</p>
        {m.paraderos.map((p) => { const l = Object.entries(m.en).filter(([, x]) => x.paradero === p.id).map(([id, x]) => ({ a: alumnoPor(d, id)!, t: x.tramo })); return <section key={p.id}><Titulo>{p.nombre}</Titulo><p className="-mt-2 mb-2 text-sm text-muted">Ida {p.ida} · vuelta {p.vuelta}</p><div className="flex flex-col gap-2">{l.map(({ a, t }) => { const f = apoderadoPor(d, a.apoderado)!; return <Fila key={a.id} icono={<UserRound className="size-5" />} titulo={nombreCorto(a)} detalle={<>{dondeEstudia(d, a)}<span className="block">{M.TRAMOS.find((x) => x.id === t)!.t} · {f.parentesco}: {nombreCorto(f)}</span></>} derecha={<Llamar n={f.celular} a={nombreCorto(f)} />} /> })}{!l.length && <Vacio>Nadie sube aquí.</Vacio>}</div></section> })}
        <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={() => setDoc({ tipo: 'relacion-movilidad', id: m.id })}><FileText className="size-4" /> Relación de alumnos</Button>
      </>}
      {vista === 'pedidos' && <Pedidos l={ped.map((p) => p.id)} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
/** Pedidos de las familias. Si la movilidad no tiene cuenta, los responde secretaría. */
export function Pedidos({ l }: { l: string[] }) {
  const { d, hacer } = useApp()
  const [id, setId] = useState('')
  const [t, setT] = useState('')
  return <div className="mt-3 flex flex-col gap-2">
    {l.map((x) => { const p = d.pedidosMovil.find((y) => y.id === x)!; const a = alumnoPor(d, p.alumno)!; const m = d.moviles.find((y) => y.id === p.movil)!; return <div key={x} className={caja}><p className="font-bold">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(d, a)} · {mayus(relativa(p.fecha, d.hoy))}</p><p className="mt-1 text-sm">{m.en[a.id] ? 'Cambia a: ' : ''}{M.TRAMOS.find((y) => y.id === p.tramo)!.t}, en {m.paraderos.find((y) => y.id === p.paradero)!.nombre}</p><div className="mt-3 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" onPress={() => { setId(x); setT('') }}>No se puede</Button><Button fullWidth onPress={() => hacer((y) => M.responderPedido(y, x, true), 'Aceptado', 'La familia y portería recibieron el aviso.')}>Aceptar</Button></div></div> })}
    {!l.length && <Vacio>No hay pedidos por responder.</Vacio>}
    <Hoja abierta={!!id} cerrar={() => setId('')} titulo="¿Por qué no se puede?" detalle="Lo lee la familia" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => M.responderPedido(y, id, false, t), 'Respuesta enviada')) setId('') }}>Enviar</Button>}><Campo id="pm-t" label="Motivo" valor={t} onChange={setT} /></Hoja>
  </div>
}
function Ruta({ m }: { m: Movil }) {
  const { d, yo, hacer } = useApp()
  const vi = M.viajeDe(d, m, 'ida')
  const vv = M.viajeDe(d, m, 'vuelta')
  const [s, setS] = useState<M.Sentido>(vi?.llega || vv ? 'vuelta' : 'ida')
  const v = s === 'ida' ? vi : vv
  const [sale, setSale] = useState(false)
  const [rev, setRev] = useState<string[]>([])
  const [dni, setDni] = useState('')
  const [inc, setInc] = useState<{ que: string; minutos: string } | null>(null)
  const [fin, setFin] = useState(false)
  const [vacio, setVacio] = useState(false)
  const [baja, setBaja] = useState('')
  const quien = nombreCorto(yo)
  const l = M.orden(m, s)
  const p = v && l[v.va]
  const suyos = p ? M.enParadero(d, m, s, p) : []
  const imp = M.impideCircular(d, m)
  const pas = M.pasajeros(d, m, s)
  const b = alumnoPor(d, baja)
  const bordo = pas.filter((a) => M.aBordo(d, m, a.id)).length
  if (!esLectivo(d.hoy)) return <div className="mt-3"><Vacio dibujo>Hoy no hay clases.</Vacio></div>
  return <>
    <div className="mt-3"><Botonera etiqueta="Viaje" cols={2} valor={s} onChange={setS} opciones={[{ id: 'ida', t: 'Ida' }, { id: 'vuelta', t: 'Vuelta' }]} /></div>
    <div className={`mt-3 rounded-[28px] p-5 ${v?.llega ? 'bg-mint-100' : imp ? 'bg-coral-100' : 'bg-lav-100'}`}>
      <p className={`text-sm font-semibold ${v?.llega ? 'text-mint-700' : imp ? 'text-coral-700' : 'text-lav-600'}`}>{SENTIDO[s]}{v && !v.llega ? ` · ${M.relojDe(m, s, v)}` : ''}</p>
      <p className="mt-1 text-[24px] font-extrabold leading-tight">{!v ? (imp ? 'No puede salir' : s === 'vuelta' && !pas.length ? 'Espera a portería' : `Sale a las ${M.horaEn(s, l[0])}`) : v.llega ? (s === 'ida' ? (v.recibe ? 'Todos entraron al colegio' : 'Portería está por recibirlos') : 'Ruta terminada') : p ? p.nombre : s === 'ida' ? 'Camino al colegio' : Object.keys(v.no).length ? 'Regresa al colegio' : 'Ya bajaron todos'}</p>
      <p className="mt-1 text-sm">{!v ? (imp || (s === 'vuelta' && !pas.length ? 'La vuelta empieza cuando portería registra quiénes subieron' : `${pas.filter((a) => !M.motivoNoVa(d, a, s)).length} alumnos en ${l.length} paraderos`)) : v.llega ? `${v.llega} · ${s === 'ida' ? `${Object.keys(v.subio).length} subieron` : `${Object.keys(v.bajo).length} bajaron`}` : `${bordo} a bordo${p ? ` · paradero ${v.va + 1} de ${l.length}` : ''}`}</p>
      {!v && !imp && (s === 'ida' || pas.length > 0) && <Button fullWidth size="lg" className="mt-4" onPress={() => { setRev([]); setDni(''); setSale(true) }}>Empezar la ruta</Button>}
      {v && !v.llega && !p && <Button fullWidth size="lg" className="mt-4" onPress={() => { setVacio(false); setFin(true) }}>{s === 'ida' ? 'Llegamos al colegio' : 'Terminar la ruta'}</Button>}
    </div>
    {p && <>
      <div className="mt-3 flex flex-col gap-2">
        {suyos.map((a) => { const no = s === 'ida' ? M.motivoNoVa(d, a, 'ida') : ''; const f = apoderadoPor(d, a.apoderado)!; const hecho = s === 'ida' ? (v!.subio[a.id] ? 'Subió' : v!.no[a.id] ? 'No subió' : '') : v!.bajo[a.id] ? `Bajó: ${v!.bajo[a.id].con}` : v!.no[a.id] ? 'Sigue a bordo' : ''; return (
          <div key={a.id} className={caja}><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><p className="font-bold">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(d, a)}</p>{no && <p className="text-sm font-semibold text-peach-700">No va: {no}</p>}{hecho && <p className={`text-sm font-semibold ${v!.no[a.id] ? 'text-coral-700' : 'text-mint-700'}`}>{hecho}</p>}</div><Llamar n={f.celular} a={nombreCorto(f)} /></div>
            {s === 'ida' ? <div className="mt-3 grid grid-cols-2 gap-2"><Button fullWidth variant={v!.no[a.id] ? 'primary' : 'secondary'} aria-label={`${a.nombres} no subió`} onPress={() => hacer((x) => M.marcarSube(x, m.id, a.id, false))}>No subió</Button><Button fullWidth variant={v!.subio[a.id] ? 'primary' : 'secondary'} aria-label={`${a.nombres} subió`} onPress={() => hacer((x) => M.marcarSube(x, m.id, a.id, true))}>Subió</Button></div>
              : !v!.bajo[a.id] && <div className="mt-3 grid grid-cols-2 gap-2"><Button fullWidth variant="secondary" isDisabled={!!v!.no[a.id]} aria-label={`Nadie espera a ${a.nombres}`} onPress={() => hacer((x) => M.nadieEspera(x, m.id, a.id), 'Sigue a bordo', 'Se avisó a su familia y a dirección. Llámalos.')}>Nadie lo espera</Button><Button fullWidth aria-label={`Entregar a ${a.nombres}`} onPress={() => setBaja(a.id)}>Entregar</Button></div>}
          </div>
        ) })}
        {!suyos.length && <Vacio>{s === 'ida' ? 'Nadie sube aquí.' : 'Nadie baja aquí.'}</Vacio>}
      </div>
      <Button fullWidth size="lg" className="mt-3" onPress={() => hacer((x) => M.seguirRuta(x, m.id, s))}>{v!.va < l.length - 1 ? `Seguir a ${l[v!.va + 1].nombre}` : s === 'ida' ? 'Seguir al colegio' : 'Terminar paraderos'}</Button>
    </>}
    {v && !v.llega && <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => setInc({ que: '', minutos: '' })}><TriangleAlert className="size-4" /> Avisar un retraso o problema</Button>}
    {!!v?.incidentes.length && <><Titulo>Avisos de hoy</Titulo><div className="flex flex-col gap-2">{v.incidentes.map((x, i) => <Fila key={i} titulo={x.que} detalle={`${x.hora}${x.minutos ? ` · ${x.minutos} minutos` : ''}`} />)}</div></>}
    <Hoja abierta={sale} cerrar={() => setSale(false)} titulo="Antes de salir" detalle="Revisa el vehículo" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => M.empezarViaje(x, m.id, s, { dni, revisado: rev.length }, quien), 'La ruta salió', 'Las familias recibieron el aviso.')) setSale(false) }}>Salir</Button>}>
      <div className="flex flex-col gap-3">{M.REVISAR.map((x) => <Checkbox key={x} isSelected={rev.includes(x)} onChange={(y) => setRev(y ? [...rev, x] : rev.filter((z) => z !== x))}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>{x}</Checkbox.Content></Checkbox>)}</div>
      <Campo id="rt-d" label="DNI de quien conduce" modo="numeric" valor={dni} onChange={(x) => setDni(soloDigitos(x, 8))} ayuda={`Debe ser ${m.conductor}. En la prueba: ${m.dni}`} />
    </Hoja>
    <Hoja abierta={!!b} cerrar={() => setBaja('')} titulo={b && `¿Quién recibe a ${b.nombres}?`} detalle="Compara su DNI">
      {b && <>{personasDe(d, b).map((x) => <Fila key={x.dni} icono={<UserRound className="size-5" />} titulo={x.nombre} detalle={`${x.parentesco} · DNI ${x.dni}`} derecha={<CircleCheck className="size-5 text-lav-600" />} etiqueta={`Entregar a ${x.nombre}`} onPress={() => { if (hacer((y) => M.marcarBaja(y, m.id, b.id, x.dni), `${b.nombres} bajó`, `Con ${x.nombre}`)) setBaja('') }} />)}{puedeSolo(d, b) && <Button fullWidth variant="secondary" onPress={() => { if (hacer((y) => M.marcarBaja(y, m.id, b.id, 'solo'), `${b.nombres} bajó`)) setBaja('') }}>Baja sin compañía</Button>}</>}
    </Hoja>
    <Hoja abierta={!!inc} cerrar={() => setInc(null)} titulo="¿Qué pasó?" detalle="Se avisa a las familias que esperan" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => M.reportarIncidente(x, m.id, s, inc!), 'Aviso enviado')) setInc(null) }}>Avisar</Button>}>{inc && <><Botonera etiqueta="Motivo" cols={2} valor={inc.que} onChange={(x) => setInc({ ...inc, que: x })} opciones={M.INCIDENTES.map((x) => ({ id: x as string, t: x }))} /><Campo id="ic-m" label="Minutos de retraso" modo="numeric" valor={inc.minutos} onChange={(x) => setInc({ ...inc, minutos: soloDigitos(x, 3) })} /></>}</Hoja>
    <Hoja abierta={fin} cerrar={() => setFin(false)} titulo={s === 'ida' ? 'Llegamos al colegio' : 'Terminar la ruta'} detalle={s === 'ida' ? `Portería debe contar ${bordo} alumnos` : undefined} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => M.terminarViaje(x, m.id, s, vacio), s === 'ida' ? 'Portería recibe a los alumnos' : 'Ruta terminada')) setFin(false) }}>Confirmar</Button>}><Checkbox isSelected={vacio} onChange={setVacio}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>Revisé asiento por asiento: no queda nadie</Checkbox.Content></Checkbox></Hoja>
  </>
}

// ---------- Portería y secretaría ----------
/** Portería cuenta a quienes bajan en la mañana. */
export function Recibir({ m }: { m: Movil }) {
  const { d, yo, hacer } = useApp()
  const v = M.viajeDe(d, m, 'ida')
  const [n, setN] = useState('')
  if (!v?.llega) return null
  if (v.recibe) return <p className="mt-3 text-sm font-semibold text-mint-700">Ida: entraron {v.recibe.n}, a las {v.recibe.hora}</p>
  return <div className="mt-3 rounded-[20px] bg-lav-100 p-4"><p className="font-bold">Llegó a las {v.llega}</p><Campo id={`rb-${m.id}`} label="Cuántos bajaron" modo="numeric" valor={n} onChange={(x) => setN(soloDigitos(x, 2))} /><Button fullWidth className="mt-3" onPress={() => hacer((x) => M.recibirRuta(x, m.id, n, nombreCorto(yo)), 'Alumnos recibidos', 'Sus familias saben que llegaron.')}>Recibir</Button></div>
}
export function NuevaMovilidad({ sede }: { sede: string }) {
  const { d, hacer } = useApp()
  const vacio = { placa: '', anio: '', asientos: '', ruta: '', conductor: '', dni: '', auxiliar: '', celular: '', paraderos: [{ nombre: '', ida: '', vuelta: '' }, { nombre: '', ida: '', vuelta: '' }], vence: { autorizacion: '', credencial: '', soat: '', revision: '' } }
  const [f, setF] = useState<typeof vacio | null>(null)
  const pon = (x: Partial<typeof vacio>) => setF({ ...f!, ...x })
  const par = (i: number, x: Partial<(typeof vacio)['paraderos'][0]>) => pon({ paraderos: f!.paraderos.map((y, j) => (j === i ? { ...y, ...x } : y)) })
  return <>
    <Button fullWidth onPress={() => setF(vacio)}><Plus className="size-4" /> Registrar una movilidad</Button>
    <Hoja abierta={!!f} cerrar={() => setF(null)} titulo="Registrar una movilidad" detalle="Con sus documentos a la vista" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => M.registrarMovil(x, { ...f!, sede }), 'Movilidad registrada')) setF(null) }}>Registrar</Button>}>
      {f && <><div className="grid grid-cols-3 gap-2"><Campo id="nm-p" label="Placa" placeholder="ABC-123" valor={f.placa} onChange={(v) => pon({ placa: v })} /><Campo id="nm-a" label="Año" modo="numeric" valor={f.anio} onChange={(v) => pon({ anio: soloDigitos(v, 4) })} /><Campo id="nm-s" label="Asientos" modo="numeric" valor={f.asientos} onChange={(v) => pon({ asientos: soloDigitos(v, 2) })} /></div>
        <p className="-mt-1 text-xs text-muted">Hasta {M.MAX_ANIOS} años de antigüedad. Cuenta solo los asientos con cinturón para alumnos.</p>
        <Campo id="nm-c" label="Conductor" valor={f.conductor} onChange={(v) => pon({ conductor: v })} /><Campo id="nm-d" label="DNI del conductor" modo="numeric" valor={f.dni} onChange={(v) => pon({ dni: soloDigitos(v, 8) })} /><Campo id="nm-x" label="Acompañante" valor={f.auxiliar} onChange={(v) => pon({ auxiliar: v })} /><Campo id="nm-t" label="Celular de la ruta" modo="tel" valor={f.celular} onChange={(v) => pon({ celular: soloDigitos(v, 9) })} />
        <p className="text-sm font-bold">Vencimientos</p><div className="grid grid-cols-2 gap-2">{([['autorizacion', 'Autorización'], ['credencial', 'Credencial'], ['soat', 'SOAT'], ['revision', 'Inspección técnica']] as const).map(([k, t]) => <Campo key={k} id={`nm-${k}`} label={t} tipo="date" min={d.hoy} valor={f.vence[k]} onChange={(v) => pon({ vence: { ...f.vence, [k]: v } })} />)}</div>
        <p className="text-sm font-bold">Paraderos, en el orden de la ida</p>{f.paraderos.map((p, i) => <div key={i} className="flex flex-col gap-2 rounded-[20px] bg-default p-3"><Campo id={`nm-q${i}`} label={`Paradero ${i + 1}`} opcional={i > 0} valor={p.nombre} onChange={(v) => par(i, { nombre: v })} /><div className="grid grid-cols-2 gap-2"><Campo id={`nm-i${i}`} label="Ida" tipo="time" valor={p.ida} onChange={(v) => par(i, { ida: v })} /><Campo id={`nm-v${i}`} label="Vuelta" tipo="time" valor={p.vuelta} onChange={(v) => par(i, { vuelta: v })} /></div></div>)}
        {f.paraderos.length < 10 && <Button variant="tertiary" onPress={() => pon({ paraderos: [...f.paraderos, { nombre: '', ida: '', vuelta: '' }] })}><Plus className="size-4" /> Otro paradero</Button>}</>}
    </Hoja>
  </>
}
/** Familia: solo mientras la ruta está en camino. */
export function AvisoMovilidad() {
  const { d, hijos, ir, ver } = useApp()
  return <>{hijos.flatMap((a) => (['ida', 'vuelta'] as const).flatMap((s) => { const m = M.movilDe(d, a.id); const v = m && M.viajeDe(d, m, s); const x = v && !v.recibe && !(s === 'vuelta' && v.llega) && !M.motivoNoVa(d, a, s) ? M.pasosDe(d, a, s).find((y) => y.ahora) : undefined; return x ? [<Fila key={a.id + s} icono={<Bus className="size-5" />} color="bg-sky-100 text-sky-700" titulo={`${a.nombres}: ${x.t.toLowerCase()}`} detalle={`${SENTIDO[s]}${x.hora ? `, ${x.hora}` : ''}`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => { ver({ hijo: a.id }); ir('movilidad') }} />] : [] }))}</>
}
