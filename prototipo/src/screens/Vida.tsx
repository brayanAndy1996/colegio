import { useState } from 'react'
import { Alert, Button, Chip, SearchField } from '@heroui/react'
import { Bus, CircleCheck, Info, Leaf, Phone } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { diaSemana, diasEntre, fechaCorta, fechaMedia, mayus, relativa, semilla, sinTildes, soles, sumarDias } from '../dominio/base'
import { DIAS_PRESTAMO, KIOSKO, LIBROS, MENU, RUTA, type Libro } from '../dominio/servicios'
import { docsMovil } from '../dominio/recojo'
import { alumnoPor, alumnosDelAnio, dondeEstudia, nombreCorto } from '../dominio/reglas'
import { HojaPago } from '../components/Pago'
import { Botonera, BuscarAlumno, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, TONO, Titulo, Vacio } from '../components/ui'

// ---------- Biblioteca ----------
const Portada = ({ libro }: { libro: Libro }) => { const t = TONO[libro.color]; return <span className={`relative flex h-16 w-12 shrink-0 items-end overflow-hidden rounded-lg ${t.suave}`} aria-hidden="true"><span className={`absolute inset-y-0 left-0 w-2 ${t.solido}`} /><span className={`mb-2 ml-3.5 mr-1.5 h-1.5 flex-1 rounded-full ${t.solido} opacity-60`} /></span> }

export function Biblioteca() {
  const { d, rol, alumno, hacer } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todos')
  const oficina = rol === 'secretaria'
  const libres = (l: Libro) => l.total - l.prestados - d.prestamos.filter((p) => p.libro === l.id).length + (l.id === 'l1' ? 1 : 0)
  const libro = (id: string) => LIBROS.find((l) => l.id === id)!
  const mios = oficina ? d.prestamos : d.prestamos.filter((p) => p.alumno === alumno!.id)
  const ver = LIBROS.filter((l) => (cat === 'Todos' || l.categoria === cat) && sinTildes(`${l.titulo} ${l.autor}`).includes(sinTildes(q)))
  const cambiar = (id: string, x: object, ok: string, det?: string) => hacer((y) => ({ ...y, prestamos: y.prestamos.map((p) => (p.id === id ? { ...p, ...x } : p)) }), ok, det)
  return (
    <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}>
      <SelectorHijo />
      <Titulo>{oficina ? 'Préstamos y reservas' : 'Préstamos'}</Titulo>
      <div className="flex flex-col gap-2">
        {!mios.length && <Vacio>Sin libros prestados ni reservados.</Vacio>}
        {mios.map((p) => {
          const l = libro(p.libro)
          const dias = diasEntre(d.hoy, p.vence)
          const a = alumnoPor(d, p.alumno)
          return (
            <div key={p.id} className="flex items-center gap-3 rounded-[24px] bg-lav-100 p-4"><Portada libro={l} />
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{l.titulo}</p><p className="text-sm text-muted">{oficina && a ? `${nombreCorto(a)} · ` : ''}{p.estado === 'reservado' ? `recoger hasta ${relativa(p.vence, d.hoy)}` : `devolver ${relativa(p.vence, d.hoy)}`}</p>{p.estado === 'prestado' && <Chip size="sm" variant="soft" className="mt-1.5" color={dias < 0 ? 'danger' : dias <= 2 ? 'warning' : 'accent'}>{dias < 0 ? `${-dias} días de retraso` : `Quedan ${dias} días`}</Chip>}</div>
              {oficina ? (p.estado === 'reservado' ? <Button size="sm" onPress={() => cambiar(p.id, { estado: 'prestado', vence: sumarDias(d.hoy, DIAS_PRESTAMO) }, 'Libro entregado')}>Entregar</Button> : <Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((y) => ({ ...y, prestamos: y.prestamos.filter((z) => z.id !== p.id) }), 'Libro devuelto')}>Devolvió</Button>)
                : p.estado === 'reservado' ? <Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((y) => ({ ...y, prestamos: y.prestamos.filter((z) => z.id !== p.id) }), 'Reserva cancelada')}>Cancelar</Button> : !p.renovado && dias >= 0 && <Button size="sm" onPress={() => cambiar(p.id, { renovado: true, vence: sumarDias(p.vence, DIAS_PRESTAMO) }, 'Préstamo renovado', `Hasta el ${fechaMedia(sumarDias(p.vence, DIAS_PRESTAMO))}`)}>Renovar</Button>}
            </div>
          )
        })}
      </div>
      <Titulo>Catálogo</Titulo>
      <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar libro"><SearchField.Group className="h-12 bg-white"><SearchField.SearchIcon /><SearchField.Input placeholder="Título o autor" className="text-base" /><SearchField.ClearButton /></SearchField.Group></SearchField>
      <div className="mt-3"><Pastillas etiqueta="Categoría" valor={cat} onChange={setCat} opciones={['Todos', ...new Set(LIBROS.map((l) => l.categoria))].map((c) => ({ id: c, t: c }))} /></div>
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio>No encontramos ese libro.</Vacio>}
        {ver.map((l) => (
          <div key={l.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-sm"><Portada libro={l} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{l.titulo}</p><p className="truncate text-sm text-muted">{l.autor}</p><p className={`text-xs font-semibold ${libres(l) > 0 ? 'text-mint-700' : 'text-coral-700'}`}>{libres(l) > 0 ? `${libres(l)} de ${l.total} disponibles` : 'Todos prestados'}</p></div>
            {!oficina && (mios.some((p) => p.libro === l.id) ? <Chip size="sm" variant="soft" color="success">Lo tienes</Chip> : libres(l) > 0 && <Button size="sm" variant="secondary" isDisabled={mios.length >= 3} onPress={() => hacer((y) => ({ ...y, prestamos: [...y.prestamos, { id: A.nuevoId('pr'), libro: l.id, alumno: alumno!.id, vence: sumarDias(d.hoy, 2), estado: 'reservado' }] }), 'Libro reservado', 'Recógelo en biblioteca con el carné.')}>Reservar</Button>)}
          </div>
        ))}
      </div>
      {!oficina && <p className="mt-3 text-xs text-muted">Hasta 3 libros por alumno, 7 días cada uno y una renovación.</p>}
    </Pantalla>
  )
}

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
