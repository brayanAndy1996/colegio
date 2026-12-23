// Visitas de estudio: el docente la pide, dirección la aprueba, las familias firman y se verifica todo antes de subir al bus.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { Bus, Check, ChevronRight, FileText, MapPin, Plus, ShieldCheck, TriangleAlert, X } from 'lucide-react'
import { useApp } from '../store'
import * as V from '../dominio/visitas'
import { recordarComunicado, firmaEnPapel, vencio } from '../dominio/comunicados'
import { enumerar, fechaLarga, fechaMedia, mayus, sumarHabiles } from '../dominio/base'
import { AREAS, GRADO, empleado } from '../dominio/catalogo'
import { docenteId, nombreCorto, nombreLista, plantel, seccionPor, seccionesDocente } from '../dominio/reglas'
import type { Visita } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Titulo, Vacio } from '../components/ui'

const Marca = ({ si }: { si: boolean }) => <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${si ? 'bg-mint-400 text-white' : 'border-2 border-lav-200'}`}>{si && <Check className="size-3.5" />}</span>
export function Visitas() {
  const { d, dni, rol, param, ver } = useApp()
  const l = V.visitasDe(d, dni)
  const [pide, setPide] = useState(false)
  const v = l.find((x) => x.id === param)
  if (v) return <Detalle key={v.id} v={v} />
  const grupos = [['Por atender', l.filter((x) => ['por aprobar', 'observada', 'en curso'].includes(x.estado))], ['Aprobadas', l.filter((x) => x.estado === 'aprobada')], ['Anteriores', l.filter((x) => ['realizada', 'suspendida'].includes(x.estado))]] as const
  return (
    <Pantalla encabezado={<Encabezado titulo="Visitas" derecha={rol === 'docente' ? <Button size="sm" onPress={() => setPide(true)}><Plus className="size-4" /> Pedir</Button> : undefined} />}>
      {!l.length && <Vacio dibujo>{rol === 'docente' ? 'Pide una visita y dirección la revisa.' : 'No hay visitas pedidas.'}</Vacio>}
      {grupos.map(([t, g], i) => g.length > 0 && <div key={t} className={i ? '' : '-mt-6'}><Titulo>{t}</Titulo><div className="flex flex-col gap-2">{g.map((x) => { const p = x.estado === 'aprobada' ? V.permisos(d, x) : null; return <Fila key={x.id} icono={<MapPin className="size-5" />} titulo={x.destino} detalle={<>{mayus(fechaMedia(x.fecha))} · {V.nombreSecciones(d, x)}{p && <span className="block">{p.si.length} de {p.l.length} con permiso</span>}</>} derecha={<Chip size="sm" variant="soft" color={V.ESTADO_VISITA[x.estado].c}>{V.ESTADO_VISITA[x.estado].t}</Chip>} onPress={() => ver({ param: x.id })} /> })}</div></div>)}
      {pide && <Formulario cerrar={() => setPide(false)} />}
    </Pantalla>
  )
}

const HORAS = ['7:30 a. m.', '8:00 a. m.', '8:30 a. m.', '9:00 a. m.', '10:00 a. m.', '11:00 a. m.', '12:30 p. m.', '1:00 p. m.', '2:00 p. m.', '4:00 p. m.', '6:00 p. m.'].map((x) => ({ id: x, t: x }))
function Formulario({ cerrar, v }: { cerrar: () => void; v?: Visita }) {
  const { d, dni, hacer } = useApp()
  const secs = seccionesDocente(d, dni)
  // Primero, quienes ya les dictan a esos alumnos
  const suyos = new Set(secs.flatMap((s) => AREAS[GRADO[s.grado].nivel].map((x) => docenteId(d, s, x.nombre))))
  const colegas = plantel(d, secs[0]?.sede ?? '').filter((x) => x.dni !== dni && x.rol === 'docente').sort((x, y) => Number(suyos.has(y.dni)) - Number(suyos.has(x.dni))).slice(0, 40)
  const [f, setF] = useState({ secciones: v?.secciones ?? [secs[0]?.id ?? ''], destino: v?.destino ?? '', lugar: v?.lugar ?? '', objetivo: v?.objetivo ?? '', actividades: v?.actividades.join('\n') ?? '', fecha: v?.fecha ?? '', vuelve: v?.vuelve ?? '', sale: v?.sale ?? '8:30 a. m.', regresa: v?.regresa ?? '12:30 p. m.', acompana: v?.acompanan[0] ?? colegas[0]?.dni ?? '', traslado: v?.traslado ?? ('transporte' as Visita['traslado']), proveedor: v?.proveedor ?? '', horas: String(v?.horas ?? 1), presupuesto: v?.presupuesto ?? '', docs: v?.docs ?? ({} as Record<string, string>) })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const borrador = { ...f, vuelve: f.vuelve || f.fecha, acompanan: f.acompana ? [f.acompana] : [], actividades: f.actividades.split('\n'), horas: Number(f.horas) || 0 }
  const docs = f.fecha ? V.docsDe(d, borrador as unknown as Visita) : V.docsDe(d, { ...borrador, fecha: '2099-01-01' } as unknown as Visita)
  const larga = !!f.fecha && borrador.vuelve > f.fecha
  const enviar = () => { if (v ? hacer((x) => V.corregirVisita(x, v.id, borrador), 'Enviada otra vez', 'Dirección la revisará.') : hacer((x) => V.pedirVisita(x, dni, borrador), 'Visita pedida', (c) => `${c}. Dirección la revisará.`)) cerrar() }
  return (
    <Hoja abierta cerrar={cerrar} titulo={v ? 'Corregir la visita' : 'Pedir una visita'} pie={<Button fullWidth size="lg" onPress={enviar}>Enviar a dirección</Button>}>
      {v?.obs && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700"><b>Dirección:</b> {v.obs}</p>}
      <div><p className="mb-2 text-sm font-medium">Secciones</p><div className="grid grid-cols-3 gap-2">{secs.map((s) => { const si = f.secciones.includes(s.id); return <button key={s.id} type="button" role="checkbox" aria-checked={si} onClick={() => p({ secciones: si ? f.secciones.filter((x) => x !== s.id) : [...f.secciones, s.id] })} className={`min-h-11 rounded-2xl px-2 text-sm font-semibold ${si ? 'bg-accent text-white' : 'border border-lav-200 bg-white'}`}>{s.nombre}</button> })}</div></div>
      <Campo id="v-des" label="Destino" valor={f.destino} onChange={(x) => p({ destino: x })} placeholder="Ej.: Parque de las Leyendas" />
      <Campo id="v-lug" label="Dirección del lugar" valor={f.lugar} onChange={(x) => p({ lugar: x })} />
      <Campo id="v-obj" label="Qué aprenderán" area valor={f.objetivo} onChange={(x) => p({ objetivo: x })} placeholder="Competencias y áreas que se trabajan" />
      <Campo id="v-act" label="Programa" area valor={f.actividades} onChange={(x) => p({ actividades: x })} ayuda="Una actividad por línea. La familia puede excluir alguna" />
      <div className="grid grid-cols-2 gap-3"><Campo id="v-fec" label="Fecha" tipo="date" min={sumarHabiles(d.hoy, 5)} valor={f.fecha} onChange={(x) => p({ fecha: x, vuelve: f.vuelve < x ? x : f.vuelve })} /><Campo id="v-vue" label="Regreso" tipo="date" min={f.fecha || d.hoy} valor={f.vuelve || f.fecha} onChange={(x) => p({ vuelve: x })} /></div>
      <div className="grid grid-cols-2 gap-3"><Elegir label="Sale" valor={f.sale} onChange={(x) => p({ sale: x })} opciones={HORAS} /><Elegir label="Regresa" valor={f.regresa} onChange={(x) => p({ regresa: x })} opciones={HORAS} /></div>
      {larga && <><p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Dura más de 24 horas: se presenta dos meses antes, dirección emite una resolución y se informa a la UGEL. Cada familia necesita autorización notarial.</p><Campo id="v-pre" label="Presupuesto y financiamiento" valor={f.presupuesto} onChange={(x) => p({ presupuesto: x })} /></>}
      <Elegir label="Acompaña" valor={f.acompana} onChange={(x) => p({ acompana: x })} opciones={colegas.map((x) => ({ id: x.dni, t: `${x.nombres} ${x.apellidos}`, d: x.cargo }))} />
      <Botonera etiqueta="Cómo van" valor={f.traslado} onChange={(x) => p({ traslado: x })} opciones={[{ id: 'pie', t: 'A pie' }, { id: 'transporte', t: 'Transporte' }, { id: 'agencia', t: 'Agencia' }]} />
      {f.traslado !== 'pie' && <><Campo id="v-pro" label="Empresa" valor={f.proveedor} onChange={(x) => p({ proveedor: x })} /><Campo id="v-hor" label="Horas de viaje, solo de ida" modo="numeric" valor={f.horas} onChange={(x) => p({ horas: x.replace(/\D/g, '').slice(0, 2) })} />{docs.map((x) => <Archivo key={x.id} nombre={x.t} ayuda="PDF. Solo se guarda el nombre" valor={f.docs[x.id] ?? ''} onChange={(y) => p({ docs: { ...f.docs, [x.id]: y } })} />)}</>}
    </Hoja>
  )
}

function Detalle({ v }: { v: Visita }) {
  const { d, dni, rol, yo, hacer, ver } = useApp()
  const [modo, setModo] = useState<'' | 'corregir' | 'observar' | 'suspender' | 'salida' | 'regreso'>('')
  const [txt, setTxt] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const p = V.permisos(d, v)
  const c = V.comunicadoDe(d, v)
  const mia = v.responsable === dni
  const dir = rol === 'direccion'
  const falta = V.faltanDocs(d, v)
  const cui = V.cuidados(d, v.estado === 'aprobada' ? p.si.map((x) => x.a) : v.salida ? p.l.filter((x) => v.salida!.suben.includes(x.a.id)).map((x) => x.a) : [])
  return (
    <Pantalla encabezado={<Encabezado titulo={v.codigo} atras={() => ver({ param: '' })} />}>
      <div className="rounded-[28px] bg-lav-100 p-5"><Chip size="sm" variant="soft" color={V.ESTADO_VISITA[v.estado].c}>{V.ESTADO_VISITA[v.estado].t}</Chip><p className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight">{v.destino}</p><p className="mt-1 text-sm text-muted">{mayus(fechaLarga(v.fecha))}{V.larga(v) ? ` al ${fechaLarga(v.vuelve)}` : ''}, de {v.sale} a {v.regresa}</p></div>
      {v.obs && ['observada', 'suspendida'].includes(v.estado) && <p className="mt-3 rounded-[22px] bg-coral-100 p-4 text-sm text-coral-700"><b>{v.estado === 'observada' ? 'Dirección' : 'Motivo'}:</b> {v.obs}</p>}
      <div className="mt-3"><Datos2 filas={[['Van', `${V.nombreSecciones(d, v)} · ${p.l.length} alumnos`], ['Lugar', v.lugar], ['Responsable', nombreCorto(empleado(v.responsable)!)], ['Acompañan', enumerar(v.acompanan.map((x) => nombreCorto(empleado(x)!)))], ['Traslado', v.traslado === 'pie' ? 'A pie' : v.proveedor!], ['Aprobada', v.aprobada ? `${v.aprobada.por}, ${fechaMedia(v.aprobada.fecha)}${v.aprobada.resolucion ? ` · ${v.aprobada.resolucion}` : ''}` : '']]} /></div>
      <div className="mt-3 rounded-[24px] bg-white p-4 text-sm shadow-sm"><p className="font-bold">Qué aprenderán</p><p className="mt-1">{v.objetivo}</p><p className="mt-3 font-bold">Programa</p><ol className="mt-1 list-inside list-decimal">{v.actividades.map((x) => <li key={x}>{x}</li>)}</ol></div>
      {V.docsDe(d, v).length > 0 && <><Titulo>Documentos del transporte</Titulo><div className="flex flex-col gap-2">{V.docsDe(d, v).map((x) => <Fila key={x.id} icono={v.docs[x.id] ? <Check className="size-5" /> : <X className="size-5" />} color={v.docs[x.id] ? 'bg-mint-100 text-mint-700' : 'bg-coral-100 text-coral-700'} titulo={<span className="text-sm">{x.t}</span>} detalle={v.docs[x.id] || 'Falta'} />)}</div></>}

      {dir && v.estado === 'por aprobar' && <div className="mt-5 flex gap-2"><Button size="lg" variant="secondary" className="flex-1 bg-white shadow-sm" onPress={() => { setTxt(falta.length ? `Falta: ${falta.map((x) => x.t).join('; ')}.` : ''); setModo('observar') }}>Observar</Button><Button size="lg" className="flex-1" onPress={() => hacer((x) => V.aprobarVisita(x, v.id, dni), 'Visita aprobada', 'El permiso ya llegó a las familias.')}>Aprobar</Button></div>}
      {mia && v.estado === 'observada' && <Button fullWidth size="lg" className="mt-5" onPress={() => setModo('corregir')}>Corregir y enviar otra vez</Button>}
      {V.limiteUgel(v) && v.estado !== 'suspendida' && <div className="mt-3"><Fila icono={<FileText className="size-5" />} color={v.ugel ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'} titulo="Copia del expediente a la UGEL" detalle={v.ugel ? `Enviada el ${fechaMedia(v.ugel)}` : `Hasta el ${fechaMedia(V.limiteUgel(v))}`} derecha={dir && !v.ugel ? <Button size="sm" onPress={() => hacer((x) => V.enviarUgel(x, v.id), 'Envío registrado')}>Registrar</Button> : undefined} /></div>}

      {c && !['suspendida'].includes(v.estado) && (
        <>
          <Titulo>Permisos</Titulo>
          <div className="rounded-[24px] bg-white p-4 shadow-sm">
            <p className="text-[22px] font-extrabold leading-none tabular">{p.si.length} de {p.l.length}</p><p className="mt-1 text-sm text-muted">{p.no.length} no autorizan · {p.faltan.length} sin responder{v.estado === 'aprobada' ? ` · hasta el ${fechaMedia(c.limite!)}` : ''}</p>
            {v.estado === 'aprobada' && p.faltan.length > 0 && !vencio(d, c) && <Button size="sm" variant="secondary" className="mt-3" onPress={() => hacer((x) => recordarComunicado(x, c.id), 'Recordatorio enviado', (n) => `A ${n} ${n === 1 ? 'familia' : 'familias'}`)}>Recordar a quienes faltan</Button>}
            <ul className="mt-3 text-sm">{[...p.faltan, ...p.no, ...p.si].map(({ a, r, sin, papel }) => <li key={a.id} className="flex min-h-10 items-center justify-between gap-2 border-t border-separator py-1.5"><span className="min-w-0">{nombreLista(a)}{sin.length > 0 && <span className="block text-xs text-peach-700">Sin {enumerar(sin).toLowerCase()}</span>}</span>{r ? <span className={`shrink-0 ${r === 'si' ? 'text-mint-700' : 'text-coral-700'}`}>{r === 'si' ? 'Autoriza' : 'No autoriza'}{papel ? ' · papel' : ''}</span> : v.estado === 'aprobada' ? <Button size="sm" variant="secondary" onPress={() => hacer((x) => firmaEnPapel(x, c.id, a.id, 'si', nombreCorto(yo)), 'Permiso en papel registrado', nombreCorto(a))}>Firmó en papel</Button> : <span className="text-muted">Falta</span>}</li>)}</ul>
          </div>
        </>
      )}
      {cui.length > 0 && <><Titulo>Cuidados de quienes van</Titulo><div className="flex flex-col gap-2">{cui.map(({ a, t }) => <Fila key={a.id} icono={<TriangleAlert className="size-5" />} color="bg-peach-100 text-peach-700" titulo={nombreCorto(a)} detalle={mayus(t)} />)}</div></>}
      {v.salida && <><Titulo>Viaje</Titulo><Datos2 filas={[['Salió', `${v.salida.hora} · ${v.salida.suben.length} alumnos`], ['Vehículo', v.salida.revisados.length ? 'Verificado antes de subir' : ''], ['Regresó', v.retorno ? `${v.retorno.hora} · ${v.retorno.vuelven.length} alumnos` : 'Todavía no'], ['Novedades', v.retorno?.novedades ?? '']]} /></>}

      <div className="mt-5 flex flex-col gap-2">
        {(mia || dir) && v.estado === 'aprobada' && (v.fecha === d.hoy ? <Button fullWidth size="lg" onPress={() => setModo('salida')}><Bus className="size-5" /> Verificar y salir</Button> : <p className="text-center text-sm text-muted">La verificación se hace el {fechaMedia(v.fecha)}, antes de subir.</p>)}
        {(mia || dir) && v.estado === 'en curso' && <Button fullWidth size="lg" onPress={() => setModo('regreso')}>Registrar el regreso</Button>}
        {c && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'relacion-visita', id: v.id })}><FileText className="size-4" /> Relación de participantes</Button>}
        {(mia || dir) && ['por aprobar', 'observada', 'aprobada'].includes(v.estado) && <button type="button" onClick={() => { setTxt(''); setModo('suspender') }} className="h-11 text-sm font-semibold text-coral-700">Suspender la visita</button>}
      </div>

      {modo === 'corregir' && <Formulario v={v} cerrar={() => setModo('')} />}
      <Hoja abierta={modo === 'observar' || modo === 'suspender'} cerrar={() => setModo('')} titulo={modo === 'observar' ? 'Observar' : 'Suspender la visita'} detalle={modo === 'observar' ? 'El docente la corrige y la vuelve a enviar' : c ? 'Las familias verán el permiso anulado' : undefined} pie={<Button fullWidth size="lg" variant={modo === 'suspender' ? 'danger' : 'primary'} onPress={() => { if (hacer((x) => (modo === 'observar' ? V.observarVisita(x, v.id, txt) : V.suspenderVisita(x, v.id, txt)), modo === 'observar' ? 'Observación enviada' : 'Visita suspendida')) setModo('') }}>{modo === 'observar' ? 'Enviar' : 'Suspender'}</Button>}><Campo id="v-txt" label={modo === 'observar' ? 'Qué falta' : 'Motivo'} area valor={txt} onChange={setTxt} /></Hoja>
      {modo === 'salida' && <Salida v={v} cerrar={() => setModo('')} />}
      {modo === 'regreso' && <Regreso v={v} cerrar={() => setModo('')} />}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
function Salida({ v, cerrar }: { v: Visita; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const p = V.permisos(d, v)
  const [ok, setOk] = useState<string[]>([])
  const [suben, setSuben] = useState(p.si.map((x) => x.a.id))
  const quedan = p.l.length - p.si.length
  return (
    <Hoja abierta cerrar={cerrar} titulo="Verificar y salir" detalle={`Suben ${suben.length} de ${p.si.length} con permiso`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => V.embarcar(x, v.id, ok, suben), 'Salida registrada', 'Dirección ya lo sabe.')) cerrar() }}>Registrar salida</Button>}>
      {V.verificarDe(v).length > 0 && <div><p className="mb-1 flex items-center gap-1.5 text-sm font-bold"><ShieldCheck className="size-4 text-lav-600" /> Vehículo y conductor</p>{V.verificarDe(v).map((x) => { const si = ok.includes(x.id); return <button key={x.id} type="button" role="checkbox" aria-checked={si} onClick={() => setOk(si ? ok.filter((y) => y !== x.id) : [...ok, x.id])} className="flex w-full items-center gap-3 border-b border-separator py-2.5 text-left text-sm"><Marca si={si} />{x.t}</button> })}<p className="mt-2 text-xs text-muted">Si algo no está en regla, no se sale.</p></div>}
      <div><p className="mb-1 text-sm font-bold">Alumnos</p>{p.si.map(({ a, sin }) => { const si = suben.includes(a.id); return <button key={a.id} type="button" role="checkbox" aria-checked={si} onClick={() => setSuben(si ? suben.filter((x) => x !== a.id) : [...suben, a.id])} className="flex w-full items-center gap-3 border-b border-separator py-2 text-left text-sm"><Marca si={si} /><span>{nombreLista(a)}{sin.length > 0 && <span className="block text-xs text-peach-700">Sin {enumerar(sin).toLowerCase()}</span>}</span></button> })}</div>
      {quedan > 0 && <p className="rounded-2xl bg-lav-50 p-3 text-sm">{quedan} {quedan === 1 ? 'alumno se queda' : 'alumnos se quedan'} en el colegio, sin permiso firmado: {enumerar([...p.no, ...p.faltan].map((x) => nombreCorto(x.a)))}.</p>}
    </Hoja>
  )
}
function Regreso({ v, cerrar }: { v: Visita; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const l = V.alumnosVisita(d, v).filter((a) => v.salida!.suben.includes(a.id))
  const [vuelven, setVuelven] = useState(l.map((a) => a.id))
  const [nov, setNov] = useState('')
  return (
    <Hoja abierta cerrar={cerrar} titulo="Registrar el regreso" detalle={`${vuelven.length} de ${l.length} alumnos`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => V.regresar(x, v.id, vuelven, nov), 'Regreso registrado')) cerrar() }}>Guardar</Button>}>
      <Campo id="v-nov" label="Novedades" opcional={vuelven.length === l.length} area valor={nov} onChange={setNov} placeholder="Atrasos, golpes o cambios en el programa" />
      <div>{l.map((a) => { const si = vuelven.includes(a.id); return <button key={a.id} type="button" role="checkbox" aria-checked={si} onClick={() => setVuelven(si ? vuelven.filter((x) => x !== a.id) : [...vuelven, a.id])} className="flex w-full items-center gap-3 border-b border-separator py-2 text-left text-sm"><Marca si={si} />{nombreLista(a)}</button> })}</div>
    </Hoja>
  )
}
/** Aviso en el inicio de quien pide o aprueba. */
export function AvisoVisitas() {
  const { d, dni, rol, ir } = useApp()
  const l = V.visitasDe(d, dni).filter((v) => (rol === 'direccion' ? v.estado === 'por aprobar' || (V.limiteUgel(v) && !v.ugel && v.estado !== 'suspendida') : v.responsable === dni && (v.estado === 'observada' || v.estado === 'en curso' || (v.estado === 'aprobada' && v.fecha === d.hoy))))
  return <>{l.map((v) => <Fila key={v.id} icono={<Bus className="size-5" />} color="bg-peach-100 text-peach-700" titulo={rol === 'direccion' ? (v.estado === 'por aprobar' ? 'Visita por aprobar' : 'Informar a la UGEL') : v.estado === 'observada' ? 'Visita observada' : v.estado === 'en curso' ? 'Registrar el regreso' : 'Hoy sale la visita'} detalle={`${v.destino} · ${seccionPor(d, v.secciones[0])?.nombre}, ${fechaMedia(v.fecha)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('visitas', v.id)} />)}</>
}
