// Portería y recojo: a quién se entrega cada alumno, retiros antes de hora, movilidad y quién sigue esperando.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { Bus, Check, ChevronRight, Clock3, DoorOpen, LogIn, Phone, ShieldAlert, UserRound } from 'lucide-react'
import { useApp } from '../store'
import { NuevaMovilidad, Pedidos as PedidosMovil, Recibir } from './Movilidad'
import * as P from '../dominio/recojo'
import { registrarIngreso } from '../dominio/asistencia'
import { esLectivo, fechaCorta, fechaDoc, fechaLarga, fechaMedia, mayus, miles, soloDigitos } from '../dominio/base'
import { alumnoPor, alumnosDelAnio, apoderadoPor, dondeEstudia, nombreCorto, nombreLista, seccionPor } from '../dominio/reglas'
import type { Movil } from '../dominio/tipos'
import { IlusExito } from '../components/Ilustraciones'
import { BuscarAlumno, Campo, Cara, Datos2, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
export function Recojo() {
  const { d, sede: elegida, multiSede, rol, param, hacer, yo } = useApp()
  // La portería es de una sede; secretaría y dirección pueden verlas todas
  const sede = rol === 'porteria' ? d.config.sedes[0].id : elegida
  const abiertas = d.config.sedes.filter((s) => (sede === 'todas' || s.id === sede) && P.salidaDesde(d, s.id))
  const [vista, setVista] = useState<'puerta' | 'movilidad' | 'pedidos' | 'registro'>(param === 'movilidad' ? 'movilidad' : rol === 'porteria' ? 'puerta' : 'pedidos')
  const [codigo, setCodigo] = useState('')
  const [id, setId] = useState('')
  const [error, setError] = useState('')
  const [tarde, setTarde] = useState(false)
  const quien = nombreCorto(yo)
  const e = P.enPuerta(d, sede)
  const deSede = (alumno: string) => { const a = alumnoPor(d, alumno); return !!a && (sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede) }
  const retiros = P.retirosDe(d).filter((r) => deSede(r.alumno))
  const ahora = retiros.filter((r) => r.estado === 'aprobado')
  const pend = e.l.filter((x) => !x.salio && P.salidaDesde(d, seccionPor(d, x.a.seccion)!.sede))
  const solos = pend.filter((x) => x.plan.modo === 'solo')
  const conPersona = pend.filter((x) => x.plan.modo === 'persona' && !ahora.some((r) => r.alumno === x.a.id)).sort((x, y) => P.esperasDe(d, y.a.id).length - P.esperasDe(d, x.a.id).length || nombreLista(x.a).localeCompare(nombreLista(y.a), 'es'))
  const moviles = d.moviles.filter((m) => sede === 'todas' || m.sede === sede)
  const movPed = d.pedidosMovil.filter((p) => p.estado === 'enviado' && moviles.some((m) => m.id === p.movil && !m.auxiliarDni)).map((p) => p.id)
  const porAprobar = d.retiros.filter((r) => r.estado === 'pedido' && r.fecha >= d.hoy && deSede(r.alumno))
  const restr = d.restricciones.filter((r) => r.estado === 'por validar' && deSede(r.alumno))
  const leer = (v: string) => {
    const c = soloDigitos(v, 6); setCodigo(c); setError('')
    if (c.length < 6) return
    const a = P.leerCodigo(d, c)
    if (a) { setId(a.id); setCodigo('') } else setError('Ese código no es de hoy')
  }
  const pedidos = porAprobar.length + restr.length
  return (
    <Pantalla encabezado={<Encabezado titulo={rol === 'porteria' ? 'Portería' : 'Recojo'} />}>
      {multiSede && rol !== 'porteria' && <div className="mb-3"><SelectorSede compacto /></div>}
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[...(rol === 'porteria' ? [] : [{ id: 'pedidos' as const, t: `Por resolver (${pedidos})` }]), { id: 'puerta', t: pend.length ? `Salida (${pend.length})` : 'Salida' }, { id: 'movilidad', t: 'Movilidad' }, { id: 'registro', t: 'Registro' }]} />
      {vista === 'puerta' && (
        <>
          <div className="mt-3 rounded-[28px] bg-lav-100 p-5">
            <p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p>
            {esLectivo(d.hoy) ? <><p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular">{abiertas.length ? `${miles(e.salieron)} de ${miles(e.total)}` : `${miles(e.total - e.salieron)} ${e.total - e.salieron === 1 ? 'alumno' : 'alumnos'}`}</p><p className="mt-1.5 text-sm text-muted">{abiertas.length ? `alumnos ya salieron${abiertas.length === 1 ? ` · desde las ${P.salidaDesde(d, abiertas[0].id)}` : ''}` : 'Todavía no empieza la salida'}</p></> : <p className="mt-1 text-[24px] font-extrabold">Hoy no hay clases</p>}
            {rol === 'porteria' && esLectivo(d.hoy) && !abiertas.length && <Button fullWidth size="lg" className="mt-4" onPress={() => hacer((x) => P.empezarSalida(x, sede), 'Empezó la salida')}><DoorOpen className="size-5" /> Empezar la salida</Button>}
            {rol === 'porteria' && esLectivo(d.hoy) && <><div className="mt-4 rounded-[22px] bg-white p-3.5"><Campo id="pt-c" label="Código del QR" modo="numeric" valor={codigo} onChange={leer} placeholder="6 dígitos" error={error} ayuda="En el colegio real se lee con la cámara" /></div><Button fullWidth variant="secondary" className="mt-2.5 bg-white" onPress={() => setTarde(true)}><LogIn className="size-5" /> Ingreso tarde</Button></>}
          </div>
          {rol === 'porteria' && esLectivo(d.hoy) && <div className="mt-3"><BuscarAlumno key={id} alumnos={alumnosDelAnio(d).filter((a) => deSede(a.id))} valor="" onChange={(v) => v && setId(v)} etiqueta="O busca al alumno" /></div>}
          {ahora.length > 0 && <><Titulo>Salen antes de hora</Titulo><div className="flex flex-col gap-2">{ahora.map((r) => { const a = alumnoPor(d, r.alumno)!; const q = P.personasDe(d, a).find((x) => x.dni === r.quien); return <Fila key={r.id} icono={<DoorOpen className="size-5" />} color={r.origen === 'topico' ? 'bg-coral-100 text-coral-700' : 'bg-peach-100 text-peach-700'} titulo={nombreCorto(a)} detalle={<>{r.origen === 'topico' ? 'Está en tópico' : r.hora}<span className="block">{q ? `Viene ${q.nombre}` : 'La familia aún no dice quién viene'}</span></>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setId(a.id)} /> })}</div></>}
          {conPersona.length > 0 && <><Titulo>Esperan a su familia</Titulo><div className="flex flex-col gap-2">{conPersona.slice(0, 25).map(({ a, plan }) => { const n = P.esperasDe(d, a.id).length; return <button key={a.id} type="button" onClick={() => setId(a.id)} className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm"><Cara a={a} alerta={P.restriccionesDe(d, a.id).length > 0} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{nombreCorto(a)}</span><span className="block truncate text-sm text-muted">{dondeEstudia(d, a)}</span><span className="block truncate text-sm">{P.quienTexto(d, a, plan)}</span></span>{n > 0 ? <Chip size="sm" variant="soft" color="warning">{n} {n === 1 ? 'aviso' : 'avisos'}</Chip> : <ChevronRight className="size-5 text-muted" />}</button> })}</div></>}
          {solos.length > 0 && <><Titulo>Salen sin compañía, con permiso</Titulo><div className="flex flex-col gap-2">{solos.map(({ a }) => <Fila key={a.id} icono={<UserRound className="size-5" />} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)} derecha={rol === 'porteria' ? <Button size="sm" onPress={() => hacer((x) => P.dejarSalir(x, a.id, quien), `${a.nombres} salió`, 'Su familia recibió el aviso.')}>Salió</Button> : undefined} />)}</div></>}
          {abiertas.length > 0 && !pend.length && <div className="mt-3 flex flex-col items-center rounded-[28px] bg-white px-6 py-7 text-center shadow-sm"><IlusExito className="h-24" /><p className="mt-3 font-bold">Todos salieron</p></div>}
          {esLectivo(d.hoy) && <p className="mt-3 text-xs text-muted">{abiertas.length ? 'La salida de las familias sin cuenta se simula, salvo unas pocas.' : 'Antes de la salida, un alumno solo se va con un retiro aprobado por secretaría o por aviso de tópico.'}</p>}
        </>
      )}
      {vista === 'movilidad' && <div className="mt-3 flex flex-col gap-3">{!moviles.length && <Vacio dibujo>Esta sede no tiene movilidades registradas.</Vacio>}{rol === 'secretaria' && movPed.length > 0 && <><p className="font-bold">Pedidos de las familias</p><PedidosMovil l={movPed} /></>}{moviles.map((m) => <Movilidad key={m.id} m={m} />)}{rol === 'secretaria' && <NuevaMovilidad sede={sede === 'todas' ? d.config.sedes[0].id : sede} />}<p className="text-xs text-muted">En Lima y Callao, la ATU permite consultar la placa y la credencial del conductor en su página.</p></div>}
      {vista === 'pedidos' && <Pedidos porAprobar={porAprobar} restr={restr} />}
      {vista === 'registro' && <Registro />}
      {id && <Entrega key={id} id={id} cerrar={() => setId('')} />}
      {tarde && <IngresoTarde cerrar={() => setTarde(false)} />}
    </Pantalla>
  )
}
function IngresoTarde({ cerrar }: { cerrar: () => void }) {
  const { d, yo, hacer } = useApp()
  const [al, setAl] = useState('')
  const [hora, setHora] = useState('08:20')
  return <Hoja abierta cerrar={cerrar} titulo="Ingreso tarde" detalle="Se avisa a la familia" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => registrarIngreso(x, al, hora, nombreCorto(yo)), 'Ingreso registrado', 'La familia recibió el aviso.')) cerrar() }}>Registrar ingreso</Button>}><BuscarAlumno alumnos={alumnosDelAnio(d)} valor={al} onChange={setAl} /><Campo id="ig-h" label="Hora de ingreso" tipo="time" min="08:01" max="13:30" valor={hora} onChange={setHora} /><p className="text-xs text-muted">Por ley, ningún alumno se queda afuera por llegar tarde.</p></Hoja>
}

/** Portería: compara el DNI y entrega, o detiene. */
function Entrega({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { d, yo, rol, hacer } = useApp()
  const a = alumnoPor(d, id)!
  const apo = apoderadoPor(d, a.apoderado)!
  const plan = P.planDe(d, a)
  const personas = P.personasDe(d, a)
  const restr = P.restriccionesDe(d, a.id)
  const s = d.salieron[`${d.hoy}|${a.id}`]
  const [dni, setDni] = useState('')
  const [txt, setTxt] = useState('')
  const [llama, setLlama] = useState(false)
  const quien = nombreCorto(yo)
  const r = dni.length === 8 ? P.estaRestringido(d, a.id, dni) : undefined
  const p = dni.length === 8 ? personas.find((x) => x.dni === dni) : undefined
  const esperas = P.esperasDe(d, a.id)
  const puerta = rol === 'porteria'
  const entrega = (x: string) => { if (hacer((y) => P.entregar(y, a.id, x, quien), `${a.nombres} salió`, 'Su familia recibió el aviso.')) cerrar() }
  return (
    <Hoja abierta cerrar={cerrar} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)}
      pie={s || !puerta ? undefined : plan.modo === 'solo' ? <Button fullWidth size="lg" onPress={() => { if (hacer((y) => P.dejarSalir(y, a.id, quien), `${a.nombres} salió`)) cerrar() }}>Sale sin compañía</Button> : <Button fullWidth size="lg" isDisabled={dni.length !== 8} onPress={() => entrega(dni)}>Entregar</Button>}>
      {s ? <Datos2 filas={[['Salió', s.hora], ['Con', s.quien], ['DNI', s.dni ? `••••${s.dni.slice(-4)}` : ''], ['Antes de hora', s.antes ?? ''], ['Registró', s.por]]} /> : (
        <>
          {restr.map((x) => <div key={x.id} className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700"><p className="flex items-center gap-2 font-bold"><ShieldAlert className="size-4" /> No entregar a {x.nombre}</p><p className="mt-0.5">DNI {x.dni}. {x.estado === 'vigente' ? 'Hay una orden de una autoridad.' : 'Dirección está validando el documento: consulta antes.'}</p></div>)}
          <div className="rounded-2xl bg-lav-100 p-3.5"><p className="text-sm font-semibold text-lav-600">{plan.modo === 'solo' ? 'Hoy' : plan.soloHoy ? 'Hoy recoge, solo por hoy' : 'Hoy recoge'}</p><p className="text-lg font-extrabold">{P.quienTexto(d, a, plan)}</p></div>
          {plan.modo !== 'solo' && puerta && (
            <>
              <Campo id="pt-d" label="DNI de quien vino" modo="numeric" valor={dni} onChange={(v) => setDni(soloDigitos(v, 8))} placeholder="8 dígitos" />
              {r && <div className="rounded-2xl bg-coral-600 p-3.5 text-sm text-white" style={{ background: '#b4232f' }}><b className="block">Detente. No entregues a {a.nombres}.</b>{r.nombre} tiene una restricción. Mantén la calma y llama a dirección.<Button fullWidth size="sm" variant="secondary" className="mt-2.5 bg-white" onPress={() => { if (hacer((y) => P.reportarIntento(y, r.id, quien), 'Dirección y la familia recibieron el aviso')) cerrar() }}>Avisar a dirección</Button></div>}
              {p && <p className="flex items-center gap-2 rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><Check className="size-4 shrink-0" /><span><b>{p.nombre}</b>, {p.parentesco.toLowerCase()}{p.unaVez ? ', solo por hoy' : ''}. Compara la foto de su DNI.</span></p>}
              {dni.length === 8 && !p && !r && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">No está en la lista. Llama a la familia: puede autorizarlo solo por hoy desde su celular.</p>}
            </>
          )}
          <div><p className="mb-1.5 text-sm font-bold">Personas autorizadas</p><div className="flex flex-col gap-1.5">{personas.map((x) => <div key={x.dni} className="flex items-center gap-3 rounded-2xl bg-lav-50 px-3 py-2 text-sm"><span className="min-w-0 flex-1"><b className="block">{x.nombre}</b><span className="text-muted">{x.parentesco} · DNI {x.dni}{x.unaVez ? ' · solo hoy' : ''}</span></span><a href={`tel:+51${x.celular}`} aria-label={`Llamar a ${x.nombre}`} className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-lav-600"><Phone className="size-4" /></a></div>)}</div></div>
          {esperas.length > 0 && <div className="text-sm"><p className="font-bold">Avisos</p>{esperas.map((x, i) => <p key={i} className="text-muted">{x.hora} {x.texto}</p>)}</div>}
          {puerta && (llama ? <div className="flex flex-col gap-2"><Campo id="pt-l" label="Qué respondieron" valor={txt} onChange={setTxt} placeholder={`Ej.: ${apo.nombres} llega en 15 minutos`} /><Button size="sm" onPress={() => { if (hacer((y) => P.llamarEspera(y, a.id, txt, quien), 'Llamada registrada')) { setLlama(false); setTxt('') } }}>Guardar</Button></div>
            : <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => setLlama(true)}><Phone className="size-4" /> Registrar llamada</Button>{esperas.length > 0 && <Button size="sm" variant="secondary" className="flex-1" onPress={() => { if (hacer((y) => P.escalarEspera(y, a.id, quien), 'Dirección ya lo sabe')) cerrar() }}>Avisar a dirección</Button>}</div>)}
          {puerta && <p className="text-xs text-muted">Llama a los {P.ESPERA.llamar} minutos y avisa a dirección a los {P.ESPERA.direccion}. El alumno nunca se queda solo.</p>}
        </>
      )}
    </Hoja>
  )
}

function Movilidad({ m }: { m: Movil }) {
  const { d, rol, yo, hacer } = useApp()
  const l = P.alumnosMovil(d, m)
  const dentro = l.filter((a) => P.estaDentro(d, a))
  const [abre, setAbre] = useState(false)
  const [suben, setSuben] = useState(dentro.map((a) => a.id))
  const [dni, setDni] = useState('')
  const docs = P.docsMovil(d, m)
  const mal = docs.find((x) => x.mal)
  return (
    <div className={caja}>
      <div className="flex items-start gap-3"><span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${mal ? 'bg-coral-100 text-coral-700' : 'bg-lav-100 text-lav-600'}`}><Bus className="size-5" /></span><div className="min-w-0 flex-1"><p className="font-bold">{m.placa}</p><p className="text-sm text-muted">{m.conductor} y {m.auxiliar} · {l.length} alumnos</p></div>{mal && <Chip size="sm" variant="soft" color="danger">No puede salir</Chip>}</div>
      <div className="mt-3 flex flex-wrap gap-1.5">{docs.map((x) => <Chip key={x.id} size="sm" variant="soft" color={x.mal ? 'danger' : x.pronto ? 'warning' : 'success'}>{x.t.replace('Autorización del vehículo', 'Autorización').replace('Credencial del conductor', 'Credencial')}: {x.mal ? 'venció' : 'hasta'} {fechaCorta(x.vence)}</Chip>)}</div>
      {rol === 'porteria' && <Recibir m={m} />}
      {esLectivo(d.hoy) && rol === 'porteria' && !P.salidaDesde(d, m.sede) && !mal && <p className="mt-3 text-sm text-muted">La vuelta se registra cuando empiece la salida.</p>}
      {esLectivo(d.hoy) && rol === 'porteria' && (mal || P.salidaDesde(d, m.sede)) && (mal ? dentro.length > 0 && <Button fullWidth variant="secondary" className="mt-3" onPress={() => hacer((x) => P.avisarMovil(x, m.id), 'Familias avisadas', (n) => `${n} eligen quién recoge hoy.`)}>Avisar a las familias</Button> : dentro.length > 0 ? <Button fullWidth className="mt-3" onPress={() => { setSuben(dentro.map((a) => a.id)); setAbre(true) }}>Registrar salida</Button> : <p className="mt-3 text-sm font-semibold text-mint-700">Ya salió</p>)}
      {rol === 'secretaria' && docs.filter((x) => x.mal || x.pronto).map((x) => <div key={x.id} className="mt-3"><Campo id={`mv-${m.id}-${x.id}`} label={`Nuevo vencimiento de ${x.t}`} tipo="date" min={d.hoy} valor="" onChange={(v) => v.length === 10 && v > d.hoy && hacer((y) => P.renovarMovil(y, m.id, x.id, v), 'Documento actualizado', `${m.placa} · ${x.t}`)} /></div>)}
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo={`Movilidad ${m.placa}`} detalle={`Suben ${suben.length} de ${dentro.length}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.subirMovil(x, m.id, suben, dni, nombreCorto(yo)), (n) => `Salieron ${n} alumnos`, 'Sus familias recibieron el aviso.')) setAbre(false) }}>Registrar salida</Button>}>
        <Campo id="mv-d" label="DNI del conductor" modo="numeric" valor={dni} onChange={(v) => setDni(soloDigitos(v, 8))} ayuda={`Debe ser ${m.conductor}. En la prueba: ${m.dni}`} />
        <div>{dentro.map((a) => { const si = suben.includes(a.id); return <button key={a.id} type="button" role="checkbox" aria-checked={si} onClick={() => setSuben(si ? suben.filter((x) => x !== a.id) : [...suben, a.id])} className="flex w-full items-center gap-3 border-b border-separator py-2.5 text-left text-sm"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${si ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{si && <Check className="size-3.5" />}</span>{nombreLista(a)}<span className="ml-auto text-muted">{seccionPor(d, a.seccion)?.nombre}</span></button> })}</div>
      </Hoja>
    </div>
  )
}

// ---------- Secretaría y dirección ----------
function Pedidos({ porAprobar, restr }: { porAprobar: ReturnType<typeof P.retirosDe>; restr: ReturnType<typeof P.restriccionesDe> }) {
  const { d, rol, yo, hacer } = useApp()
  const [no, setNo] = useState('')
  const [txt, setTxt] = useState('')
  const validar = Object.entries(d.autorizados).flatMap(([dni, l]) => l.filter((x) => x.estado === 'por validar').map((x) => ({ dni, x })))
  return (
    <div className="mt-3">
      {!porAprobar.length && !restr.length && !validar.length && <Vacio dibujo>No hay nada por resolver.</Vacio>}
      {porAprobar.length > 0 && <><Titulo>Retiros antes de hora</Titulo><div className="flex flex-col gap-2">{porAprobar.map((r) => { const a = alumnoPor(d, r.alumno)!; const q = P.personasDe(d, a, r.fecha).find((x) => x.dni === r.quien); return <div key={r.id} className={caja}><p className="font-semibold">{nombreCorto(a)}</p><p className="text-sm text-muted">{dondeEstudia(d, a)}</p><p className="mt-2 text-sm"><Clock3 className="mr-1 inline size-4 text-lav-600" />{r.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(r.fecha))}, {r.hora} {r.motivo}</p><p className="text-sm">Recoge {q?.nombre ?? 'una persona por validar'}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setTxt(''); setNo(r.id) }}>No se puede</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => P.resolverRetiro(x, r.id, true), 'Retiro aprobado', 'Portería y tutoría ya lo saben.')}>Aprobar</Button></div></div> })}</div></>}
      {validar.length > 0 && rol === 'secretaria' && <><Titulo>Personas por validar</Titulo><p className="-mt-1.5 mb-2.5 text-sm text-muted">Compara su DNI antes del primer recojo.</p><div className="flex flex-col gap-2">{validar.map(({ dni, x }) => <Fila key={x.id} titulo={x.nombre} detalle={`${x.parentesco} · DNI ${x.dni}`} derecha={<Button size="sm" onPress={() => hacer((y) => ({ ...y, autorizados: { ...y.autorizados, [dni]: y.autorizados[dni].map((z) => (z.id === x.id ? { ...z, estado: 'validado' as const } : z)) } }), 'Persona validada', 'Ya puede recoger al alumno.')}>Validar</Button>} />)}</div></>}
      {restr.length > 0 && <><Titulo>Restricciones por validar</Titulo><div className="flex flex-col gap-2">{restr.map((r) => { const a = alumnoPor(d, r.alumno)!; return <div key={r.id} className={caja}><p className="font-semibold">{nombreCorto(a)}</p><p className="mt-1 text-sm">La familia pide que no se entregue a <b>{r.nombre}</b>, DNI {r.dni}.</p><p className="mt-1 text-sm font-semibold text-lav-600">{r.documento}</p>{rol === 'direccion' ? <><p className="mt-2 text-sm text-muted">Lee la orden: debe ser de un juez o una medida de protección vigente. Sin ella, la madre y el padre pueden recoger a su hijo.</p><div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => P.validarRestriccion(x, r.id, false, nombreCorto(yo)), 'Sin efecto', 'La familia recibió el aviso.')}>No procede</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => P.validarRestriccion(x, r.id, true, nombreCorto(yo)), 'Restricción vigente', 'Portería ya lo ve.')}>Validar</Button></div></> : <p className="mt-2 text-sm text-muted">La revisa dirección.</p>}</div> })}</div></>}
      <Hoja abierta={!!no} cerrar={() => setNo('')} titulo="No se puede" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.resolverRetiro(x, no, false, txt), 'Se avisó a la familia')) setNo('') }}>Enviar</Button>}><Campo id="rt-n" label="Motivo" area valor={txt} onChange={setTxt} placeholder="Ej.: tiene un examen a esa hora, ¿puede ser a las 12?" /></Hoja>
    </div>
  )
}
function Registro() {
  const { d, sede } = useApp()
  const l = Object.entries(d.salieron).filter(([k]) => k.startsWith(d.hoy)).map(([k, s]) => ({ a: alumnoPor(d, k.split('|')[1])!, s })).filter((x) => x.a && (sede === 'todas' || seccionPor(d, x.a.seccion)!.sede === sede))
  const vig = d.restricciones.filter((r) => r.estado === 'vigente' && alumnoPor(d, r.alumno))
  return (
    <div className="mt-3">
      <div className="flex flex-col gap-2">{!l.length && <Vacio>Todavía no se registran salidas hoy.</Vacio>}{l.map(({ a, s }) => <Fila key={a.id} titulo={nombreCorto(a)} detalle={`${s.hora} · ${s.quien}${s.antes ? ` · antes de hora: ${s.antes.toLowerCase()}` : ''}`} derecha={<span className="text-xs text-muted">{s.por.split(' ')[0]}</span>} />)}</div>
      {vig.length > 0 && <><Titulo>Restricciones vigentes</Titulo><div className="flex flex-col gap-2">{vig.map((r) => <Fila key={r.id} icono={<ShieldAlert className="size-5" />} color="bg-coral-100 text-coral-700" titulo={nombreCorto(alumnoPor(d, r.alumno)!)} detalle={<>No entregar a {r.nombre}<span className="block">Desde el {fechaDoc(r.validada?.fecha ?? r.fecha)}{r.intentos.length ? ` · ${r.intentos.length} ${r.intentos.length === 1 ? 'intento' : 'intentos'}` : ''}</span></>} />)}</div></>}
    </div>
  )
}
/** Lo de recojo que espera a secretaría y dirección. */
export function AvisoRecojo() {
  const { d, rol, ir } = useApp()
  const r = d.retiros.filter((x) => x.estado === 'pedido' && x.fecha >= d.hoy).length
  const q = d.restricciones.filter((x) => x.estado === 'por validar').length
  const ayuda = d.restricciones.filter((x) => x.intentos.some((i) => i.startsWith(fechaMedia(d.hoy))))
  const esperan = Object.entries(d.esperas).filter(([k, l]) => k.startsWith(d.hoy) && !d.salieron[k] && l.some((x) => x.texto === 'Se avisó a dirección')).length
  const mov = d.pedidosMovil.filter((x) => x.estado === 'enviado' && !d.moviles.find((m) => m.id === x.movil)?.auxiliarDni).length
  return <>{rol === 'secretaria' && mov > 0 && <Fila icono={mov} color="bg-sky-100 text-sky-700" titulo="Pedidos de movilidad" detalle="Una familia espera respuesta" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo', 'movilidad')} />}{rol === 'direccion' && ayuda.map((x) => <Fila key={x.id} icono={<ShieldAlert className="size-5" />} color="bg-coral-100 text-coral-700" titulo="Portería necesita ayuda" detalle={`${x.nombre} quiso recoger a ${nombreCorto(alumnoPor(d, x.alumno)!)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo')} />)}{rol === 'direccion' && esperan > 0 && <Fila icono={esperan} color="bg-coral-100 text-coral-700" titulo="Alumnos sin recoger" detalle="Portería ya llamó a sus familias" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo')} />}{rol === 'secretaria' && r > 0 && <Fila icono={r} color="bg-peach-100 text-peach-700" titulo="Retiros antes de hora por aprobar" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo')} />}{rol === 'direccion' && q > 0 && <Fila icono={q} color="bg-peach-100 text-peach-700" titulo="Restricciones de recojo por validar" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo')} />}</>
}
