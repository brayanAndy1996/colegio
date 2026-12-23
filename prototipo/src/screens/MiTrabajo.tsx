// Mi trabajo: marcación, licencias, reemplazos y legajo de cada persona del colegio.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { ChevronRight, Clock3, Fingerprint, PenLine, Plus, Repeat } from 'lucide-react'
import { useApp } from '../store'
import * as P from '../dominio/personal'
import { HORAS_DIA } from '../dominio/horario'
import { esLectivo, fechaDoc, fechaLarga, fechaMedia, hora12, lectivosEntre, mayus, sumarDias } from '../dominio/base'
import { CUENTAS_DOCENTE } from '../dominio/catalogo'
import { ausenciasEl, licencias } from '../dominio/reglas'
import type { TipoLicencia } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, Titulo, Vacio } from '../components/ui'
import { Marcas } from './Personal'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
export function MiTrabajo() {
  const { param, rol } = useApp()
  const [vista, setVista] = useState<'marca' | 'licencias' | 'reemplazos' | 'legajo'>((['licencias', 'reemplazos', 'legajo'].includes(param) ? param : 'marca') as 'marca')
  return (
    <Pantalla encabezado={<Encabezado titulo="Mi trabajo" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'marca', t: 'Marcación' }, { id: 'licencias', t: 'Licencias' }, ...(rol === 'docente' ? [{ id: 'reemplazos' as const, t: 'Reemplazos' }] : []), { id: 'legajo', t: 'Mi legajo' }]} />
      <div className="mt-3">{vista === 'marca' ? <Marcacion /> : vista === 'licencias' ? <MisLicencias /> : vista === 'reemplazos' ? <MisReemplazos /> : <MiLegajo />}</div>
    </Pantalla>
  )
}

// ---------- Marcación ----------
function Marcacion() {
  const { d, dni, hacer } = useApp()
  const m = P.marcaPersonal(d, dni, d.hoy)
  const licencia = ausenciasEl(d, d.hoy).find((x) => x.dni === dni && x.licencia && !x.horas)?.licencia
  const que = m?.entrada ? 'salida' : 'entrada'
  const [abre, setAbre] = useState(false)
  const [hora, setHora] = useState('')
  const [reg, setReg] = useState(false)
  const dias = [...lectivosEntre(sumarDias(d.hoy, -14), sumarDias(d.hoy, -1))].reverse().slice(0, 8)
  const V = { fecha: dias[0] ?? d.hoy, que: 'salida' as 'entrada' | 'salida', hora: '14:45', motivo: '' }
  const [f, setF] = useState(V)
  const t = P.tardanza(d, m?.entrada)
  const pedidas = d.regularizaciones.filter((r) => r.dni === dni)
  return (
    <>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p>
        {licencia ? <p className="mt-1 text-[24px] font-extrabold leading-tight">Hoy tienes licencia</p> : !esLectivo(d.hoy) ? <p className="mt-1 text-[24px] font-extrabold leading-tight">Hoy no se marca</p> : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">{([['Entrada', m?.entrada], ['Salida', m?.salida]] as const).map(([x, v]) => <div key={x} className="rounded-2xl bg-white p-3"><p className="text-xs font-semibold text-muted">{x}</p><p className="text-xl font-extrabold tabular">{v ?? '—'}</p></div>)}</div>
            {t > 0 && <p className="mt-2 text-sm font-semibold text-peach-700">Tardanza de {t} minutos</p>}
            <Button fullWidth size="lg" className="mt-3" isDisabled={!!m?.salida} onPress={() => { setHora(que === 'entrada' ? '07:24' : '14:47'); setAbre(true) }}><Fingerprint className="size-5" /> {m?.salida ? 'Jornada registrada' : `Marcar ${que}`}</Button>
          </>
        )}
        <p className="mt-3 text-sm text-muted">Horario: {hora12(P.JORNADA.entra)} a {hora12(P.JORNADA.sale)} Refrigerio: {P.JORNADA.refrigerio} minutos. Tolerancia: {d.config.personal.tolerancia} minutos.</p>
      </div>
      <div className="mb-3 mt-6 flex items-center justify-between"><h2 className="text-[17px] font-bold">Días anteriores</h2><Button size="sm" variant="secondary" onPress={() => { setF(V); setReg(true) }}>Falta una marca</Button></div>
      <div className="rounded-[24px] bg-white px-4 shadow-sm">{dias.length ? <Marcas dni={dni} ultimos={dias} /> : <p className="py-4 text-sm text-muted">Todavía no hay días registrados.</p>}</div>
      {pedidas.length > 0 && <><Titulo>Regularizaciones</Titulo><div className="flex flex-col gap-2">{pedidas.map((r) => <Fila key={r.id} titulo={`${mayus(fechaMedia(r.fecha))}, ${r.que}: ${r.hora}`} detalle={r.motivo} derecha={<Chip size="sm" variant="soft" color={r.estado === 'aprobada' ? 'success' : r.estado === 'rechazada' ? 'danger' : 'warning'}>{r.estado === 'pedida' ? 'En revisión' : mayus(r.estado)}</Chip>} />)}</div></>}
      <Hoja abierta={abre} cerrar={() => setAbre(false)} titulo={`Marcar ${que}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.marcar(x, dni, que, hora), que === 'entrada' ? 'Entrada registrada' : 'Salida registrada')) setAbre(false) }}>Marcar</Button>}>
        <Campo id="ma-h" label="Hora de la prueba" tipo="time" valor={hora} onChange={setHora} />
        <p className="text-sm text-muted">En el colegio real la hora la pone el sistema y no se puede elegir. Aquí puedes cambiarla para probar una tardanza.</p>
      </Hoja>
      <Hoja abierta={reg} cerrar={() => setReg(false)} titulo="Falta una marca" detalle="Dirección lo revisa. Lo que ya marcaste no se borra" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.pedirRegularizacion(x, dni, f), 'Pedido enviado', 'Dirección lo revisará.')) setReg(false) }}>Enviar</Button>}>
        <Elegir label="Día" valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} opciones={dias.map((x) => ({ id: x, t: mayus(fechaMedia(x)) }))} />
        <div className="grid grid-cols-2 gap-3"><Elegir label="Marca" valor={f.que} onChange={(v) => setF({ ...f, que: v as 'entrada' })} opciones={[{ id: 'entrada', t: 'Entrada' }, { id: 'salida', t: 'Salida' }]} /><Campo id="rg-h" label="Hora" tipo="time" valor={f.hora} onChange={(v) => setF({ ...f, hora: v })} /></div>
        <Campo id="rg-m" label="Qué pasó" area valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} />
      </Hoja>
    </>
  )
}

// ---------- Licencias ----------
function MisLicencias() {
  const { d, dni, hacer } = useApp()
  const [nueva, setNueva] = useState(false)
  const V = { tipo: 'medico' as TipoLicencia, desde: d.hoy, hasta: d.hoy, porHoras: false, de: '0', a: '1', motivo: '', extra: false, doc: '' }
  const [f, setF] = useState(V)
  const [id, setId] = useState('')
  const [doc, setDoc] = useState('')
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const t = P.tipoDe(f.tipo)
  const mias = licencias(d).filter((l) => l.dni === dni)
  const l = mias.find((x) => x.id === id)
  const elegir = (v: TipoLicencia) => { const x = P.tipoDe(v); const desde = x.antes ? sumarDias(d.hoy, x.antes) : d.hoy; const max = x.max && !x.habiles && x.goce && x.derecho ? x.max(d, false) : 1; p({ tipo: v, desde, hasta: sumarDias(desde, max > 90 || ['duelo', 'grave', 'paternidad'].includes(v) ? max - 1 : 0), porHoras: v === 'cita', extra: false, doc: '' }) }
  const horas = f.porHoras && t.porHoras
  const enviar = () => { if (hacer((x) => P.pedirLicencia(x, dni, { tipo: f.tipo, desde: f.desde, hasta: f.hasta, horas: horas ? [+f.de, +f.a] : undefined, motivo: f.motivo, extra: f.extra || undefined, doc: f.doc || undefined }), 'Pedido enviado', f.desde <= d.hoy ? 'Dirección ya sabe que no vienes y cubrirá tus clases.' : 'Dirección lo revisará.')) { setNueva(false); setF(V) } }
  const usados = P.diasMedicos(d, dni)
  return (
    <>
      <Button fullWidth size="lg" onPress={() => { setF(V); setNueva(true) }}><Plus className="size-5" /> Pedir licencia o permiso</Button>
      <Titulo>Mis pedidos</Titulo>
      <div className="flex flex-col gap-2">
        {!mias.length && <Vacio>No has pedido licencias ni permisos este año.</Vacio>}
        {mias.map((x) => { const e = P.estadoLic(d, x); return <Fila key={x.id} titulo={P.tipoDe(x.tipo).t} detalle={<>{mayus(P.cuandoLic(x))}{P.debeSustento(d, x) && <span className="block font-semibold text-peach-700">Entrega el documento hasta el {fechaMedia(P.limiteSustento(x))}</span>}</>} derecha={<Chip size="sm" variant="soft" color={e.c}>{e.t}</Chip>} onPress={() => { setDoc(''); setId(x.id) }} /> })}
      </div>
      {usados > 0 && <p className="mt-3 text-sm text-muted">Descanso médico este año: {usados} {usados === 1 ? 'día' : 'días'}. Los primeros {P.A_CARGO} los paga {P.publica(d) ? 'la UGEL' : 'el colegio'}; desde el 21, EsSalud.</p>}
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Pedir licencia o permiso" pie={<Button fullWidth size="lg" onPress={enviar}>{t.antes ? 'Enviar pedido' : 'Avisar'}</Button>}>
        <Elegir label="Tipo" valor={f.tipo} onChange={(v) => elegir(v as TipoLicencia)} opciones={P.tiposPara(d).map((x) => ({ id: x.id, t: x.t }))} />
        <p className="-mt-1 text-sm text-muted">{t.que}. {t.goce ? 'Se paga' : 'No se paga'}{t.max ? `, hasta ${t.max(d, f.extra)} días${t.habiles ? ' hábiles' : ''}` : ''}.</p>
        {t.porHoras && t.id !== 'cita' && <Interruptor titulo="Solo unas horas" isSelected={f.porHoras} onChange={(v) => p({ porHoras: v })} />}
        {t.extra && <Interruptor titulo={t.extra(d)} isSelected={f.extra} onChange={(v) => p({ extra: v, hasta: sumarDias(f.desde, t.max!(d, v) - 1) })} />}
        {horas ? <><Campo id="lc-d" label="Fecha" tipo="date" valor={f.desde} onChange={(v) => p({ desde: v, hasta: v })} /><div className="grid grid-cols-2 gap-3"><Elegir label="Desde" valor={f.de} onChange={(v) => p({ de: v })} opciones={HORAS_DIA.map((h, i) => ({ id: String(i), t: h[0] }))} /><Elegir label="Hasta" valor={f.a} onChange={(v) => p({ a: v })} opciones={HORAS_DIA.map((h, i) => ({ id: String(i), t: h[1] }))} /></div></>
          : <div className="grid grid-cols-2 gap-3"><Campo id="lc-d" label="Desde" tipo="date" valor={f.desde} onChange={(v) => p({ desde: v, hasta: v > f.hasta ? v : f.hasta })} /><Campo id="lc-h" label="Hasta" tipo="date" min={f.desde} valor={f.hasta} onChange={(v) => p({ hasta: v })} /></div>}
        <Campo id="lc-m" label="Motivo" opcional={t.derecho} area valor={f.motivo} onChange={(v) => p({ motivo: v })} />
        {t.sustento && <Archivo nombre={t.sustento} ayuda={t.id === 'maternidad' ? 'Obligatorio' : `Si aún no lo tienes, entrégalo hasta ${t.plazo} ${t.plazo === 1 ? 'día hábil' : 'días hábiles'} después`} valor={f.doc} onChange={(v) => p({ doc: v })} />}
        {P.publica(d) && !horas && <p className="text-xs text-muted">Dirección lo remite a la UGEL, que responde en cinco días hábiles.</p>}
      </Hoja>
      {l && <Hoja abierta cerrar={() => setId('')} titulo={P.tipoDe(l.tipo).t} detalle={mayus(P.cuandoLic(l))}>
        <Datos2 filas={[['Estado', P.estadoLic(d, l).t], ['Motivo', l.motivo], ['Documento', l.doc ?? ''], ['Resolución', l.resolucion ?? ''], ['Respuesta', l.respuesta ?? '']]} />
        {!l.doc && P.tipoDe(l.tipo).sustento && !['rechazada', 'anulada'].includes(l.estado) && <><Archivo nombre={P.tipoDe(l.tipo).sustento} ayuda={`Hasta el ${fechaMedia(P.limiteSustento(l))}`} valor={doc} onChange={setDoc} /><Button isDisabled={!doc} onPress={() => { if (hacer((x) => P.sustentar(x, l.id, doc), 'Documento entregado')) setId('') }}>Entregar</Button></>}
        {l.desde > d.hoy && !['rechazada', 'anulada'].includes(l.estado) && <Button variant="secondary" onPress={() => { if (hacer((x) => P.anularLicencia(x, l.id), 'Pedido anulado')) setId('') }}>Anular el pedido</Button>}
      </Hoja>}
    </>
  )
}

// ---------- Reemplazos ----------
function MisReemplazos() {
  const { d, dni, hacer } = useApp()
  const [clave, setClave] = useState('')
  const [txt, setTxt] = useState('')
  const hago = P.misReemplazos(d, dni)
  const dejo = P.misClasesAusentes(d, dni)
  const x = dejo.find((y) => y.clave === clave)
  return (
    <>
      <Titulo>Clases que cubres</Titulo>
      <div className="flex flex-col gap-2">{!hago.length && <Vacio>No tienes reemplazos en estos días.</Vacio>}{hago.map((y) => <Fila key={y.clave} icono={<Repeat className="size-5" />} color="bg-sky-100 text-sky-700" titulo={`${y.nombre} · ${y.area}`} detalle={<>{y.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(y.fecha))}, {y.c.inicio}, {y.c.aula}<span className="block">{y.c.actividad ? `Actividad: ${y.c.actividad}` : `${y.c.titular} aún no deja actividad`}</span></>} derecha={<Chip size="sm" variant="soft" color={y.c.cubre === 'dicta' ? 'success' : 'default'}>{y.c.cubre === 'dicta' ? 'Dictas' : 'Acompañas'}</Chip>} />)}</div>
      {dejo.length > 0 && <><Titulo>Clases que otra persona cubrirá</Titulo><p className="-mt-1.5 mb-2.5 text-sm text-muted">Deja una actividad para que la sección no pierda la clase.</p><div className="flex flex-col gap-2">{dejo.map((y) => <Fila key={y.clave} icono={<PenLine className="size-5" />} color={y.c.actividad ? 'bg-mint-100 text-mint-700' : 'bg-peach-100 text-peach-700'} titulo={`${y.nombre} · ${y.area}`} detalle={<>{y.fecha === d.hoy ? 'Hoy' : mayus(fechaMedia(y.fecha))}, {y.c.inicio}. {y.c.cubre === 'falta' ? 'Falta asignar a alguien' : y.c.docente}{y.c.actividad && <span className="block">{y.c.actividad}</span>}</>} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => { setTxt(y.c.actividad ?? ''); setClave(y.clave) }} />)}</div></>}
      <Hoja abierta={!!x} cerrar={() => setClave('')} titulo="Actividad para la clase" detalle={x && `${x.nombre} · ${x.area}, ${fechaMedia(x.fecha)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => P.dejarActividad(y, clave, txt), 'Actividad guardada', x?.c.cubre === 'falta' ? 'La verá quien cubra la clase.' : `${x?.c.docente} ya la ve.`)) setClave('') }}>Guardar</Button>}><Campo id="ac-r" label="Qué hará la sección" area valor={txt} onChange={setTxt} placeholder="Ej.: página 48 del libro, ejercicios 1 al 6, en parejas" /></Hoja>
    </>
  )
}

// ---------- Legajo ----------
function MiLegajo() {
  const { d, dni, yo, rol, hacer } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const l = P.legajoDe(d, dni)
  const horas = P.horasSemana(d, dni)
  const espera = (q: 'titulo' | 'antecedentes') => l.porRevisar?.find((x) => x.que === q)
  return (
    <>
      <div className={caja}>
        <p className="font-bold">{yo.cargo}</p>
        <div className="mt-3"><Datos2 filas={[['Contrato', P.NOMBRE_CONTRATO[l.contrato.tipo]], ['Desde', fechaDoc(l.contrato.desde)], ['Hasta', l.contrato.hasta ? fechaDoc(l.contrato.hasta) : ''], ['Horas de clase', horas ? `${horas} por semana` : ''], ...(rol === 'docente' ? [['Título', l.titulo === 'registrado' ? 'Registrado' : 'En trámite']] as [string, string][] : []), ['Antecedentes', l.antecedentes ? `Vistos el ${fechaMedia(l.antecedentes)}` : 'Por entregar']]} /></div>
        <Button fullWidth variant="secondary" className="mt-4" onPress={() => setDoc({ tipo: 'constancia-trabajo', dni })}>Constancia de trabajo</Button>
      </div>
      <Titulo>Actualizar documentos</Titulo>
      <div className="flex flex-col gap-3">{(['titulo', 'antecedentes'] as const).filter((q) => q !== 'titulo' || rol === 'docente').map((q) => { const e = espera(q); const t = q === 'titulo' ? 'Título profesional' : 'Antecedentes penales y judiciales'; return e ? <Fila key={q} icono={<Clock3 className="size-5" />} color="bg-peach-100 text-peach-700" titulo={t} detalle={`${e.archivo} · en revisión`} /> : <Archivo key={q} nombre={t} ayuda={q === 'titulo' ? 'Lo revisa secretaría' : 'Certificado o declaración jurada de este año'} valor="" onChange={(v) => v && hacer((x) => P.enviarDocumento(x, dni, q, v), 'Documento enviado', 'Secretaría lo revisará.')} /> })}</div>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

/** Lo de su trabajo que espera a cada persona, en su inicio. */
export function AvisoTrabajo() {
  const { d, dni, ir } = useApp()
  const m = P.marcaPersonal(d, dni, d.hoy)
  const f = <ChevronRight className="size-5 text-muted" />
  const doc = licencias(d).filter((l) => l.dni === dni && P.debeSustento(d, l) && !P.sinSustento(d, l))[0]
  const dejar = CUENTAS_DOCENTE.includes(dni) ? P.misClasesAusentes(d, dni).filter((x) => !x.c.actividad) : []
  return (
    <>
      {m && !m.entrada && <Fila icono={<Fingerprint className="size-5" />} titulo="Marca tu entrada" derecha={f} onPress={() => ir('mi-trabajo')} />}
      {doc && <Fila icono={<Clock3 className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Entrega: ${P.minus(P.tipoDe(doc.tipo).sustento)}`} detalle={`Hasta el ${fechaMedia(P.limiteSustento(doc))}`} derecha={f} onPress={() => ir('mi-trabajo', 'licencias')} />}
      {dejar.length > 0 && <Fila icono={<PenLine className="size-5" />} color="bg-peach-100 text-peach-700" titulo={dejar.length === 1 ? 'Deja la actividad de una clase' : `Deja la actividad de ${dejar.length} clases`} detalle={`No estarás el ${fechaMedia(dejar[0].fecha)}`} derecha={f} onPress={() => ir('mi-trabajo', 'reemplazos')} />}
    </>
  )
}
