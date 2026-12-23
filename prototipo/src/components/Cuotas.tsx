// Cronograma de cuotas con selección en orden de vencimiento. Lo usan la familia y secretaría.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { CheckCheck, FileText } from 'lucide-react'
import { fechaCorta, soles } from '../dominio/base'
import { porPagar, sumar } from '../dominio/reglas'
import type { Cuota } from '../dominio/tipos'

/** Lo elegido para pagar. Sin elegir nada, toma lo vencido o la próxima cuota. */
export function useSeleccion(cs: Cuota[]) {
  const [sel, setSel] = useState<string[]>([])
  const pend = porPagar(cs)
  const vencidas = pend.filter((c) => c.estado === 'vencido')
  const base = Math.max(1, vencidas.length)
  const elegidas = pend.filter((c, i) => (sel.length ? sel.includes(c.id) : i < base))
  // Para adelantar un mes hay que incluir los anteriores
  const marcar = (id: string) => {
    const i = pend.findIndex((c) => c.id === id)
    setSel(pend.slice(0, elegidas.some((c) => c.id === id) ? Math.max(1, i) : i + 1).map((c) => c.id))
  }
  return { pend, vencidas, elegidas, marcar, total: sumar(elegidas), limpiar: () => setSel([]) }
}

const detalle = (c: Cuota) => {
  if (c.estado === 'cubierto') return 'Cubierta por la beca'
  if (c.estado === 'acuerdo') return 'Se paga con el acuerdo'
  const interes = c.interes ? ` + ${soles(c.interes)} de interés` : ''
  return `${soles(c.monto)}${interes} · ${c.pago ? `pagado el ${fechaCorta(c.pago.fecha)}` : `${c.estado === 'vencido' ? 'venció' : 'vence'} el ${fechaCorta(c.vence)}`}`
}
export function Cronograma({ cs, elegidas, marcar, boleta }: { cs: Cuota[]; elegidas: Cuota[]; marcar: (id: string) => void; boleta: (c: Cuota) => void }) {
  return (
    <div className="rounded-[24px] bg-white px-4 shadow-sm">
      {cs.map((c, i) => {
        const on = elegidas.some((x) => x.id === c.id)
        const libre = ['vencido', 'pendiente', 'programado'].includes(c.estado)
        return (
          <div key={c.id} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-separator' : ''}`}>
            {libre && <button type="button" role="checkbox" aria-checked={on} aria-label={`Incluir ${c.concepto}`} onClick={() => marcar(c.id)} className="-m-2 flex size-10 shrink-0 items-center justify-center"><span className={`flex size-6 items-center justify-center rounded-full ${on ? 'bg-accent text-white' : 'border-2 border-lav-200'}`}>{on && <CheckCheck className="size-3.5" />}</span></button>}
            <div className="min-w-0 flex-1">
              <p className={`font-semibold leading-snug ${['cubierto', 'acuerdo'].includes(c.estado) ? 'text-muted' : ''}`}>{c.concepto}</p>
              <p className="text-sm text-muted tabular">{detalle(c)}</p>
              {c.beca && c.monto > 0 && !c.pago && <p className="text-xs font-semibold text-mint-700">{c.beca.pct}% menos: sin beca son {soles(c.lista)}</p>}
            </div>
            {c.pago ? <Button size="sm" variant="ghost" className="text-mint-700" aria-label={`Ver boleta de ${c.concepto}`} onPress={() => boleta(c)}><FileText className="size-4" /> {c.pago.boleta.startsWith('F') ? 'Factura' : 'Boleta'}</Button>
              : c.estado === 'vencido' ? <Chip size="sm" variant="soft" color="danger">Vencido</Chip>
              : c.estado === 'pendiente' ? <Chip size="sm" variant="soft" color="warning">Este mes</Chip>
              : c.estado === 'cubierto' ? <Chip size="sm" variant="soft" color="success">Beca</Chip> : null}
          </div>
        )
      })}
    </div>
  )
}
