// Biblioteca y Banco del Libro: la familia reserva, lee y cuida los textos; secretaría atiende el mostrador; el docente anima la lectura y recibe los textos.
import { useMemo, useState, type ReactNode } from 'react'
import { Button, Chip, SearchField } from '@heroui/react'
import { Bell, BookHeart, BookOpen, BookPlus, Check, ChevronRight, FileText, HandHeart, Library, Plus, Star, Wrench } from 'lucide-react'
import { useApp } from '../store'
import * as B from '../dominio/biblioteca'
import * as T from '../dominio/textos'
import { fechaMedia, mayus, relativa, sinTildes } from '../dominio/base'
import { GRADO, NIVELES, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { DIAS_PRESTAMO } from '../dominio/servicios'
import { alumnoPor, alumnosDelAnio, dondeEstudia, gradoDe, nombreCorto, nombreLista, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { Condicion, Libro, Nivel, Prestamo } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Botonera, BuscarAlumno, Campo, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorHijo, TONO, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const blanco = 'bg-white shadow-sm'
const Portada = ({ libro }: { libro: Libro }) => { const t = TONO[libro.color]; return <span className={`relative flex h-16 w-12 shrink-0 items-end overflow-hidden rounded-lg ${t.suave}`} aria-hidden="true"><span className={`absolute inset-y-0 left-0 w-2 ${t.solido}`} /><span className={`mb-2 ml-3.5 mr-1.5 h-1.5 flex-1 rounded-full ${t.solido} opacity-60`} /></span> }
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
const COLOR_COND: Record<Condicion, 'success' | 'accent' | 'warning' | 'danger'> = { A: 'success', B: 'accent', C: 'warning', D: 'danger' }
const Cond = ({ c }: { c: Condicion }) => <Chip size="sm" variant="soft" color={COLOR_COND[c]}>{c} · {T.CONDICION[c].t}</Chip>

export function Biblioteca() {
  const { rol } = useApp()
  return rol === 'docente' ? <Docente /> : rol === 'secretaria' || rol === 'direccion' ? <Gestion /> : <Familia />
}

// ---------- Familia y alumno ----------
type VistaF = 'libros' | 'textos' | 'lecturas'
function Familia() {
  const { d, alumno, param, ver } = useApp()
  const a = alumno!
  const con = T.textosDe(d, gradoDe(d, a).id).length > 0
  const vista: VistaF = param === 'textos' && con ? 'textos' : param === 'lecturas' ? 'lecturas' : 'libros'
  const pend = T.textosAlumno(d, a).filter((x) => x.e === 'por confirmar').length
  return (
    <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}>
      <SelectorHijo />
      <div className="mt-3"><Pastillas etiqueta="Ver" valor={vista} onChange={(v) => ver({ param: v === 'libros' ? '' : v })} opciones={[{ id: 'libros', t: 'Libros' }, ...(con ? [{ id: 'textos' as const, t: pend ? `Textos (${pend})` : 'Textos' }] : []), { id: 'lecturas', t: 'Lecturas' }]} /></div>
      <div className="mt-3">{vista === 'libros' ? <Libros key={a.id} /> : vista === 'textos' ? <TextosFamilia key={a.id} /> : <Lecturas key={a.id} />}</div>
    </Pantalla>
  )
}
function Buscador({ q, setQ, cat, setCat }: { q: string; setQ: (v: string) => void; cat: string; setCat: (v: string) => void }) {
  const { d } = useApp()
  return (
    <>
      <SearchField fullWidth value={q} onChange={setQ} aria-label="Buscar libro"><SearchField.Group className="h-12 bg-white"><SearchField.SearchIcon /><SearchField.Input placeholder="Título o autor" className="text-base" /><SearchField.ClearButton /></SearchField.Group></SearchField>
      <div className="mt-3"><Pastillas etiqueta="Categoría" valor={cat} onChange={setCat} opciones={['Todos', ...new Set(B.catalogo(d).map((l) => l.categoria))].map((c) => ({ id: c, t: c }))} /></div>
    </>
  )
}
const filtra = (l: Libro[], q: string, cat: string) => l.filter((x) => (cat === 'Todos' || x.categoria === cat) && sinTildes(`${x.titulo} ${x.autor}`).includes(sinTildes(q)))
function Libros() {
  const { d, alumno, hacer } = useApp()
  const a = alumno!
  const sede = seccionPor(d, a.seccion)!.sede
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todos')
  const [perdio, setPerdio] = useState('')
  const [txt, setTxt] = useState('')
  const mios = B.suyos(d, a.id)
  const espera = d.colaLibros.filter((x) => x.alumno === a.id)
  const falta = B.perdidos(d).filter((p) => p.alumno === a.id)
  const rec = B.recomendadosPara(d, a)
  const ver = filtra(B.catalogoDe(d, a), q, cat)
  const tarjeta = (l: Libro, nota?: ReactNode) => {
    const n = B.libres(d, l, sede)
    return (
      <div key={l.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-sm"><Portada libro={l} />
        <div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{l.titulo}</p><p className="truncate text-sm text-muted">{l.autor}</p>{nota}<p className={`text-sm font-semibold ${l.sala ? 'text-muted' : n > 0 ? 'text-mint-700' : 'text-coral-700'}`}>{l.sala ? 'Se lee en la biblioteca' : n > 0 ? `${n} de ${B.ejemplaresDe(d, l, sede)} disponibles` : 'Todos prestados'}</p></div>
        {mios.some((p) => p.libro === l.id) ? <Chip size="sm" variant="soft" color="success">Lo tienes</Chip> : espera.some((x) => x.libro === l.id) ? <Chip size="sm" variant="soft" color="accent">En espera</Chip>
          : !l.sala && (n > 0 ? <Button size="sm" variant="secondary" onPress={() => hacer((x) => B.reservar(x, a.id, l.id), 'Libro reservado', `Recógelo en ${B.DIAS_RECOGER} días hábiles`)}>Reservar</Button> : <Button size="sm" variant="secondary" onPress={() => hacer((x) => B.esperar(x, a.id, l.id), 'Estás en la lista', 'Te avisamos cuando lo devuelvan')}>Avísame</Button>)}
      </div>
    )
  }
  return (
    <>
      {falta.map((p) => <p key={p.id} className="mb-2 rounded-[22px] bg-peach-100 p-3.5 text-sm text-peach-700"><b>Falta reponer {B.libroPor(d, p.libro).titulo}.</b> Lleva el mismo libro o uno parecido; puede ser usado. No se cobra multa.</p>)}
      <Titulo>Préstamos</Titulo>
      <div className="flex flex-col gap-2">
        {!mios.length && !espera.length && <Vacio>Sin libros prestados ni reservados.</Vacio>}
        {mios.map((p) => {
          const l = B.libroPor(d, p.libro)
          const tarde = B.vencido(d, p)
          return (
            <div key={p.id} className={`rounded-[24px] p-4 ${tarde ? 'bg-coral-100' : 'bg-lav-100'}`}>
              <div className="flex items-center gap-3"><Portada libro={l} /><div className="min-w-0 flex-1"><p className="font-bold leading-snug">{l.titulo}</p><p className={`text-sm ${tarde ? 'font-semibold text-coral-700' : 'text-muted'}`}>{p.estado === 'reservado' ? `Recógelo hasta ${relativa(p.vence, d.hoy)}` : tarde ? `Venció ${relativa(p.vence, d.hoy)}` : `Devuélvelo ${relativa(p.vence, d.hoy)}`}</p></div></div>
              <div className="mt-3 flex gap-2">{p.estado === 'reservado' ? <Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((x) => B.cancelar(x, p.id), 'Reserva cancelada')}>Cancelar</Button> : <>{!p.renovado && !tarde && <Button size="sm" onPress={() => hacer((x) => B.renovar(x, p.id), 'Préstamo renovado', () => `${DIAS_PRESTAMO} días más`)}>Renovar</Button>}<Button size="sm" variant="ghost" onPress={() => { setPerdio(p.id); setTxt('') }}>Se perdió</Button></>}</div>
            </div>
          )
        })}
        {espera.map((x) => <Fila key={x.libro} icono={<Bell className="size-5" />} titulo={B.libroPor(d, x.libro).titulo} detalle={`${B.enEspera(d, x.libro, sede).findIndex((y) => y.alumno === a.id) + 1}.° en la lista de espera`} derecha={<Button size="sm" variant="ghost" onPress={() => hacer((y) => B.dejarEspera(y, a.id, x.libro), 'Saliste de la lista')}>Quitar</Button>} />)}
      </div>
      {rec.length > 0 && <><Titulo>Recomendados</Titulo><div className="flex flex-col gap-2">{rec.map((x) => tarjeta(B.libroPor(d, x.libro), <p className="my-1 text-sm">{x.motivo} <span className="text-muted">{quien(x.por)}</span></p>))}</div></>}
      <Titulo>Catálogo</Titulo>
      <Buscador q={q} setQ={setQ} cat={cat} setCat={setCat} />
      <div className="mt-3 flex flex-col gap-2">{ver.length ? ver.map((l) => tarjeta(l)) : <Vacio>No encontramos ese libro.</Vacio>}</div>
      <p className="mt-3 text-sm text-muted">Hasta {B.MAXIMO} libros a la vez, {DIAS_PRESTAMO} días cada uno y una renovación si nadie lo espera.</p>
      <Hoja abierta={!!perdio} cerrar={() => setPerdio('')} titulo="El libro se perdió" detalle="Se repone con otro igual o parecido, nuevo o usado. No hay multa." pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => B.perder(x, perdio, txt), 'Avisamos a la biblioteca')) setPerdio('') }}>Avisar</Button>}><Campo id="bl-p" area label="Qué pasó" valor={txt} onChange={setTxt} /></Hoja>
    </>
  )
}
const GUSTO = ['No me gustó', 'Poco', 'Bien', 'Mucho', 'Me encantó']
const Estrellas = ({ n }: { n: number }) => <span className="flex gap-0.5" role="img" aria-label={GUSTO[n - 1]}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`size-4 ${i <= n ? 'fill-peach-400 text-peach-400' : 'text-lav-200'}`} aria-hidden="true" />)}</span>
function Lecturas() {
  const { d, alumno, hacer } = useApp()
  const a = alumno!
  const l = B.leidos(d, a.id)
  const [id, setId] = useState('')
  const [f, setF] = useState({ g: '', t: '' })
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-[32px] font-extrabold leading-none">{l.length}</p><p className="mt-1.5 text-sm text-muted">{l.length === 1 ? 'libro leído' : 'libros leídos'} de la biblioteca en {d.anio}</p></div>
      <div className="mt-3 flex flex-col gap-2">{l.map((p) => { const x = B.libroPor(d, p.libro); return <div key={p.id} className={caja}><div className="flex items-center gap-3"><Portada libro={x} /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{x.titulo}</p><p className="text-sm text-muted">{mayus(fechaMedia(p.cierra!))}</p>{p.gusto && <span className="mt-1 block"><Estrellas n={p.gusto} /></span>}</div>{!p.gusto && <Button size="sm" onPress={() => { setId(p.id); setF({ g: '', t: '' }) }}>Opinar</Button>}</div>{p.opinion && <p className="mt-2 text-sm">{p.opinion}</p>}</div> })}{!l.length && <Vacio>Aquí aparecerán los libros que devuelva.</Vacio>}</div>
      <p className="mt-3 text-sm text-muted">Lo ve también quien enseña a {a.nombres}, para recomendarle lecturas.</p>
      <Hoja abierta={!!id} cerrar={() => setId('')} titulo="¿Qué te pareció?" detalle={id ? B.libroPor(d, d.prestamos.find((p) => p.id === id)!.libro).titulo : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => B.opinar(x, id, +f.g, f.t), 'Gracias por contarlo')) setId('') }}>Guardar</Button>}>
        <Botonera etiqueta="Me gustó" cols={3} valor={f.g} onChange={(g) => setF({ ...f, g })} opciones={GUSTO.map((t, i) => ({ id: String(i + 1), t }))} />
        <Campo id="bl-o" area opcional label="Qué parte recuerdas" valor={f.t} onChange={(t) => setF({ ...f, t })} />
      </Hoja>
    </>
  )
}
const Condiciones = ({ valor, onChange, etiqueta, sinD, conPerdido }: { valor: string; onChange: (v: string) => void; etiqueta: string; sinD?: boolean; conPerdido?: boolean }) => (
  <div>
    <p className="mb-2 text-sm font-medium">{etiqueta}</p>
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={etiqueta}>{[...T.CONDICIONES.filter((c) => !sinD || c !== 'D').map((c) => ({ id: c as string, t: `${c}. ${T.CONDICION[c].t}`, que: T.CONDICION[c].que })), ...(conPerdido ? [{ id: 'perdido', t: 'No lo devolvió', que: 'Queda por aclarar con la familia' }] : [])].map((c) => <button key={c.id} type="button" role="radio" aria-checked={valor === c.id} onClick={() => onChange(c.id)} className={`rounded-2xl px-3.5 py-2.5 text-left ${valor === c.id ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}><span className="block text-sm font-semibold">{c.t}</span><span className={`block text-sm ${valor === c.id ? 'text-white/85' : 'text-muted'}`}>{c.que}</span></button>)}</div>
  </div>
)
function TextosFamilia() {
  const { d, alumno, esPrivada, yo, rol, hacer } = useApp()
  const a = alumno!
  const l = T.textosAlumno(d, a)
  const sede = seccionPor(d, a.seccion)!.sede
  const [rep, setRep] = useState('')
  const [ofr, setOfr] = useState('')
  const [f, setF] = useState({ que: 'pérdida', texto: '', c: 'B' })
  const [doc, setDoc] = useState<Doc | null>(null)
  const { abre, cierra } = T.fechaDevolucion(d)
  const familia = rol === 'apoderado'
  return (
    <>
      <p className="text-[15px] text-muted">{esPrivada ? `Los textos de ${GRADO[gradoDe(d, a).id].nombre} se eligieron con las familias. Pueden ser nuevos, usados o del banco del colegio.` : 'El Minedu presta los textos y se devuelven en diciembre para otros alumnos. No se escribe en ellos.'}</p>
      <div className="mt-3 flex flex-col gap-2">{l.map(({ t, x, e }) => {
        const ped = d.pedidosTexto.find((p) => p.alumno === a.id && p.texto === t.id && p.estado === 'enviado')
        const da = d.pedidosTexto.find((p) => p.alumno === a.id && p.texto === t.id && p.tipo === 'ofrece' && p.estado === 'aceptado')
        const n = esPrivada ? T.enBanco(d, sede, t) : 0
        return (
          <div key={t.id} className={caja}>
            <div className="flex items-start justify-between gap-2"><div><p className="font-semibold leading-snug">{t.titulo}</p><p className="text-sm text-muted">{x ? `Código ${x.codigo}` : esPrivada ? (ped?.tipo === 'pide' ? 'Pedido al banco' : da ? 'Lo diste al banco' : `Propio · ${n} en el banco`) : 'Por entregar'}</p></div>{x && <Cond c={x.final && x.final !== 'perdido' ? x.final : x.condicion} />}</div>
            {t.tipo === 'cuaderno' && x && <p className="mt-2 text-sm text-muted">Se escribe en él y se queda contigo.</p>}
            {e === 'por confirmar' && familia && <div className="mt-3 rounded-2xl bg-peach-100 p-3"><p className="text-sm text-peach-700">¿Llegó en ese estado? {T.CONDICION[x!.condicion].que}.</p><Button size="sm" className="mt-2" onPress={() => hacer((y) => T.confirmar(y, a.id, t.id), 'Gracias por confirmar')}><Check className="size-4" /> Sí, así llegó</Button></div>}
            {x?.reporte && !x.reporte.antes && <p className="mt-2 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><b>Reporte de {x.reporte.que}.</b> {x.reporte.direccion ? (x.reporte.llega ? `La UGEL lo repone hacia el ${fechaMedia(x.reporte.llega)}.` : 'Puedes traer uno usado; no tiene que ser nuevo.') : 'Espera la firma de dirección.'}</p>}
            {x?.final && <p className="mt-2 text-sm text-muted">{x.final === 'perdido' ? 'No se devolvió. Si se perdió, repórtalo en secretaría.' : `Devuelto el ${fechaMedia(x.devuelto!)}.`}</p>}
            {familia && <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
              {x && !x.final && t.tipo === 'texto' && (!x.reporte || x.reporte.antes) && <Button size="sm" variant="ghost" onPress={() => { setRep(t.id); setF({ que: 'pérdida', texto: '', c: 'B' }) }}>Se perdió o dañó</Button>}
              {x?.reporte && <Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'reporte-texto', alumno: a.id, texto: t.id })}><FileText className="size-4" /> Reporte</Button>}
              {esPrivada && !x && !ped && !da && n > 0 && <Button size="sm" onPress={() => hacer((y) => T.pedirTexto(y, a.id, t.id), 'Pedido enviado', 'Secretaría te avisa cuándo recogerlo')}>Pedir del banco</Button>}
              {esPrivada && !x && !ped && !da && d.hoy >= abre && <Button size="sm" variant="secondary" onPress={() => { setOfr(t.id); setF({ que: '', texto: '', c: 'B' }) }}><HandHeart className="size-4" /> Dar al banco</Button>}
            </div>}
          </div>
        )
      })}</div>
      {familia && T.paraDar(d, a).length > 0 && <><Titulo>¿Guardas los del año pasado?</Titulo><div className="flex flex-col gap-2">{T.paraDar(d, a).map((t) => <Fila key={t.id} titulo={t.titulo} detalle="Puede servirle a otra familia" derecha={<Button size="sm" variant="secondary" onPress={() => { setOfr(t.id); setF({ que: '', texto: '', c: 'B' }) }}><HandHeart className="size-4" /> Dar</Button>} />)}</div></>}
      <p className="mt-3 text-sm text-muted">{l.some((x) => x.x && x.t.tipo === 'texto') ? `Se devuelven del ${fechaMedia(abre)} al ${fechaMedia(cierra)}. ` : ''}{esPrivada ? 'El colegio no puede exigir textos nuevos ni de un solo uso.' : 'Si falta alguno, no se retiene la libreta ni otro documento.'}</p>
      <Hoja abierta={!!rep} cerrar={() => setRep('')} titulo="Reportar un texto" detalle={rep ? T.textoPor(d, rep).titulo : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => T.reportar(y, a.id, rep, { que: f.que as 'pérdida', texto: f.texto }, `${yo.nombres} ${yo.apellidos}`), 'Reporte firmado', 'Dirección lo revisa y busca otro ejemplar')) setRep('') }}>Firmar y enviar</Button>}>
        <Botonera etiqueta="Qué pasó" cols={2} valor={f.que} onChange={(que) => setF({ ...f, que })} opciones={[{ id: 'pérdida', t: 'Se perdió' }, { id: 'deterioro', t: 'Ya no se puede usar' }]} />
        <Campo id="tx-r" area label="Cuéntanos" valor={f.texto} onChange={(texto) => setF({ ...f, texto })} />
      </Hoja>
      <Hoja abierta={!!ofr} cerrar={() => setOfr('')} titulo="Dar un texto al banco" detalle={ofr ? `${T.textoPor(d, ofr).titulo}. Lo usará otra familia, sin costo.` : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => T.ofrecerTexto(y, a.id, ofr, f.c as Condicion), 'Ofrecimiento enviado', 'Llévalo a secretaría')) setOfr('') }}>Ofrecer</Button>}><Condiciones sinD etiqueta="En qué estado está" valor={f.c} onChange={(c) => setF({ ...f, c })} /></Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

// ---------- Secretaría y dirección ----------
type VistaG = 'mostrador' | 'textos' | 'catalogo'
function Gestion() {
  const { d, param, ver, sede: s0, multiSede } = useApp()
  const vista: VistaG = param === 'textos' || param === 'catalogo' ? param : 'mostrador'
  const [sede, setSede] = useState(s0 === 'todas' ? d.config.sedes[0].id : s0)
  const n = T.reportes(d).filter((x) => !x.x.reporte!.direccion).length + T.pedidos(d).length
  return (
    <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={(v) => ver({ param: v === 'mostrador' ? '' : v })} opciones={[{ id: 'mostrador', t: 'Mostrador' }, { id: 'textos', t: n ? `Textos (${n})` : 'Textos' }, { id: 'catalogo', t: 'Catálogo' }]} />
      {multiSede && <div className="mt-3"><Elegir compacto label="Local" className="w-44" valor={sede} onChange={setSede} opciones={d.config.sedes.map((s) => ({ id: s.id, t: s.nombre }))} /></div>}
      <div className="mt-3">{vista === 'mostrador' ? <Mostrador key={sede} sede={sede} /> : vista === 'textos' ? <TextosGestion key={sede} sede={sede} /> : <Catalogo key={sede} sede={sede} />}</div>
    </Pantalla>
  )
}
function Mostrador({ sede }: { sede: string }) {
  const { d, hacer } = useApp()
  const [dev, setDev] = useState<Prestamo | null>(null)
  const [f, setF] = useState({ como: 'bien', nota: '' })
  const [prestar, setPrestar] = useState(false)
  const [al, setAl] = useState('')
  const [lib, setLib] = useState('')
  const [todos, setTodos] = useState(false)
  const [rep, setRep] = useState('')
  const l = B.enMostrador(d, sede)
  const res = l.filter((p) => p.estado === 'reservado')
  const tarde = l.filter((p) => B.vencido(d, p))
  const pre = l.filter((p) => p.estado === 'prestado' && !B.vencido(d, p))
  const enSede = (x: string) => { const a = alumnoPor(d, x); return !!a && seccionPor(d, a.seccion)?.sede === sede }
  const perd = B.perdidos(d).filter((p) => enSede(p.alumno))
  const arreglo = Object.entries(d.porReparar).filter(([k, l]) => l.length > 0 && k.startsWith(`${sede}|`)).map(([k, l]) => [k, l.length] as const)
  const fuera = B.librosDeSalidas(d).filter((p) => enSede(p.alumno))
  const deQuien = (p: Prestamo) => { const a = alumnoPor(d, p.alumno)!; return `${nombreCorto(a)}, ${dondeEstudia(d, a)}` }
  const fila = (p: Prestamo) => <div key={p.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-sm"><Portada libro={B.libroPor(d, p.libro)} /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{B.libroPor(d, p.libro).titulo}</p><p className="text-sm text-muted">{deQuien(p)}</p><p className={`text-sm ${B.vencido(d, p) ? 'font-semibold text-coral-700' : 'text-muted'}`}>{p.estado === 'reservado' ? `Guardado hasta ${relativa(p.vence, d.hoy)}` : B.vencido(d, p) ? `Venció ${relativa(p.vence, d.hoy)}` : `Devuelve ${relativa(p.vence, d.hoy)}`}</p></div>{p.estado === 'reservado' ? <Button size="sm" onPress={() => hacer((x) => B.entregar(x, p.id), 'Libro entregado', `${DIAS_PRESTAMO} días`)}>Entregar</Button> : <Button size="sm" variant="secondary" onPress={() => { setDev(p); setF({ como: 'bien', nota: '' }) }}>Devolvió</Button>}</div>
  return (
    <>
      <div className="grid grid-cols-3 gap-2.5">{([['Prestados', pre.length + tarde.length, 'bg-lav-100 text-lav-600'], ['Por recoger', res.length, 'bg-mint-100 text-mint-700'], ['Vencidos', tarde.length, 'bg-coral-100 text-coral-700']] as const).map(([t, n, c]) => <div key={t} className={`rounded-[22px] p-3.5 ${c}`}><p className="text-2xl font-extrabold text-ink">{n}</p><p className="text-sm font-semibold">{t}</p></div>)}</div>
      <Button fullWidth size="lg" className="mt-3" onPress={() => { setPrestar(true); setAl(''); setLib('') }}><BookPlus className="size-5" /> Prestar un libro</Button>
      {res.length > 0 && <><Titulo>Por recoger</Titulo><div className="flex flex-col gap-2">{res.map(fila)}</div></>}
      {tarde.length > 0 && <><Titulo>Vencidos</Titulo><div className="flex flex-col gap-2">{tarde.map(fila)}</div><Button fullWidth variant="secondary" className={`mt-2 ${blanco}`} onPress={() => hacer((x) => B.recordar(x, tarde.map((p) => p.id)), 'Recordatorio enviado', (n) => `${n} ${n === 1 ? 'familia' : 'familias'}`)}><Bell className="size-4" /> Recordar a todos</Button></>}
      {fuera.length > 0 && <><Titulo>De quienes se fueron</Titulo><div className="flex flex-col gap-2">{fuera.map(fila)}</div><p className="mt-2 text-sm text-muted">No se retiene ningún documento por un libro.</p></>}
      {perd.length > 0 && <><Titulo>Por reponer</Titulo><div className="flex flex-col gap-2">{perd.map((p) => <Fila key={p.id} titulo={B.libroPor(d, p.libro).titulo} detalle={`${deQuien(p)}. ${p.nota}`} derecha={<Button size="sm" onPress={() => { setRep(p.id); setF({ como: '', nota: B.libroPor(d, p.libro).titulo }) }}>Repuso</Button>} />)}</div></>}
      {arreglo.length > 0 && <><Titulo>Por reparar</Titulo><div className="flex flex-col gap-2">{arreglo.map(([k, n]) => { const x = B.libroPor(d, k.split('|')[1]); return <div key={k} className={caja}><p className="flex items-center gap-2 font-semibold"><Wrench className="size-4 text-peach-700" aria-hidden="true" />{x.titulo}</p><p className="text-sm text-muted">{n} {n === 1 ? 'ejemplar' : 'ejemplares'}</p><div className="mt-2 flex gap-2"><Button size="sm" onPress={() => hacer((y) => B.reparar(y, sede, x.id, true), 'Vuelve al estante')}>Reparado</Button><Button size="sm" variant="ghost" onPress={() => hacer((y) => B.reparar(y, sede, x.id, false), 'Ejemplar retirado')}>No se pudo</Button></div></div> })}</div></>}
      <Titulo>Prestados</Titulo>
      <div className="flex flex-col gap-2">{(todos ? pre : pre.slice(0, 6)).map(fila)}{!pre.length && <Vacio>Ningún libro prestado.</Vacio>}</div>
      {pre.length > 6 && <Button fullWidth variant="ghost" className="mt-1" onPress={() => setTodos(!todos)}>{todos ? 'Ver menos' : `Ver los ${pre.length}`}</Button>}
      <Hoja abierta={!!dev} cerrar={() => setDev(null)} titulo="Recibir el libro" detalle={dev ? `${B.libroPor(d, dev.libro).titulo}, de ${nombreCorto(alumnoPor(d, dev.alumno)!)}` : ''} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => B.devolver(x, dev!.id, f.como as 'bien', f.nota), 'Libro devuelto')) setDev(null) }}>Recibir</Button>}>
        <Botonera etiqueta="Cómo vuelve" cols={2} valor={f.como} onChange={(como) => setF({ ...f, como })} opciones={[{ id: 'bien', t: 'En buen estado' }, { id: 'dañado', t: 'Con daño' }]} />
        {f.como === 'dañado' && <Campo id="mo-n" area label="Qué daño tiene" valor={f.nota} onChange={(nota) => setF({ ...f, nota })} ayuda="La familia lo verá. No se cobra" />}
      </Hoja>
      <Hoja abierta={!!rep} cerrar={() => setRep('')} titulo="Con qué se repuso" detalle="El mismo libro o uno parecido, nuevo o usado" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => B.reponer(x, rep, f.nota), 'Libro repuesto')) setRep('') }}>Guardar</Button>}><Campo id="mo-r" label="Título" valor={f.nota} onChange={(nota) => setF({ ...f, nota })} /></Hoja>
      <Hoja abierta={prestar} cerrar={() => setPrestar(false)} titulo="Prestar un libro" pie={<Button fullWidth size="lg" isDisabled={!al || !lib} onPress={() => { if (hacer((x) => B.prestar(x, al, lib), 'Libro prestado', `${DIAS_PRESTAMO} días`)) setPrestar(false) }}>Prestar</Button>}>
        <BuscarAlumno alumnos={alumnosDelAnio(d).filter((a) => enSede(a.id))} valor={al} onChange={(x) => { setAl(x); setLib('') }} etiqueta="Alumno (carné)" />
        {al && <Elegir label="Libro" valor={lib} onChange={setLib} opciones={B.catalogoDe(d, alumnoPor(d, al)!).filter((x) => !x.sala && B.libres(d, x, sede) > 0).map((x) => ({ id: x.id, t: x.titulo, d: `${B.libres(d, x, sede)} disponibles` }))} />}
      </Hoja>
    </>
  )
}
function Catalogo({ sede }: { sede: string }) {
  const { d, rol, hacer } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todos')
  const [nuevo, setNuevo] = useState(false)
  const vacio = { titulo: '', autor: '', categoria: 'Literatura', niveles: 'primaria', n: '3' }
  const [f, setF] = useState(vacio)
  const l = filtra(B.catalogo(d), q, cat).filter((x) => B.ejemplaresDe(d, x, sede) > 0)
  const total = B.catalogo(d).reduce((n, x) => n + B.ejemplaresDe(d, x, sede), 0)
  return (
    <>
      <p className="mb-3 text-sm text-muted">{total} ejemplares de {B.catalogo(d).filter((x) => B.ejemplaresDe(d, x, sede) > 0).length} títulos.</p>
      <Buscador q={q} setQ={setQ} cat={cat} setCat={setCat} />
      <div className="mt-3 flex flex-col gap-2">{l.map((x) => { const e = B.enEspera(d, x.id, sede).length; return <div key={x.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-sm"><Portada libro={x} /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{x.titulo}</p><p className="text-sm text-muted">{x.autor}</p><p className="text-sm text-muted">{x.niveles.map((n) => NIVEL_NOMBRE[n]).join(' y ')}{e ? ` · ${e} en espera` : ''}</p></div><p className="shrink-0 text-right text-sm text-muted"><b className="block text-lg text-ink">{B.libres(d, x, sede)}</b>de {B.ejemplaresDe(d, x, sede)}</p></div> })}{!l.length && <Vacio>No encontramos ese libro.</Vacio>}</div>
      {rol === 'secretaria' && <Button fullWidth variant="secondary" className={`mt-3 ${blanco}`} onPress={() => { setF(vacio); setNuevo(true) }}><Plus className="size-4" /> Agregar libros</Button>}
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Agregar libros" detalle="Si el título ya existe, se suman los ejemplares" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => B.agregarLibro(x, sede, { ...f, niveles: f.niveles === 'todos' ? NIVELES : [f.niveles as Nivel] }), 'Libros agregados')) setNuevo(false) }}>Agregar</Button>}>
        <Campo id="ca-t" label="Título" valor={f.titulo} onChange={(titulo) => setF({ ...f, titulo })} /><Campo id="ca-a" label="Autor" valor={f.autor} onChange={(autor) => setF({ ...f, autor })} />
        <Elegir label="Categoría" valor={f.categoria} onChange={(categoria) => setF({ ...f, categoria })} opciones={[...new Set(B.catalogo(d).map((x) => x.categoria))].map((c) => ({ id: c, t: c }))} />
        <div className="grid grid-cols-2 gap-3"><Elegir label="Para" valor={f.niveles} onChange={(niveles) => setF({ ...f, niveles })} opciones={[...NIVELES.map((n) => ({ id: n as string, t: NIVEL_NOMBRE[n] })), { id: 'todos', t: 'Todos' }]} /><Campo id="ca-n" label="Ejemplares" modo="numeric" valor={f.n} onChange={(n) => setF({ ...f, n })} /></div>
      </Hoja>
    </>
  )
}

function TextosGestion({ sede }: { sede: string }) {
  const { d, rol, esPrivada, hacer } = useApp()
  const dir = rol === 'direccion'
  const [doc, setDoc] = useState<Doc | null>(null)
  const [ped, setPed] = useState('')
  const [rep, setRep] = useState<{ a: string; t: string } | null>(null)
  const [c, setC] = useState('B')
  const [no, setNo] = useState('')
  const [grado, setGrado] = useState('')
  const [abre, setAbre] = useState('')
  const enSede = (x: string) => { const a = alumnoPor(d, x); return !!a && seccionPor(d, a.seccion)?.sede === sede }
  const reps = T.reportes(d).filter((x) => enSede(x.a.id))
  const peds = T.pedidos(d).filter((p) => enSede(p.alumno))
  const dif = T.diferencias(d, sede)
  const sia = T.porSiagie(d, sede)
  const sal = T.textosDeSalidas(d).filter((x) => enSede(x.a.id))
  const ficha = useMemo(() => T.ficha(d, sede), [d, sede])
  const fin = ficha.some((f) => f.A + f.B + f.C + f.D + f.perdidos > 5)
  const sum = (k: 'total' | 'enUso' | 'banco' | 'B' | 'A' | 'C' | 'D' | 'perdidos') => ficha.reduce((n, f) => n + f[k], 0)
  const grados = [...new Set(ficha.map((f) => f.t.grado))]
  const ver = ficha.filter((f) => !grado || f.t.grado === grado)
  const p = d.pedidosTexto.find((x) => x.id === ped)
  const det = ficha.find((f) => f.t.id === abre)
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{esPrivada ? 'Banco de libros' : 'Banco del Libro'} {d.anio}</p><p className="mt-1 text-[32px] font-extrabold leading-none">{sum('total').toLocaleString('en-US')}</p><p className="mt-1.5 text-sm text-muted">textos: {sum('enUso').toLocaleString('en-US')} con alumnos y {sum('banco')} disponibles{sum('perdidos') ? `. No volvieron ${sum('perdidos')}` : ''}</p></div>
      {reps.length > 0 && <><Titulo>Reportes de pérdida o daño</Titulo><div className="flex flex-col gap-2">{reps.map(({ a, t, x }) => <div key={a.id + t.id} className={caja}><p className="font-semibold">{nombreCorto(a)}, {dondeEstudia(d, a)}</p><p className="text-sm text-muted">{t.titulo}, {x.codigo}. {x.reporte!.que === 'pérdida' ? 'Se perdió' : 'Ya no sirve'}: {x.reporte!.texto}</p>{x.reporte!.direccion && <p className="mt-1 text-sm font-semibold text-peach-700">{x.reporte!.llega ? `La UGEL lo envía hacia el ${fechaMedia(x.reporte!.llega)}` : 'La familia busca uno'}</p>}<div className="mt-2 flex flex-wrap gap-2">{dir && !x.reporte!.direccion && <Button size="sm" onPress={() => hacer((y) => T.firmarReporte(y, a.id, t.id), 'Reporte firmado', (r) => ({ banco: 'Se entregó uno del banco', ugel: 'Se pidió la reposición a la UGEL', familia: 'No hay en el banco: la familia puede traer uno usado' })[r])}>Firmar</Button>}{!dir && !x.reporte!.direccion && <Chip size="sm" variant="soft" color="warning">Espera a dirección</Chip>}{x.reporte!.direccion && <Button size="sm" isDisabled={!!x.reporte!.llega && d.hoy < x.reporte!.llega} onPress={() => { setRep({ a: a.id, t: t.id }); setC(esPrivada ? 'B' : 'A') }}>Entregar otro</Button>}<Button size="sm" variant="secondary" onPress={() => setDoc({ tipo: 'reporte-texto', alumno: a.id, texto: t.id })}><FileText className="size-4" /> Reporte</Button></div></div>)}</div></>}
      {peds.length > 0 && <><Titulo>Pedidos de familias</Titulo><div className="flex flex-col gap-2">{peds.map((x) => { const a = alumnoPor(d, x.alumno)!; const t = T.textoPor(d, x.texto); return <Fila key={x.id} icono={x.tipo === 'pide' ? <BookOpen className="size-5" /> : <HandHeart className="size-5" />} color={x.tipo === 'pide' ? undefined : 'bg-mint-100 text-mint-700'} titulo={`${x.tipo === 'pide' ? 'Pide' : 'Ofrece'} ${t.titulo}`} detalle={`${nombreCorto(a)}, ${dondeEstudia(d, a)}${x.condicion ? ` · condición ${x.condicion}` : ''}`} derecha={<ChevronRight className="size-4 text-muted" />} onPress={() => { setPed(x.id); setC(x.condicion ?? 'B'); setNo('') }} /> })}</div></>}
      {dif.length > 0 && <><Titulo>Lo que llegó del Minedu</Titulo><div className={caja}>{dif.map(({ t, n }) => <p key={t.id} className="flex justify-between gap-3 border-b border-separator py-1.5 text-sm last:border-0"><span>{t.titulo} de {GRADO[t.grado].nivel}</span><b className={`shrink-0 ${n < 0 ? 'text-coral-700' : 'text-mint-700'}`}>{n < 0 ? `Faltan ${-n}` : `Sobran ${n}`}</b></p>)}{d.textosUgel[sede] ? <p className="mt-2 text-sm text-mint-700"><b>Reportado el {fechaMedia(d.textosUgel[sede])}.</b> {d.hoy >= T.llega(d, sede) ? 'Lo que faltaba ya llegó.' : `Lo que falta llega hacia el ${fechaMedia(T.llega(d, sede))}.`}</p> : <Button size="sm" className="mt-3" onPress={() => hacer((x) => T.reportarUgel(x, sede), 'Reportado a la UGEL', 'Envía lo que falta y recoge lo que sobra')}>Reportar a la UGEL</Button>}</div></>}
      {sia.length > 0 && <><Titulo>Por registrar en SIAGIE</Titulo><div className={caja}><p className="text-sm">{sia.map((s) => `${s.nombre} de ${GRADO[s.grado].nivel}`).join(', ')}.</p><p className="mt-1 text-sm text-muted">En 2026 el plazo venció el 18 de junio. La UGEL avisa el de cada año.</p><Button size="sm" className="mt-3" onPress={() => hacer((x) => T.registrarSiagieTextos(x, sia.map((s) => s.id)), 'Textos registrados en SIAGIE')}>Registrar {sia.length} {sia.length === 1 ? 'sección' : 'secciones'}</Button></div></>}
      {sal.length > 0 && <><Titulo>De quienes se fueron</Titulo><div className="flex flex-col gap-2">{sal.map((x) => <Fila key={x.a.id + x.t.id} titulo={`${nombreCorto(x.a)}: ${x.t.titulo}`} detalle={`Código ${x.x.codigo}`} derecha={<Button size="sm" onPress={() => hacer((y) => T.recibirDeSalida(y, x.a.id, x.t.id, x.x.condicion), 'Texto recibido')}>Devolvió</Button>} />)}</div></>}
      <Titulo>{fin ? 'Cómo volvieron' : 'Textos por grado'}</Titulo>
      <Elegir compacto label="Grado" className="mb-3 w-52" valor={grado || 'todos'} onChange={(v) => setGrado(v === 'todos' ? '' : v)} opciones={[{ id: 'todos', t: 'Todos los grados' }, ...grados.map((g) => ({ id: g, t: GRADO[g].nombre }))]} />
      <div className={`overflow-x-auto ${caja}`}><table className="w-full text-sm tabular"><thead><tr className="text-muted"><th className="py-1.5 text-left font-semibold">Texto</th>{(fin ? ['A', 'B', 'C', 'D', 'No volvió'] : ['Total', 'En uso', 'Libres']).map((h) => <th key={h} className="py-1.5 pl-2 text-right font-semibold">{h}</th>)}</tr></thead>
        <tbody>{ver.map((f) => <tr key={f.t.id} className="border-t border-separator"><td className="py-1.5 pr-2"><button type="button" onClick={() => setAbre(f.t.id)} className="text-left font-semibold text-lav-600">{f.t.area}, {GRADO[f.t.grado].corto} {GRADO[f.t.grado].nivel === 'primaria' ? 'prim.' : 'sec.'}</button></td>{(fin ? [f.A, f.B, f.C, f.D, f.perdidos] : [f.total, f.enUso, f.banco]).map((n, i) => <td key={i} className="py-1.5 pl-2 text-right">{n}</td>)}</tr>)}</tbody></table></div>
      <Button fullWidth variant="secondary" className={`mt-3 ${blanco}`} onPress={() => setDoc({ tipo: 'ficha-banco', sede })}><FileText className="size-4" /> Ficha resumen</Button>
      <Hoja abierta={!!det} cerrar={() => setAbre('')} titulo={det ? `${det.t.titulo} de ${GRADO[det.t.grado].nivel}` : ''} detalle={det ? `En uso desde ${det.t.dotacion}. Se usa al menos ${T.USO_MINIMO} años` : ''}>
        {det && <>
          <div className="rounded-2xl bg-lav-50 p-3.5 text-sm">{([['Total', det.total], ['Con alumnos', det.enUso], ['Disponibles', det.banco], ...T.CONDICIONES.map((x) => [`Volvió en condición ${x}`, det[x]] as const), ['No volvió', det.perdidos]] as const).map(([k, n]) => <p key={k} className="flex justify-between py-0.5"><span className="text-muted">{k}</span><b>{n}</b></p>)}</div>
          {det.C > 0 && <Button fullWidth onPress={() => hacer((x) => T.restaurar(x, sede, det.t.id, det.C), 'Textos restaurados', `${det.C} listos para el próximo año`)}><Wrench className="size-4" /> Ya se restauraron {det.C}</Button>}
          {det.D > 0 && !d.bajaTextos[`${sede}|${det.t.id}`] && <Button fullWidth variant="secondary" onPress={() => hacer((x) => T.bajaTexto(x, sede, det.t.id), 'Textos dados de baja')}>Dar de baja {det.D}</Button>}
        </>}
      </Hoja>
      <Hoja abierta={!!p} cerrar={() => setPed('')} titulo={p ? `${p.tipo === 'pide' ? 'Pide' : 'Ofrece'} ${T.textoPor(d, p.texto).titulo}` : ''} detalle={p ? nombreCorto(alumnoPor(d, p.alumno)!) : ''} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => { if (hacer((x) => T.atenderPedido(x, ped, false, { respuesta: no }), 'Respuesta enviada')) setPed('') }}>No se puede</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => T.atenderPedido(x, ped, true, { condicion: c as Condicion }), p?.tipo === 'pide' ? 'Texto prestado' : 'Texto recibido')) setPed('') }}>{p?.tipo === 'pide' ? 'Prestar' : 'Recibir'}</Button></>}>
        <Condiciones sinD etiqueta="En qué estado está" valor={c} onChange={setC} /><Campo id="pt-n" opcional label="Motivo si no se puede" valor={no} onChange={setNo} />
      </Hoja>
      <Hoja abierta={!!rep} cerrar={() => setRep(null)} titulo="Entregar otro ejemplar" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.entregarReposicion(x, rep!.a, rep!.t, c as Condicion), 'Ejemplar entregado')) setRep(null) }}>Entregar</Button>}><Condiciones sinD etiqueta="En qué estado está" valor={c} onChange={setC} /></Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

// ---------- Docente ----------
type VistaD = 'lectura' | 'textos' | 'catalogo'
function Docente() {
  const { d, dni, param, ver } = useApp()
  const vista: VistaD = param === 'textos' || param === 'catalogo' ? param : 'lectura'
  const secs = seccionesDocente(d, dni)
  const [sec, setSec] = useState(secs[0]?.id ?? '')
  const mia = seccionPor(d, sec) ?? secs[0]
  if (!mia) return <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}><Vacio>Este año no tienes secciones a cargo.</Vacio></Pantalla>
  return (
    <Pantalla encabezado={<Encabezado titulo="Biblioteca" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={(v) => ver({ param: v === 'lectura' ? '' : v })} opciones={[{ id: 'lectura', t: 'Lectura' }, { id: 'textos', t: 'Textos' }, { id: 'catalogo', t: 'Catálogo' }]} />
      {vista !== 'catalogo' && secs.length > 1 && <div className="mt-3"><Elegir compacto label="Sección" className="w-52" valor={mia.id} onChange={setSec} opciones={secs.map((s) => ({ id: s.id, t: `${s.nombre}${GRADO[s.grado].nivel === 'inicial' ? '' : ` de ${GRADO[s.grado].nivel}`}` }))} /></div>}
      <div className="mt-3">{vista === 'lectura' ? <LecturaSeccion key={mia.id} seccion={mia.id} /> : vista === 'textos' ? <TextosSeccion key={mia.id} seccion={mia.id} /> : <Catalogo sede={mia.sede} />}</div>
    </Pantalla>
  )
}
function LecturaSeccion({ seccion }: { seccion: string }) {
  const { d, dni, hacer } = useApp()
  const s = seccionPor(d, seccion)!
  const l = B.lecturasSeccion(d, seccion).sort((a, b) => a.n - b.n)
  const [abre, setAbre] = useState(false)
  const [f, setF] = useState({ libro: '', motivo: '' })
  const leen = l.filter((x) => x.n || x.ahora.length).length
  const rec = d.recomendados.filter((x) => x.seccion === seccion)
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-[32px] font-extrabold leading-none">{leen} de {l.length}</p><p className="mt-1.5 text-sm text-muted">alumnos llevaron al menos un libro de la biblioteca este año</p></div>
      <Button fullWidth className="mt-3" onPress={() => { setF({ libro: '', motivo: '' }); setAbre(true) }}><BookHeart className="size-4" /> Recomendar un libro</Button>
      {rec.length > 0 && <><Titulo>Recomendados</Titulo><div className="flex flex-col gap-2">{rec.map((x) => <Fila key={x.id} titulo={B.libroPor(d, x.libro).titulo} detalle={`${x.motivo} ${x.por === dni ? '' : quien(x.por)}`} />)}</div></>}
      <Titulo>Primero quienes leyeron menos</Titulo>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">{l.map((x, i) => <div key={x.a.id} className={`flex items-center justify-between gap-3 py-2.5 ${i ? 'border-t border-separator' : ''}`}><div className="min-w-0"><p className="font-semibold">{nombreLista(x.a)}</p>{x.ahora.length > 0 && <p className="truncate text-sm text-muted">Ahora: {x.ahora.join(', ')}</p>}</div><span className="shrink-0 text-sm text-muted"><b className="text-base text-ink">{x.n}</b> {x.n === 1 ? 'libro' : 'libros'}</span></div>)}</div>
      <p className="mt-3 text-sm text-muted">Sirve para animar a leer, no para poner nota.</p>
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo="Recomendar un libro" detalle={`A las familias de ${s.nombre}`} pie={<Button fullWidth size="lg" isDisabled={!f.libro} onPress={() => { if (hacer((x) => B.recomendar(x, seccion, f.libro, f.motivo, dni), 'Recomendación enviada')) setAbre(false) }}>Enviar</Button>}>
        <Elegir label="Libro" valor={f.libro} onChange={(libro) => setF({ ...f, libro })} opciones={B.catalogo(d).filter((x) => x.niveles.includes(GRADO[s.grado].nivel) && !x.sala).map((x) => ({ id: x.id, t: x.titulo, d: `${B.libres(d, x, s.sede)} disponibles` }))} /><Campo id="re-m" area label="Por qué se lo recomiendas" valor={f.motivo} onChange={(motivo) => setF({ ...f, motivo })} />
      </Hoja>
    </>
  )
}
function TextosSeccion({ seccion }: { seccion: string }) {
  const { d, dni, esPrivada, hacer } = useApp()
  const s = seccionPor(d, seccion)!
  const tutor = s.tutor === dni
  const l = T.porDevolver(d, seccion)
  const { abre } = T.fechaDevolucion(d)
  const hecho = d.devolucionTextos[seccion]
  const entrega = T.porEntregar(d, dni).some((x) => x.id === seccion)
  const [marcas, setMarcas] = useState<Record<string, Condicion | 'perdido'>>({})
  const textos = T.textosDe(d, s.grado)
  if (!textos.length) return <Vacio>En inicial no hay textos escolares.</Vacio>
  const recibe = tutor && d.hoy >= abre && !hecho && l.length > 0
  const claveDe = (x: (typeof l)[number]) => T.claveTexto(x.a.id, x.t.id)
  return (
    <>
      {entrega && <div className="mb-3 rounded-[24px] bg-lav-100 p-4"><p className="font-bold">Reparte los textos de {s.nombre}</p><p className="mt-1 text-sm">Cada alumno recibe los suyos con un código. Las familias confirman el estado.</p><Button className="mt-3" onPress={() => hacer((x) => T.entregarSeccion(x, seccion, dni), 'Textos entregados', (n) => `${n} textos con su código`)}>Entregar los textos</Button></div>}
      {hecho && <p className="mb-3 rounded-[22px] bg-mint-100 p-3.5 text-sm text-mint-700"><b>Devueltos el {fechaMedia(hecho.fecha)}.</b> Dirección ya tiene el resumen.</p>}
      {recibe ? (
        <>
          <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-[28px] font-extrabold leading-none">{Object.keys(marcas).length} de {l.length}</p><p className="mt-1.5 text-sm text-muted">textos revisados</p><Button size="sm" variant="secondary" className="mt-3 bg-white" onPress={() => setMarcas(Object.fromEntries(l.map((x) => [claveDe(x), marcas[claveDe(x)] ?? 'B'])))}>Marcar B a los que faltan</Button></div>
          <p className="mt-3 text-sm text-muted">A nuevo · B se borran las marcas · C por restaurar · D no sirve · No: no lo devolvió</p>
          <div className="mt-2 flex flex-col gap-2">{l.map((x) => { const k = claveDe(x); return <div key={k} className={caja}><p className="font-semibold">{nombreLista(x.a)}</p><p className="text-sm text-muted">{x.t.area}, {x.x.codigo}. Se entregó en {x.x.condicion}</p><div className="mt-2 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={`${x.t.area} de ${nombreLista(x.a)}`}>{(['A', 'B', 'C', 'D', 'perdido'] as const).map((c) => <button key={c} type="button" role="radio" aria-checked={marcas[k] === c} onClick={() => setMarcas({ ...marcas, [k]: c })} className={`h-10 rounded-xl text-sm font-bold ${marcas[k] === c ? 'bg-accent text-white' : 'bg-lav-50'}`}>{c === 'perdido' ? 'No' : c}</button>)}</div></div> })}</div>
          <Button fullWidth size="lg" className="mt-4" onPress={() => hacer((x) => T.devolverSeccion(x, seccion, marcas, dni), 'Textos entregados a dirección')}>Entregar a dirección</Button>
        </>
      ) : (
        <>
          <p className="text-[15px] text-muted">{esPrivada ? 'Alumnos que usan textos del banco. Los demás tienen el suyo.' : 'Cada texto tiene un código y vuelve en diciembre.'}{!hecho && ` La devolución empieza el ${fechaMedia(abre)}.`}</p>
          <div className="mt-3 rounded-[24px] bg-white px-4 shadow-sm">{l.map((x, i) => <div key={claveDe(x)} className={`flex items-center justify-between gap-3 py-2.5 ${i ? 'border-t border-separator' : ''}`}><div className="min-w-0"><p className="font-semibold">{nombreLista(x.a)}</p><p className="text-sm text-muted">{x.t.area}, {x.x.codigo}{x.x.reporte && !x.x.reporte.antes ? ' · reportado' : ''}</p></div><Cond c={x.x.condicion} /></div>)}{!l.length && <p className="py-4 text-sm text-muted">{entrega ? 'Todavía no se entregan.' : 'Nadie tiene textos del colegio.'}</p>}</div>
        </>
      )}
    </>
  )
}

/** En el inicio de cada perfil: lo que vence, llega o hay que atender. */
export function AvisoBiblioteca() {
  const { d, dni, rol, hijos, alumno, ir, ver } = useApp()
  const flecha = <ChevronRight className="size-4 text-muted" />
  if (rol === 'apoderado' || rol === 'alumno') {
    const suyos = rol === 'alumno' ? (alumno ? [alumno] : []) : hijos
    const l = suyos.flatMap((a) => B.suyos(d, a.id).filter((p) => p.estado === 'reservado' || B.vencido(d, p)).map((p) => ({ a, p }))).slice(0, 2)
    return <>{l.map(({ a, p }) => <Fila key={p.id} icono={<Library className="size-5" />} color={B.vencido(d, p) ? 'bg-coral-100 text-coral-700' : 'bg-mint-100 text-mint-700'} titulo={`${B.vencido(d, p) ? 'Devuelve' : 'Recoge'} ${B.libroPor(d, p.libro).titulo}`} detalle={`${rol === 'alumno' ? '' : `${a.nombres} · `}${B.vencido(d, p) ? 'venció' : 'hasta'} ${relativa(p.vence, d.hoy)}`} derecha={flecha} onPress={() => { ver({ hijo: a.id }); ir('biblioteca') }} />)}</>
  }
  if (rol === 'docente') {
    const [e, v] = [T.porEntregar(d, dni)[0], T.seccionesPorDevolver(d, dni)[0]]
    return <>{(e || v) && <Fila icono={<BookOpen className="size-5" />} titulo={e ? `Reparte los textos de ${e.nombre}` : `Recibe los textos de ${v!.nombre}`} detalle={e ? 'Cada uno con su código' : 'Revisa en qué estado vuelven'} derecha={flecha} onPress={() => ir('biblioteca', 'textos')} />}</>
  }
  if (rol === 'secretaria') {
    const r = d.prestamos.filter((p) => p.estado === 'reservado').length
    const p = T.pedidos(d).length
    return <>{r > 0 && <Fila icono={r} titulo="Libros por entregar" detalle="Reservados por las familias" derecha={flecha} onPress={() => ir('biblioteca')} />}{p > 0 && <Fila icono={p} titulo="Pedidos de textos del banco" derecha={flecha} onPress={() => ir('biblioteca', 'textos')} />}</>
  }
  const n = T.reportes(d).filter((x) => !x.x.reporte!.direccion).length
  return <>{n > 0 && <Fila icono={n} color="bg-peach-100 text-peach-700" titulo="Reportes de textos por firmar" derecha={flecha} onPress={() => ir('biblioteca', 'textos')} />}</>
}
