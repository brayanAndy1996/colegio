// Logo de nuestro software, con su nombre al lado.
import { MARCA } from '../marca'

export const Simbolo = ({ className = 'size-8' }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden="true">
    <rect width="32" height="32" rx={MARCA.radio} fill={MARCA.color} />
    <path d={MARCA.trazo} fill="none" stroke="#fff" strokeWidth={MARCA.grosor} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
/** `antes` es el texto que lo presenta, por ejemplo "Hecho con". */
export const Logo = ({ antes, grande }: { antes?: string; grande?: boolean }) => (
  <span className={`flex items-center ${grande ? 'gap-3' : 'gap-2'}`}>
    <Simbolo className={grande ? 'size-11' : antes ? 'size-6' : 'size-8'} />
    <span className={antes ? 'text-sm text-muted' : `font-extrabold leading-none tracking-tight ${grande ? 'text-[34px]' : 'text-[22px]'}`}>{antes ? <>{antes} <b className="text-foreground">{MARCA.nombre}</b></> : MARCA.nombre}</span>
  </span>
)
