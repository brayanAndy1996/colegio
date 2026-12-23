// Personal: quién falta hoy y quién lo cubre, licencias, legajos con contratos y asistencia del mes. Lo usan dirección y secretaría.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { BadgeCheck, Check, ChevronRight, ClipboardList, Clock3, Download, FileText, Search, TriangleAlert, UserRound, UserRoundX, WandSparkles } from 'lucide-react'
import { useApp } from '../store'
import * as P from '../dominio/personal'
import { diasEntre, esLectivo, fechaCorta, fechaDoc, fechaLarga, fechaMedia, mayus, nombreMes, sinTildes, soloDigitos, sumarDias, validar } from '../dominio/base'
import { empleado } from '../dominio/catalogo'
import { ausenciasEl, licencias, nombreCorto, nombreLista, seccionesDocente } from '../dominio/reglas'
import type { Licencia } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { IlusExito } from '../components/Ilustraciones'
import { Campo, Datos2, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'

type Vista = 'hoy' | 'licencias' | 'equipo' | 'mes'
const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const quien = (dni: string) => { const e = empleado(dni); return e ? nombreCorto(e) : '' }
const mes = (m: string) => nombreMes(+m.slice(5))

export function Personal() {
  const { d, sede, multiSede, param, rol } = useApp()
  const [vista, setVista] = useState<Vista>((['licencias', 'equipo', 'mes'].includes(param) ? param : rol === 'secretaria' ? 'equipo' : 'hoy') as Vista)
  const n = (x: number) => (x ? ` (${x})` : '')
  const pend = P.porResponder(d).length + P.regularizacionesPedidas(d).length
  const leg = P.equipo(d, sede).filter((e) => P.faltaLegajo(d, e.dni).length).length
  return (
    <Pantalla encabezado={<Encabezado titulo="Personal" />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hoy', t: `Reemplazos${n(P.porCubrir(d, d.hoy, sede).length)}` }, { id: 'licencias', t: `Licencias${n(pend)}` }, { id: 'equipo', t: `Equipo${n(leg)}` }, { id: 'mes', t: `Mes${n(P.partesPendientes(d).length)}` }]} />
      <div className="mt-3">{vista === 'hoy' ? <Reemplazos /> : vista === 'licencias' ? <Licencias /> : vista === 'equipo' ? <Equipo /> : <Mes />}</div>
    </Pantalla>
  )
}

// ---------- Reemplazos ----------
function Reemplazos() {
  const { d, sede, rol, yo, hacer } = useApp()
  const fechas = P.fechasConAusencias(d)
  const [f, setF] = useState(d.hoy)
  const [elige, setElige] = useState<P.SinDocente | null>(null)
  const aus = ausenciasEl(d, f)
  const clases = P.clasesAusentes(d, f, sede)
  const faltan = clases.filter((x) => x.c.cubre === 'falta')
  const dir = rol === 'direccion'
  const personas = [...new Map(aus.map((x) => [x.dni, x])).values()].filter((x) => sede === 'todas' || clases.some((c) => c.titular === x.dni) || seccionesDocente(d, x.dni).some((s) => s.sede === sede))
  const total = P.equipo(d, sede).length
  const por = nombreCorto(yo)
  const lista = elige ? P.candidatos(d, f, elige) : []
  return (
    <>
      {fechas.length > 1 && <div className="mb-3"><Pastillas etiqueta="Día" valor={f} onChange={setF} opciones={fechas.map((x) => { const n = P.porCubrir(d, x, sede).length; return { id: x, t: `${x === d.hoy ? 'Hoy' : mayus(fechaMedia(x))}${n ? ` · ${n}` : ''}` } })} /></div>}
      <div className={`rounded-[28px] p-5 ${faltan.length ? 'bg-coral-100' : 'bg-lav-100'}`}>
        <p className={`text-sm font-semibold ${faltan.length ? 'text-coral-700' : 'text-lav-600'}`}>{mayus(fechaLarga(f))}</p>
        <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular">{!esLectivo(f) ? 'Sin clases' : faltan.length ? `${faltan.length} ${faltan.length === 1 ? 'clase sin docente' : 'clases sin docente'}` : personas.length ? 'Todo cubierto' : 'Nadie falta'}</p>
        <p className="mt-1.5 text-sm text-muted">{personas.length ? `${personas.length} ${personas.length === 1 ? 'ausente' : 'ausentes'} de ${total}` : `${total} personas en el equipo`}</p>
        {dir && faltan.length > 0 && <Button fullWidth size="lg" className="mt-4" onPress={() => hacer((x) => P.cubrirTodo(x, f, f, por, '', sede), (r) => (r.hechos ? `${r.hechos} ${r.hechos === 1 ? 'reemplazo asignado' : 'reemplazos asignados'}` : 'Nadie está libre'), (r) => (r.quedan ? `Quedan ${r.quedan} sin cubrir: elige a mano.` : 'Cada docente recibió el aviso.'))}><WandSparkles className="size-5" /> Proponer y asignar</Button>}
      </div>
      {!personas.length && esLectivo(f) && <div className="mt-3 flex flex-col items-center rounded-[28px] bg-white px-6 py-7 text-center shadow-sm"><IlusExito className="h-24" /><p className="mt-3 font-bold">Todas las clases tienen docente</p></div>}
      {personas.map((x) => {
        const l = clases.filter((c) => c.titular === x.dni)
        const sup = l.length === 0
        return (
          <section key={x.dni} className={`mt-3 ${caja}`}>
            <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-peach-100 text-peach-700"><UserRoundX className="size-5" /></span><div className="min-w-0 flex-1"><p className="font-semibold">{quien(x.dni)}</p><p className="text-sm text-muted">{x.visita ? `Visita: ${x.visita.destino}` : P.tipoDe(x.licencia!.tipo).t}{x.horas ? ` · ${P.textoHoras(x.horas)}` : x.licencia && x.licencia.hasta > f ? ` · hasta el ${fechaMedia(x.licencia.hasta)}` : ''}</p></div></div>
            {sup ? <p className="mt-2 text-sm text-muted">No tiene clases a esas horas.</p> : (
              <ul className="mt-2">{l.map((c, i) => (
                <li key={c.clave} className={`flex items-center gap-3 py-2.5 ${i ? 'border-t border-separator' : ''}`}>
                  <span className="w-11 shrink-0 text-sm font-semibold tabular text-muted">{c.c.inicio}</span>
                  <span className="min-w-0 flex-1 text-sm"><b className="block font-semibold">{c.nombre} · {c.area}</b>{c.c.cubre === 'falta' ? <span className="text-coral-700">Sin docente</span> : <span className="text-mint-700">{c.c.docente} {c.c.cubre === 'dicta' ? 'dicta la clase' : 'acompaña'}</span>}{c.c.actividad && <span className="block text-muted">Actividad: {c.c.actividad}</span>}</span>
                  {dir && f >= d.hoy && <Button size="sm" variant={c.c.cubre === 'falta' ? 'primary' : 'secondary'} onPress={() => setElige(c)}>{c.c.cubre === 'falta' ? 'Elegir' : 'Cambiar'}</Button>}
                </li>
              ))}</ul>
            )}
            {dir && x.licencia && x.licencia.hasta > f && l.length > 0 && <button type="button" className="mt-1 h-10 w-full text-sm font-semibold text-lav-600" onClick={() => hacer((y) => P.cubrirTodo(y, f, x.licencia!.hasta, por, x.dni), (r) => `${r.hechos} reemplazos asignados`, (r) => (r.quedan ? `Quedan ${r.quedan} sin cubrir.` : `Hasta el ${fechaMedia(x.licencia!.hasta)}.`))}>Cubrir todos los días de su licencia</button>}
          </section>
        )
      })}
      <p className="mt-3 text-xs text-muted">Cada docente hace hasta {d.config.personal.reemplazos} reemplazos por semana. Se cambia en Configuración.</p>
      {elige && (
        <Hoja abierta cerrar={() => setElige(null)} titulo={`${elige.nombre} · ${elige.area}`} detalle={`${mayus(fechaMedia(f))}, ${elige.c.inicio} · falta ${quien(elige.titular)}`}>
          <div className="flex flex-col gap-2">
            {lista.map((c) => <button key={c.e.dni} type="button" disabled={c.lleno} onClick={() => { if (hacer((x) => P.cubrir(x, f, elige.clave, c.e.dni, por), 'Reemplazo asignado', `${c.e.nombres} recibió el aviso.`)) setElige(null) }} className="flex items-center gap-3 rounded-2xl bg-lav-50 px-3.5 py-2.5 text-left text-sm disabled:opacity-50"><span className="min-w-0 flex-1"><b className="block">{nombreCorto(c.e)}</b><span className="text-muted">{c.por}{c.semana ? ` · ${c.semana} esta semana` : ''}{c.lleno ? ' · completo' : ''}</span></span><Chip size="sm" variant="soft" color={c.modo === 'dicta' ? 'success' : 'default'}>{c.modo === 'dicta' ? 'Dicta' : 'Acompaña'}</Chip></button>)}
            {!lista.length && <Vacio>Nadie está libre a esa hora.</Vacio>}
          </div>
          {elige.c.cubre !== 'falta' && <Button variant="ghost" fullWidth onPress={() => { if (hacer((x) => P.quitarReemplazo(x, elige.clave), 'Reemplazo quitado')) setElige(null) }}>Quitar a {elige.c.docente}</Button>}
        </Hoja>
      )}
    </>
  )
}

// ---------- Licencias ----------
function Licencias() {
  const { d, rol, yo, hacer } = useApp()
  const [id, setId] = useState('')
  const [txt, setTxt] = useState('')
  const [que, setQue] = useState<'' | 'observar' | 'rechazar' | 'suplente'>('')
  const todas = licencias(d)
  const l = todas.find((x) => x.id === id)
  const pend = todas.filter((x) => ['pedida', 'observada', 'ugel'].includes(x.estado))
  const largas = todas.filter((x) => P.necesitaSuplente(d, x))
  const otras = todas.filter((x) => !pend.includes(x) && !largas.includes(x)).sort((a, b) => b.desde.localeCompare(a.desde)).slice(0, 15)
  const reg = P.regularizacionesPedidas(d)
  const dir = rol === 'direccion'
  const abrir = (x: Licencia, q: typeof que = '') => { setTxt(''); setQue(q); setId(x.id) }
  const fila = (x: Licencia) => { const e = P.estadoLic(d, x); return <Fila key={x.id} icono={<FileText className="size-5" />} color={x.estado === 'pedida' ? 'bg-peach-100 text-peach-700' : undefined} titulo={quien(x.dni)} detalle={<>{P.tipoDe(x.tipo).t}<span className="block">{mayus(P.cuandoLic(x))}</span></>} derecha={<Chip size="sm" variant="soft" color={e.c}>{e.t}</Chip>} onPress={() => abrir(x)} /> }
  const cerrar = () => { setId(''); setQue('') }
  const t = l && P.tipoDe(l.tipo)
  return (
    <>
      {largas.length > 0 && <><Titulo>Necesitan suplente</Titulo><div className="flex flex-col gap-2">{largas.map((x) => <div key={x.id} className={caja}><p className="font-semibold">{quien(x.dni)}</p><p className="text-sm text-muted">{P.tipoDe(x.tipo).t} · {P.cuandoLic(x)}</p>{dir && <Button fullWidth size="sm" className="mt-3" onPress={() => abrir(x, 'suplente')}>{P.publica(d) ? 'Registrar a quien envió la UGEL' : 'Contratar suplente'}</Button>}</div>)}</div></>}
      {reg.length > 0 && <><Titulo>Marcas por regularizar</Titulo><div className="flex flex-col gap-2">{reg.map((r) => <div key={r.id} className={caja}><p className="font-semibold">{quien(r.dni)}</p><p className="text-sm text-muted">{mayus(fechaMedia(r.fecha))}: falta la {r.que}. Dice que fue a las {r.hora}</p><p className="mt-1 text-sm">{r.motivo}</p>{dir && <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((x) => P.resolverRegularizacion(x, r.id, false, nombreCorto(yo)), 'No se regularizó')}>No procede</Button><Button size="sm" className="flex-1" onPress={() => hacer((x) => P.resolverRegularizacion(x, r.id, true, nombreCorto(yo)), 'Marca regularizada', 'La marca original se conserva.')}>Aceptar</Button></div>}</div>)}</div></>}
      <Titulo>Por responder</Titulo>
      <div className="flex flex-col gap-2">{pend.length ? pend.map(fila) : <Vacio>No hay pedidos pendientes.</Vacio>}</div>
      {otras.length > 0 && <><Titulo>Respondidas</Titulo><div className="flex flex-col gap-2">{otras.map(fila)}</div></>}
      {d.suplencias.length > 0 && <><Titulo>Suplentes</Titulo><div className="flex flex-col gap-2">{d.suplencias.map((s) => <Suplente key={s.dni} dni={s.dni} />)}</div></>}
      {l && t && que !== 'suplente' && (
        <Hoja abierta cerrar={cerrar} titulo={t.t} detalle={`${quien(l.dni)} · ${P.cuandoLic(l)}`}
          pie={!dir || !['pedida', 'observada'].includes(l.estado) ? undefined : que ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => (que === 'observar' ? P.observarLicencia(x, l.id, txt) : P.rechazarLicencia(x, l.id, txt)), 'Respuesta enviada')) cerrar() }}>Enviar</Button> : <><Button size="lg" variant="secondary" className="flex-1" onPress={() => setQue(t.derecho ? 'observar' : 'rechazar')}>{t.derecho ? 'Falta algo' : 'No aprobar'}</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => P.aprobarLicencia(x, l.id), P.vaALaUgel(d, l) ? 'Enviada a la UGEL' : 'Aprobada', `${empleado(l.dni)!.nombres} recibió el aviso.`)) cerrar() }}>{P.vaALaUgel(d, l) ? 'Enviar a la UGEL' : 'Aprobar'}</Button></>}>
          <Datos2 filas={[['Motivo', l.motivo], ['Pedida', fechaMedia(l.pedida)], ['Se paga', t.goce ? 'Sí' : 'No'], ['Documento', l.doc ?? (t.sustento ? `Pendiente: ${P.minus(t.sustento)}` : '')], ['Entregar hasta', !l.doc && t.sustento ? fechaMedia(P.limiteSustento(l)) : ''], ['Resolución', l.resolucion ?? ''], ['Respuesta', l.respuesta ?? '']]} />
          {l.tipo === 'medico' && <p className="rounded-2xl bg-lav-50 p-3 text-sm">Lleva {P.diasMedicos(d, l.dni)} de {P.A_CARGO} días de descanso médico este año. {P.diasMedicos(d, l.dni) > P.A_CARGO ? 'Desde el día 21 paga EsSalud: hace falta el CITT.' : `Hasta el día ${P.A_CARGO} paga ${P.publica(d) ? 'la UGEL' : 'el colegio'}; desde el 21, EsSalud.`}</p>}
          {t.derecho && ['pedida', 'observada'].includes(l.estado) && <p className="text-sm text-muted">Es un derecho: puedes pedir el documento, pero no negarlo.</p>}
          {P.vaALaUgel(d, l) && l.estado === 'pedida' && <p className="text-sm text-muted">Se remite en dos días hábiles; la UGEL responde en cinco.</p>}
          {que && <Campo id="li-t" label={que === 'observar' ? 'Qué falta' : 'Por qué no'} area valor={txt} onChange={setTxt} />}
          {l.estado === 'aprobada' && dir && P.diasLic(l) >= 10 && !d.suplencias.some((s) => s.licencia === l.id) && l.hasta > d.hoy && seccionesDocente(d, l.dni).length > 0 && <Button variant="secondary" onPress={() => setQue('suplente')}>Contratar suplente</Button>}
        </Hoja>
      )}
      {l && que === 'suplente' && <FormSuplente key={l.id} l={l} cerrar={cerrar} />}
    </>
  )
}
function Suplente({ dni }: { dni: string }) {
  const { d, rol, hacer } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const s = d.suplencias.find((x) => x.dni === dni)!
  return (
    <div className={caja}>
      <p className="font-semibold">{s.nombres} {s.apellidos}</p><p className="text-sm text-muted">Reemplaza a {quien(s.titular)}, del {fechaCorta(s.desde)} al {fechaMedia(s.hasta)}</p>
      {s.parcial && <p className={`mt-1 text-sm ${s.presentado ? 'text-mint-700' : 'text-peach-700'}`}>{s.presentado ? `Contrato presentado al Ministerio de Trabajo el ${fechaMedia(s.presentado)}` : `Tiempo parcial: presenta el contrato al Ministerio de Trabajo hasta el ${fechaMedia(P.limiteParcial(s))}`}</p>}
      <div className="mt-2 flex gap-4">{!P.publica(d) && <button type="button" className="h-9 text-sm font-semibold text-lav-600" onClick={() => setDoc({ tipo: 'contrato-suplencia', dni })}>Ver contrato</button>}{s.parcial && !s.presentado && rol !== 'docente' && <button type="button" className="h-9 text-sm font-semibold text-lav-600" onClick={() => hacer((x) => P.presentarParcial(x, dni), 'Presentación registrada')}>Ya lo presenté</button>}</div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </div>
  )
}
function FormSuplente({ l, cerrar }: { l: Licencia; cerrar: () => void }) {
  const { d, hacer } = useApp()
  const V = { nombres: '', apellidos: '', dni: '', celular: '', correo: '' }
  const [f, setF] = useState(V)
  const [visto, setVisto] = useState({ titulo: false, antecedentes: false, consulta: false })
  const [res, setRes] = useState<'' | 'ok' | 'no'>('')
  const publica = P.publica(d)
  const p = (x: Partial<typeof f>) => { setF({ ...f, ...x }); if (x.dni !== undefined) { setRes(''); setVisto({ ...visto, consulta: false }) } }
  const consultar = () => { const no = P.impedido(f.dni); setRes(no ? 'no' : 'ok'); setVisto({ ...visto, consulta: true }) }
  const secs = seccionesDocente(d, l.dni)
  return (
    <Hoja abierta cerrar={cerrar} titulo={publica ? 'Registrar suplente' : 'Contratar suplente'} detalle={`Por ${quien(l.dni)}, del ${fechaMedia(l.desde > d.hoy ? l.desde : d.hoy)} al ${fechaMedia(l.hasta)}`} pie={<Button fullWidth size="lg" isDisabled={res === 'no'} onPress={() => { if (hacer((x) => P.contratarSuplente(x, l.id, f, visto), publica ? 'Suplente registrado' : 'Contrato de suplencia registrado', 'Las familias y el titular recibieron el aviso.')) cerrar() }}>{publica ? 'Registrar' : 'Contratar'}</Button>}>
      <p className="rounded-2xl bg-lav-50 p-3 text-sm">Tendrá {P.horasSemana(d, l.dni)} horas por semana{secs.length ? ` en ${secs.map((s) => s.nombre).join(', ')}` : ''}. El puesto queda reservado para {empleado(l.dni)!.nombres}.</p>
      <button type="button" className="-my-1 self-start text-sm font-semibold text-lav-600" onClick={() => { setF({ nombres: 'Karla', apellidos: 'Vera Solís', dni: '97000021', celular: '900000321', correo: 'karla.vera@correo.example' }); setRes(''); setVisto({ titulo: false, antecedentes: false, consulta: false }) }}>Llenar con un ejemplo</button>
      <Campo id="su-n" label="Nombres" valor={f.nombres} onChange={(v) => p({ nombres: v })} /><Campo id="su-a" label="Apellidos" valor={f.apellidos} onChange={(v) => p({ apellidos: v })} />
      <Campo id="su-d" label="DNI" modo="numeric" valor={f.dni} onChange={(v) => p({ dni: soloDigitos(v, 8) })} error={f.dni.length === 8 ? validar.dni(f.dni) : ''} />
      <div className="grid grid-cols-2 gap-3"><Campo id="su-c" label="Celular" modo="tel" valor={f.celular} onChange={(v) => p({ celular: soloDigitos(v, 9) })} /><Campo id="su-m" label="Correo" modo="email" valor={f.correo} onChange={(v) => p({ correo: v })} /></div>
      {res ? <p className={`flex gap-2 rounded-2xl p-3 text-sm ${res === 'ok' ? 'bg-mint-100 text-mint-700' : 'bg-coral-100 text-coral-700'}`}>{res === 'ok' ? <BadgeCheck className="size-5 shrink-0" /> : <TriangleAlert className="size-5 shrink-0" />}{res === 'ok' ? 'Sin impedimento para trabajar en un colegio.' : 'Tiene un impedimento por la Ley 29988: no se puede contratar.'}</p> : <Button variant="secondary" isDisabled={f.dni.length !== 8} onPress={consultar}><Search className="size-4" /> Consultar impedimentos</Button>}
      {([['titulo', 'Revisé su título profesional'], ['antecedentes', 'Tengo sus antecedentes penales y judiciales, o su declaración jurada']] as const).map(([k, t]) => <button key={k} type="button" role="checkbox" aria-checked={visto[k]} onClick={() => setVisto({ ...visto, [k]: !visto[k] })} className="flex items-center gap-3 text-left text-sm font-semibold"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${visto[k] ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{visto[k] && <Check className="size-3.5" />}</span>{t}</button>)}
      <p className="text-xs text-muted">En la prueba, un DNI terminado en 666 sale con impedimento.</p>
    </Hoja>
  )
}

// ---------- Equipo ----------
function Equipo() {
  const { d, sede } = useApp()
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<'pendientes' | 'todos'>('pendientes')
  const [dni, setDni] = useState('')
  const l = P.equipo(d, sede)
  const con = l.filter((e) => P.faltaLegajo(d, e.dni).length)
  const ver = (q.trim() ? l.filter((e) => sinTildes(`${e.nombres} ${e.apellidos} ${e.cargo}`).includes(sinTildes(q))) : filtro === 'pendientes' ? con : l)
  const vencen = l.filter((e) => P.contratoVence(d, P.legajoDe(d, e.dni).contrato))
  return (
    <>
      <div className="grid grid-cols-3 gap-2.5">{([[l.length, 'personas'], [con.length, 'legajos por completar'], [vencen.length, 'contratos por vencer']] as const).map(([n, t]) => <div key={t} className="rounded-[22px] bg-white p-3.5 shadow-sm"><p className="text-2xl font-extrabold tabular">{n}</p><p className="text-xs leading-tight text-muted">{t}</p></div>)}</div>
      <div className="mt-3"><Campo id="eq-q" label="Buscar" valor={q} onChange={setQ} placeholder="Nombre o cargo" /></div>
      <div className="mt-3"><Pastillas etiqueta="Mostrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'pendientes', t: `Por completar (${con.length})` }, { id: 'todos', t: 'Todos' }]} /></div>
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio dibujo>{q ? 'Nadie con ese nombre.' : 'Todos los legajos están completos.'}</Vacio>}
        {ver.slice(0, 40).map((e) => { const f = P.faltaLegajo(d, e.dni); return <Fila key={e.dni} icono={<UserRound className="size-5" />} color={f.length ? 'bg-peach-100 text-peach-700' : 'bg-lav-100 text-lav-600'} titulo={nombreLista(e)} detalle={<>{e.cargo}{f.length > 0 && <span className="block font-semibold text-peach-700">{f.join(' · ')}</span>}</>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setDni(e.dni)} /> })}
        {ver.length > 40 && <p className="text-center text-sm text-muted">Hay {ver.length - 40} más: búscalos por nombre.</p>}
      </div>
      {dni && <LegajoPersona key={dni} dni={dni} cerrar={() => setDni('')} />}
    </>
  )
}
const DOC = { titulo: 'Título profesional', antecedentes: 'Antecedentes penales y judiciales' } as const
function LegajoPersona({ dni, cerrar }: { dni: string; cerrar: () => void }) {
  const { d, rol, hacer } = useApp()
  const e = empleado(dni)!
  const l = P.legajoDe(d, dni)
  const c = l.contrato
  const [hasta, setHasta] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const publica = P.publica(d)
  const dir = rol === 'direccion'
  const horas = P.horasSemana(d, dni)
  const decidido = d.plan.bajas.includes(dni)
  return (
    <Hoja abierta cerrar={cerrar} titulo={`${e.nombres} ${e.apellidos}`} detalle={e.cargo}>
      {l.porRevisar?.map((x) => <div key={x.que} className="rounded-2xl bg-peach-100 p-3.5 text-sm"><p className="font-bold">{DOC[x.que]}</p><p className="text-peach-700">{x.archivo}, enviado el {fechaMedia(x.fecha)}</p><div className="mt-2.5 flex gap-2"><Button size="sm" variant="secondary" className="flex-1 bg-white" onPress={() => hacer((y) => P.revisarDocumento(y, dni, x.que, false), 'Se le pidió otra vez')}>No sirve</Button><Button size="sm" className="flex-1" onPress={() => hacer((y) => P.revisarDocumento(y, dni, x.que, true), 'Documento conforme')}>Conforme</Button></div></div>)}
      <Datos2 filas={[['DNI', dni], ['Celular', e.celular], ['Correo', e.correo], ['Horas de clase', horas ? `${horas} por semana` : ''], ['Título', { registrado: 'Registrado', 'en trámite': 'En trámite', falta: 'Falta' }[l.titulo]], ['Antecedentes', l.antecedentes ? `Vistos el ${fechaMedia(l.antecedentes)}` : 'Faltan'], ...(publica ? [] : [['REGIEP', l.regiep ? `${fechaDoc(l.regiep)}, sin impedimento` : `Falta: era hasta el ${fechaMedia(P.limiteRegiep(d))}`]] as [string, string][])]} />
      {!publica && !l.regiep && <Button size="sm" variant="secondary" onPress={() => hacer((x) => P.registrarRegiep(x, dni), 'Registrado en el REGIEP')}>Ya lo registré en el REGIEP</Button>}
      {l.titulo !== 'registrado' && e.rol === 'docente' && <p className="text-sm text-muted">La ley pide título pedagógico o profesional para enseñar. Haz seguimiento a su titulación.</p>}
      <div className="rounded-2xl bg-lav-50 p-3.5 text-sm">
        <p className="font-bold">{P.NOMBRE_CONTRATO[c.tipo]}</p><p className="text-muted">Desde el {fechaDoc(c.desde)}{c.hasta ? ` hasta el ${fechaDoc(c.hasta)}` : ''}</p>
        {c.hasta && P.contratoVence(d, c) && c.tipo !== 'suplencia' && dir && !publica && (decidido ? <p className="mt-2 font-semibold">No seguirá en {d.anio + 1}.</p> : (
          <div className="mt-3 flex flex-col gap-2"><p>Vence en {diasEntre(d.hoy, c.hasta)} días.</p><Campo id="ct-h" label="Renovar hasta" tipo="date" min={sumarDias(c.hasta, 1)} valor={hasta} onChange={setHasta} /><Button size="sm" onPress={() => hacer((x) => P.renovarContrato(x, dni, hasta), 'Contrato renovado')}>Renovar</Button><Button size="sm" variant="secondary" className="bg-white" onPress={() => hacer((x) => P.pasarAIndeterminado(x, dni), 'Contrato a plazo indeterminado')}>Pasar a plazo indeterminado</Button><Button size="sm" variant="ghost" onPress={() => hacer((x) => P.noRenovar(x, dni), 'Quedó registrado', `La planificación ${d.anio + 1} ya no cuenta con ${e.nombres}.`)}>No renovar</Button></div>
        ))}
      </div>
      <button type="button" className="self-start text-sm font-semibold text-lav-600" onClick={() => setDoc({ tipo: 'constancia-trabajo', dni })}>Constancia de trabajo</button>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Hoja>
  )
}

// ---------- Mes ----------
function Mes() {
  const { d, sede, yo, hacer } = useApp()
  const meses = P.mesesPersonal(d)
  const pend = P.partesPendientes(d)
  const [m, setM] = useState(pend[0] ?? meses.at(-1) ?? '')
  const [dni, setDni] = useState('')
  if (!m) return <Vacio dibujo>La asistencia empieza con las clases.</Vacio>
  const l = P.parteMensual(d, m, sede)
  const publica = P.publica(d)
  const enviado = d.partes[m]
  const abierto = P.finMes(m) >= d.hoy
  const suma = (k: 'tardanzas' | 'minutos' | 'injustificadas' | 'sinGoce' | 'reemplazos') => l.reduce((n, x) => n + x[k], 0)
  const con = l.filter((x) => x.tardanzas || x.injustificadas || x.sinGoce || x.conGoce || x.reemplazos || x.horasSin)
  const x = l.find((y) => y.e.dni === dni)
  const bajar = () => { const url = URL.createObjectURL(new Blob([`\ufeff${P.csvParte(d, m, sede)}`], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = `asistencia-personal-${m}.csv`; a.click(); URL.revokeObjectURL(url) }
  return (
    <>
      <Pastillas etiqueta="Mes" valor={m} onChange={setM} opciones={meses.map((y) => ({ id: y, t: mayus(mes(y)) }))} />
      <div className={`mt-3 rounded-[28px] p-5 ${enviado ? 'bg-mint-100' : abierto ? 'bg-lav-100' : 'bg-peach-100'}`}>
        <p className={`text-sm font-semibold ${enviado ? 'text-mint-700' : abierto ? 'text-lav-600' : 'text-peach-700'}`}>{mayus(mes(m))}</p>
        <p className="mt-1 text-[24px] font-extrabold leading-tight">{enviado ? `Enviada el ${fechaMedia(enviado.fecha)}` : abierto ? 'El mes sigue abierto' : `Envíala hasta el ${fechaMedia(P.limiteParte(m))}`}</p>
        <p className="mt-1 text-sm text-muted">{enviado ? `Por ${enviado.por}. Ya no se puede corregir` : publica ? 'Reporte detallado y consolidado para la UGEL' : 'Para la planilla, con el contador'}</p>
        <div className="mt-4 flex gap-2">{!abierto && !enviado && <Button size="lg" className="flex-1" onPress={() => hacer((y) => P.enviarParte(y, m, nombreCorto(yo)), publica ? 'Enviada a la UGEL' : 'Enviada para la planilla', 'Ya no se puede corregir.')}>Enviar</Button>}<Button size="lg" variant="secondary" className="flex-1 bg-white" onPress={bajar}><Download className="size-5" /> Descargar</Button></div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2.5">{([[suma('tardanzas'), 'tardanzas'], [suma('injustificadas'), 'faltas sin justificar'], [suma('reemplazos'), 'reemplazos']] as const).map(([n, t]) => <div key={t} className="rounded-[22px] bg-white p-3.5 shadow-sm"><p className="text-2xl font-extrabold tabular">{n}</p><p className="text-xs leading-tight text-muted">{t}</p></div>)}</div>
      <Titulo>Con novedades ({con.length})</Titulo>
      <div className="flex flex-col gap-2">{!con.length && <Vacio>Sin novedades.</Vacio>}{con.map((y) => <Fila key={y.e.dni} icono={<Clock3 className="size-5" />} color={y.injustificadas || y.sinGoce ? 'bg-coral-100 text-coral-700' : undefined} titulo={nombreLista(y.e)} detalle={[y.tardanzas && `${y.tardanzas} ${y.tardanzas === 1 ? 'tardanza' : 'tardanzas'} (${y.minutos} min)`, y.injustificadas && `${y.injustificadas} ${y.injustificadas === 1 ? 'falta' : 'faltas'}`, y.conGoce && `${y.conGoce} ${y.conGoce === 1 ? 'día' : 'días'} de licencia`, y.sinGoce && `${y.sinGoce} sin pago`, y.horasSin && `${y.horasSin} h sin pago`, y.reemplazos && `${y.reemplazos} ${y.reemplazos === 1 ? 'reemplazo' : 'reemplazos'}`].filter(Boolean).join(' · ')} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setDni(y.e.dni)} />)}</div>
      <p className="mt-3 text-xs text-muted">El descuento por tardanza se calcula por minutos y el de una falta, por día. El sistema entrega los datos; el pago lo calcula {publica ? 'la UGEL' : 'el contador'}.</p>
      {x && <Hoja abierta cerrar={() => setDni('')} titulo={nombreCorto(x.e)} detalle={`${mayus(mes(m))} · ${x.e.cargo}`}><Datos2 filas={[['Días de trabajo', String(x.dias)], ['Asistió', String(x.asistio)], ['Tardanzas', x.tardanzas ? `${x.tardanzas}, ${x.minutos} minutos` : '0'], ['Faltas sin justificar', String(x.injustificadas)], ['Licencia pagada', String(x.conGoce)], ['Sin pago', x.sinGoce || x.horasSin ? `${x.sinGoce} días, ${x.horasSin} horas` : '0'], ['Reemplazos', String(x.reemplazos)]]} /><Marcas dni={x.e.dni} mes={m} /></Hoja>}
    </>
  )
}
/** Marcas de un mes, con lo regularizado a la vista. */
export function Marcas({ dni, mes: m, ultimos }: { dni: string; mes?: string; ultimos?: string[] }) {
  const { d } = useApp()
  const dias = ultimos ?? Array.from({ length: 31 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`).filter((f) => f <= P.finMes(m!) && f < d.hoy && esLectivo(f)).reverse()
  return (
    <ul className="text-sm">{dias.map((f, i) => {
      const x = P.marcaPersonal(d, dni, f)
      const l = ausenciasEl(d, f).find((y) => y.dni === dni && y.licencia && !y.horas)
      const t = P.tardanza(d, P.entradaDe(x))
      return <li key={f} className={`flex items-center gap-3 py-2.5 ${i ? 'border-t border-separator' : ''}`}><span className="w-20 font-semibold">{mayus(fechaMedia(f))}</span><span className="flex-1 tabular text-muted">{l ? P.tipoDe(l.licencia!.tipo).t : x?.entrada || x?.regularizada ? `${P.entradaDe(x) ?? 'sin entrada'} a ${P.salidaDe(x) ?? 'sin salida'}` : 'Sin marca'}{x?.regularizada && <span className="block text-xs">Regularizada: {x.regularizada.map((y) => y.que).join(' y ')}</span>}</span>{l ? <Chip size="sm" variant="soft" color="accent">Licencia</Chip> : t ? <Chip size="sm" variant="soft" color="warning">{t} min</Chip> : !P.entradaDe(x) || !P.salidaDe(x) ? <Chip size="sm" variant="soft" color="danger">{!P.entradaDe(x) ? 'Falta' : 'Sin salida'}</Chip> : <Check className="size-4 text-mint-700" />}</li>
    })}</ul>
  )
}

/** Lo de personal que espera a dirección y secretaría, en su inicio. */
export function AvisoPersonal() {
  const { d, rol, ir } = useApp()
  const sin = P.porCubrir(d)
  const faltan = [...new Set(sin.map((x) => x.titular))]
  const pend = P.porResponder(d).length + P.regularizacionesPedidas(d).length
  const largas = licencias(d).filter((l) => P.necesitaSuplente(d, l))
  const partes = P.partesPendientes(d)
  const revisar = P.equipo(d).filter((e) => P.legajoDe(d, e.dni).porRevisar?.length).length
  const vencen = P.equipo(d).filter((e) => { const c = P.legajoDe(d, e.dni).contrato; return c.tipo !== 'suplencia' && P.contratoVence(d, c) && !d.plan.bajas.includes(e.dni) && !P.publica(d) }).length
  const f = <ChevronRight className="size-5 text-muted" />
  if (rol === 'secretaria') return <>{revisar > 0 && <Fila icono={<ClipboardList className="size-5" />} color="bg-peach-100 text-peach-700" titulo={revisar === 1 ? 'Un documento del personal por revisar' : `${revisar} documentos del personal por revisar`} derecha={f} onPress={() => ir('personal', 'equipo')} />}{partes.length > 0 && <Fila icono={<Clock3 className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Asistencia del personal: ${mes(partes[0])}`} detalle={`Envíala hasta el ${fechaMedia(P.limiteParte(partes[0]))}`} derecha={f} onPress={() => ir('personal', 'mes')} />}</>
  return (
    <>
      {sin.length > 0 && <Fila icono={sin.length} color="bg-coral-100 text-coral-700" titulo={faltan.length === 1 ? `Hoy falta ${quien(faltan[0])}` : `Hoy faltan ${faltan.length} docentes`} detalle={`${sin.length} ${sin.length === 1 ? 'clase' : 'clases'} por cubrir`} derecha={f} onPress={() => ir('personal')} />}
      {largas.map((l) => <Fila key={l.id} icono={<UserRoundX className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Falta suplente de ${quien(l.dni)}`} detalle={P.cuandoLic(l)} derecha={f} onPress={() => ir('personal', 'licencias')} />)}
      {pend > 0 && <Fila icono={pend} color="bg-peach-100 text-peach-700" titulo="Licencias y permisos por responder" derecha={f} onPress={() => ir('personal', 'licencias')} />}
      {vencen > 0 && <Fila icono={vencen} color="bg-peach-100 text-peach-700" titulo="Contratos por vencer" detalle="Renueva, pásalos a plazo indeterminado o avisa que terminan" derecha={f} onPress={() => ir('personal', 'equipo')} />}
    </>
  )
}
