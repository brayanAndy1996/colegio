import { useState } from 'react'
import { Button, Radio, RadioGroup } from '@heroui/react'
import { CreditCard, Landmark, Smartphone } from 'lucide-react'
import { useApp } from '../store'
import { cajaAbierta } from '../dominio/acciones'
import { fechaMedia, soles, soloDigitos, validar } from '../dominio/base'
import { FONDO, abrirCaja } from '../dominio/pagos'
import { QrEjemplo } from './QrEjemplo'
import { Botonera, Campo, Hoja } from './ui'

const MEDIOS = [
  { v: 'Yape', t: 'Yape o Plin', d: 'Escanea el QR desde tu app', I: Smartphone },
  { v: 'Tarjeta', t: 'Tarjeta de prueba', d: 'Terminada en 4242', I: CreditCard },
  { v: 'Banco', t: 'Banca por internet', d: 'Con código de pago', I: Landmark },
]
export type Comprobante = { ruc?: string; razon?: string }
/** Simula el pago: no pide ni guarda datos de tarjetas. */
export function HojaPago({ abierta, cerrar, titulo, detalle, total, codigo, pagar, caja, conFactura }: {
  abierta: boolean; cerrar: () => void; titulo: string; detalle: string; total: number; codigo: string; pagar: (medio: string, c: Comprobante) => void; caja?: boolean; conFactura?: boolean
}) {
  const { d, yo, hacer, ir } = useApp()
  const [medio, setMedio] = useState(caja ? 'Efectivo' : 'Yape')
  const [espera, setEspera] = useState(false)
  const [tipo, setTipo] = useState<'boleta' | 'factura'>('boleta')
  const [ruc, setRuc] = useState('')
  const [razon, setRazon] = useState('')
  const lista = caja ? [{ v: 'Efectivo', t: 'Efectivo en caja', d: 'Se entrega la boleta', I: Landmark }, ...MEDIOS.slice(0, 2)] : MEDIOS
  const enCaja = cajaAbierta(d)
  const cerrada = caja && (!enCaja || enCaja.fecha < d.hoy)
  const confirmar = () => {
    setEspera(true)
    setTimeout(() => { setEspera(false); pagar(medio, tipo === 'factura' ? { ruc, razon } : {}) }, 700)
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={titulo} detalle={detalle} pie={<Button fullWidth size="lg" isPending={espera} isDisabled={cerrada} onPress={confirmar}>{caja ? 'Registrar' : 'Pagar'} {soles(total)}</Button>}>
      {cerrada && (
        <div className="rounded-2xl bg-peach-100 p-3.5 text-sm text-peach-700">
          <p className="font-semibold">{enCaja ? `Falta cerrar la caja del ${fechaMedia(enCaja.fecha)}` : 'La caja está cerrada'}</p>
          <Button size="sm" className="mt-2" onPress={() => (enCaja ? ir('cobranza', 'caja') : hacer((x) => abrirCaja(x, FONDO, `${yo.nombres} ${yo.apellidos}`), 'Caja abierta', `Empieza con ${soles(FONDO)}`))}>{enCaja ? 'Ir a caja' : `Abrir con ${soles(FONDO)}`}</Button>
        </div>
      )}
      <RadioGroup value={medio} onChange={setMedio} aria-label="Medio de pago" className="gap-2">
        {lista.map(({ v, t, d, I }) => (
          <Radio key={v} value={v} className={`rounded-2xl p-3 ${medio === v ? 'bg-lav-100' : 'bg-lav-50'}`}>
            <Radio.Content className="w-full">
              <I className="size-5 text-lav-600" aria-hidden="true" />
              <span className="flex-1"><span className="block font-semibold">{t}</span><span className="block text-sm text-muted">{d}</span></span>
              <Radio.Control><Radio.Indicator /></Radio.Control>
            </Radio.Content>
          </Radio>
        ))}
      </RadioGroup>
      {medio === 'Yape' && !caja && (
        <div className="flex items-center gap-4 rounded-2xl bg-lav-50 p-3 text-sm text-muted"><QrEjemplo semilla={codigo} className="size-20 shrink-0" /> QR de ejemplo por el monto exacto.</div>
      )}
      {medio === 'Banco' && <p className="rounded-2xl bg-lav-50 p-3 text-sm">Código de pago: <b className="tabular">{codigo}</b></p>}
      {conFactura && (
        <>
          <Botonera etiqueta="Comprobante" cols={2} valor={tipo} onChange={setTipo} opciones={[{ id: 'boleta', t: 'Boleta' }, { id: 'factura', t: 'Factura' }]} />
          {tipo === 'factura' && (
            <>
              <Campo id="pg-ruc" label="RUC" modo="numeric" valor={ruc} onChange={(v) => setRuc(soloDigitos(v, 11))} error={ruc.length === 11 ? validar.ruc(ruc) : ''} ayuda="Para probar: 20000000001" />
              <Campo id="pg-razon" label="Razón social" valor={razon} onChange={setRazon} />
            </>
          )}
        </>
      )}
      <p className="text-xs text-muted">Pago simulado: no se mueve dinero ni se piden datos de tarjetas.</p>
    </Hoja>
  )
}
