import { useState } from 'react'
import { Alert, Button, Chip } from '@heroui/react'
import { Bus, CircleCheck, Info, Leaf, Phone } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { diaSemana, fechaCorta, mayus, relativa, semilla, soles } from '../dominio/base'
import { KIOSKO, MENU, RUTA } from '../dominio/servicios'
import { docsMovil } from '../dominio/recojo'
import { alumnoPor, alumnosDelAnio, dondeEstudia, nombreCorto } from '../dominio/reglas'
import { HojaPago } from '../components/Pago'
import { Botonera, BuscarAlumno, Encabezado, Fila, Hoja, Interruptor, Pantalla, SelectorHijo, Titulo, Vacio } from '../components/ui'

// ---------- Comedor y kiosko ----------
export function Comedor() {
  const { d, rol, alumno, esPrivada, hacer } = useApp()
  const [monto, setMonto] = useState('50')
  const [recarga, setRecarga] = useState(false)
  const [pagar, setPagar] = useState(false)
  const [quien, setQuien] = useState('')
  const oficina = rol === 'secretaria'
  const a = oficina ? alumnoPor(d, quien) : alumno
  const dia = Math.min(5, Math.max(1, diaSemana(d.hoy))) - 1
  const saldo = a ? (d.saldos[a.id] ?? 0) : 0
  const movs = a ? d.movimientos.filter((m) => m.alumno === a.id) : []
  if (oficina && !esPrivada) return <Pantalla encabezado={<Encabezado titulo="Alimentación" />}><Vacio>En gestión pública no hay cobros de kiosko.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo={oficina ? 'Kiosko' : esPrivada ? 'Comedor y kiosko' : 'Alimentación'} />}>
      <SelectorHijo />
      {oficina && <BuscarAlumno alumnos={alumnosDelAnio(d)} valor={quien} onChange={setQuien} etiqueta="Alumno (carné)" />}
      {esPrivada && a ? (
        <div className="mt-3 rounded-[28px] bg-lav-100 p-5">
          <p className="text-sm font-semibold text-lav-600">Saldo de {a.nombres}</p><p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{soles(saldo)}</p>
          <p className="mt-1.5 text-sm text-muted">{saldo >= 9 ? `Alcanza para ${Math.floor(saldo / 9)} ${Math.floor(saldo / 9) === 1 ? 'almuerzo' : 'almuerzos'}` : 'No alcanza para un almuerzo'}{d.limites[a.id] ? ' · límite diario S/ 15.00' : ''}</p>
          {rol === 'apoderado' && <Button fullWidth size="lg" className="mt-4" onPress={() => setRecarga(true)}>Recargar saldo</Button>}
        </div>
      ) : !esPrivada && <Alert status="accent" className="mt-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>En gestión pública no hay cobros: solo se publica el menú.</Alert.Description></Alert.Content></Alert>}
      {oficina && a && <><Titulo>Registrar consumo</Titulo><div className="flex flex-col gap-2">{KIOSKO.map((k) => <Fila key={k.t} titulo={k.t} detalle={soles(k.m)} derecha={<Button size="sm" onPress={() => hacer((x) => A.consumir(x, a.id, k.t, k.m), 'Consumo registrado', `Saldo: ${soles(saldo - k.m)}`)}>Cobrar</Button>} />)}</div></>}
      {esPrivada && rol === 'apoderado' && a && <div className="mt-3 rounded-[22px] bg-white p-4 shadow-sm"><Interruptor titulo="Límite diario de S/ 15.00" descripcion="El kiosko no podrá cobrar más de eso por día" isSelected={!!d.limites[a.id]} onChange={(v) => hacer((x) => ({ ...x, limites: { ...x.limites, [a.id]: v } }))} /></div>}
      {!oficina && (
        <>
          <Titulo>Menú de la semana</Titulo>
          <div className="flex flex-col gap-2">{MENU.map((m, i) => <div key={m.plato} className={`rounded-[20px] p-3.5 ${i === dia ? 'bg-mint-100' : 'bg-white shadow-sm'}`}><p className={`text-sm font-semibold ${i === dia ? 'text-mint-700' : 'text-muted'}`}>{['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'][i]}{i === dia ? ' · hoy' : ''}</p><p className="font-bold">{m.plato}</p><p className="text-sm text-muted">{m.extra} · {m.bebida}</p></div>)}</div>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Leaf className="size-4 text-mint-700" aria-hidden="true" /> Kiosko saludable: sin productos con octógonos.</p>
        </>
      )}
      {esPrivada && a && <><Titulo>Movimientos</Titulo>{movs.length ? <div className="rounded-[24px] bg-white px-4 shadow-sm">{movs.map((m, i) => <div key={m.id} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.detalle}</span><span className="block text-sm text-muted">{mayus(relativa(m.fecha, d.hoy))}, {m.hora}</span></span><span className={`font-bold tabular ${m.monto > 0 ? 'text-mint-700' : ''}`}>{m.monto > 0 ? '+' : '−'} {soles(Math.abs(m.monto))}</span></div>)}</div> : <Vacio>Sin movimientos.</Vacio>}</>}
      {a && (
        <>
          <Hoja abierta={recarga} cerrar={() => setRecarga(false)} titulo={`Recargar saldo de ${a.nombres}`} pie={<Button fullWidth size="lg" onPress={() => { setRecarga(false); setPagar(true) }}>Continuar</Button>}><Botonera etiqueta="Monto" valor={monto} onChange={setMonto} opciones={['20', '50', '100'].map((m) => ({ id: m, t: `S/ ${m}` }))} /></Hoja>
          <HojaPago abierta={pagar} cerrar={() => setPagar(false)} titulo="Recarga del kiosko" detalle={nombreCorto(a)} total={Number(monto)} codigo={String(semilla(`k${a.id}`) % 99999999)} pagar={(m) => { hacer((x) => A.recargar(x, a.id, Number(monto), m), `Recargaste ${soles(Number(monto))}`); setPagar(false) }} />
        </>
      )}
    </Pantalla>
  )
}

// ---------- Movilidad ----------
export function Movilidad() {
  const { d, alumno } = useApp()
  const [pos, setPos] = useState(1)
  const a = alumno!
  const movil = d.moviles.find((m) => m.placa === RUTA.placa)
  const casa = RUTA.paraderos.findIndex((p) => 'propio' in p)
  const llego = pos >= RUTA.paraderos.length - 1
  return (
    <Pantalla encabezado={<Encabezado titulo="Movilidad" />}>
      <SelectorHijo />
      <div className={`mt-3 rounded-[28px] p-5 ${llego ? 'bg-mint-100' : 'bg-lav-100'}`}>
        <div className="flex items-center gap-3"><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600">{llego ? <CircleCheck className="size-7 text-mint-700" /> : <Bus className="size-7" />}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-lav-600">{RUTA.nombre}</p><p className="mt-0.5 text-[22px] font-extrabold leading-tight">{llego ? `${a.nombres} llegó al colegio` : pos >= casa ? `${a.nombres} ya subió` : `Llega en ${(casa - pos) * 8} min`}</p></div></div>
        <Button fullWidth variant="secondary" className="mt-4 bg-white" onPress={() => setPos(llego ? 0 : pos + 1)}>{llego ? 'Empezar de nuevo' : 'Simular avance de la ruta'}</Button>
      </div>
      <Titulo>Recorrido de la mañana</Titulo>
      <ol className="rounded-[24px] bg-white p-4 shadow-sm">
        {RUTA.paraderos.map((p, i) => <li key={p.nombre} className="flex gap-3"><div className="flex flex-col items-center"><span className={`flex size-7 items-center justify-center rounded-full ${i === pos ? 'bg-accent text-white' : i < pos ? 'bg-lav-200 text-lav-600' : 'border-2 border-lav-200 bg-white'}`}>{i === pos ? <Bus className="size-4" /> : i < pos ? <CircleCheck className="size-4" /> : null}</span>{i < RUTA.paraderos.length - 1 && <span className={`w-0.5 flex-1 ${i < pos ? 'bg-lav-300' : 'bg-lav-100'}`} />}</div><div className={`flex-1 ${i < RUTA.paraderos.length - 1 ? 'pb-5' : ''}`}><p className={`font-semibold leading-tight ${'propio' in p ? 'text-lav-600' : ''}`}>{p.nombre}</p><p className="text-sm text-muted">{p.hora}</p></div></li>)}
      </ol>
      <Titulo>Conductor</Titulo>
      <Fila titulo={RUTA.conductor} detalle={<>Auxiliar: {RUTA.auxiliar} · Placa {RUTA.placa}<span className="block tabular">Celular {RUTA.celular}</span></>} derecha={<a href={`tel:+51${RUTA.celular}`} aria-label="Llamar al conductor" className="flex size-11 items-center justify-center rounded-2xl bg-lav-100 text-lav-600"><Phone className="size-5" /></a>} />
      {movil && <div className="mt-2 flex flex-wrap gap-1.5">{docsMovil(d, movil).map((x) => <Chip key={x.id} size="sm" variant="soft" color={x.mal ? 'danger' : 'success'}>{x.t}: {x.mal ? 'venció' : 'vigente hasta'} {fechaCorta(x.vence)}</Chip>)}</div>}
      <p className="mt-3 text-xs text-muted">Recorrido simulado para {dondeEstudia(d, a)}. En la versión real la posición llega del GPS del vehículo.</p>
    </Pantalla>
  )
}
