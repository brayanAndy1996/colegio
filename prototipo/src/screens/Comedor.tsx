// Comedor y kiosko (privado) y raciones del Programa de Alimentación Escolar (público).
import { useState } from 'react'
import { Button, Checkbox, Chip } from '@heroui/react'
import { ChevronRight, ClipboardCheck, FileText, MessageSquareWarning, PackagePlus, Plus, Soup, TriangleAlert, Trash2, UtensilsCrossed } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import * as C from '../dominio/comedor'
import { diaSemana, fechaCorta, fechaMedia, hora12, mayus, miles, relativa, semilla, soles, soloDigitos, sumarDias, sumarHabiles } from '../dominio/base'
import { CUENTAS_DOCENTE, GRADO, NIVEL_NOMBRE, PERSONAL } from '../dominio/catalogo'
import { asistenciaPendiente, alumnoPor, alumnosDelAnio, dondeEstudia, gradoDe, lista, nombreCorto, nombreLista, todasSecciones } from '../dominio/reglas'
import type { Alergeno, Alumno, MenuDia, Nivel, Producto, Supervision } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, BuscarAlumno, Campo, Cara, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const flecha = <ChevronRight className="size-4 shrink-0 text-muted" />
const Marca = ({ si, onChange, children }: { si: boolean; onChange: (v: boolean) => void; children: string }) => <Checkbox isSelected={si} onChange={onChange}><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control><span className="text-sm">{children}</span></Checkbox.Content></Checkbox>
const Lleva = ({ l, mal = [] }: { l: Alergeno[]; mal?: Alergeno[] }) => l.length ? <span className="mt-1.5 flex flex-wrap gap-1">{l.map((x) => <Chip key={x} size="sm" variant="soft" color={mal.includes(x) ? 'danger' : 'default'} className={mal.includes(x) ? '' : 'bg-white'}>{mal.includes(x) ? 'Le da alergia: ' : 'Lleva '}{C.nombreAlergeno(x)}</Chip>)}</span> : null
const Lista = ({ children }: { children: React.ReactNode }) => <div className="rounded-[24px] bg-white px-4 shadow-sm [&>*+*]:border-t [&>*+*]:border-separator">{children}</div>

export function Comedor() {
  const { rol, esPrivada, alumno } = useApp()
  if (rol === 'comedor') return esPrivada ? <Mostrador /> : <Raciones />
  if (rol === 'direccion') return esPrivada ? <Direccion /> : <Raciones />
  if (rol === 'secretaria') return <Caja />
  return esPrivada ? <Familia key={alumno?.id} a={alumno!} /> : <FamiliaPae a={alumno!} />
}

// ---------- Familia y alumno, en el colegio privado ----------
function Familia({ a }: { a: Alumno }) {
  const { d, dni, rol, hacer } = useApp()
  const [ver, setVer] = useState<'menu' | 'kiosko' | 'movimientos'>('menu')
  const [sig, setSig] = useState(diaSemana(d.hoy) === 0 || diaSemana(d.hoy) > 5 || C.semana(d.hoy).at(-1)! <= d.hoy)
  const [dia, setDia] = useState('')
  const [recarga, setRecarga] = useState(false)
  const mia = rol === 'apoderado'
  const al = C.alergiasDe(d, a)
  const saldo = d.saldos[a.id] ?? 0
  const com = C.comprometido(d, a.id)
  const dias = C.semana(sig ? sumarDias(d.hoy, 7) : d.hoy)
  const faltan = dias.filter((f) => f > d.hoy && !C.almuerzoDe(d, a.id, f))
  const movs = d.movimientos.filter((m) => m.alumno === a.id)
  const x = dia ? C.menuDe(d, dia) : null
  return (
    <Pantalla encabezado={<Encabezado titulo="Comedor y kiosko" />}>
      <SelectorHijo />
      <div className={`mt-3 rounded-[28px] p-5 ${saldo < 0 ? 'bg-peach-100' : 'bg-lav-100'}`}>
        <p className={`text-sm font-semibold ${saldo < 0 ? 'text-peach-700' : 'text-lav-600'}`}>{saldo < 0 ? 'Por pagar' : mia ? `Saldo de ${a.nombres}` : 'Mi saldo'}</p>
        <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{soles(Math.abs(saldo))}</p>
        {com > 0 && <p className="mt-1.5 text-sm text-muted">{soles(com)} son de {com / C.PRECIO_ALMUERZO === 1 ? 'un almuerzo pedido' : `${com / C.PRECIO_ALMUERZO} almuerzos pedidos`}</p>}
        {mia && <Button fullWidth size="lg" className="mt-4" onPress={() => setRecarga(true)}>Recargar saldo</Button>}
      </div>
      {al.length > 0 && <div className="mt-3 flex items-start gap-3 rounded-[22px] bg-coral-100 p-3.5"><TriangleAlert className="mt-0.5 size-5 shrink-0 text-coral-700" /><p className="text-sm"><b className="block">Alergia a {al.map(C.nombreAlergeno).join(' y ')}</b>El comedor lo ve en el mostrador y no le sirve esos platos.</p></div>}
      <div className="mt-3"><Pastillas etiqueta="Ver" valor={ver} onChange={setVer} opciones={[{ id: 'menu', t: 'Almuerzos' }, { id: 'kiosko', t: 'Kiosko' }, { id: 'movimientos', t: 'Movimientos' }]} /></div>
      {ver === 'menu' && <>
        <div className="mt-3"><Botonera etiqueta="Semana" cols={2} valor={sig ? 's' : 'e'} onChange={(v) => setSig(v === 's')} opciones={[{ id: 'e', t: 'Esta semana' }, { id: 's', t: 'La siguiente' }]} /></div>
        <div className="mt-3 flex flex-col gap-2">
          {dias.map((f) => { const y = C.menuDe(d, f)!; const p = C.almuerzoDe(d, a.id, f); const m = C.chocan(d, a, y.alergenos); return (
            <button key={f} type="button" onClick={() => setDia(f)} className={`rounded-[22px] p-3.5 text-left ${f === d.hoy ? 'bg-mint-100' : 'bg-white shadow-sm'}`}>
              <span className="flex items-center justify-between gap-2"><span className={`text-sm font-semibold ${f === d.hoy ? 'text-mint-700' : 'text-muted'}`}>{mayus(fechaMedia(f))}{f === d.hoy ? ' · hoy' : ''}</span>{p ? <Chip size="sm" variant="soft" color="success">{p.servido ? 'Almorzó' : 'Pedido'}</Chip> : f > d.hoy ? <Chip size="sm" variant="soft">Sin pedir</Chip> : null}</span>
              <span className="mt-0.5 block font-bold">{p?.plato === 'otra' || (!p && m.length) ? y.otra.plato : y.plato}</span>
              <span className="block text-sm text-muted">{y.entrada} · {y.bebida}</span>
              {m.length > 0 && <span className="mt-0.5 block text-sm text-coral-700">{C.platoPara(d, a, f) ? `${y.plato} lleva ${m.map(C.nombreAlergeno).join(' y ')}` : 'No hay un plato para su alergia: manda su lonchera'}</span>}
            </button>
          ) })}
          {!dias.length && <Vacio dibujo>No hay clases esa semana.</Vacio>}
        </div>
        {mia && faltan.length > 0 && <Button fullWidth size="lg" className="mt-3" onPress={() => hacer((y) => C.pedirAlmuerzo(y, a.id, faltan, dni), 'Almuerzos pedidos', (n) => `${n} ${n === 1 ? 'día' : 'días'}, ${soles(n * C.PRECIO_ALMUERZO)}. Se cobra al servir.`)}>Pedir {faltan.length === 1 ? 'el día que falta' : `los ${faltan.length} días`} · {soles(faltan.length * C.PRECIO_ALMUERZO)}</Button>}
        <p className="mt-3 text-xs text-muted">Se pide y se cancela hasta el día anterior. Si falta a clases, no se cobra.</p>
      </>}
      {ver === 'kiosko' && <>
        {mia && <div className="mt-3"><Botonera etiqueta="Puede gastar por día en el kiosko" cols={4} valor={String(d.limites[a.id] ?? 0)} onChange={(v) => hacer((y) => C.ponerLimite(y, a.id, Number(v)), v === '0' ? 'Sin tope' : `Tope de ${soles(Number(v))} por día`)} opciones={[{ id: '5', t: 'S/ 5' }, { id: '10', t: 'S/ 10' }, { id: '15', t: 'S/ 15' }, { id: '0', t: 'Sin tope' }]} /></div>}
        <Titulo>{mia ? 'Lo que puede comprar' : 'Productos'}</Titulo>
        <Lista>{d.productos.map((p) => { const m = C.chocan(d, a, p.alergenos); const no = d.bloqueos[a.id]?.includes(p.id); return <div key={p.id} className="py-3">{mia && !m.length ? <Interruptor titulo={p.t} descripcion={soles(p.m)} isSelected={!no} onChange={(v) => hacer((y) => C.permitir(y, a.id, p.id, v), v ? `${p.t}: permitido` : `${p.t}: no se le vende`)} /> : <div className="flex items-center justify-between gap-3"><span><span className="block font-semibold">{p.t}</span><span className="block text-sm text-muted">{soles(p.m)}</span></span>{m.length ? <Chip size="sm" variant="soft" color="danger">Alergia</Chip> : no && <Chip size="sm" variant="soft">No permitido</Chip>}</div>}</div> })}</Lista>
        <p className="mt-3 text-xs text-muted">El kiosko no vende productos con octógonos.</p>
      </>}
      {ver === 'movimientos' && <div className="mt-3">{movs.length ? <Lista>{movs.slice(0, 40).map((m) => <div key={m.id} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.detalle}</span><span className="block text-sm text-muted">{mayus(relativa(m.fecha, d.hoy))}, {m.hora}</span></span><span className={`font-bold tabular ${m.monto > 0 ? 'text-mint-700' : ''}`}>{m.monto > 0 ? '+' : '−'} {soles(Math.abs(m.monto))}</span></div>)}</Lista> : <Vacio>Sin movimientos.</Vacio>}</div>}
      {mia && <Queja a={a} />}
      <Hoja abierta={!!x} cerrar={() => setDia('')} titulo={dia && mayus(fechaMedia(dia))} detalle={x && `${x.entrada} · ${x.bebida}`} pie={mia && dia > d.hoy && C.almuerzoDe(d, a.id, dia) ? <Button fullWidth size="lg" variant="secondary" onPress={() => { if (hacer((y) => C.cancelarAlmuerzo(y, a.id, dia), 'Almuerzo cancelado')) setDia('') }}>Cancelar almuerzo</Button> : undefined}>
        {x && (['menu', 'otra'] as const).map((k) => { const p = k === 'menu' ? x : x.otra; const m = C.chocan(d, a, p.alergenos); const si = C.almuerzoDe(d, a.id, dia)?.plato === k; return <div key={k} className={`rounded-[22px] p-4 ${si ? 'bg-mint-100' : 'bg-default'}`}><p className="text-sm font-semibold text-muted">{k === 'menu' ? 'Menú del día' : 'Otra opción'}</p><p className="font-bold">{p.plato}</p><Lleva l={p.alergenos} mal={m} />{mia && dia > d.hoy && <Button fullWidth className="mt-3" variant={si ? 'secondary' : 'primary'} isDisabled={si || !!m.length} onPress={() => { if (hacer((y) => C.pedirAlmuerzo(y, a.id, [dia], dni, k), 'Almuerzo pedido', p.plato)) setDia('') }}>{si ? 'Pedido' : m.length ? 'No puede comerlo' : `Pedir · ${soles(C.PRECIO_ALMUERZO)}`}</Button>}</div> })}
      </Hoja>
      <Recarga a={a} abierta={recarga} cerrar={() => setRecarga(false)} />
    </Pantalla>
  )
}
function Recarga({ a, abierta, cerrar, caja }: { a: Alumno; abierta: boolean; cerrar: () => void; caja?: boolean }) {
  const { hacer } = useApp()
  const [monto, setMonto] = useState('50')
  const [pagar, setPagar] = useState(false)
  return <>
    <Hoja abierta={abierta && !pagar} cerrar={cerrar} titulo={`Recargar saldo de ${a.nombres}`} pie={<Button fullWidth size="lg" onPress={() => setPagar(true)}>Continuar</Button>}><Botonera etiqueta="Monto" valor={monto} onChange={setMonto} opciones={['20', '50', '100'].map((m) => ({ id: m, t: `S/ ${m}` }))} /></Hoja>
    <HojaPago caja={caja} abierta={abierta && pagar} cerrar={() => { setPagar(false); cerrar() }} titulo="Recarga del comedor" detalle={nombreCorto(a)} total={Number(monto)} codigo={String(semilla(`k${a.id}`) % 99999999)} pagar={(m) => { hacer((x) => A.recargar(x, a.id, Number(monto), m), `Recarga de ${soles(Number(monto))}`); setPagar(false); cerrar() }} />
  </>
}
function Queja({ a }: { a: Alumno }) {
  const { dni, hacer } = useApp()
  const [abre, setAbre] = useState(false)
  const [t, setT] = useState('')
  return <>
    <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={() => setAbre(true)}><MessageSquareWarning className="size-4" /> Contar un problema con la comida</Button>
    <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="¿Qué pasó?" detalle="Lo recibe dirección" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.quejarse(x, a.id, t, dni), 'Enviado a dirección')) { setAbre(false); setT('') } }}>Enviar</Button>}><Campo id="qj-t" label="Cuéntalo con el día y el alimento" area valor={t} onChange={setT} /></Hoja>
  </>
}

// ---------- Secretaría: recargas en caja ----------
function Caja() {
  const { d, esPrivada } = useApp()
  const [id, setId] = useState('')
  const [abre, setAbre] = useState(false)
  const a = alumnoPor(d, id)
  if (!esPrivada) return <Pantalla encabezado={<Encabezado titulo="Alimentación" />}><Vacio>La alimentación no se cobra. La ven el comité y dirección.</Vacio></Pantalla>
  const deben = Object.entries(d.saldos).filter(([, n]) => n < 0).map(([k, n]) => ({ a: alumnoPor(d, k)!, n })).filter((x) => x.a)
  return (
    <Pantalla encabezado={<Encabezado titulo="Saldos del comedor" />}>
      <BuscarAlumno alumnos={alumnosDelAnio(d)} valor={id} onChange={setId} etiqueta="Alumno" />
      {a && <div className="mt-3 rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{dondeEstudia(d, a)}</p><p className="mt-1 text-[34px] font-extrabold leading-none tabular">{soles(d.saldos[a.id] ?? 0)}</p><Button fullWidth size="lg" className="mt-4" onPress={() => setAbre(true)}>Recargar en caja</Button></div>}
      {a && <Recarga key={a.id} a={a} caja abierta={abre} cerrar={() => setAbre(false)} />}
      <Titulo>Con almuerzos por pagar</Titulo>
      {deben.length ? <div className="flex flex-col gap-2">{deben.map((x) => <Fila key={x.a.id} titulo={nombreCorto(x.a)} detalle={dondeEstudia(d, x.a)} derecha={<b className="tabular">{soles(-x.n)}</b>} onPress={() => setId(x.a.id)} />)}</div> : <Vacio>Nadie debe almuerzos.</Vacio>}
      <p className="mt-3 text-xs text-muted">A ningún alumno se le niega el almuerzo por falta de saldo: se conversa con su familia, en privado.</p>
    </Pantalla>
  )
}

// ---------- Encargada del comedor ----------
function Mostrador() {
  const { d, param, hacer } = useApp()
  const obs = d.supervisiones.filter((s) => !s.cierra && !s.respuesta).length
  const [vista, setVista] = useState<'hoy' | 'menu' | 'productos' | 'docs'>(param === 'docs' || param === 'productos' || param === 'menu' ? param : 'hoy')
  const [codigo, setCodigo] = useState('')
  const [id, setId] = useState('')
  const l = C.comensales(d)
  const x = C.menuDe(d, d.hoy)
  const aler = l.filter((y) => y.alergias.length)
  const n = (k: 'menu' | 'otra') => l.filter((y) => y.plato === k).length
  const leer = (v: string) => { const c = soloDigitos(v, 6); setCodigo(c); if (c.length === 6) { const a = C.porCarne(d, c); if (a) { setId(a.id); setCodigo('') } } }
  return (
    <Pantalla encabezado={<Encabezado titulo="Comedor" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hoy', t: 'Mostrador' }, { id: 'menu', t: 'Menú' }, { id: 'productos', t: 'Kiosko' }, { id: 'docs', t: obs ? `Supervisión (${obs})` : 'Supervisión' }]} />
      {vista === 'hoy' && (x ? <>
        <div className="mt-3 rounded-[28px] bg-lav-100 p-5">
          <p className="text-sm font-semibold text-lav-600">Almuerzos de hoy</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none tabular">{miles(l.length)}</p>
          <dl className="mt-3 flex flex-col gap-1.5 text-sm">{([['menu', x.plato], ['otra', x.otra.plato]] as const).map(([k, t]) => <div key={k} className="flex justify-between gap-3"><dt className="min-w-0">{t}</dt><dd className="font-bold tabular">{n(k)}</dd></div>)}</dl>
        </div>
        <div className={`mt-3 ${caja}`}><Campo id="cm-c" label="Código del carné" modo="numeric" valor={codigo} onChange={leer} placeholder="6 dígitos" error={codigo.length === 6 ? 'Ningún carné tiene ese código' : undefined} ayuda={`En el colegio real se lee con la cámara. Prueba con Sofía: ${C.codigoCarne('99400003')}`} /></div>
        <div className="mt-3"><BuscarAlumno key={id} alumnos={alumnosDelAnio(d)} valor="" onChange={(v) => v && setId(v)} etiqueta="O busca al alumno" /></div>
        <Titulo>{`Con alergia, hoy (${aler.length})`}</Titulo>
        {aler.length ? <div className="flex flex-col gap-2">{aler.map((y) => <Fila key={y.a.id} icono={<TriangleAlert className="size-5" />} color="bg-coral-100 text-coral-700" titulo={nombreCorto(y.a)} detalle={<>{dondeEstudia(d, y.a)}<span className="block">{mayus(y.alergias.map(C.nombreAlergeno).join(' y '))}. Le toca {(y.plato === 'menu' ? x.plato : x.otra.plato).toLowerCase()}</span></>} derecha={y.servido ? <Chip size="sm" variant="soft" color="success">Servido</Chip> : flecha} onPress={() => setId(y.a.id)} />)}</div> : <Vacio>Nadie con alergias almuerza hoy.</Vacio>}
        <p className="mt-3 text-xs text-muted">Los almuerzos de las familias sin cuenta se simulan. No se cobra en efectivo: quien sirve no toca dinero.</p>
      </> : <div className="mt-3"><Vacio dibujo>Hoy no hay comedor.</Vacio></div>)}
      {vista === 'menu' && <Menu />}
      {vista === 'productos' && <Productos />}
      {vista === 'docs' && <><Papeles /><Supervisiones /></>}
      {id && <Atender key={id} id={id} cerrar={() => setId('')} hacer={hacer} />}
    </Pantalla>
  )
}
function Atender({ id, cerrar, hacer }: { id: string; cerrar: () => void; hacer: ReturnType<typeof useApp>['hacer'] }) {
  const { d } = useApp()
  const a = alumnoPor(d, id)!
  const x = C.menuDe(d, d.hoy)!
  const al = C.alergiasDe(d, a)
  const y = C.almuerzoDe(d, id, d.hoy)
  const p = y?.plato ?? C.platoPara(d, a, d.hoy)
  const [otro, setOtro] = useState(false)
  const k = otro ? (p === 'menu' ? 'otra' : 'menu') : p
  const plato = k === 'otra' ? x.otra : x
  return (
    <Hoja abierta cerrar={cerrar} titulo={nombreCorto(a)} detalle={dondeEstudia(d, a)}>
      <div className={`flex items-center gap-3 rounded-[22px] p-4 ${al.length ? 'bg-coral-100' : 'bg-lav-100'}`}><Cara a={a} alerta={al.length > 0} tam="lg" /><div className="min-w-0 flex-1">{al.length > 0 && <p className="font-bold text-coral-700">Alergia a {al.map(C.nombreAlergeno).join(' y ')}</p>}<p className="text-sm">Saldo: <b className="tabular">{soles(d.saldos[id] ?? 0)}</b>{d.limites[id] ? ` · tope del kiosko ${soles(d.limites[id])}` : ''}</p></div></div>
      <div className="rounded-[22px] bg-default p-4">
        <p className="text-sm font-semibold text-muted">Almuerzo{y && !y.servido ? ', pedido por su familia' : ''}</p>
        <p className="font-bold">{k ? plato.plato : 'Ningún plato de hoy es seguro para su alergia'}</p>
        {k && <Lleva l={plato.alergenos} mal={C.chocan(d, a, plato.alergenos)} />}
        {y?.servido ? <p className="mt-2 text-sm font-semibold text-mint-700">Servido a las {y.servido}</p> : k && <><Button fullWidth size="lg" className="mt-3" onPress={() => hacer((z) => C.servir(z, id, k), 'Almuerzo servido', `${a.nombres}: ${plato.plato}`)}>Servir · {soles(C.PRECIO_ALMUERZO)}</Button><Button fullWidth size="sm" variant="tertiary" className="mt-1" onPress={() => setOtro(!otro)}>Cambiar por {(k === 'menu' ? x.otra : x).plato.toLowerCase()}</Button></>}
      </div>
      <p className="text-sm font-bold">Kiosko</p>
      <div className="flex flex-col gap-2">{d.productos.map((q) => { const no = C.impideVender(d, a, q); return <div key={q.id} className="flex items-center gap-3 rounded-[18px] bg-default px-3.5 py-2.5"><span className="min-w-0 flex-1"><span className="block font-semibold">{q.t}</span><span className={`block text-sm ${no ? 'text-coral-700' : 'text-muted'}`}>{no || soles(q.m)}</span></span><Button size="sm" isDisabled={!!no} aria-label={`Vender ${q.t}`} onPress={() => hacer((z) => C.vender(z, id, q.id), `${q.t}: ${soles(q.m)}`, `Para ${a.nombres}`)}>Vender</Button></div> })}</div>
    </Hoja>
  )
}
function Alergenos({ valor, onChange }: { valor: Alergeno[]; onChange: (l: Alergeno[]) => void }) {
  return <div><p className="mb-2 text-sm font-medium">Lleva</p><div className="flex flex-wrap gap-1.5">{C.ALERGENOS.map((x) => { const si = valor.includes(x.id); return <button key={x.id} type="button" role="checkbox" aria-checked={si} onClick={() => onChange(si ? valor.filter((y) => y !== x.id) : [...valor, x.id])} className={`min-h-9 rounded-full px-3 text-sm font-semibold ${si ? 'bg-accent text-white' : 'bg-default'}`}>{mayus(x.t)}</button> })}</div></div>
}
function Menu({ ver }: { ver?: boolean }) {
  const { d, hacer } = useApp()
  const [f, setF] = useState('')
  const [x, setX] = useState<MenuDia | null>(null)
  const pon = (y: Partial<MenuDia>) => setX({ ...x!, ...y })
  return <>
    {[0, 7].map((n) => <section key={n}><Titulo>{n ? 'La siguiente semana' : 'Esta semana'}</Titulo><div className="flex flex-col gap-2">{C.semana(sumarDias(d.hoy, n)).map((g) => { const y = C.menuDe(d, g)!; const se = g > d.hoy && !ver; return <Fila key={g} icono={<Soup className="size-5" />} color={g === d.hoy ? 'bg-mint-100 text-mint-700' : undefined} titulo={y.plato} detalle={<>{mayus(fechaMedia(g))}<span className="block">Otra opción: {y.otra.plato.toLowerCase()}</span></>} derecha={se ? flecha : undefined} onPress={se ? () => { setF(g); setX(y) } : undefined} etiqueta={se ? `Cambiar el menú del ${fechaMedia(g)}` : undefined} /> })}</div></section>)}
    <Hoja abierta={!!x} cerrar={() => setX(null)} titulo={f && `Menú del ${fechaMedia(f)}`} detalle="Si alguien ya no puede comerlo, se cambia su pedido y se avisa a su familia" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => C.cambiarMenu(y, f, x!), 'Menú guardado', (n) => (n ? `${n === 1 ? 'Un pedido cambió' : `${n} pedidos cambiaron`} por alergia.` : ''))) setX(null) }}>Guardar</Button>}>
      {x && <><Campo id="mn-p" label="Plato del día" valor={x.plato} onChange={(v) => pon({ plato: v })} /><Alergenos valor={x.alergenos} onChange={(l) => pon({ alergenos: l })} /><Campo id="mn-o" label="Otra opción" valor={x.otra.plato} onChange={(v) => pon({ otra: { ...x.otra, plato: v } })} /><Alergenos valor={x.otra.alergenos} onChange={(l) => pon({ otra: { ...x.otra, alergenos: l } })} /><Campo id="mn-e" label="Entrada" valor={x.entrada} onChange={(v) => pon({ entrada: v })} /><Campo id="mn-b" label="Bebida" valor={x.bebida} onChange={(v) => pon({ bebida: v })} /></>}
    </Hoja>
  </>
}
const NUEVO = { t: '', m: '', tipo: 'preparado' as Producto['tipo'], alergenos: [] as Alergeno[], octogonos: false, registro: '', vence: '' }
function Productos() {
  const { d, hacer } = useApp()
  const [f, setF] = useState<typeof NUEVO | null>(null)
  const [id, setId] = useState('')
  const [vence, setVence] = useState('')
  const p = d.productos.find((x) => x.id === id)
  const pon = (x: Partial<typeof NUEVO>) => setF({ ...f!, ...x })
  return <>
    <Titulo>Productos</Titulo>
    <div className="flex flex-col gap-2">{d.productos.map((x) => <Fila key={x.id} titulo={x.t} detalle={<>{soles(x.m)}{x.vence && <span className={`block ${x.vence < d.hoy ? 'font-semibold text-coral-700' : ''}`}>{x.vence < d.hoy ? 'Venció' : 'Vence'} el {fechaMedia(x.vence)}</span>}{x.alergenos.length > 0 && <span className="block">Lleva {x.alergenos.map(C.nombreAlergeno).join(', ')}</span>}</>} derecha={flecha} onPress={() => { setId(x.id); setVence('') }} />)}</div>
    <Button fullWidth className="mt-3" onPress={() => setF(NUEVO)}><Plus className="size-4" /> Agregar producto</Button>
    <Hoja abierta={!!f} cerrar={() => setF(null)} titulo="Agregar producto" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.agregarProducto(x, f!), 'Producto agregado')) setF(null) }}>Agregar</Button>}>
      {f && <><Campo id="pr-t" label="Producto" valor={f.t} onChange={(v) => pon({ t: v })} /><Campo id="pr-m" label="Precio, en soles" modo="decimal" valor={f.m} onChange={(v) => pon({ m: v })} /><Botonera etiqueta="Tipo" valor={f.tipo} onChange={(v) => pon({ tipo: v })} opciones={[{ id: 'fresco', t: 'Fresco' }, { id: 'preparado', t: 'Preparado' }, { id: 'envasado', t: 'Envasado' }]} />
        {f.tipo === 'envasado' && <><Interruptor titulo="Tiene octógonos" descripcion="Alto en azúcar, sodio o grasas saturadas, o con grasas trans" isSelected={f.octogonos} onChange={(v) => pon({ octogonos: v })} /><Campo id="pr-r" label="Registro sanitario" valor={f.registro} onChange={(v) => pon({ registro: v })} /><Campo id="pr-v" label="Vence el" tipo="date" min={d.hoy} valor={f.vence} onChange={(v) => pon({ vence: v })} /></>}
        <Alergenos valor={f.alergenos} onChange={(l) => pon({ alergenos: l })} /></>}
    </Hoja>
    <Hoja abierta={!!p} cerrar={() => setId('')} titulo={p?.t} detalle={p && soles(p.m)} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => { hacer((x) => C.quitarProducto(x, id), 'Producto retirado'); setId('') }}><Trash2 className="size-4" /> Retirar</Button>{p?.vence && <Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => C.nuevoLote(x, id, vence), 'Lote actualizado')) setId('') }}>Guardar lote</Button>}</>}>
      {p?.vence ? <><Datos2 filas={[['Registro sanitario', p.registro!], ['Vence', fechaMedia(p.vence)]]} /><Campo id="lt-v" label="El lote nuevo vence el" tipo="date" min={d.hoy} valor={vence} onChange={setVence} /></> : <p className="text-sm text-muted">Se prepara o se compra fresco cada día.</p>}
    </Hoja>
  </>
}

// ---------- Supervisión de la concesión ----------
function Papeles() {
  const { d, rol, hacer } = useApp()
  return <><Titulo>Documentos</Titulo><Lista>{C.docsConcesion(d).map((x) => <div key={x.id} className="py-3"><div className="flex items-center justify-between gap-3"><span className="font-semibold">{x.t}</span><Chip size="sm" variant="soft" color={x.mal ? 'danger' : x.pronto ? 'warning' : 'success'} className="shrink-0">{x.mal ? 'Venció' : 'Hasta'} {fechaCorta(x.vence)}</Chip></div>{rol === 'direccion' && (x.mal || x.pronto) && <div className="mt-2"><Campo id={`dc-${x.id}`} label="Nueva fecha" tipo="date" min={d.hoy} valor="" onChange={(v) => v.length === 10 && v > d.hoy && hacer((y) => C.renovarDoc(y, x.id, v), 'Documento actualizado')} /></div>}</div>)}</Lista></>
}
function Supervisiones() {
  const { d, rol, hacer } = useApp()
  const [id, setId] = useState('')
  const [f, setF] = useState({ texto: '', archivo: '' })
  const [doc, setDoc] = useState<Doc | null>(null)
  const s = d.supervisiones.find((x) => x.id === id)
  const estado = (x: Supervision) => (x.cierra ? { t: 'Cerrada', c: 'success' as const } : x.respuesta ? { t: 'Por revisar', c: 'accent' as const } : { t: x.plazo! < d.hoy ? 'Fuera de plazo' : 'Por corregir', c: x.plazo! < d.hoy ? 'danger' as const : 'warning' as const })
  return <>
    <Titulo>Supervisiones</Titulo>
    {d.supervisiones.length ? <div className="flex flex-col gap-2">{d.supervisiones.map((x) => <Fila key={x.id} icono={<ClipboardCheck className="size-5" />} titulo={`${mayus(x.tipo)}, ${fechaMedia(x.fecha)}`} detalle={x.faltan.length ? `${x.faltan.length} por corregir${x.plazo ? `, hasta el ${fechaMedia(x.plazo)}` : ''}` : 'Todo en orden'} derecha={<Chip size="sm" variant="soft" color={estado(x).c}>{estado(x).t}</Chip>} onPress={() => { setId(x.id); setF({ texto: '', archivo: '' }) }} />)}</div> : <Vacio>Todavía no hay supervisiones este año.</Vacio>}
    <Hoja abierta={!!s} cerrar={() => setId('')} titulo={s && `Supervisión del ${fechaMedia(s.fecha)}`} detalle={s && `Con ${s.con}`} pie={s && <><Button size="lg" variant="secondary" className="flex-1" onPress={() => { setDoc({ tipo: 'acta-supervision', id: s.id }); setId('') }}><FileText className="size-4" /> Acta</Button>{!s.cierra && rol === 'comedor' && !s.respuesta && <Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => C.corregir(x, s.id, f.texto, f.archivo), 'Enviado a dirección')) setId('') }}>Enviar</Button>}{!s.cierra && rol === 'direccion' && s.respuesta && <Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => C.cerrarSupervision(x, s.id), 'Observaciones levantadas')) setId('') }}>Dar por corregido</Button>}</>}>
      {s && <>{s.faltan.length ? <div className="rounded-[22px] bg-peach-100 p-4 text-sm"><ul className="list-disc pl-4 font-semibold">{s.faltan.map((x) => <li key={x}>{C.REVISION.find((y) => y.id === x)!.t}</li>)}</ul><p className="mt-2">{s.obs}</p>{s.plazo && <p className="mt-2 text-peach-700">Se corrige hasta el {fechaMedia(s.plazo)}</p>}</div> : <p className="text-sm">{s.obs || 'Cumple los once puntos.'}</p>}
        {s.respuesta && <div className="rounded-[22px] bg-default p-4 text-sm"><b>Respuesta del {fechaMedia(s.respuesta.fecha)}</b><p>{s.respuesta.texto}</p><p className="text-muted">{s.respuesta.archivo}</p></div>}
        {!s.cierra && !s.respuesta && rol === 'comedor' && <><Campo id="cr-t" label="Qué se corrigió" area valor={f.texto} onChange={(v) => setF({ ...f, texto: v })} /><Archivo nombre="Foto o documento" valor={f.archivo} onChange={(v) => setF({ ...f, archivo: v })} /></>}</>}
    </Hoja>
    <Documento doc={doc} cerrar={() => setDoc(null)} />
  </>
}
function Direccion() {
  const { d, yo, hacer, param } = useApp()
  const [vista, setVista] = useState<'super' | 'menu'>(param === 'menu' ? 'menu' : 'super')
  const vacio = { tipo: 'programada' as Supervision['tipo'], con: '', faltan: [] as string[], obs: '', plazo: '' }
  const [f, setF] = useState<typeof vacio | null>(null)
  const qj = C.quejas(d)
  const toca = C.tocaSupervisar(d)
  const l = C.comensales(d)
  return (
    <Pantalla encabezado={<Encabezado titulo="Comedor y kiosko" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'super', t: 'Supervisión' }, { id: 'menu', t: 'Menú' }]} />
      {vista === 'menu' ? <Menu ver /> : <>
        <div className={`mt-3 rounded-[28px] p-5 ${toca || qj.length ? 'bg-peach-100' : 'bg-mint-100'}`}>
          <p className={`text-sm font-semibold ${toca || qj.length ? 'text-peach-700' : 'text-mint-700'}`}>{d.concesion.empresa}</p>
          <p className="mt-1 text-[24px] font-extrabold leading-tight">{qj.length ? `${qj.length} ${qj.length === 1 ? 'queja' : 'quejas'} de las familias` : toca ? 'Falta la supervisión del semestre' : 'Supervisión al día'}</p>
          {l.length > 0 && <p className="mt-1.5 text-sm text-muted">Hoy almuerzan {miles(l.length)}, {l.filter((x) => x.alergias.length).length} con alergia</p>}
          <Button fullWidth size="lg" className="mt-4" onPress={() => setF({ ...vacio, tipo: qj.length ? 'por una queja' : 'programada', plazo: sumarHabiles(d.hoy, 5) })}>Registrar supervisión</Button>
        </div>
        {qj.length > 0 && <><Titulo>Quejas</Titulo><div className="flex flex-col gap-2">{qj.map((q) => { const a = alumnoPor(d, q.alumno); return <div key={q.id} className={caja}><p className="text-sm text-muted">{mayus(relativa(q.fecha, d.hoy))}{a ? `, familia de ${nombreCorto(a)}` : ''}</p><p className="mt-1">{q.texto}</p></div> })}</div></>}
        <Papeles />
        <Supervisiones />
      </>}
      <Hoja abierta={!!f} cerrar={() => setF(null)} titulo="Supervisión del comedor" detalle="Junto con un representante del CONEI o de APAFA" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.supervisar(x, f!, nombreCorto(yo)), 'Supervisión registrada')) setF(null) }}>Firmar el acta</Button>}>
        {f && <><Botonera etiqueta="Motivo" cols={2} valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} opciones={[{ id: 'programada', t: 'Programada' }, { id: 'por una queja', t: 'Por una queja' }]} /><Campo id="sv-c" label="Quién acompaña" placeholder="Nombre y cargo" valor={f.con} onChange={(v) => setF({ ...f, con: v })} />
          <div><p className="mb-2 text-sm font-medium">Marca lo que no cumple</p><div className="flex flex-col gap-2.5">{C.REVISION.map((x) => <Marca key={x.id} si={f.faltan.includes(x.id)} onChange={(v) => setF({ ...f, faltan: v ? [...f.faltan, x.id] : f.faltan.filter((y) => y !== x.id) })}>{x.t}</Marca>)}</div></div>
          {f.faltan.length > 0 && <><Campo id="sv-o" label="Qué hay que corregir" area valor={f.obs} onChange={(v) => setF({ ...f, obs: v })} /><Campo id="sv-p" label="Hasta cuándo" tipo="date" min={sumarDias(d.hoy, 1)} valor={f.plazo} onChange={(v) => setF({ ...f, plazo: v })} /></>}</>}
      </Hoja>
    </Pantalla>
  )
}

// ---------- Programa de Alimentación Escolar ----------
function Raciones() {
  const { d, yo, rol, param, hacer } = useApp()
  const [vista, setVista] = useState<'hoy' | 'comite' | 'registro'>(param === 'comite' || param === 'registro' ? param : 'hoy')
  const quien = nombreCorto(yo)
  const niveles = C.nivelesPae(d)
  const [nivel, setNivel] = useState<Nivel>(niveles.find((x) => C.integra(d, x, quien) && !C.entregaHoy(d, x)) ?? niveles.find((x) => C.integra(d, x, quien)) ?? niveles[0] ?? 'primaria')
  const [f, setF] = useState<C.FormEntrega | null>(null)
  const [mal, setMal] = useState<{ l: string[]; t: string } | null>(null)
  const [doc, setDoc] = useState<Doc | null>(null)
  const e = C.entregaHoy(d, nivel)
  const r = C.racionDe(d.hoy)
  const n = C.necesitaPae(d, nivel)
  const cae = C.caeDe(d, nivel)
  const s = C.resumenPae(d, nivel)
  const mio = C.integra(d, nivel, quien)
  const l = Object.entries(d.entregasPae).sort((a, b) => b[0].localeCompare(a[0]))
  const tono = !e ? 'lav' : e.estado === 'rechazada' ? 'coral' : e.estado === 'conforme' ? 'mint' : 'peach'
  const fondo = { lav: 'bg-lav-100', coral: 'bg-coral-100', mint: 'bg-mint-100', peach: 'bg-peach-100' }[tono]
  const letra = { lav: 'text-lav-600', coral: 'text-coral-700', mint: 'text-mint-700', peach: 'text-peach-700' }[tono]
  if (!niveles.length) return <Pantalla encabezado={<Encabezado titulo="Alimentación" />}><Vacio>En la prueba, el programa atiende inicial y primaria.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo="Alimentación" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hoy', t: 'Hoy' }, { id: 'comite', t: 'Comité' }, { id: 'registro', t: 'Entregas' }]} />
      {vista === 'hoy' && (r ? <>
        {niveles.length > 1 && <div className="mt-3"><Botonera etiqueta="Nivel" cols={2} valor={nivel} onChange={setNivel} opciones={niveles.map((x) => ({ id: x, t: NIVEL_NOMBRE[x] }))} /></div>}
        <div className={`mt-3 rounded-[28px] p-5 ${fondo}`}>
          <p className={`text-sm font-semibold ${letra}`}>{e ? { conforme: 'Recibido conforme', 'con observación': 'Recibido con observación', rechazada: 'No se recibió' }[e.estado] : `Entrega de las ${C.HORA_PAE}`}</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none tabular">{miles(e ? e.raciones : n)}</p>
          <p className="mt-1.5 text-sm">{e ? `raciones, lote ${e.lote}` : `raciones, una por cada matriculado de ${nivel}`}</p>
          <p className="mt-1 text-sm font-semibold">{r.t}</p>
          {e?.motivos.map((x) => <p key={x} className={`mt-1 text-sm font-semibold ${letra}`}>{x}</p>)}
          {e?.retiran && <p className="mt-1 text-sm">El programa retira el lote hasta el {fechaMedia(e.retiran)}</p>}
          {!e && mio && <Button fullWidth size="lg" className="mt-4" onPress={() => setF({ hora: '07:25', raciones: '', lote: '', vence: '', envases: true, estado: true, testigo: '' })}><PackagePlus className="size-5" /> Recibir raciones</Button>}
          {e && <Button fullWidth variant="secondary" className="mt-4 bg-white" onPress={() => setDoc({ tipo: 'acta-raciones', fecha: d.hoy, nivel })}><FileText className="size-4" /> Ver el acta</Button>}
        </div>
        {!cae ? <p className="mt-3 text-sm text-coral-700">Falta conformar el comité de {nivel} de {d.anio}. Lo hace dirección.</p> : !e && !mio && <p className="mt-3 text-sm text-muted">La recibe el comité de {nivel}: {cae.miembros.map((x) => x.nombre).join(', ')}.</p>}
        {e && e.estado !== 'rechazada' && <>
          <Titulo>Reparto</Titulo>
          <div className={caja}><div className="flex justify-between gap-3"><span>Comieron</span><b className="tabular">{miles(s.comieron)}</b></div><div className="mt-1 flex justify-between gap-3"><span>{s.faltan.length ? 'Sin anotar' : 'Sobraron'}</span><b className="tabular">{miles(s.sobran)}</b></div>{s.faltan.length > 0 && <p className="mt-2 text-sm text-muted">Falta que anoten: {s.faltan.map((x) => x.s.nombre).join(', ')}</p>}</div>
          <p className="mt-2 text-xs text-muted">Lo que sobra no se vende, no se guarda para otro día ni sale del colegio. El comité deja constancia de qué se hizo.</p>
          {(rol === 'comedor' || mio) && !e.retiran && <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setMal({ l: [], t: '' })}><TriangleAlert className="size-4" /> Alguien se siente mal</Button>}
        </>}
      </> : <div className="mt-3"><Vacio dibujo>Hoy no hay clases.</Vacio></div>)}
      {vista === 'comite' && <Comite />}
      {vista === 'registro' && <div className="mt-3 flex flex-col gap-2">{l.map(([k, x]) => <Fila key={k} titulo={`${mayus(fechaMedia(k.slice(0, 10)))}, ${k.slice(11)}`} detalle={`${miles(x.raciones)} raciones, ${hora12(x.hora)}${x.motivos.length ? `. ${x.motivos[0]}` : ''}`} derecha={<Chip size="sm" variant="soft" color={x.estado === 'conforme' ? 'success' : x.estado === 'rechazada' ? 'danger' : 'warning'}>{mayus(x.estado)}</Chip>} onPress={() => setDoc({ tipo: 'acta-raciones', fecha: k.slice(0, 10), nivel: k.slice(11) as Nivel })} />)}{!l.length && <Vacio>Aquí quedan las actas de cada entrega.</Vacio>}</div>}
      <Hoja abierta={!!f} cerrar={() => setF(null)} titulo={`Raciones de ${nivel}`} detalle={`Deben ser ${miles(n)}. Se firma delante de otro integrante del comité`} pie={<Button fullWidth size="lg" onPress={() => { const x = hacer((y) => C.recibirPae(y, nivel, f!, quien), (z) => (z.estado === 'rechazada' ? 'No se recibe la entrega' : 'Entrega registrada'), (z) => z.motivos.join('. ') || 'Conforme'); if (x !== null) setF(null) }}>Firmar el acta</Button>}>
        {f && <><Campo id="pa-h" label="Llegó a las" tipo="time" valor={f.hora} onChange={(v) => setF({ ...f, hora: v })} ayuda={`Acordado: ${C.HORA_PAE} Con una hora o más de retraso no se recibe`} /><Campo id="pa-n" label="Raciones contadas" modo="numeric" valor={f.raciones} onChange={(v) => setF({ ...f, raciones: soloDigitos(v, 4) })} /><Campo id="pa-l" label="Lote" valor={f.lote} onChange={(v) => setF({ ...f, lote: v })} /><Campo id="pa-v" label="Vence el" tipo="date" valor={f.vence} onChange={(v) => setF({ ...f, vence: v })} />
          <Interruptor titulo="Envases enteros y limpios" isSelected={f.envases} onChange={(v) => setF({ ...f, envases: v })} /><Interruptor titulo="Olor, color y textura normales" isSelected={f.estado} onChange={(v) => setF({ ...f, estado: v })} />
          <Elegir label="Firma también" valor={f.testigo} onChange={(v) => setF({ ...f, testigo: v })} opciones={(cae?.miembros ?? []).filter((x) => x.nombre !== quien).map((x) => ({ id: x.nombre, t: x.nombre, d: x.cargo }))} /></>}
      </Hoja>
      <Hoja abierta={!!mal} cerrar={() => setMal(null)} titulo="Alguien se siente mal" detalle="Se avisa a tópico, a dirección y a su familia" pie={<Button fullWidth size="lg" isDisabled={!mal?.l.length} onPress={() => { if (hacer((x) => C.reportarMalestar(x, mal!.l, mal!.t), 'Aviso enviado', 'Detén el reparto y separa el lote.')) setMal(null) }}>Avisar ahora</Button>}>
        {mal && <>{mal.l.map((x) => <div key={x} className="flex items-center justify-between gap-3 rounded-[18px] bg-default px-3.5 py-2.5"><span className="font-semibold">{nombreCorto(alumnoPor(d, x)!)}</span><Button size="sm" variant="tertiary" onPress={() => setMal({ ...mal, l: mal.l.filter((y) => y !== x) })}>Quitar</Button></div>)}<BuscarAlumno key={mal.l.length} alumnos={alumnosDelAnio(d).filter((a) => C.NIVELES_PAE.includes(gradoDe(d, a).nivel) && !mal.l.includes(a.id))} valor="" onChange={(v) => v && setMal({ ...mal, l: [...mal.l, v] })} etiqueta={mal.l.length ? 'Otro alumno' : 'Alumno'} /><Campo id="ml-t" label="Qué siente y desde cuándo" area valor={mal.t} onChange={(v) => setMal({ ...mal, t: v })} /></>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
function Comite() {
  const { d, rol, hacer } = useApp()
  const vacio = { secretario: '', administrativo: '', familias: ['', '', ''], declara: false }
  const [f, setF] = useState<typeof vacio | null>(null)
  const [nivel, setNivel] = useState<Nivel>('inicial')
  const sig = C.anioCae(d)
  const doc = PERSONAL.filter((x) => x.rol === 'docente').map((x) => ({ id: nombreCorto(x), t: nombreCorto(x), d: x.cargo }))
  return <>
    {[sig, d.anio].filter((x, i, l) => l.indexOf(x) === i).flatMap((n) => C.nivelesPae(d).map((k) => { const c = C.caeDe(d, k, n); return <section key={`${n}${k}`}><Titulo>{`${NIVEL_NOMBRE[k]}, ${n}`}</Titulo>{c ? <Lista>{c.miembros.map((x) => <div key={x.nombre + x.cargo} className="flex justify-between gap-3 py-3"><span className="font-semibold">{x.nombre}</span><span className="text-right text-sm text-muted">{x.cargo}</span></div>)}<p className="py-3 text-sm text-muted">Acta del {fechaMedia(c.acta)}</p></Lista> : <Vacio>Sin conformar.</Vacio>}{rol === 'direccion' && n === sig && <Button fullWidth className="mt-3" variant={c ? 'secondary' : 'primary'} aria-label={`${c ? 'Actualizar' : 'Conformar'} el comité de ${k} ${n}`} onPress={() => { setNivel(k); setF(vacio) }}>{c ? 'Actualizar comité' : 'Conformar comité'}</Button>}</section> }))}
    <p className="mt-3 text-xs text-muted">Hay un comité por nivel. El del año siguiente se conforma entre octubre y diciembre y se actualiza en marzo o cuando haga falta. No cobra por las raciones ni recibe nada de los proveedores.</p>
    <Hoja abierta={!!f} cerrar={() => setF(null)} titulo={`Comité de ${nivel} ${sig}`} detalle="Preside dirección. Nadie más puede estar en dos comités" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.conformarCae(x, nivel, f!), 'Comité conformado')) setF(null) }}>Firmar el acta</Button>}>
      {f && <><Elegir label="Secretaría, por los docentes" valor={f.secretario} onChange={(v) => setF({ ...f, secretario: v })} opciones={doc} /><Campo id="ca-a" label="Vocal administrativo" valor={f.administrativo} onChange={(v) => setF({ ...f, administrativo: v })} ayuda="Personal de cocina o quien recibe los alimentos" />{f.familias.map((x, i) => <Campo key={i} id={`ca-f${i}`} label={`Representante de las familias ${i + 1}`} opcional={i > 0} valor={x} onChange={(v) => setF({ ...f, familias: f.familias.map((y, j) => (j === i ? v : y)) })} />)}<Marca si={f.declara} onChange={(v) => setF({ ...f, declara: v })}>Son mayores de edad, sin antecedentes y sin relación con los proveedores</Marca></>}
    </Hoja>
  </>
}
function FamiliaPae({ a }: { a: Alumno }) {
  const { d, rol } = useApp()
  const si = C.NIVELES_PAE.includes(gradoDe(d, a).nivel)
  const e = C.entregaHoy(d, gradoDe(d, a).nivel)
  const al = C.alergiasDe(d, a)
  return (
    <Pantalla encabezado={<Encabezado titulo="Alimentación" />}>
      <SelectorHijo />
      <div className={`mt-3 rounded-[28px] p-5 ${si ? (e?.estado === 'rechazada' || e?.retiran ? 'bg-coral-100' : 'bg-mint-100') : 'bg-lav-100'}`}><p className="text-sm font-semibold text-muted">Programa de Alimentación Escolar</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{!si ? 'No llega a secundaria en este colegio' : !C.racionDe(d.hoy) ? 'Hoy no hay clases' : e?.retiran ? 'Hoy se detuvo el reparto' : e?.estado === 'rechazada' ? 'Hoy no hay ración: el comité no la recibió por seguridad' : e ? 'Las raciones de hoy ya llegaron' : 'Hoy recibe su ración'}</p>{si && e?.estado !== 'rechazada' && !e?.retiran && <p className="mt-1.5 text-sm">Es gratis. Nadie puede cobrarte por ella.</p>}{e?.retiran && si && <p className="mt-1.5 text-sm">Si tu hijo o hija se siente mal, avisa al colegio.</p>}</div>
      {si && <><Titulo>Esta semana</Titulo><div className="flex flex-col gap-2">{C.semana(d.hoy).map((f) => { const x = C.racionDe(f)!; const m = C.chocan(d, a, x.alergenos); return <div key={f} className={`rounded-[22px] p-3.5 ${f === d.hoy ? 'bg-mint-100' : 'bg-white shadow-sm'}`}><p className="text-sm font-semibold text-muted">{mayus(fechaMedia(f))}</p><p className="font-bold">{x.t}</p>{m.length > 0 && <Lleva l={m} mal={m} />}</div> })}</div>{al.length > 0 && <p className="mt-3 text-sm">Su docente sabe que tiene alergia. Los días marcados, manda su lonchera.</p>}</>}
      {rol === 'apoderado' && <Queja a={a} />}
    </Pantalla>
  )
}

// ---------- Avisos en el inicio ----------
/** Docente con tutoría, en el público: cuántos comieron en su aula. */
export function AvisoRaciones() {
  const { d, dni, esPrivada, hacer } = useApp()
  const [id, setId] = useState('')
  const [n, setN] = useState('')
  if (esPrivada || !CUENTAS_DOCENTE.includes(dni)) return null
  const l = todasSecciones(d).filter((s) => s.tutor === dni && C.NIVELES_PAE.includes(GRADO[s.grado].nivel) && ['conforme', 'con observación'].includes(C.entregaHoy(d, GRADO[s.grado].nivel)?.estado ?? '') && !C.consumoDe(d, s.id))
  const s = l.find((x) => x.id === id)
  const no = s ? C.noPuedenPae(d, s.id) : []
  return <>{l.map((x) => <Fila key={x.id} icono={<UtensilsCrossed className="size-5" />} color="bg-mint-100 text-mint-700" titulo={`Raciones de ${x.nombre}`} detalle="Anota cuántos comieron" derecha={flecha} onPress={() => { setId(x.id); setN(String(lista(d, x.id).filter((a) => a.ingreso <= d.hoy).length)) }} />)}
    <Hoja abierta={!!s} cerrar={() => setId('')} titulo={s && `Raciones de ${s.nombre}`} detalle={C.racionDe(d.hoy)?.t} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => C.anotarConsumo(x, id, n, dni), 'Anotado')) setId('') }}>Guardar</Button>}>
      {no.length > 0 && <div className="rounded-[22px] bg-coral-100 p-4 text-sm"><b className="text-coral-700">No pueden comerla</b>{no.map((x) => <p key={x.a.id}>{nombreLista(x.a)}: alergia a {x.x.map(C.nombreAlergeno).join(' y ')}</p>)}</div>}
      <Campo id="rc-n" label="Cuántos comieron" modo="numeric" valor={n} onChange={(v) => setN(soloDigitos(v, 2))} ayuda={s && asistenciaPendiente(d, s.id) ? 'Todavía no tomas asistencia: revisa el número' : undefined} />
    </Hoja>
  </>
}
/** Dirección: quejas, supervisión pendiente, documentos por vencer o raciones rechazadas. */
export function AvisoComedor() {
  const { d, ir, esPrivada } = useApp()
  const fila = (t: string, det: string, p = '') => <Fila icono={<UtensilsCrossed className="size-5" />} color="bg-peach-100 text-peach-700" titulo={t} detalle={det} derecha={flecha} onPress={() => ir('comedor', p)} />
  if (!esPrivada) {
    const niveles = C.nivelesPae(d)
    const sin = niveles.find((n) => !C.caeDe(d, n))
    if (sin) return fila(`Conforma el comité de alimentación de ${sin}, ${d.anio}`, 'Sin él no se reciben raciones', 'comite')
    const sig = niveles.find((n) => !C.caeDe(d, n, C.anioCae(d)))
    if (sig) return fila(`Conforma el comité de alimentación de ${sig}, ${C.anioCae(d)}`, 'Hasta diciembre', 'comite')
    const e = niveles.map((n) => C.entregaHoy(d, n)).find((x) => x?.estado === 'rechazada' || x?.retiran)
    return e && (e.estado === 'rechazada' || e.retiran) ? fila(e.retiran ? 'Se detuvo el reparto de raciones' : 'Hoy no se recibieron las raciones', e.motivos.at(-1)!) : null
  }
  const [q, s, doc] = [C.quejas(d).length, d.supervisiones.filter((x) => x.respuesta && !x.cierra).length, C.docsConcesion(d).find((x) => x.mal || x.pronto)]
  if (q) return fila(`${q} ${q === 1 ? 'queja' : 'quejas'} sobre la comida`, 'Toca una supervisión no programada')
  if (s) return fila('El comedor corrigió las observaciones', 'Falta tu revisión')
  return doc?.mal ? fila(`Comedor: venció ${doc.t.toLowerCase()}`, fechaMedia(doc.vence)) : null
}
