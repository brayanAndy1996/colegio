import { useState } from 'react'
import { Button, Radio, RadioGroup } from '@heroui/react'
import { CreditCard, Landmark, Smartphone } from 'lucide-react'
import { soles } from '../dominio/base'
import { QrEjemplo } from './QrEjemplo'
import { Hoja } from './ui'

const MEDIOS = [
  { v: 'Yape', t: 'Yape o Plin', d: 'Escanea el QR desde tu app', I: Smartphone },
  { v: 'Tarjeta', t: 'Tarjeta de prueba', d: 'Terminada en 4242', I: CreditCard },
  { v: 'Banco', t: 'Banca por internet', d: 'Con código de pago', I: Landmark },
]
/** Simula el pago: no pide ni guarda datos de tarjetas. */
export function HojaPago({ abierta, cerrar, titulo, detalle, total, codigo, pagar, caja }: {
  abierta: boolean; cerrar: () => void; titulo: string; detalle: string; total: number; codigo: string; pagar: (medio: string) => void; caja?: boolean
}) {
  const [medio, setMedio] = useState(caja ? 'Efectivo' : 'Yape')
  const [espera, setEspera] = useState(false)
  const lista = caja ? [{ v: 'Efectivo', t: 'Efectivo en caja', d: 'Se entrega la boleta', I: Landmark }, ...MEDIOS.slice(0, 2)] : MEDIOS
  const confirmar = () => {
    setEspera(true)
    setTimeout(() => { setEspera(false); pagar(medio) }, 700)
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={titulo} detalle={detalle} pie={<Button fullWidth size="lg" isPending={espera} onPress={confirmar}>{caja ? 'Registrar' : 'Pagar'} {soles(total)}</Button>}>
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
      <p className="text-xs text-muted">Pago simulado: no se mueve dinero ni se piden datos de tarjetas.</p>
    </Hoja>
  )
}
