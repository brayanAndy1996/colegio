// Primeros puestos de cada salón, e imagen para que la familia comparta los tres primeros.
import { useEffect, useMemo, useState } from 'react'
import { Button, Spinner, toast } from '@heroui/react'
import { ChevronRight, Download, EyeOff, Lock, Share2, TrendingUp, Trophy } from 'lucide-react'
import { useApp } from '../store'
import * as P from '../dominio/puestos'
import { mayus } from '../dominio/base'
import { GRADO, NIVEL_NOMBRE } from '../dominio/catalogo'
import { cierreDe, dondeEstudia, lista, nombreCorto, nombrePeriodo, seccionPor, seccionesDocente, todasSecciones } from '../dominio/reglas'
import type { Alumno, Datos, Seccion } from '../dominio/tipos'
import { TAMANO, dibujar, type Formato } from '../components/Tarjeta'
import { Botonera, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const MEDALLA = ['bg-[#ffc53d] text-[#5c3d00]', 'bg-[#cfd6e4] text-[#2f3850]', 'bg-[#eaa26c] text-[#51270a]']
const Lugar = ({ n, grande }: { n: number; grande?: boolean }) => <span className={`flex shrink-0 items-center justify-center rounded-full font-extrabold tabular ${grande ? 'size-20 text-[34px]' : 'size-10'} ${MEDALLA[n - 1] ?? 'bg-lav-100 text-lav-600'}`}>{n}</span>
/** Periodos cerrados y, si hay dos o más, el acumulado del año. */
const tramos = (d: Datos, s: Seccion) => { const l = P.cerrados(d, s.id); return [...l.map((i) => ({ id: String(i), t: nombrePeriodo(d, i) })), ...(l.length > 1 ? [{ id: 'anio', t: 'En el año' }] : [])] }
const aTramo = (x: string): P.Tramo => (x === 'anio' ? 'anio' : Number(x))

export function Puestos() {
  const { rol } = useApp()
  return rol === 'apoderado' || rol === 'alumno' ? <DeFamilia /> : <DelColegio />
}

function ListaPuestos({ d, s, t, mios, colegio }: { d: Datos; s: Seccion; t: P.Tramo; mios: string[]; colegio?: boolean }) {
  const { rol } = useApp()
  const l = P.primeros(d, s.id, t).map((x) => ({ x, v: P.paraVer(d, x, mios, colegio) }))
  return (
    <ol className="flex flex-col gap-2">
      {l.map(({ x, v }) => (
        <li key={x.a.id} className={`flex items-center gap-3 rounded-[22px] p-3 ${v.mio ? 'bg-lav-100' : 'bg-white shadow-sm'}`}>
          <Lugar n={v.lugar} />
          <span className="min-w-0 flex-1"><span className={`block font-semibold leading-snug ${v.nombre ? '' : 'text-muted'}`}>{v.nombre || 'Nombre reservado'}</span>{v.mio ? <span className="block text-sm text-lav-600">{rol === 'alumno' ? 'Tú' : 'De tu familia'}</span> : v.reservado && <span className="flex items-center gap-1 text-sm text-muted"><EyeOff className="size-3.5" aria-hidden="true" /> No lo ven otras familias</span>}</span>
          {v.prom !== null ? <b className="tabular">{v.prom.toFixed(2)}</b> : <Lock className="size-4 text-muted" aria-label="Promedio reservado" />}
        </li>
      ))}
    </ol>
  )
}

// ---------- Familia y estudiante ----------
function DeFamilia() {
  const { alumno } = useApp()
  return <Pantalla encabezado={<Encabezado titulo="Primeros puestos" />}><SelectorHijo /><DeUno key={alumno!.id} a={alumno!} /></Pantalla>
}
function DeUno({ a }: { a: Alumno }) {
  const { d, dni, rol, hacer, param } = useApp()
  const s = seccionPor(d, a.seccion)!
  const ops = tramos(d, s)
  const [per, setPer] = useState(ops.some((x) => x.id === param) ? param : ops.filter((x) => x.id !== 'anio').at(-1)?.id ?? '')
  const [comparte, setComparte] = useState(false)
  const yo = rol === 'alumno'
  if (!d.config.puestos.activo) return <div className="mt-3"><Vacio>El colegio no muestra primeros puestos.</Vacio></div>
  if (!P.tienePuestos(d, s)) return <div className="mt-3"><Vacio dibujo>{P.conLetras(s) ? 'En inicial y 1.° de primaria no hay puestos. Se califica con letras y cada estudiante avanza a su ritmo.' : `El colegio no muestra puestos en ${NIVEL_NOMBRE[GRADO[s.grado].nivel].toLowerCase()}.`}</Vacio></div>
  if (!ops.length) return <div className="mt-3"><Vacio dibujo>Salen cuando se cierra el {nombrePeriodo(d, 0)} y se entregan las libretas.</Vacio></div>
  const t = aTramo(per)
  const x = P.lugarDe(d, a, t)
  const prom = P.promedioDe(d, a, t)
  const av = P.avance(d, a, t)
  const mejor = t === 'anio' ? undefined : P.mejorArea(d, a, t)
  const no = P.impideCompartir(d, a, t)
  const v = d.verPuesto[a.id]
  const total = P.primeros(d, s.id, t).length
  const nombre = a.nombres.split(' ')[0]
  return (
    <>
      <div className="mt-3"><Pastillas etiqueta="Periodo" valor={per} onChange={setPer} opciones={ops} /></div>
      {x ? (
        <div className={`mt-3 rounded-[28px] p-5 ${x.lugar <= P.COMPARTE ? 'bg-peach-100' : 'bg-lav-100'}`}>
          <div className="flex items-center gap-4"><Lugar n={x.lugar} grande /><div className="min-w-0 flex-1"><p className="text-[24px] font-extrabold leading-tight">{P.ordinal(x.lugar)} puesto</p><p className="text-sm">{yo ? 'Tu' : `${nombre}, con`} promedio {yo ? 'es ' : ''}<b className="tabular">{x.prom.toFixed(2)}</b></p>{x.con > 0 && <p className="text-sm text-muted">Comparte el puesto con {x.con} {x.con === 1 ? 'compañero' : 'compañeros'}</p>}</div></div>
          {!yo && x.lugar <= P.COMPARTE && (no ? <p className="mt-3 text-sm">{no}.</p> : <Button fullWidth size="lg" className="mt-4" onPress={() => setComparte(true)}><Share2 className="size-5" /> Compartir</Button>)}
        </div>
      ) : (
        <div className="mt-3 rounded-[28px] bg-lav-100 p-5">
          <p className="text-sm font-semibold text-lav-600">{yo ? 'Tu promedio' : `Promedio de ${nombre}`}</p>
          <p className="mt-1 text-[38px] font-extrabold leading-none tracking-tight tabular">{prom?.toFixed(2) ?? '—'}</p>
          <p className="mt-2 text-sm">{prom === null ? 'Le faltan notas en este periodo, por eso no entra en la lista.' : 'Esta vez no está entre los primeros puestos.'}</p>
          {av !== null && av !== 0 && <p className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${av > 0 ? 'text-mint-700' : 'text-peach-700'}`}>{av > 0 && <TrendingUp className="size-4" aria-hidden="true" />}{av > 0 ? `Subió ${av.toFixed(2)}` : `Bajó ${Math.abs(av).toFixed(2)}`} desde el periodo anterior</p>}
          {mejor && <p className="mt-1 text-sm">Su mejor área: <b>{mejor.t}, {mejor.n}</b></p>}
        </div>
      )}
      <Titulo>{`${total <= 3 ? 'Primeros' : 'Cinco primeros'} de ${dondeEstudia(d, a)}`}</Titulo>
      <ListaPuestos d={d} s={s} t={t} mios={[a.id]} />
      <div className={`mt-3 ${caja}`}>
        {yo ? <Interruptor titulo="Pueden ver mi nombre" descripcion="Si estás entre los primeros. Si lo apagas, tu familia no puede compartirlo" isSelected={v?.alumno !== false} onChange={(q) => hacer((y) => P.permitirPuesto(y, a.id, q, dni), q ? 'Permiso registrado' : 'Tu nombre queda reservado')} />
          : <Interruptor titulo={`Otras familias pueden ver a ${nombre}`} descripcion={`Su nombre${d.config.puestos.promedios ? ' y su promedio' : ''}, solo si está entre los primeros de su salón`} isSelected={v?.familia === true} onChange={(q) => hacer((y) => P.permitirPuesto(y, a.id, q, dni), q ? 'Permiso registrado' : 'Su nombre queda reservado')} />}
        {!yo && v?.alumno === false && <p className="mt-2 text-sm text-peach-700">{nombre} prefiere no aparecer, así que su nombre sigue reservado.</p>}
      </div>
      <p className="mt-3 text-xs text-muted">El promedio sale de las áreas de la libreta, sin la conducta. Con el mismo promedio se comparte el puesto. Si una nota se rectifica, el puesto se calcula otra vez.</p>
      {comparte && <Compartir a={a} t={t} cerrar={() => setComparte(false)} />}
    </>
  )
}

// ---------- Compartir ----------
function Compartir({ a, t, cerrar }: { a: Alumno; t: P.Tramo; cerrar: () => void }) {
  const { d, nombreColegio } = useApp()
  const x = P.lugarDe(d, a, t)!
  const [formato, setFormato] = useState<Formato>('historia')
  const [nombre, setNombre] = useState<'corto' | 'completo'>('corto')
  const [prom, setProm] = useState(false)
  const [img, setImg] = useState<{ url: string; archivo: File } | null>(null)
  const [ayuda, setAyuda] = useState(false)
  const mayor = P.edadHoy(d, a) >= 14
  const e = useMemo(() => ({ lugar: x.lugar, puesto: `${P.ordinal(x.lugar)} puesto`, nombre: nombre === 'corto' ? a.nombres.split(' ')[0] : nombreCorto(a), seccion: dondeEstudia(d, a), periodo: t === 'anio' ? `Año ${d.anio}` : `${nombrePeriodo(d, t)} ${d.anio}`, ...(prom ? { promedio: x.prom.toFixed(2) } : {}), colegio: nombreColegio, logo: d.config.logo }), [x.lugar, x.prom, nombre, prom, a, d, t, nombreColegio])
  // La imagen se prepara antes: el teléfono solo deja compartir justo al tocar el botón
  useEffect(() => {
    let vivo = true
    setImg(null)
    void dibujar(e, formato).then((c) => c.toBlob((b) => { if (vivo && b) setImg({ url: c.toDataURL('image/png'), archivo: new File([b], `puesto-${formato}.png`, { type: 'image/png' }) }) }, 'image/png'))
    return () => { vivo = false }
  }, [e, formato])
  const guardar = () => { const l = document.createElement('a'); l.href = img!.url; l.download = img!.archivo.name; l.click(); setAyuda(true); toast.success('Imagen guardada', { description: 'Búscala en tus fotos o descargas.' }) }
  const compartir = async () => {
    const f = { files: [img!.archivo] }
    if (!navigator.canShare?.(f)) { setAyuda(true); return }
    try { await navigator.share(f) } catch (q) { if ((q as Error).name !== 'AbortError') setAyuda(true) }
  }
  const [w, h] = TAMANO[formato]
  return (
    <Hoja abierta cerrar={cerrar} titulo="Compartir el logro" detalle="Elige la red en el menú de tu teléfono" pie={<><Button size="lg" variant="secondary" className="flex-1" isDisabled={!img} onPress={guardar}><Download className="size-5" /> Guardar</Button><Button size="lg" className="flex-1" isDisabled={!img} onPress={() => void compartir()}><Share2 className="size-5" /> Compartir</Button></>}>
      <div className="mx-auto flex w-full shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-lav-50" style={{ maxWidth: formato === 'historia' ? '13rem' : '17rem', aspectRatio: `${w} / ${h}` }}>{img ? <img src={img.url} alt={`${e.puesto}: ${e.nombre}, ${e.seccion}, ${e.periodo}. ${e.colegio}`} className="block size-full" /> : <Spinner size="sm" />}</div>
      {ayuda && <p className="rounded-2xl bg-sky-100 p-3 text-sm" role="status">Aquí no se abre el menú del teléfono. Guarda la imagen, o mantenla presionada, y súbela a WhatsApp, Facebook o Instagram.</p>}
      <Botonera etiqueta="Para" cols={2} valor={formato} onChange={setFormato} opciones={[{ id: 'historia', t: 'Estado o historia' }, { id: 'publicacion', t: 'Publicación o chat' }]} />
      <Botonera etiqueta="Nombre" cols={2} valor={nombre} onChange={setNombre} opciones={[{ id: 'corto', t: a.nombres.split(' ')[0] }, { id: 'completo', t: nombreCorto(a) }]} />
      <Interruptor titulo="Mostrar su promedio" isSelected={prom} onChange={setProm} />
      <p className="rounded-2xl bg-lav-50 p-3 text-sm text-muted">No lleva foto, DNI ni datos de otros estudiantes. Una vez publicada, cualquiera puede copiarla.{mayor ? ` ${a.nombres.split(' ')[0]} ya tiene 14 años: pregúntale antes de publicarla.` : ''}</p>
    </Hoja>
  )
}

// ---------- Docente y dirección ----------
function DelColegio() {
  const { d, rol, dni, sede, ir } = useApp()
  const l = (rol === 'docente' ? seccionesDocente(d, dni) : todasSecciones(d).filter((s) => sede === 'todas' || s.sede === sede)).filter((s) => P.tienePuestos(d, s))
  const [sid, setSid] = useState((rol === 'docente' ? l.find((s) => s.tutor === dni) : undefined)?.id ?? l[0]?.id ?? '')
  const s = l.find((x) => x.id === sid) ?? l[0]
  const ops = s ? tramos(d, s) : []
  const [per, setPer] = useState('')
  const p = ops.some((x) => x.id === per) ? per : ops.filter((x) => x.id !== 'anio').at(-1)?.id ?? ''
  const primeros = s && p ? P.primeros(d, s.id, aTramo(p)) : []
  const oculta = primeros.filter((x) => !P.visible(d, x.a)).length
  const varias = d.config.sedes.length > 1
  return (
    <Pantalla encabezado={<Encabezado titulo="Primeros puestos" />}>
      {!s ? <Vacio dibujo>{!d.config.puestos.activo ? 'Están apagados en Configuración.' : rol === 'docente' ? 'En tus secciones se califica con letras: no hay puestos.' : 'Ningún salón de esta sede tiene puestos.'}</Vacio> : <>
        <Elegir label="Sección" valor={s.id} onChange={setSid} opciones={l.map((x) => ({ id: x.id, t: `${x.nombre} · ${NIVEL_NOMBRE[GRADO[x.grado].nivel]}`, d: varias ? d.config.sedes.find((y) => y.id === x.sede)?.nombre : undefined }))} />
        {ops.length ? <><div className="mt-3"><Pastillas etiqueta="Periodo" valor={p} onChange={setPer} opciones={ops} /></div>
          <div className="mt-3"><ListaPuestos d={d} s={s} t={aTramo(p)} mios={[]} colegio /></div>
          <p className="mt-3 text-sm text-muted">{primeros.length} de {lista(d, s.id).length} estudiantes.{oculta > 0 ? ` ${oculta === 1 ? 'Una familia no quiere' : `${oculta} familias no quieren`} que otras vean su nombre: no lo publiques ni lo leas en voz alta.` : ''}</p></> : <div className="mt-3"><Vacio>Salen al cerrar el {nombrePeriodo(d, 0)}.</Vacio></div>}
      </>}
      {rol === 'direccion' && <Button fullWidth variant="secondary" className="mt-4 bg-white shadow-sm" onPress={() => ir('configuracion')}>Cambiar qué se muestra</Button>}
    </Pantalla>
  )
}

// ---------- Avisos ----------
/** En el inicio de la familia, los días después de las libretas. */
export function AvisoPuestos() {
  const { d, hijos, ir, ver } = useApp()
  const l = hijos.flatMap((a) => { const t = P.reciente(d, a); const x = t === null ? null : P.lugarDe(d, a, t); return x ? [{ a, t: t!, x }] : [] })
  return <>{l.map(({ a, t, x }) => <Fila key={a.id} icono={<Trophy className="size-5" />} color="bg-peach-100 text-peach-700" titulo={x.lugar <= P.COMPARTE ? `${a.nombres.split(' ')[0]}: ${P.ordinal(x.lugar)} puesto` : `${a.nombres.split(' ')[0]} está entre los primeros`} detalle={`${mayus(nombrePeriodo(d, t))}${x.lugar <= P.COMPARTE ? '. Puedes compartirlo' : ''}`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => { ver({ hijo: a.id }); ir('puestos') }} />)}</>
}
/** En Notas, junto a la libreta. */
export function EnlacePuestos({ a, per }: { a: Alumno; per: number }) {
  const { d, ir } = useApp()
  if (!P.tienePuestos(d, seccionPor(d, a.seccion)!) || !cierreDe(d, per, a.seccion)) return null
  const x = P.lugarDe(d, a, per)
  return <div className="mt-2"><Fila icono={<Trophy className="size-5" />} color="bg-peach-100 text-peach-700" titulo="Primeros puestos" detalle={x ? `${P.ordinal(x.lugar)} puesto de su salón` : 'Los cinco primeros de su salón'} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => ir('puestos', String(per))} /></div>
}
