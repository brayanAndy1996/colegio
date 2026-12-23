import { useState } from 'react'
import { Button, Chip, Label, ProgressBar, Tabs } from '@heroui/react'
import { Wrench } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { fechaMedia, mayus, partes, sumarHabiles } from '../dominio/base'
import { nombreCorto, seccionPor, seccionesDocente } from '../dominio/reglas'
import { AMBIENTES, BLOQUES_DIA, INVENTARIO } from '../dominio/servicios'
import { IlusSede } from '../components/Ilustraciones'
import { Elegir, Encabezado, Hoja, Pantalla, Titulo } from '../components/ui'

// ---------- Ambientes e inventario ----------
export function Ambientes() {
  const { d, rol, dni, yo, hacer } = useApp()
  const dir = rol === 'direccion'
  const [vista, setVista] = useState<'reservas' | 'inventario'>('reservas')
  const [amb, setAmb] = useState<string>('lab')
  const dias = [0, 1, 2, 3, 4].map((n) => (n ? sumarHabiles(d.hoy, n) : d.hoy))
  const [dia, setDia] = useState(dias[1])
  const [pide, setPide] = useState('')
  const [sec, setSec] = useState(seccionesDocente(d, dni)[0]?.id ?? '')
  const a = AMBIENTES.find((x) => x.id === amb)!
  const actual = dias.includes(dia) ? dia : dias[1]
  return (
    <Pantalla encabezado={<Encabezado titulo={dir ? 'Ambientes' : 'Reservar ambientes'} />}>
      {dir && <Tabs selectedKey={vista} onSelectionChange={(k) => setVista(k as typeof vista)} className="mb-4"><Tabs.ListContainer><Tabs.List aria-label="Vista" className="w-full"><Tabs.Tab id="reservas" className="flex-1">Reservas<Tabs.Indicator /></Tabs.Tab><Tabs.Tab id="inventario" className="flex-1">Inventario<Tabs.Indicator /></Tabs.Tab></Tabs.List></Tabs.ListContainer></Tabs>}
      {vista === 'inventario' && dir ? (
        <div className="flex flex-col gap-2">{INVENTARIO.map((b) => { const n = b.total - b.operativos; return <div key={b.bien} className="rounded-[22px] bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{b.bien}</p><p className="text-sm text-muted">{b.ubicacion}</p></div><Chip size="sm" variant="soft" color={n ? 'warning' : 'success'}>{n ? <><Wrench className="size-3.5" /> {n} en reparación</> : 'Todo operativo'}</Chip></div><ProgressBar aria-label={`${b.bien} operativos`} value={b.operativos} maxValue={b.total} size="sm" className="mt-3" color={n ? 'warning' : 'success'}><Label className="text-sm text-muted">{b.operativos} de {b.total} operativos</Label><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar></div> })}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 p-0.5" role="radiogroup" aria-label="Ambiente">{AMBIENTES.map((x) => <button key={x.id} type="button" role="radio" aria-checked={amb === x.id} onClick={() => setAmb(x.id)} className={`flex items-center gap-2 rounded-[20px] bg-white p-2.5 text-left shadow-sm outline-2 ${amb === x.id ? 'outline outline-accent' : 'outline-transparent'}`}><IlusSede color={x.color} className="h-9 w-10 shrink-0" /><span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{x.nombre}</span><span className="block text-xs text-muted">{x.capacidad} personas</span></span></button>)}</div>
          <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Día">{dias.map((x) => <button key={x} type="button" role="radio" aria-checked={actual === x} onClick={() => setDia(x)} className={`flex flex-col items-center rounded-[18px] py-2.5 ${actual === x ? 'bg-accent text-white' : 'bg-white shadow-sm'}`}><span className={`text-xs font-semibold ${actual === x ? 'text-white/80' : 'text-muted'}`}>{mayus(fechaMedia(x).slice(0, 3))}</span><span className="text-lg font-extrabold tabular">{partes(x).d}</span></button>)}</div>
          <Titulo>{a.nombre}</Titulo>
          <div className="flex flex-col gap-2">{BLOQUES_DIA.map((b) => { const r = d.reservas.find((x) => x.ambiente === amb && x.fecha === actual && x.bloque === b); return <div key={b} className={`flex items-center gap-3 rounded-[20px] p-3.5 ${r ? 'bg-lav-100' : 'bg-white shadow-sm'}`}><span className="w-12 text-sm font-bold tabular">{b}</span><span className="min-w-0 flex-1 text-sm">{r ? <b>{r.quien}</b> : <span className="text-muted">Libre</span>}</span>{!r && !dir && <Button size="sm" onPress={() => setPide(b)}>Reservar</Button>}{r && (dir || r.dni === dni) && <Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((x) => ({ ...x, reservas: x.reservas.filter((y) => y.id !== r.id) }), 'Reserva cancelada')}>Cancelar</Button>}</div> })}</div>
        </>
      )}
      <Hoja abierta={!!pide} cerrar={() => setPide('')} titulo={`Reservar ${a.nombre.toLowerCase()}`} detalle={`${mayus(fechaMedia(actual))}, ${pide}`} pie={<Button fullWidth size="lg" onPress={() => { hacer((x) => ({ ...x, reservas: [...x.reservas, { id: A.nuevoId('rv'), ambiente: amb, fecha: actual, bloque: pide, dni, quien: `${nombreCorto(yo)} · ${seccionPor(x, sec)?.nombre ?? ''}` }] }), 'Ambiente reservado', `${a.nombre} · ${fechaMedia(actual)}, ${pide}`); setPide('') }}>Reservar</Button>}>
        <Elegir label="Para la sección" valor={sec} onChange={setSec} opciones={seccionesDocente(d, dni).map((s) => ({ id: s.id, t: s.nombre }))} />
      </Hoja>
    </Pantalla>
  )
}
