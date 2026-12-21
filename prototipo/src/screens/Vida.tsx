import { useState } from 'react'
import { Alert, Button, Chip, Modal, Radio, RadioGroup, SearchField, toast } from '@heroui/react'
import { Bus, CircleCheck, CreditCard, Info, Leaf, Phone, Smartphone } from 'lucide-react'
import { useApp } from '../store'
import { HOY, LIBROS, MENU_SEMANA, RUTA_MOVILIDAD, type Libro } from '../data'
import { IlusLibros } from '../components/Ilustraciones'
import { Encabezado, Pantalla, SelectorHijo, TONO, Titulo, soles, Interruptor } from '../components/ui'

// ---------- Biblioteca ----------
function Portada({ libro }: { libro: Libro }) {
  const t = TONO[libro.color]
  return (
    <span className={`relative flex h-16 w-12 shrink-0 items-end overflow-hidden rounded-lg ${t.suave}`} aria-hidden="true">
      <span className={`absolute inset-y-0 left-0 w-2 ${t.solido}`} />
      <span className={`mb-2 ml-3.5 mr-1.5 h-1.5 flex-1 rounded-full ${t.solido} opacity-60`} />
    </span>
  )
}

export function Biblioteca() {
  const { prestamos, set, hijo, rol } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todos')
  const [reservas, setReservas] = useState<string[]>([])
  const [avisos, setAvisos] = useState<string[]>([])
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const categorias = ['Todos', ...new Set(LIBROS.map((l) => l.categoria))]
  const lista = LIBROS.filter((l) => (cat === 'Todos' || l.categoria === cat) && (!q || norm(`${l.titulo} ${l.autor}`).includes(norm(q))))

  return (
    <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}>
      {rol === 'apoderado' && <SelectorHijo />}
      <Titulo>{rol === 'alumno' ? 'Tus préstamos' : `Préstamos de ${hijo.nombre}`}</Titulo>
      {prestamos.length === 0 ? (
        <p className="rounded-[22px] bg-white p-4 text-sm text-muted shadow-sm">Sin libros prestados.</p>
      ) : (
        prestamos.map((p) => {
          const l = LIBROS.find((x) => x.id === p.libro)!
          return (
            <div key={p.id} className="flex items-center gap-3 rounded-[24px] bg-lav-100 p-4">
              <Portada libro={l} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{l.titulo}</p>
                <p className="text-sm text-muted">Devolver el {p.vence}</p>
                <Chip size="sm" variant="soft" color={p.dias <= 2 ? 'warning' : 'accent'} className="mt-1.5">Quedan {p.dias} días</Chip>
              </div>
              {!p.renovado ? (
                <Button size="sm" onPress={() => { set({ prestamos: prestamos.map((x) => (x.id === p.id ? { ...x, renovado: true, dias: p.dias + 7, vence: 'viernes 28 de mayo' } : x)) }); toast.success('Préstamo renovado', { description: 'Nueva fecha: viernes 28 de mayo.' }) }}>
                  Renovar
                </Button>
              ) : (
                <Chip size="sm" variant="soft" color="success">Renovado</Chip>
              )}
            </div>
          )
        })
      )}

      <Titulo>Catálogo</Titulo>
      <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar libro">
        <SearchField.Group className="h-12 bg-white">
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Título o autor" className="text-base" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Categoría">
        {categorias.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={cat === c} onClick={() => setCat(c)} className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${cat === c ? 'bg-ink text-white' : 'bg-white shadow-sm'}`}>
            {c}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {lista.length === 0 && (
          <div className="flex flex-col items-center rounded-[24px] bg-white p-6 text-center shadow-sm">
            <IlusLibros className="h-20" />
            <p className="mt-2 text-sm text-muted">No encontramos ese libro.</p>
          </div>
        )}
        {lista.map((l) => {
          const reservado = reservas.includes(l.id)
          const aviso = avisos.includes(l.id)
          return (
            <div key={l.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-sm">
              <Portada libro={l} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{l.titulo}</p>
                <p className="truncate text-sm text-muted">{l.autor}</p>
                <p className={`text-xs font-semibold ${l.disponibles ? 'text-mint-700' : 'text-coral-700'}`}>
                  {l.disponibles ? `${l.disponibles} de ${l.total} disponibles` : 'Todos prestados'}
                </p>
              </div>
              {reservado ? (
                <Chip size="sm" variant="soft" color="success">Reservado</Chip>
              ) : aviso ? (
                <Chip size="sm" variant="soft" color="accent">Te avisaremos</Chip>
              ) : l.disponibles ? (
                <Button size="sm" variant="secondary" onPress={() => { setReservas([...reservas, l.id]); toast.success('Libro reservado', { description: 'Recógelo en biblioteca hasta mañana con tu carné.' }) }}>Reservar</Button>
              ) : (
                <Button size="sm" variant="ghost" onPress={() => { setAvisos([...avisos, l.id]); toast('Te avisaremos', { description: 'Cuando se devuelva un ejemplar.' }) }}>Avisarme</Button>
              )}
            </div>
          )
        })}
      </div>
    </Pantalla>
  )
}

// ---------- Comedor y kiosko ----------
export function Comedor() {
  const { saldo, consumos, set, rol, esPrivada, hijo } = useApp()
  const [recarga, setRecarga] = useState(false)
  const [monto, setMonto] = useState(50)
  const [metodo, setMetodo] = useState('yape')
  const [limite, setLimite] = useState(true)
  const [cargando, setCargando] = useState(false)
  const hoy = MENU_SEMANA[0]

  const recargar = () => {
    setCargando(true)
    setTimeout(() => {
      set({ saldo: saldo + monto, consumos: [{ id: `k${Date.now()}`, detalle: 'Recarga desde la app', cuando: 'Hoy', monto: -monto }, ...consumos] })
      setCargando(false)
      setRecarga(false)
      toast.success(`Recargaste ${soles(monto)}`, { description: `Nuevo saldo: ${soles(saldo + monto)}` })
    }, 800)
  }

  return (
    <Pantalla encabezado={<Encabezado titulo={esPrivada ? 'Comedor y kiosko' : 'Alimentación'} />}>
      {rol === 'apoderado' && <SelectorHijo />}
      {esPrivada ? (
        <div className={`rounded-[28px] bg-lav-100 p-5 ${rol === 'apoderado' ? 'mt-4' : ''}`}>
          <p className="text-sm font-semibold text-lav-600">Saldo de {rol === 'alumno' ? 'tu carné' : hijo.nombre}</p>
          <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{soles(saldo)}</p>
          <p className="mt-1.5 text-sm text-muted">{rol === 'alumno' ? 'Paga en el kiosko y el comedor con tu carné.' : 'Alcanza para unos 4 almuerzos.'}</p>
          {rol === 'apoderado' && (
            <Button fullWidth size="lg" className="mt-4" onPress={() => setRecarga(true)}>Recargar saldo</Button>
          )}
        </div>
      ) : (
        <Alert status="accent">
          <Alert.Indicator><Info className="size-5" /></Alert.Indicator>
          <Alert.Content>
            <Alert.Title>Sin cobros</Alert.Title>
            <Alert.Description>En gestión pública solo se publica el menú y se registran las raciones servidas.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {esPrivada && rol === 'apoderado' && (
        <div className="mt-3 rounded-[22px] bg-white p-4 shadow-sm">
          <Interruptor titulo={`Límite diario de ${soles(15)}`} descripcion="Evita gastos grandes en el kiosko" isSelected={limite} onChange={setLimite} />
        </div>
      )}

      <Titulo>Menú de la semana</Titulo>
      <div className="rounded-[24px] bg-mint-100 p-4">
        <p className="text-sm font-semibold text-mint-700">Hoy · {HOY.texto.split(' ').slice(0, 1)} {hoy.dia.split(' ')[1]}</p>
        <p className="mt-1 text-xl font-extrabold leading-tight">{hoy.plato}</p>
        <p className="mt-1 text-sm text-foreground/75">{hoy.extra} · {hoy.bebida}</p>
      </div>
      <div className="mt-2 flex flex-col gap-2">
        {MENU_SEMANA.slice(1).map((m) => (
          <div key={m.dia} className="flex items-center gap-3 rounded-[20px] bg-white p-3.5 shadow-sm">
            <span className="w-14 text-sm font-bold">{m.dia}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{m.plato}</span>
              <span className="block truncate text-sm text-muted">{m.extra} · {m.bebida}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm text-muted">
        <Leaf className="size-4 text-mint-700" aria-hidden="true" /> Kiosko saludable: solo productos sin octógonos.
      </p>

      {esPrivada && (
        <>
          <Titulo>Movimientos</Titulo>
          <div className="rounded-[24px] bg-white px-4 shadow-sm">
            {consumos.map((c, i) => (
              <div key={c.id} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.detalle}</span>
                  <span className="block text-sm text-muted">{c.cuando}</span>
                </span>
                <span className={`font-bold tabular ${c.monto < 0 ? 'text-mint-700' : ''}`}>{c.monto < 0 ? `+ ${soles(-c.monto)}` : `− ${soles(c.monto)}`}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal.Backdrop isOpen={recarga} onOpenChange={setRecarga}>
        <Modal.Container placement="bottom">
          <Modal.Dialog className="rounded-t-[28px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Recargar saldo de {hijo.nombre}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Monto">
                {[20, 50, 100].map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={monto === m} onClick={() => setMonto(m)} className={`h-14 rounded-2xl text-lg font-extrabold tabular ${monto === m ? 'bg-accent text-white' : 'bg-lav-50'}`}>
                    S/ {m}
                  </button>
                ))}
              </div>
              <RadioGroup value={metodo} onChange={setMetodo} aria-label="Método" className="gap-2">
                {[
                  { v: 'yape', t: 'Yape o Plin', I: Smartphone },
                  { v: 'tarjeta', t: 'Tarjeta', I: CreditCard },
                ].map(({ v, t, I }) => (
                  <Radio key={v} value={v} className={`rounded-2xl p-3 ${metodo === v ? 'bg-lav-100' : 'bg-lav-50'}`}>
                    <Radio.Content className="w-full">
                      <I className="size-5 text-lav-600" aria-hidden="true" />
                      <span className="flex-1 font-semibold">{t}</span>
                      <Radio.Control><Radio.Indicator /></Radio.Control>
                    </Radio.Content>
                  </Radio>
                ))}
              </RadioGroup>
            </Modal.Body>
            <Modal.Footer>
              <Button fullWidth size="lg" isPending={cargando} onPress={recargar}>Recargar {soles(monto)}</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Pantalla>
  )
}

// ---------- Movilidad escolar ----------
export function Movilidad() {
  const { hijo, rol } = useApp()
  const [pos, setPos] = useState(1)
  const r = RUTA_MOVILIDAD
  const casa = r.paraderos.findIndex((p) => p.propio)
  const llego = pos >= r.paraderos.length - 1
  const subio = pos >= casa
  const minutos = Math.max(0, (casa - pos) * 8)

  return (
    <Pantalla encabezado={<Encabezado titulo="Movilidad" />}>
      {rol === 'apoderado' && <SelectorHijo />}
      <div className={`rounded-[28px] p-5 ${llego ? 'bg-mint-100' : 'bg-lav-100'} ${rol === 'apoderado' ? 'mt-4' : ''}`}>
        <div className="flex items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600">
            {llego ? <CircleCheck className="size-7 text-mint-700" aria-hidden="true" /> : <Bus className="size-7" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-semibold ${llego ? 'text-mint-700' : 'text-lav-600'}`}>{r.nombre}</p>
            <p className="mt-0.5 text-[22px] font-extrabold leading-tight">
              {llego ? `${hijo.nombre} llegó al colegio` : subio ? `${hijo.nombre} ya subió` : `Llega a tu paradero en ${minutos} min`}
            </p>
          </div>
        </div>
        <Button fullWidth variant="secondary" className="mt-4 bg-white" isDisabled={llego} onPress={() => setPos(pos + 1)}>
          Simular avance de la ruta
        </Button>
      </div>

      <Titulo>Recorrido de la mañana</Titulo>
      <ol className="rounded-[24px] bg-white p-4 shadow-sm">
        {r.paraderos.map((p, i) => {
          const pasado = i < pos
          const actual = i === pos
          return (
            <li key={p.nombre} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={`flex size-7 items-center justify-center rounded-full ${actual ? 'bg-accent text-white' : pasado ? 'bg-lav-200 text-lav-600' : 'border-2 border-lav-200 bg-white'}`}>
                  {actual ? <Bus className="size-4" aria-hidden="true" /> : pasado ? <CircleCheck className="size-4" aria-hidden="true" /> : null}
                </span>
                {i < r.paraderos.length - 1 && <span className={`w-0.5 flex-1 ${pasado ? 'bg-lav-300' : 'bg-lav-100'}`} />}
              </div>
              <div className={`flex-1 ${i < r.paraderos.length - 1 ? 'pb-5' : ''}`}>
                <p className={`font-semibold leading-tight ${p.propio ? 'text-lav-600' : ''}`}>{p.nombre}</p>
                <p className="text-sm text-muted">
                  {p.hora}
                  {p.propio && subio ? ` · ${hijo.nombre} subió (lo registró la auxiliar)` : ''}
                  {actual && !p.propio ? ' · la movilidad está aquí' : ''}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      <Titulo>Conductor</Titulo>
      <div className="flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-sm">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{r.conductor}</span>
          <span className="block text-sm text-muted">Auxiliar: {r.auxiliar} · Placa {r.placa}</span>
          <span className="block text-sm text-muted tabular">Celular {r.celular}</span>
        </span>
        <Button size="sm" variant="secondary" onPress={() => toast('Llamar', { description: `En el celular se abre la llamada al ${r.celular}.` })}>
          <Phone className="size-4" /> Llamar
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted">Recorrido simulado. En la versión real la posición llega del GPS de la movilidad.</p>
    </Pantalla>
  )
}
