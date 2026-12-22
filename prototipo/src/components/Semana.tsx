// Horario de una semana en cuadrícula: días en columnas y horas en filas.
import { Lock } from 'lucide-react'
import { HORAS_DIA, JORNADA_INICIAL, RECREO } from '../dominio/horario'
import { seccionPor, type Clase } from '../dominio/reglas'
import { useApp } from '../store'
import { TONO } from './ui'

const CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie']
export function Semana({ dias, de, elegir, elegida, fijas, cambiadas }: {
  dias: Clase[][]; de: 'seccion' | 'docente'
  elegir?: (c: Clase) => void; elegida?: string; fijas?: string[]; cambiadas?: Set<string>
}) {
  const { d } = useApp()
  const inicial = dias.some((x) => x.some((c) => c.fin === JORNADA_INICIAL[0].fin))
  const siete = dias.some((x) => x.some((c) => c.hora + c.largo > 6))
  // Fila 1: días. El recreo ocupa una fila propia entre la tercera y la cuarta hora
  const filas = inicial ? JORNADA_INICIAL.map((x) => x.inicio) : HORAS_DIA.slice(0, siete ? 7 : 6).map((x) => x[0]).toSpliced(RECREO.tras, 0, RECREO.inicio)
  const fila = (c: Clase) => (inicial ? c.hora : c.hora >= RECREO.tras ? c.hora + 1 : c.hora) + 2
  return (
    <div className="grid gap-1 text-center" style={{ gridTemplateColumns: '2.25rem repeat(5, minmax(0, 1fr))', gridTemplateRows: `auto repeat(${filas.length}, ${inicial ? 'minmax(2.5rem, auto)' : 'minmax(2.6rem, auto)'})` }}>
      {CORTOS.map((x, i) => <span key={x} className="pb-0.5 text-xs font-bold text-muted" style={{ gridColumn: i + 2, gridRow: 1 }}>{x}</span>)}
      {filas.map((x, i) => <span key={x} className="self-start pt-1 text-right text-[10px] font-semibold tabular text-muted" style={{ gridColumn: 1, gridRow: i + 2 }}>{x}</span>)}
      {!inicial && <span className="flex items-center justify-center rounded-lg border border-dashed border-border text-[11px] font-semibold text-muted" style={{ gridColumn: '2 / 7', gridRow: RECREO.tras + 2, height: '1.5rem', alignSelf: 'center' }}>Recreo</span>}
      {dias.flatMap((x, dia) => x.filter((c) => c.corto && c.hora >= 0).map((c) => {
        const k = `${c.seccion}|${c.dia * 7 + c.hora}`
        const estilo = { gridColumn: dia + 2, gridRow: `${fila(c)} / span ${Math.max(1, c.largo)}` }
        const clase = `relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl px-0.5 py-1 leading-tight ${c.color === 'gris' ? 'bg-lav-50 text-muted' : `${TONO[c.color].suave} ${TONO[c.color].texto}`} ${elegida === k ? 'outline-2 outline-accent' : ''}`
        const dentro = (
          <>
            <span className={`max-w-full truncate font-bold ${inicial ? 'text-[10px]' : 'text-sm'}`}>{de === 'docente' ? seccionPor(d, c.seccion)?.nombre : c.corto}</span>
            {!inicial && <span className="max-w-full truncate text-[9px] font-medium opacity-80">{de === 'docente' ? c.corto : c.docente.split(' ')[0]}</span>}
            {fijas?.includes(k) && <Lock className="absolute right-0.5 top-0.5 size-3" aria-hidden="true" />}
            {cambiadas?.has(k) && <span className="absolute left-1 top-1 size-1.5 rounded-full bg-coral-400" aria-hidden="true" />}
          </>
        )
        const nombre = `${CORTOS[dia]} ${c.inicio}, ${c.area}${c.docente ? `, ${c.docente}` : ''}${fijas?.includes(k) ? ', fijado' : ''}${cambiadas?.has(k) ? ', cambia' : ''}`
        return elegir ? <button key={k + c.area} type="button" aria-label={nombre} onClick={() => elegir(c)} className={clase} style={estilo}>{dentro}</button> : <span key={k + c.area} title={nombre} className={clase} style={estilo}>{dentro}</span>
      }))}
    </div>
  )
}
/** Códigos de área que aparecen en la cuadrícula. */
export function Leyenda({ dias }: { dias: Clase[][] }) {
  const m = new Map(dias.flat().filter((c) => c.corto.length === 2).map((c) => [c.corto, c]))
  return <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs">{[...m.values()].map((c) => <li key={c.corto} className="flex items-center gap-1.5"><span className={`rounded-md px-1.5 py-0.5 font-bold ${TONO[c.color].suave} ${TONO[c.color].texto}`}>{c.corto}</span><span className="text-muted">{c.area}</span></li>)}</ul>
}
