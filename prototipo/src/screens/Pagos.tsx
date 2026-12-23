import { useState } from 'react'
import { Alert, Button, Chip, Label, ProgressBar } from '@heroui/react'
import { Banknote, ChevronRight, CircleCheck, FileText, HandCoins, HeartHandshake, Landmark, ShieldCheck, Undo2 } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { enumerar, fechaCorta, fechaDoc, fechaMedia, mayus, relativa, semilla, soles, soloDigitos, sumarDias, sumarHabiles } from '../dominio/base'
import * as P from '../dominio/pagos'
import { acuerdosDe, alumnoActual, becasDe, cuotas, depositosDe, interesAl, nombreCorto, vencidas as vencidasDe } from '../dominio/reglas'
import type { Alumno, TipoBeca } from '../dominio/tipos'
import { Cronograma, useSeleccion } from '../components/Cuotas'
import { Documento, type Doc } from '../components/Documentos'
import { IlusAlcancia } from '../components/Ilustraciones'
import { HojaPago } from '../components/Pago'
import { Archivo, Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, SelectorHijo, Titulo } from '../components/ui'

export const COLOR_ACUERDO: Record<P.EstadoAcuerdo, 'success' | 'warning' | 'danger' | 'default'> = { pendiente: 'warning', 'al día': 'success', cumplido: 'success', atrasado: 'danger', rechazado: 'danger', anulado: 'default' }

export function Pagos() {
  const { d, dni, alumno, esPrivada, hacer, ir } = useApp()
  const a = alumno!
  const cs = cuotas(d, a)
  const { pend, vencidas, elegidas, marcar, total, limpiar } = useSeleccion(cs)
  const [hoja, setHoja] = useState<'' | 'pagar' | 'deposito' | 'acuerdo' | 'beca'>('')
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!esPrivada) return <Pantalla encabezado={<Encabezado titulo="Pagos" />}><div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center shadow-sm"><IlusAlcancia className="h-28" /><p className="mt-4 text-lg font-bold">Educación pública y gratuita</p><p className="mt-1 text-sm text-muted">Este colegio no cobra pensiones.</p></div></Pantalla>
  const pagado = cs.filter((c) => c.pago).reduce((n, c) => n + c.monto, 0)
  const falta = pend.reduce((n, c) => n + c.monto, 0)
  const interes = elegidas.reduce((n, c) => n + c.interes, 0)
  const deps = depositosDe(d, a.id).filter((x) => x.estado !== 'confirmado')
  const porConfirmar = deps.some((x) => x.estado === 'por confirmar' && x.cuotas.some((c) => elegidas.some((e) => e.id === c)))
  const acuerdo = acuerdosDe(d, a.id).find((x) => x.estado !== 'anulado')
  const enAcuerdo = acuerdo && !['cumplido', 'rechazado'].includes(P.estadoAcuerdo(d, acuerdo))
  const beca = becasDe(d, a.id)[0]
  const devs = d.devoluciones.filter((x) => x.para === dni)
  const cerrar = () => setHoja('')
  return (
    <Pantalla encabezado={<Encabezado titulo="Pagos" />}>
      <SelectorHijo />
      {pend.length ? (
        <div className={`mt-4 rounded-[28px] p-5 ${vencidas.length ? 'bg-coral-100' : 'bg-lav-100'}`}>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <p className={`text-sm font-semibold ${vencidas.length ? 'text-coral-700' : 'text-lav-600'}`}>{vencidas.length ? `Tienes ${vencidas.length === 1 ? 'un pago vencido' : `${vencidas.length} pagos vencidos`}` : 'Próximo pago'}</p>
              <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight tabular">{soles(total)}</p>
              <p className="mt-2 text-sm text-muted">{mayus(enumerar(elegidas.map((c) => c.concepto.replace('Pensión de ', ''))))} · {elegidas[0].estado === 'vencido' ? 'venció' : 'vence'} el {fechaCorta(elegidas[0].vence)}{interes > 0 && ` · incluye ${soles(interes)} de interés legal`}</p>
            </div>
            <IlusAlcancia className="h-20 w-24 shrink-0" />
          </div>
          {porConfirmar ? <p className="mt-4 rounded-2xl bg-white p-3 text-sm">Secretaría está revisando tu depósito.</p> : (
            <div className="mt-4 flex gap-2">
              <Button size="lg" className="flex-1" onPress={() => setHoja('pagar')}>Pagar {elegidas.length > 1 ? `${elegidas.length} cuotas` : 'ahora'}</Button>
              <Button size="lg" variant="secondary" className="bg-white" onPress={() => setHoja('deposito')}>Ya deposité</Button>
            </div>
          )}
        </div>
      ) : <div className="mt-4 flex items-center gap-3 rounded-[28px] bg-mint-100 p-5"><CircleCheck className="size-8 text-mint-700" aria-hidden="true" /><p className="font-bold">{beca?.pct === 100 && beca.estado === 'aprobada' ? 'La beca cubre todo el año.' : 'Pagaste todo el año. ¡Gracias!'}</p></div>}

      <div className="mt-3 flex flex-col gap-2">
        {devs.map((x) => <Fila key={x.id} icono={<Undo2 className="size-5" />} color="bg-mint-100 text-mint-700" titulo={x.monto > 0 ? `${x.estado === 'pagada' ? 'Te devolvimos' : 'Te devolveremos'} ${soles(x.monto)}` : x.concepto} detalle={x.estado === 'pagada' ? `${x.concepto} · ${relativa(x.pagada!, d.hoy)}` : x.monto > 0 ? `${x.concepto} · hasta el ${fechaMedia(x.limite)}` : `Queda por pagar ${soles(-x.monto)}`} onPress={() => setDoc({ tipo: 'devolucion', id: x.id })} />)}
        {deps.map((x) => <Fila key={x.id} icono={<Landmark className="size-5" />} color={x.estado === 'observado' ? 'bg-coral-100 text-coral-700' : 'bg-sky-100 text-sky-700'} titulo={x.estado === 'observado' ? 'Depósito sin confirmar' : 'Depósito en revisión'} detalle={x.estado === 'observado' ? `${x.banco} ${x.op}: ${x.respuesta}` : `${soles(x.monto)} · ${x.banco} ${x.op}`} />)}
        {acuerdo && P.estadoAcuerdo(d, acuerdo) !== 'cumplido' && <Fila icono={<HandCoins className="size-5" />} titulo="Acuerdo de pago" detalle={acuerdo.estado === 'rechazado' ? acuerdo.respuesta : `${soles(acuerdo.capital + acuerdo.interes)} en ${acuerdo.partes.length} cuotas`} derecha={<Chip size="sm" variant="soft" color={COLOR_ACUERDO[P.estadoAcuerdo(d, acuerdo)]}>{{ pendiente: 'En revisión' }[P.estadoAcuerdo(d, acuerdo) as 'pendiente'] ?? mayus(P.estadoAcuerdo(d, acuerdo))}</Chip>} onPress={() => setDoc({ tipo: 'acuerdo', id: acuerdo.id })} />}
        {beca && (beca.estado === 'observada' ? <Observada id={beca.id} texto={beca.respuesta ?? ''} /> : <Fila icono={<HeartHandshake className="size-5" />} color="bg-rose-100 text-rose-700" titulo={P.TIPO_BECA[beca.tipo].t} detalle={beca.estado === 'aprobada' ? `${beca.pct}%${beca.hasta ? ` hasta el ${fechaCorta(beca.hasta)}` : ' hasta terminar sus estudios'}` : beca.estado === 'pendiente' ? `Respuesta hasta el ${fechaMedia(beca.limite)}` : beca.respuesta} derecha={<Chip size="sm" variant="soft" color={beca.estado === 'aprobada' ? 'success' : beca.estado === 'pendiente' ? 'warning' : 'default'}>{beca.estado === 'pendiente' ? 'En revisión' : mayus(beca.estado)}</Chip>} onPress={beca.estado === 'aprobada' ? () => setDoc({ tipo: 'beca', id: beca.id }) : undefined} />)}
      </div>

      <div className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <ProgressBar aria-label="Avance de pagos" value={pagado} maxValue={Math.max(1, pagado + falta)} color="success"><Label className="font-semibold">Pagado en el año</Label><ProgressBar.Output>{soles(pagado)}</ProgressBar.Output><ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track></ProgressBar>
      </div>
      <Titulo>Cronograma</Titulo>
      <Cronograma cs={cs} elegidas={elegidas} marcar={marcar} boleta={(c) => setDoc({ tipo: 'boleta', alumno: a.id, cuota: c.id })} />

      <Titulo>¿Necesitas ayuda?</Titulo>
      <div className="flex flex-col gap-2">
        {vencidas.length > 0 && !enAcuerdo && <Fila icono={<HandCoins className="size-5" />} titulo="Pedir un acuerdo de pago" detalle="Divide lo vencido en cuotas" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setHoja('acuerdo')} />}
        {!P.becaEnCurso(d, a.id) && !P.becaVigente(d, a.id) && <Fila icono={<HeartHandshake className="size-5" />} color="bg-rose-100 text-rose-700" titulo="Pedir una beca" detalle="Por orfandad o situación económica" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setHoja('beca')} />}
        <Fila icono={<FileText className="size-5" />} color="bg-sky-100 text-sky-700" titulo="Estado de cuenta" detalle="Para copiar o imprimir" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setDoc({ tipo: 'estado-cuenta', alumno: a.id })} />
        {d.previo && alumnoActual(d.previo, a.id) && <Fila icono={<FileText className="size-5" />} titulo="Estado de cuenta 2027" detalle="Como quedó al cerrar el año" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => setDoc({ tipo: 'estado-cuenta', alumno: a.id, archivo: true })} />}
      </div>
      <Alert className="mt-4"><Alert.Indicator><ShieldCheck className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Una deuda nunca bloquea clases, evaluaciones ni libretas. Si algo no está bien, usa el <button type="button" className="font-semibold text-lav-600" onClick={() => ir('tramites', 'libro')}>Libro de Reclamaciones</button>.</Alert.Description></Alert.Content></Alert>

      {elegidas.length > 0 && <HojaPago conFactura abierta={hoja === 'pagar'} cerrar={cerrar} titulo={elegidas.length > 1 ? `Pagar ${elegidas.length} cuotas` : elegidas[0].concepto} detalle={nombreCorto(a)} total={total} codigo={String(10000000 + (semilla(a.id) % 89999999))} pagar={(m, c) => { if (hacer((x) => A.pagarCuotas(x, a.id, elegidas.map((q) => q.id), m, c), 'Pago realizado', (b) => `${c.ruc ? 'Factura' : 'Boleta'} ${b.join(', ')}`)) { cerrar(); limpiar() } }} />}
      <Deposito a={a} ids={elegidas.map((c) => c.id)} abierta={hoja === 'deposito'} cerrar={(ok) => { cerrar(); if (ok) limpiar() }} />
      <PedirAcuerdo a={a} abierta={hoja === 'acuerdo'} cerrar={cerrar} />
      <PedirBeca a={a} abierta={hoja === 'beca'} cerrar={cerrar} />
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}

function Observada({ id, texto }: { id: string; texto: string }) {
  const { hacer } = useApp()
  return (
    <div className="rounded-[22px] bg-peach-100 p-3.5">
      <p className="font-semibold text-peach-700">Falta un documento para la beca</p><p className="mb-2 text-sm text-peach-700">{texto}</p>
      <Archivo nombre="Adjuntar documento" valor="" onChange={(v) => v && hacer((x) => P.completarBeca(x, id, v), 'Documento enviado', 'Dirección lo revisará.')} />
    </div>
  )
}

function Deposito({ a, ids, abierta, cerrar }: { a: Alumno; ids: string[]; abierta: boolean; cerrar: (ok?: boolean) => void }) {
  const { d, hacer } = useApp()
  const VACIO = { banco: '', op: '', fecha: d.hoy, archivo: '' }
  const [f, setF] = useState(VACIO)
  const cs = cuotas(d, a).filter((c) => ids.includes(c.id))
  const interes = cs.reduce((n, c) => n + interesAl(d, c, f.fecha), 0)
  return (
    <Hoja abierta={abierta} cerrar={() => cerrar()} titulo="Registrar un depósito" detalle={`${nombreCorto(a)} · ${enumerar(cs.map((c) => c.concepto.toLowerCase()))}`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.enviarDeposito(x, a.id, ids, f), 'Depósito enviado', 'Secretaría lo confirma con el extracto del banco.')) { cerrar(true); setF(VACIO) } }}>Enviar</Button>}>
      <Datos2 filas={[['Monto que debe figurar', soles(P.totalAl(d, cs, f.fecha))], ['Incluye interés legal', interes ? soles(interes) : '']]} />
      <Elegir label="Banco" valor={f.banco} onChange={(v) => setF({ ...f, banco: v })} opciones={P.BANCOS.map((x) => ({ id: x, t: x }))} />
      <Campo id="dp-op" label="Número de operación" modo="numeric" valor={f.op} onChange={(v) => setF({ ...f, op: soloDigitos(v, 12) })} />
      <Campo id="dp-f" label="Fecha del depósito" tipo="date" min={sumarDias(d.hoy, -30)} max={d.hoy} valor={f.fecha} onChange={(v) => setF({ ...f, fecha: v })} />
      <Archivo nombre="Voucher" ayuda="Usa una imagen de prueba" valor={f.archivo} onChange={(v) => setF({ ...f, archivo: v })} />
    </Hoja>
  )
}

/** Solicitud de acuerdo. La usa la familia y también secretaría cuando lo registra en ventanilla. */
export function PedirAcuerdo({ a, abierta, cerrar }: { a: Alumno; abierta: boolean; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const fechas = [2, 5, 10].map((n) => sumarHabiles(d.hoy, n))
  const [n, setN] = useState('3')
  const [primera, setPrimera] = useState('')
  const [motivo, setMotivo] = useState('')
  const desde = fechas.includes(primera) ? primera : fechas[1]
  const s = P.simularAcuerdo(d, a.id, +n, desde)
  if (!vencidasDe(d, a).length) return null
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Acuerdo de pago" detalle={`${nombreCorto(a)} · ${soles(s.total)} vencidos`} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.pedirAcuerdo(x, a.id, { n: +n, primera: desde, motivo }, dni), 'Solicitud enviada', (c) => `${c}. Dirección te responderá.`)) { cerrar(); setMotivo('') } }}>Enviar a dirección</Button>}>
      <Botonera etiqueta="Cuotas" cols={5} valor={n} onChange={setN} opciones={Array.from({ length: d.config.cobranza.partes - 1 }, (_, i) => ({ id: String(i + 2), t: String(i + 2) }))} />
      <Botonera etiqueta="Primera cuota" valor={desde} onChange={setPrimera} opciones={fechas.map((x) => ({ id: x, t: fechaMedia(x) }))} />
      <Datos2 filas={s.partes.map((p, i) => [`${i + 1}. ${mayus(fechaMedia(p.vence))}`, soles(p.monto)])} />
      <Campo id="ac-m" label="Por qué lo necesitas" area valor={motivo} onChange={setMotivo} />
      <p className="text-xs text-muted">Mientras el acuerdo está al día no corre más interés y se puede reservar 2028. Las pensiones de los meses siguientes se pagan aparte.</p>
    </Hoja>
  )
}

function PedirBeca({ a, abierta, cerrar }: { a: Alumno; abierta: boolean; cerrar: () => void }) {
  const { d, dni, hacer } = useApp()
  const VACIA = { tipo: 'orfandad' as TipoBeca, motivo: '', hecho: '', sustento: '', jurada: false }
  const [f, setF] = useState(VACIA)
  const ley = f.tipo === 'orfandad'
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Pedir una beca" detalle={nombreCorto(a)} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.pedirBeca(x, { ...f, alumno: a.id }, dni), 'Solicitud enviada', (c) => `${c}. Respuesta en 10 días hábiles.`)) { cerrar(); setF(VACIA) } }}>Enviar solicitud</Button>}>
      <Botonera etiqueta="Tipo" cols={2} valor={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} opciones={[{ id: 'orfandad', t: 'Por orfandad' }, { id: 'economica', t: 'Situación económica' }]} />
      <p className="-mt-1 text-sm text-muted">{ley ? 'Es un derecho si falleció o quedó inhabilitado quien paga los estudios y la familia no puede pagarlos. Cubre todo desde esa fecha.' : 'El colegio evalúa el caso y decide el porcentaje.'}</p>
      {ley && <Campo id="bc-f" label="Fecha en que ocurrió" tipo="date" max={d.hoy} valor={f.hecho} onChange={(v) => setF({ ...f, hecho: v })} />}
      <Campo id="bc-m" label="Cuéntanos la situación" area valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} />
      <Archivo nombre={ley ? 'Acta de defunción o documento equivalente' : 'Documento que lo sustente'} ayuda="Usa una imagen de prueba" valor={f.sustento} onChange={(v) => setF({ ...f, sustento: v })} />
      {ley && <Interruptor titulo="Declaración jurada" descripcion="La familia no cuenta con recursos para pagar los estudios" isSelected={f.jurada} onChange={(v) => setF({ ...f, jurada: v })} />}
    </Hoja>
  )
}
/** Resumen de devoluciones para una familia que ya no tiene hijos matriculados. */
export function CuentaCerrada() {
  const { d, dni } = useApp()
  const [doc, setDoc] = useState<Doc | null>(null)
  const devs = d.devoluciones.filter((x) => x.para === dni)
  if (!devs.length) return null
  return (
    <div className="flex flex-col gap-2">
      {devs.map((x) => <Fila key={x.id} icono={<Banknote className="size-5" />} color="bg-mint-100 text-mint-700" titulo={x.concepto} detalle={x.monto > 0 ? `${soles(x.monto)} · ${x.estado === 'pagada' ? `pagada el ${fechaDoc(x.pagada!)}` : `hasta el ${fechaMedia(x.limite)}`}` : `Queda por pagar ${soles(-x.monto)}`} onPress={() => setDoc({ tipo: 'devolucion', id: x.id })} />)}
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </div>
  )
}
