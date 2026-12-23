// Caja, depósitos, deudas, solicitudes y Libro de Reclamaciones: lo que ven secretaría y dirección.
import { useMemo, useState } from 'react'
import { Alert, Button, Chip, ProgressBar } from '@heroui/react'
import { Banknote, ChevronRight, FileText, HandCoins, HeartHandshake, Info, Landmark, MailWarning, Phone, Send, Undo2, Users } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { enumerar, fechaCorta, fechaMedia, iso, mayus, mesEscolar, nombreMes, partes, relativa, semilla, soles, sumarHabiles, sumarMeses } from '../dominio/base'
import { NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import * as P from '../dominio/pagos'
import { acuerdosDe, alumnoPor, alumnosDelAnio, apoderadoPor, cobranza, cuotas, dondeEstudia, gradoDe, nombreCorto, pausaCobro, plazo, seccionPor, vencidas as vencidasDe } from '../dominio/reglas'
import type { Alumno, Beca, Cobro, Cuota, TipoBeca, TipoGestion } from '../dominio/tipos'
import { Cronograma, useSeleccion } from '../components/Cuotas'
import { Documento, type Doc } from '../components/Documentos'
import { IlusAlcancia } from '../components/Ilustraciones'
import { HojaPago } from '../components/Pago'
import { Botonera, BuscarAlumno, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'
import { COLOR_ACUERDO, PedirAcuerdo } from './Pagos'

type Vista = 'resumen' | 'deudas' | 'solicitudes' | 'reclamos' | 'caja' | 'depositos'
const caja = 'rounded-[24px] bg-white p-4 shadow-sm'

export function Cobranza() {
  const { d, rol, esPrivada, ir, param, ver } = useApp()
  if (!esPrivada) return <Pantalla encabezado={<Encabezado titulo="Cobranza" />}><div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm"><IlusAlcancia className="h-28" /><p className="mt-4 text-lg font-bold">Colegio de gestión pública</p><p className="mt-1 text-sm text-muted">No hay pensiones que cobrar.</p>{rol === 'direccion' && <Button className="mt-5" onPress={() => ir('configuracion')}>Ir a configuración</Button>}</div></Pantalla>
  const cuenta = param.startsWith('cuenta:') ? alumnoPor(d, param.slice(7)) : undefined
  if (cuenta) return <Cuenta key={cuenta.id} a={cuenta} />
  const p = P.pendientes(d)
  const n = (t: string, x: number) => (x ? `${t} (${x})` : t)
  const recl = d.reclamos.filter((x) => x.estado === 'pendiente').length
  const opciones: { id: Vista; t: string }[] = rol === 'direccion'
    ? [{ id: 'resumen', t: 'Resumen' }, { id: 'deudas', t: 'Deudas' }, { id: 'solicitudes', t: n('Solicitudes', p.becas.length + p.acuerdos.length) }, { id: 'reclamos', t: n('Reclamos', recl) }]
    : [{ id: 'caja', t: 'Caja' }, { id: 'depositos', t: n('Depósitos', p.depositos.length) }, { id: 'deudas', t: 'Deudas' }]
  const vista = param.startsWith('LR-') ? 'reclamos' : opciones.find((o) => o.id === param)?.id ?? opciones[0].id
  return (
    <Pantalla encabezado={<Encabezado titulo={rol === 'secretaria' ? 'Caja y pensiones' : 'Cobranza'} />}>
      <Pastillas etiqueta="Sección" valor={vista} onChange={(v) => ver({ param: v })} opciones={opciones} />
      <div className="mt-4">{{ resumen: <Resumen />, deudas: <Deudas />, solicitudes: <Solicitudes />, reclamos: <Reclamos />, caja: <Caja />, depositos: <Depositos /> }[vista]}</div>
    </Pantalla>
  )
}

const useAlumnos = () => {
  const { d, sede } = useApp()
  return useMemo(() => alumnosDelAnio(d).filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede), [d, sede])
}
const Barra = ({ t, pct, v, color = 'bg-accent' }: { t: string; pct: number; v: string; color?: string }) => (
  <div className="flex items-center gap-3"><span className="w-28 shrink-0 text-sm font-semibold">{t}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-lav-50"><span className={`block h-full rounded-full ${color}`} style={{ width: `${pct}%` }} /></span><span className="w-24 text-right text-sm font-bold tabular">{v}</span></div>
)

// ---------- Resumen (dirección) ----------
function Resumen() {
  const { d, multiSede, ir } = useApp()
  const al = useAlumnos()
  const { r, meses, niveles } = useMemo(() => ({
    r: cobranza(d, al), meses: P.porMes(d, al, mesEscolar(d)),
    niveles: NIVELES.filter((n) => d.config.niveles[n]).map((n) => { const x = al.filter((a) => gradoDe(d, a).nivel === n); return { n, total: x.length, debe: x.filter((a) => vencidasDe(d, a).length).length } }),
  }), [d, al])
  const pct = r.esperado ? Math.round((r.recaudado / r.esperado) * 100) : 0
  const mayor = Math.max(1, ...r.tramos.map((x) => x.monto))
  const devs = P.pendientes(d).devoluciones
  return (
    <>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Pensiones de {nombreMes(mesEscolar(d))}</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(r.recaudado)}</p><p className="mt-1.5 text-sm text-muted">de {soles(r.esperado)} por cobrar este mes</p>
        <ProgressBar aria-label="Recaudación del mes" value={pct} className="mt-4" color="success"><ProgressBar.Track className="bg-white"><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
        <p className="mt-2 text-sm font-semibold">{pct}% cobrado{r.becas > 0 && ` · ${soles(r.becas)} en becas`}</p>
      </div>
      <Titulo>Deuda vencida: {soles(r.vencido)}</Titulo>
      <div className={`flex flex-col gap-2.5 ${caja}`}>
        {r.tramos.map((x) => <Barra key={x.t} t={x.t} pct={(x.monto / mayor) * 100} v={soles(x.monto).replace(/\.\d\d$/, '')} color="bg-peach-400" />)}
        <Button fullWidth variant="secondary" className="mt-1" onPress={() => ir('cobranza', 'deudas')}>Ver a las {r.morosos.length} familias</Button>
      </div>
      <Titulo>Cobrado de cada mes</Titulo>
      <div className={`flex flex-col gap-2.5 ${caja}`}>{meses.map((m) => <Barra key={m.mes} t={mayus(nombreMes(m.mes))} pct={m.pct} v={`${m.pct}%`} />)}</div>
      <Titulo>Alumnos con deuda</Titulo>
      <div className={caja}><Datos2 filas={niveles.map((x) => [NIVEL_NOMBRE[x.n], `${x.debe} de ${x.total} (${((x.debe / Math.max(1, x.total)) * 100).toFixed(1)}%)`])} /></div>
      <Titulo>Cómo pagan este mes</Titulo>
      <div className={caja}><Datos2 filas={Object.entries(r.medios).sort((x, y) => y[1] - x[1]).map(([m, v]) => [m, soles(v)])} /></div>
      {devs.length > 0 && <><Titulo>Por devolver</Titulo><Devoluciones /></>}
      <Alert status="accent" className="mt-4"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>{d.config.cobranza.interes ? 'Se cobra el interés legal (1.99% al año).' : 'No se cobra interés por atraso.'} {d.config.cobranza.retiene ? 'Se retiene el certificado de los periodos no pagados.' : 'No se retienen certificados.'} <button type="button" className="font-semibold text-lav-600" onClick={() => ir('configuracion')}>Cambiar</button></Alert.Description></Alert.Content></Alert>
    </>
  )
}

// ---------- Deudas ----------
function Deudas() {
  const { d, yo, multiSede, hacer, ir } = useApp()
  const al = useAlumnos()
  const [orden, setOrden] = useState<'todas' | 'gestion' | 'espera'>('todas')
  const [tope, setTope] = useState(15)
  const r = useMemo(() => cobranza(d, al), [d, al])
  const quien = nombreCorto(yo)
  const filas = useMemo(() => r.morosos.map((x) => ({ ...x, pausa: pausaCobro(d, x.a), ultima: P.gestionesDe(d, x.a.id)[0] })), [d, r])
  const espera = filas.filter((x) => x.pausa)
  const sin = filas.filter((x) => !x.pausa && !x.ultima)
  const ver = orden === 'espera' ? espera : orden === 'gestion' ? sin : filas
  const porAvisar = filas.filter((x) => !x.pausa && d.recordatorios[x.a.id] !== d.hoy)
  return (
    <>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <div className="rounded-[28px] bg-coral-100 p-5">
        <p className="text-sm font-semibold text-coral-700">Vencido</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(r.vencido)}</p>
        <p className="mt-1.5 text-sm text-muted">{r.morosos.length} alumnos{espera.length > 0 && ` · ${espera.length} esperan una respuesta del colegio`}</p>
        {r.morosos.length > 0 && <Button fullWidth size="lg" className="mt-4" isDisabled={!porAvisar.length} onPress={() => hacer((x) => A.recordar(x, porAvisar, quien), 'Recordatorios enviados', `${porAvisar.length} familias por la app.`)}><Send className="size-4" /> {porAvisar.length ? `Recordar a ${porAvisar.length} familias` : 'Ya se avisó hoy'}</Button>}
      </div>
      <div className="mt-4"><Pastillas etiqueta="Filtrar" valor={orden} onChange={(v) => { setOrden(v); setTope(15) }} opciones={[{ id: 'todas', t: 'Todas' }, { id: 'gestion', t: `Sin avisar (${sin.length})` }, { id: 'espera', t: `En espera (${espera.length})` }]} /></div>
      <div className="mt-3 flex flex-col gap-2">
        {!ver.length && <Vacio>No hay familias en esta lista.</Vacio>}
        {ver.slice(0, tope).map((x) => (
          <Fila key={x.a.id} etiqueta={`Ver cuenta de ${nombreCorto(x.a)}`} titulo={nombreCorto(x.a)} onPress={() => ir('cobranza', `cuenta:${x.a.id}`)}
            detalle={<><b className="whitespace-nowrap text-coral-700 tabular">{soles(x.monto)}</b> · {x.dias} días<span className="block">{x.pausa || (x.ultima ? `${P.GESTIONES[x.ultima.tipo].hecho} ${relativa(x.ultima.fecha, d.hoy)}` : `${mayus(enumerar(x.cuotas))} · ${dondeEstudia(d, x.a)}`)}</span></>}
            derecha={<ChevronRight className="size-5 shrink-0 text-muted" />} />
        ))}
        {ver.length > tope && <Button variant="ghost" onPress={() => setTope(tope + 20)}>Ver más ({ver.length - tope})</Button>}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Se escribe solo al apoderado, nunca al alumno. Está prohibido publicar listas de deudores.</p>
    </>
  )
}

// ---------- Cuenta de un alumno ----------
function Cuenta({ a }: { a: Alumno }) {
  const { d, rol, yo, hacer, ir } = useApp()
  const quien = nombreCorto(yo)
  const cs = cuotas(d, a)
  const { vencidas, elegidas, marcar, total, limpiar } = useSeleccion(cs)
  const [hoja, setHoja] = useState<'' | 'pagar' | 'acuerdo' | 'carta' | 'beneficio' | 'fin'>('')
  const [gestion, setGestion] = useState<TipoGestion | ''>('')
  const [texto, setTexto] = useState('')
  const [anular, setAnular] = useState<Cuota | null>(null)
  const [motivo, setMotivo] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const apo = apoderadoPor(d, a.apoderado)!
  const pausa = pausaCobro(d, a)
  const dias = cobranza(d, [a]).morosos[0]?.dias ?? 0
  const sugiere = P.sugerida(dias)
  const hechas = P.gestionesDe(d, a.id)
  const beca = P.becaVigente(d, a.id)
  const acuerdo = acuerdosDe(d, a.id)[0]
  const debe = vencidas.reduce((n, c) => n + c.monto, 0)
  const interes = vencidas.reduce((n, c) => n + c.interes, 0)
  const activo = a.estado === 'matriculado'
  return (
    <Pantalla encabezado={<Encabezado titulo={nombreCorto(a)} atras={() => ir('cobranza', rol === 'secretaria' && !vencidas.length ? 'caja' : 'deudas')} />}>
      <div className={`rounded-[28px] p-5 ${vencidas.length ? 'bg-coral-100' : 'bg-lav-100'}`}>
        <p className={`text-sm font-semibold ${vencidas.length ? 'text-coral-700' : 'text-lav-600'}`}>{vencidas.length ? `Vencido hace ${dias} días` : 'Al día'}</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(vencidas.length ? debe + interes : 0)}</p>
        <p className="mt-2 text-sm text-muted">{dondeEstudia(d, a)}{interes > 0 && ` · incluye ${soles(interes)} de interés legal`}</p>
        {rol === 'secretaria' && elegidas.length > 0 && <Button fullWidth size="lg" className="mt-4" onPress={() => setHoja('pagar')}>Cobrar {soles(total)}</Button>}
      </div>
      {pausa && <button type="button" onClick={() => ir('cobranza', pausa.startsWith('Dep') ? 'depositos' : 'solicitudes')} disabled={pausa.startsWith('Dep') ? rol !== 'secretaria' : rol !== 'direccion'} className="mt-3 w-full rounded-[22px] bg-peach-100 p-3.5 text-left text-sm text-peach-700"><b>{pausa}.</b> Primero respóndele a la familia; mientras tanto no se le cobra.</button>}
      <div className="mt-3"><Datos2 filas={[['Apoderado', `${apo.nombres} ${apo.apellidos}`], ['Celular', <a key="t" className="text-lav-600" href={`tel:+51${apo.celular}`}>{apo.celular}</a>], ['Correo', apo.correo], ['Beca', beca ? `${beca.pct}% · ${P.TIPO_BECA[beca.tipo].t.replace(/^(Beca|Descuento) /, '')}` : ''], ['Acuerdo', acuerdo ? mayus(P.estadoAcuerdo(d, acuerdo)) : '']]} /></div>

      {vencidas.length > 0 && !pausa && (
        <>
          <Titulo>Seguimiento</Titulo>
          <p className="-mt-1.5 mb-2.5 text-sm text-muted">Por el atraso corresponde: {P.GESTIONES[sugiere].t.toLowerCase()}.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button fullWidth variant={sugiere === 'recordatorio' ? 'primary' : 'secondary'} className={sugiere === 'recordatorio' ? '' : 'bg-white shadow-sm'} isDisabled={d.recordatorios[a.id] === d.hoy} onPress={() => hacer((x) => A.recordar(x, [{ a, monto: debe, cuotas: vencidas.map((c) => c.concepto.toLowerCase()) }], quien), 'Recordatorio enviado')}><Send className="size-4" /> Recordar</Button>
            <Button fullWidth variant={sugiere === 'llamada' ? 'primary' : 'secondary'} className={sugiere === 'llamada' ? '' : 'bg-white shadow-sm'} onPress={() => setGestion('llamada')}><Phone className="size-4" /> Anotar llamada</Button>
            <Button fullWidth variant={sugiere === 'carta' ? 'primary' : 'secondary'} className={sugiere === 'carta' ? '' : 'bg-white shadow-sm'} onPress={() => setHoja('carta')}><MailWarning className="size-4" /> Enviar carta</Button>
            <Button fullWidth variant={sugiere === 'reunion' ? 'primary' : 'secondary'} className={sugiere === 'reunion' ? '' : 'bg-white shadow-sm'} onPress={() => setGestion('reunion')}><Users className="size-4" /> Citar</Button>
          </div>
          <Button fullWidth variant="secondary" className="mt-2 bg-white shadow-sm" onPress={() => setHoja('acuerdo')}><HandCoins className="size-4" /> Registrar acuerdo de pago</Button>
        </>
      )}
      {hechas.length > 0 && <ol className={`mt-3 flex flex-col gap-2 text-sm ${caja}`}>{hechas.map((g) => <li key={g.id}><b>{P.GESTIONES[g.tipo].hecho}</b> <span className="text-muted">· {relativa(g.fecha, d.hoy)}, {g.por}</span><span className="block">{g.texto}</span></li>)}</ol>}

      <Titulo>Cronograma</Titulo>
      <Cronograma cs={cs} elegidas={rol === 'secretaria' ? elegidas : []} marcar={marcar} boleta={(c) => (rol === 'secretaria' && c.pago!.medio !== 'Compensación' ? (setAnular(c), setMotivo('')) : setDoc({ tipo: 'boleta', alumno: a.id, cuota: c.id }))} />
      <div className="mt-3 flex flex-col gap-2">
        <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setDoc({ tipo: 'estado-cuenta', alumno: a.id })}><FileText className="size-4" /> Estado de cuenta</Button>
        {rol === 'direccion' && activo && (beca ? beca.tipo !== 'orfandad' && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setHoja('fin')}><HeartHandshake className="size-4" /> Terminar beneficio</Button> : !P.becaEnCurso(d, a.id) && <Button fullWidth variant="secondary" className="bg-white shadow-sm" onPress={() => setHoja('beneficio')}><HeartHandshake className="size-4" /> Dar un beneficio</Button>)}
      </div>

      {elegidas.length > 0 && <HojaPago caja conFactura abierta={hoja === 'pagar'} cerrar={() => setHoja('')} titulo="Cobro en caja" detalle={`${nombreCorto(a)} · ${enumerar(elegidas.map((c) => c.concepto.toLowerCase()))}`} total={total} codigo={String(semilla(a.id) % 99999999)} pagar={(m, c) => { const ids = elegidas.map((x) => x.id); if (hacer((x) => A.pagarCuotas(x, a.id, ids, m, { ...c, caja: true }), 'Cobro registrado', (b) => `${c.ruc ? 'Factura' : 'Boleta'} ${b.join(', ')}`)) { setHoja(''); limpiar(); setDoc({ tipo: 'boleta', alumno: a.id, cuota: ids[0] }) } }} />}
      <PedirAcuerdo a={a} abierta={hoja === 'acuerdo'} cerrar={() => setHoja('')} />
      <Hoja abierta={!!gestion} cerrar={() => setGestion('')} titulo={gestion && P.GESTIONES[gestion].t} detalle={`${apo.nombres} ${apo.apellidos} · ${apo.celular}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.gestionar(x, a.id, gestion as TipoGestion, texto, quien), gestion === 'llamada' ? 'Llamada anotada' : 'Citación enviada')) { setGestion(''); setTexto('') } }}>{gestion === 'llamada' ? 'Guardar' : 'Citar a la familia'}</Button>}>
        <Campo id="ge-t" label={gestion === 'llamada' ? 'Qué se conversó' : 'Mensaje para la familia'} area valor={texto} onChange={setTexto} placeholder={gestion === 'llamada' ? 'Ej.: pagará el viernes' : 'Ej.: lo esperamos el jueves a las 4:00 p. m.'} />
      </Hoja>
      <Hoja abierta={hoja === 'carta'} cerrar={() => setHoja('')} titulo="Carta de cobranza" detalle={`Se envía al correo de ${apo.nombres}`} pie={<><Button size="lg" variant="secondary" className="flex-1" onPress={() => { setHoja(''); setDoc({ tipo: 'carta-cobranza', alumno: a.id }) }}>Ver carta</Button><Button size="lg" className="flex-1" onPress={() => { if (hacer((x) => P.gestionar(x, a.id, 'carta', '', quien), 'Carta enviada', apo.correo)) setHoja('') }}>Enviar</Button></>}>
        <Datos2 filas={[['Debe', soles(debe)], ['Interés legal', interes ? soles(interes) : ''], ['Por', enumerar(vencidas.map((c) => c.concepto.replace('Pensión de ', '')))]]} />
        <p className="text-sm text-muted">Ofrece pagar o pedir un acuerdo. No menciona clases, notas ni exámenes: por ley no dependen del pago.</p>
      </Hoja>
      <Hoja abierta={!!anular && !doc} cerrar={() => setAnular(null)} titulo={anular?.concepto} detalle={anular?.pago && `${anular.pago.boleta} · ${anular.pago.medio} · ${fechaMedia(anular.pago.fecha)}`} pie={<><Button size="lg" variant="secondary" className="flex-1" isDisabled={!motivo} onPress={() => { if (hacer((x) => P.anularCobro(x, a.id, anular!.id, motivo, quien), 'Cobro anulado', (x) => `Nota de crédito ${x}`)) setAnular(null) }}>Anular cobro</Button><Button size="lg" className="flex-1" onPress={() => setDoc({ tipo: 'boleta', alumno: a.id, cuota: anular!.id })}>Ver {anular?.pago?.boleta.startsWith('F') ? 'factura' : 'boleta'}</Button></>}>
        <Elegir label="Motivo para anularlo" valor={motivo} onChange={setMotivo} opciones={P.MOTIVOS_ANULAR.map((x) => ({ id: x, t: x }))} />
        <p className="text-sm text-muted">Se emite una nota de crédito y el dinero se devuelve: en caja si fue efectivo de hoy, o como devolución pendiente.</p>
      </Hoja>
      <Beneficio a={a} abierta={hoja === 'beneficio'} cerrar={() => setHoja('')} />
      <Hoja abierta={hoja === 'fin'} cerrar={() => setHoja('')} titulo="Terminar beneficio" detalle={beca && P.TIPO_BECA[beca.tipo].t} pie={<Button fullWidth size="lg" variant="danger" onPress={() => { if (hacer((x) => P.terminarBeca(x, beca!.id, texto), 'Beneficio terminado', 'Vale hasta fin de mes.')) { setHoja(''); setTexto('') } }}>Terminar a fin de mes</Button>}>
        <Campo id="bf-m" label="Motivo" area valor={texto} onChange={setTexto} />
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

function Beneficio({ a, abierta, cerrar }: { a: Alumno; abierta: boolean; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const mes = iso(partes(d.hoy).a, partes(d.hoy).m, 1)
  const [f, setF] = useState({ tipo: 'hermanos' as TipoBeca, pct: '10', desde: mes, motivo: '' })
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Dar un beneficio" detalle={nombreCorto(a)} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.otorgarBeca(x, { alumno: a.id, tipo: f.tipo, pct: +f.pct, desde: f.desde, motivo: f.motivo }, dni), 'Beneficio aprobado', 'La familia recibió el aviso.')) cerrar() }}>Aprobar</Button>}>
      <Elegir label="Tipo" valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v as TipoBeca })} opciones={(['hermanos', 'convenio', 'economica'] as const).map((t) => ({ id: t, t: P.TIPO_BECA[t].t }))} />
      <Botonera etiqueta="Descuento en cada pensión" cols={5} valor={f.pct} onChange={(v) => setF({ ...f, pct: v })} opciones={['10', '20', '25', '50', '100'].map((x) => ({ id: x, t: `${x}%` }))} />
      <Meses valor={f.desde} onChange={(v) => setF({ ...f, desde: v })} />
      <Campo id="bn-m" label="Motivo" valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} />
    </Hoja>
  )
}
function Meses({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const { d } = useApp()
  const mes = iso(partes(d.hoy).a, partes(d.hoy).m, 1)
  return <Botonera etiqueta="Desde la pensión de" cols={2} valor={valor} onChange={onChange} opciones={[mes, sumarMeses(mes, 1)].map((x) => ({ id: x, t: mayus(nombreMes(partes(x).m)) }))} />
}

// ---------- Solicitudes (dirección) ----------
function Solicitudes() {
  const { d, hacer, ir } = useApp()
  const p = P.pendientes(d)
  const [beca, setBeca] = useState<Beca | null>(null)
  const [no, setNo] = useState<{ tipo: 'beca' | 'acuerdo'; id: string; observar?: boolean } | null>(null)
  const [texto, setTexto] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const mes = iso(partes(d.hoy).a, partes(d.hoy).m, 1)
  const [f, setF] = useState({ pct: '50', desde: mes })
  const a = (id: string) => alumnoPor(d, id)!
  const vigentes = P.visibles(d, d.becas).filter((b) => b.estado === 'aprobada' && (!b.hasta || b.hasta >= d.hoy))
  const acuerdos = P.visibles(d, d.acuerdos).filter((x) => x.estado === 'aprobado')
  const aprobar = (b: Beca) => { if (hacer((x) => P.resolverBeca(x, b.id, 'aprobar', { pct: +f.pct, desde: f.desde }), 'Beca aprobada', 'La familia recibió la resolución.')) { setBeca(null); setDoc({ tipo: 'beca', id: b.id }) } }
  const ley = beca?.tipo === 'orfandad'
  return (
    <>
      {!p.becas.length && !p.acuerdos.length && <Vacio dibujo>No hay solicitudes por responder.</Vacio>}
      {p.becas.length > 0 && <h2 className="mb-3 text-[17px] font-bold">Becas por responder</h2>}
      <div className="flex flex-col gap-2">{p.becas.map((b) => <Fila key={b.id} icono={<HeartHandshake className="size-5" />} color="bg-rose-100 text-rose-700" titulo={nombreCorto(a(b.alumno))} detalle={<>{P.TIPO_BECA[b.tipo].t}<span className="block">{dondeEstudia(d, a(b.alumno))}</span></>} derecha={<Chip size="sm" variant="soft" color={b.limite <= d.hoy ? 'danger' : 'warning'}>{plazo(d.hoy, b.limite)}</Chip>} onPress={() => { setBeca(b); setF({ pct: String(b.pct), desde: mes }) }} />)}</div>
      {p.acuerdos.length > 0 && <Titulo>Acuerdos por aprobar</Titulo>}
      <div className="flex flex-col gap-2">
        {p.acuerdos.map((x) => (
          <div key={x.id} className="rounded-[22px] bg-white p-4 shadow-sm">
            <p className="font-semibold">{nombreCorto(a(x.alumno))}</p><p className="text-sm text-muted">{dondeEstudia(d, a(x.alumno))} · {enumerar(x.conceptos.map((c) => c.toLowerCase()))}</p>
            <p className="mt-1.5 text-sm">“{x.motivo}”</p>
            <div className="mt-2"><Datos2 filas={[['Total', soles(x.capital + x.interes)], ...x.partes.map((q, i) => [`${i + 1}. ${mayus(fechaMedia(q.vence))}`, soles(q.monto)] as [string, string])]} /></div>
            <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setNo({ tipo: 'acuerdo', id: x.id }); setTexto('') }}>No aprobar</Button><Button size="sm" className="flex-1" onPress={() => hacer((y) => P.resolverAcuerdo(y, x.id, true, ''), 'Acuerdo aprobado', 'La familia ya ve sus cuotas.')}>Aprobar</Button></div>
          </div>
        ))}
      </div>
      {vigentes.length > 0 && <><Titulo>Becas y descuentos vigentes ({vigentes.length})</Titulo><div className="flex flex-col gap-2">{vigentes.map((b) => <Fila key={b.id} titulo={nombreCorto(a(b.alumno))} detalle={`${P.TIPO_BECA[b.tipo].t} · ${b.resolucion}`} derecha={<b className="tabular">{b.pct}%</b>} onPress={() => setDoc({ tipo: 'beca', id: b.id })} />)}</div></>}
      {acuerdos.length > 0 && <><Titulo>Acuerdos aprobados ({acuerdos.length})</Titulo><div className="flex flex-col gap-2">{acuerdos.map((x) => { const e = P.estadoAcuerdo(d, x); return <Fila key={x.id} titulo={nombreCorto(a(x.alumno))} detalle={`${soles(x.capital + x.interes)} en ${x.partes.length} cuotas`} derecha={<Chip size="sm" variant="soft" color={COLOR_ACUERDO[e]}>{mayus(e)}</Chip>} onPress={() => ir('cobranza', `cuenta:${x.alumno}`)} /> })}</div></>}
      <p className="mt-4 text-sm text-muted">Para dar un descuento sin solicitud, abre la cuenta del alumno.</p>
      <div className="mt-2"><BuscarCuenta /></div>

      <Hoja abierta={!!beca && !no} cerrar={() => setBeca(null)} titulo={beca && P.TIPO_BECA[beca.tipo].t} detalle={beca && `${nombreCorto(a(beca.alumno))} · ${beca.id}`} pie={beca && <><Button size="lg" variant="secondary" className="flex-1" onPress={() => { setNo({ tipo: 'beca', id: beca.id, observar: ley }); setTexto('') }}>{ley ? 'Pedir documento' : 'Rechazar'}</Button><Button size="lg" className="flex-1" onPress={() => aprobar(beca)}>Aprobar</Button></>}>
        {beca && (
          <>
            <Datos2 filas={[['Grado', dondeEstudia(d, a(beca.alumno))], ['Ocurrió', ley ? fechaMedia(beca.desde) : ''], ['Sustento', beca.sustento], ['Declaración jurada', ley ? (beca.jurada ? 'Presentada' : 'Falta') : ''], ['Responder hasta', fechaMedia(beca.limite)]]} />
            <p className="text-[15px]">“{beca.motivo}”</p>
            {ley ? <Alert status="accent"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Con los documentos completos es un derecho (Ley 23585): cubre el 100% desde el {fechaCorta(beca.desde)}. Lo que ya pagó desde entonces se devuelve.</Alert.Description></Alert.Content></Alert>
              : <><Botonera etiqueta="Descuento en cada pensión" cols={4} valor={f.pct} onChange={(v) => setF({ ...f, pct: v })} opciones={['25', '50', '75', '100'].map((x) => ({ id: x, t: `${x}%` }))} /><Meses valor={f.desde} onChange={(v) => setF({ ...f, desde: v })} /></>}
          </>
        )}
      </Hoja>
      <Hoja abierta={!!no} cerrar={() => setNo(null)} titulo={no?.observar ? 'Pedir un documento' : 'No aprobar la solicitud'} pie={<Button fullWidth size="lg" onPress={() => { const n = no!; if (hacer((x) => (n.tipo === 'acuerdo' ? P.resolverAcuerdo(x, n.id, false, texto) : P.resolverBeca(x, n.id, n.observar ? 'observar' : 'rechazar', { respuesta: texto })), n.observar ? 'Pedido enviado' : 'Respuesta enviada')) { setNo(null); setBeca(null) } }}>Enviar a la familia</Button>}>
        <Campo id="so-r" label={no?.observar ? 'Qué documento falta' : 'Motivo'} area valor={texto} onChange={setTexto} />
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function BuscarCuenta({ etiqueta = 'Buscar cuenta' }: { etiqueta?: string }) {
  const { ir } = useApp()
  return <div className={caja}><BuscarAlumno etiqueta={etiqueta} alumnos={useAlumnos()} valor="" onChange={(id) => id && ir('cobranza', `cuenta:${id}`)} /></div>
}

// ---------- Caja (secretaría) ----------
function Caja() {
  const { d, yo, hacer, ir } = useApp()
  const quien = `${yo.nombres} ${yo.apellidos}`
  const c = A.cajaAbierta(d)
  const [fondo, setFondo] = useState(String(P.FONDO))
  const [cierra, setCierra] = useState(false)
  const [contado, setContado] = useState('')
  const [motivo, setMotivo] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const decimal = (v: string) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d\d)\d+/, '$1').slice(0, 9)
  const r = c && P.resumenCaja(d, c)
  const dif = r && contado ? Math.round((+contado - r.esperado) * 100) / 100 : 0
  const dep = P.pendientes(d)
  const ver = (x: Cobro) => {
    const a = x.alumno && alumnoPor(d, x.alumno)
    if (a && x.cuota && d.pagos[`${a.id}|${x.cuota}`]?.boleta === x.comprobante) setDoc({ tipo: 'boleta', alumno: a.id, cuota: x.cuota })
    else if (d.notasCredito.some((n) => n.numero === x.comprobante)) setDoc({ tipo: 'nota-credito', numero: x.comprobante })
  }
  return (
    <>
      {c && r ? (
        <div className={`rounded-[28px] p-5 ${c.fecha < d.hoy ? 'bg-peach-100' : 'bg-lav-100'}`}>
          <p className={`text-sm font-semibold ${c.fecha < d.hoy ? 'text-peach-700' : 'text-lav-600'}`}>{c.fecha < d.hoy ? `Falta cerrar la caja del ${fechaMedia(c.fecha)}` : `Caja abierta desde las ${c.abre}`}</p>
          <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(r.esperado)}</p><p className="mt-1.5 text-sm text-muted">en efectivo, con el fondo de {soles(c.inicial)}</p>
          <Button fullWidth size="lg" className="mt-4" onPress={() => { setContado(''); setMotivo(''); setCierra(true) }}>Cerrar caja</Button>
        </div>
      ) : (
        <div className="rounded-[28px] bg-lav-100 p-5">
          <p className="text-lg font-bold">La caja está cerrada</p>
          <div className="mt-3"><Campo id="cj-f" label="Efectivo para empezar (S/)" modo="decimal" valor={fondo} onChange={(v) => setFondo(decimal(v))} /></div>
          <Button fullWidth size="lg" className="mt-3" onPress={() => hacer((x) => P.abrirCaja(x, fondo === '' ? NaN : +fondo, quien), 'Caja abierta')}>Abrir caja</Button>
        </div>
      )}
      <Titulo>Cobrar</Titulo>
      <BuscarCuenta etiqueta="Alumno" />
      {r && r.cobros.length > 0 && (
        <>
          <Titulo>Movimientos de esta caja</Titulo>
          <Datos2 filas={[...Object.entries(r.medios).map(([m, v]) => [m, soles(v)] as [string, string]), ['Total', soles(r.total)]]} />
          <div className="mt-2 rounded-[24px] bg-white px-4 shadow-sm">
            {r.cobros.map((x, i) => <button key={x.id} type="button" onClick={() => ver(x)} className={`flex w-full items-center gap-3 py-3 text-left ${i ? 'border-t border-separator' : ''}`}><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.quien}</span><span className="block text-sm text-muted">{x.detalle} · {x.medio}, {x.hora}</span></span><span className={`shrink-0 font-bold tabular ${x.monto < 0 ? 'text-coral-700' : 'text-mint-700'}`}>{x.monto < 0 ? '−' : ''}{soles(Math.abs(x.monto))}</span></button>)}
          </div>
        </>
      )}
      {dep.devoluciones.length > 0 && <><Titulo>Por devolver</Titulo><Devoluciones /></>}
      {dep.depositos.length > 0 && <div className="mt-3"><Fila icono={<Landmark className="size-5" />} color="bg-sky-100 text-sky-700" titulo={`${dep.depositos.length} ${dep.depositos.length === 1 ? 'depósito' : 'depósitos'} por confirmar`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('cobranza', 'depositos')} /></div>}
      {d.cajas.some((x) => x.cierra) && <><Titulo>Cierres anteriores</Titulo><div className="flex flex-col gap-2">{d.cajas.filter((x) => x.cierra).slice(0, 5).map((x) => { const y = Math.round((x.contado! - x.esperado!) * 100) / 100; return <Fila key={x.id} icono={<Banknote className="size-5" />} color="bg-mint-100 text-mint-700" titulo={mayus(fechaMedia(x.fecha))} detalle={`${x.por} · ${x.abre} a ${x.cierra}${x.motivo ? ` · ${x.motivo}` : ''}`} derecha={<span className="text-right text-sm"><b className="block tabular">{soles(x.contado!)}</b><span className={y ? 'text-coral-700' : 'text-mint-700'}>{y ? `${y > 0 ? 'Sobró' : 'Faltó'} ${soles(Math.abs(y))}` : 'Cuadró'}</span></span>} /> })}</div></>}

      <Hoja abierta={cierra && !!c} cerrar={() => setCierra(false)} titulo="Cerrar caja" detalle={c && mayus(fechaMedia(c.fecha))} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.cerrarCaja(x, contado === '' ? NaN : +contado, motivo, quien), 'Caja cerrada', dif ? 'Dirección recibió el aviso de la diferencia.' : 'El efectivo cuadra.')) setCierra(false) }}>Cerrar</Button>}>
        <Campo id="cj-c" label="Efectivo contado (S/)" modo="decimal" valor={contado} onChange={(v) => setContado(decimal(v))} />
        {r && contado && <Datos2 filas={[['Debería haber', soles(r.esperado)], [dif > 0 ? 'Sobra' : dif < 0 ? 'Falta' : 'Diferencia', dif ? <span key="x" className="text-coral-700">{soles(Math.abs(dif))}</span> : 'Ninguna']]} />}
        {dif !== 0 && <Campo id="cj-m" label="Explica la diferencia" valor={motivo} onChange={setMotivo} />}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
function Devoluciones() {
  const { d, rol, hacer } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  return (
    <div className="flex flex-col gap-2">
      {P.pendientes(d).devoluciones.map((x) => (
        <div key={x.id} className="rounded-[22px] bg-white p-4 shadow-sm">
          <button type="button" className="flex w-full items-start gap-3 text-left" onClick={() => setDoc({ tipo: 'devolucion', id: x.id })}><Undo2 className="mt-0.5 size-5 shrink-0 text-mint-700" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-semibold">{nombreCorto(alumnoPor(d, x.alumno)!)}</span><span className="block text-sm text-muted">{x.concepto} · {plazo(d.hoy, x.limite)}</span></span><b className="tabular">{soles(x.monto)}</b></button>
          {rol === 'secretaria' && <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => hacer((y) => P.pagarDevolucion(y, x.id, 'Efectivo'), 'Devolución pagada', 'Salió de la caja de hoy.')}>En efectivo</Button><Button size="sm" className="flex-1" onPress={() => hacer((y) => P.pagarDevolucion(y, x.id, 'Transferencia'), 'Devolución pagada', 'La familia recibió el aviso.')}>Por transferencia</Button></div>}
        </div>
      ))}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </div>
  )
}

// ---------- Depósitos (secretaría) ----------
function Depositos() {
  const { d, hacer } = useApp()
  const l = P.pendientes(d).depositos
  const [id, setId] = useState('')
  const [texto, setTexto] = useState('')
  const hechos = P.visibles(d, d.depositos).filter((x) => x.estado !== 'por confirmar')
  return (
    <>
      <p className="mb-3 text-sm text-muted">Compara cada depósito con el extracto del banco. En la prueba, el extracto es simulado.</p>
      <div className="flex flex-col gap-2">
        {!l.length && <Vacio dibujo>No hay depósitos por confirmar.</Vacio>}
        {l.map((x) => {
          const a = alumnoPor(d, x.alumno)!
          const e = P.extracto(d, x)
          return (
            <div key={x.id} className="rounded-[22px] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{nombreCorto(a)}</p><p className="text-sm text-muted">{enumerar(x.conceptos.map((c) => c.toLowerCase()))} · {dondeEstudia(d, a)}</p></div><b className="shrink-0 tabular">{soles(x.monto)}</b></div>
              <div className="mt-2"><Datos2 filas={[['Operación', `${x.banco} ${x.op}`], ['Fecha', fechaMedia(x.fecha)], ['Voucher', x.archivo], ['Extracto', <span key="e" className={e === 'figura' ? 'text-mint-700' : e === 'mañana' ? 'text-peach-700' : 'text-coral-700'}>{{ figura: 'Figura con el mismo monto', mañana: 'Llega al día siguiente', 'no figura': 'No figura' }[e]}</span>]]} /></div>
              <div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onPress={() => { setId(x.id); setTexto('') }}>Observar</Button><Button size="sm" className="flex-1" isDisabled={e !== 'figura'} onPress={() => hacer((y) => P.resolverDeposito(y, x.id, true, ''), 'Depósito confirmado', (b) => `Boleta ${b}`)}>Confirmar</Button></div>
            </div>
          )
        })}
      </div>
      {hechos.length > 0 && <><Titulo>Atendidos</Titulo><div className="flex flex-col gap-2">{hechos.slice(0, 10).map((x) => <Fila key={x.id} titulo={nombreCorto(alumnoPor(d, x.alumno)!)} detalle={`${soles(x.monto)} · ${x.banco} ${x.op}`} derecha={<Chip size="sm" variant="soft" color={x.estado === 'confirmado' ? 'success' : 'danger'}>{mayus(x.estado)}</Chip>} />)}</div></>}
      <Hoja abierta={!!id} cerrar={() => setId('')} titulo="Observar depósito" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((y) => P.resolverDeposito(y, id, false, texto), 'Observación enviada', 'La familia puede registrarlo de nuevo.')) setId('') }}>Enviar a la familia</Button>}>
        <Campo id="dp-r" label="Qué debe corregir" area valor={texto} onChange={setTexto} placeholder="Ej.: el número de operación no figura en el banco" />
      </Hoja>
    </>
  )
}

// ---------- Libro de Reclamaciones (dirección) ----------
export function Reclamos() {
  const { d, hacer, param } = useApp()
  const [cod, setCod] = useState(param.startsWith('LR-') ? param : '')
  const [resp, setResp] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const rec = d.reclamos.find((x) => x.codigo === cod)
  return (
    <>
      <div className="flex flex-col gap-2">
        {[...d.reclamos].sort((x, y) => (x.estado === y.estado ? x.limite.localeCompare(y.limite) : x.estado === 'pendiente' ? -1 : 1)).map((x) => <button key={x.codigo} type="button" onClick={() => (x.estado === 'pendiente' ? (setCod(x.codigo), setResp('')) : setDoc({ tipo: 'reclamo', reclamo: x }))} className="rounded-[22px] bg-white p-4 text-left shadow-sm"><span className="flex items-center gap-2"><Chip size="sm" variant="soft" color={x.tipo === 'reclamo' ? 'accent' : 'default'}>{mayus(x.tipo)}</Chip><span className="text-xs text-muted">{x.codigo}</span><Chip size="sm" variant="soft" className="ml-auto" color={x.estado === 'respondido' ? 'success' : x.limite <= sumarHabiles(d.hoy, 7) ? 'danger' : 'warning'}>{x.estado === 'respondido' ? 'Respondido' : plazo(d.hoy, x.limite)}</Chip></span><span className="mt-2 block font-semibold leading-snug">{x.detalle}</span><span className="mt-0.5 block text-sm text-muted">Pide: {x.pedido}</span></button>)}
      </div>
      <p className="mt-3 text-xs text-muted">Plazo de respuesta: {A.plazoReclamo(d)} días hábiles{d.config.gestion === 'privada' ? ', sin prórroga' : ''}.</p>
      <Hoja abierta={!!rec && rec.estado === 'pendiente'} cerrar={() => setCod('')} titulo={rec && mayus(`${rec.tipo} ${rec.codigo}`)} detalle={rec && `${rec.nombre} · vence el ${fechaMedia(rec.limite)}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.responderReclamo(x, rec!.codigo, resp), 'Respuesta enviada', 'Quedó registrada en el libro.')) setCod('') }}>Enviar respuesta</Button>}>
        {rec && <><p className="text-[15px]">{rec.detalle}</p><p className="text-sm text-muted">Pide: {rec.pedido}{rec.monto ? ` · ${soles(Number(rec.monto))}` : ''}</p><Campo id="lr-r" label="Respuesta" area valor={resp} onChange={setResp} placeholder="Explica lo revisado y la solución" /></>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}
