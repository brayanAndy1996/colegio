import { useMemo } from 'react'

// ---------- Código QR de ejemplo (dibujo, no se puede leer) ----------
export function QrEjemplo({ semilla, className }: { semilla: string; className?: string }) {
  const n = 25
  const celdas = useMemo(() => {
    let h = 0
    for (const c of semilla) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const r: [number, number][] = []
    const enBuscador = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        h = (h * 1103515245 + 12345) >>> 0
        if (!enBuscador(x, y) && (h >>> 16) % 2 === 0) r.push([x, y])
      }
    return r
  }, [semilla])
  const buscador = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1.6" fill="#1E1B39" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="1" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx=".6" fill="#6C5CE7" />
    </g>
  )
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className={className} role="img" aria-label="Código QR de ejemplo">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} rx="2" fill="#fff" />
      {celdas.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" rx=".25" fill="#1E1B39" />)}
      {buscador(0, 0)}
      {buscador(n - 7, 0)}
      {buscador(0, n - 7)}
    </svg>
  )
}
