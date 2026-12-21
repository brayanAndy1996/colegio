// Ilustraciones propias en SVG, en el estilo de la referencia:
// formas planas, luz desde arriba a la izquierda, sombras suaves y confeti geométrico.

type P = { className?: string }

const C = {
  lav: '#6C5CE7',
  lavDark: '#5141C9',
  lavMid: '#8E80F2',
  lavLight: '#B8AEFF',
  lavPale: '#DCD6FF',
  lavBg: '#EEEBFF',
  peach: '#FFB36B',
  peachDark: '#F08A3C',
  peachPale: '#FFE1C4',
  coral: '#FF7A6B',
  coralDark: '#E5484D',
  mint: '#45C992',
  mintDark: '#2FA374',
  mintPale: '#CFF2E2',
  sky: '#5AA9F5',
  skyPale: '#D6EAFD',
  ink: '#1E1B39',
  skin: '#D9A27A',
  skinDark: '#C08660',
  hair: '#2B2240',
  white: '#FFFFFF',
}

/** Confeti geométrico como en la referencia (triángulo, círculo, zigzag). */
function Confeti({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M0 10 6 0l6 10Z" fill={C.mint} transform="rotate(-14 6 5)" />
      <circle cx="34" cy="-4" r="4" fill={C.coral} />
      <path d="M58 6c3-5 6 5 9 0s6 5 9 0" fill="none" stroke={C.lavMid} strokeWidth="3" strokeLinecap="round" />
      <rect x="18" y="22" width="7" height="7" rx="1.5" fill={C.peach} transform="rotate(20 21 25)" />
    </g>
  )
}

export function IlusBienvenida({ className }: P) {
  return (
    <svg viewBox="0 0 320 250" className={className} role="img" aria-label="Colegio con un árbol morado y libros">
      <ellipse cx="160" cy="226" rx="138" ry="14" fill={C.lavPale} />
      {/* sol */}
      <circle cx="252" cy="52" r="26" fill={C.peachPale} />
      <circle cx="252" cy="52" r="17" fill={C.peach} />
      {/* árbol morado (guiño a la referencia) */}
      <rect x="44" y="150" width="12" height="76" rx="6" fill={C.lavDark} />
      <path d="M50 40c26 0 40 26 40 58s-16 62-40 62-40-30-40-62S24 40 50 40Z" fill={C.lav} />
      <path d="M50 40c-26 0-40 26-40 58 0 18 5 36 15 47C18 100 28 54 50 40Z" fill={C.lavMid} />
      <path d="M62 70c8 6 12 18 12 30" stroke={C.lavLight} strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* edificio */}
      <rect x="104" y="92" width="150" height="134" rx="10" fill={C.white} />
      <rect x="104" y="92" width="150" height="134" rx="10" fill="none" stroke={C.lavPale} strokeWidth="2" />
      <path d="M96 100 179 52l83 48Z" fill={C.lavDark} />
      <path d="M179 52 96 100h22Z" fill={C.lav} />
      <circle cx="179" cy="84" r="11" fill={C.lavBg} />
      <path d="M179 77v7l5 3" stroke={C.lavDark} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* bandera */}
      <rect x="178" y="14" width="2.5" height="40" fill={C.ink} />
      <rect x="181" y="15" width="10" height="16" fill="#D91023" />
      <rect x="191" y="15" width="10" height="16" fill={C.white} stroke="#F1D5D8" strokeWidth=".8" />
      <rect x="201" y="15" width="10" height="16" fill="#D91023" />
      {/* ventanas */}
      {[118, 152, 196, 230].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="112" width="24" height="26" rx="5" fill={C.skyPale} />
          <rect x={x - 6} y="112" width="24" height="9" rx="4" fill={C.sky} opacity=".35" />
          <rect x={x - 6} y="150" width="24" height="26" rx="5" fill={C.skyPale} />
        </g>
      ))}
      {/* puerta */}
      <rect x="164" y="176" width="30" height="50" rx="8" fill={C.peach} />
      <rect x="164" y="176" width="15" height="50" rx="7" fill={C.peachDark} opacity=".35" />
      <circle cx="187" cy="203" r="2.2" fill={C.ink} />
      {/* libros */}
      <g transform="translate(246 182)">
        <rect x="0" y="28" width="56" height="14" rx="3" fill={C.coral} />
        <rect x="4" y="31" width="48" height="3" rx="1.5" fill={C.white} opacity=".6" />
        <rect x="6" y="14" width="50" height="14" rx="3" fill={C.mint} />
        <rect x="10" y="17" width="42" height="3" rx="1.5" fill={C.white} opacity=".6" />
        <rect x="2" y="0" width="46" height="14" rx="3" fill={C.lav} />
        <rect x="6" y="3" width="38" height="3" rx="1.5" fill={C.white} opacity=".6" />
      </g>
      <Confeti x={14} y={18} />
      <Confeti x={218} y={112} s={0.7} />
    </svg>
  )
}

/** Diana con flecha, para la racha de asistencia (como la tarjeta de racha de la referencia). */
export function IlusDiana({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="62" cy="92" rx="34" ry="5" fill={C.coral} opacity=".14" />
      <circle cx="62" cy="50" r="40" fill={C.coralDark} />
      <circle cx="60" cy="48" r="40" fill={C.coral} />
      <circle cx="60" cy="48" r="29" fill={C.white} />
      <circle cx="60" cy="48" r="19" fill={C.coral} />
      <circle cx="60" cy="48" r="9" fill={C.white} />
      <path d="M60 48 108 14" stroke={C.ink} strokeWidth="3.5" strokeLinecap="round" />
      <path d="m100 10 14-4-4 14-6-1Z" fill={C.lav} />
      <path d="m96 22 14-4-4 14" fill={C.lavMid} />
      <circle cx="60" cy="48" r="3" fill={C.ink} />
    </svg>
  )
}

function Persona({ x, y, s = 1, ropa, ropaSombra, pelo = C.hair }: { x: number; y: number; s?: number; ropa: string; ropaSombra: string; pelo?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 62c0-22 10-34 22-34s22 12 22 34Z" fill={ropa} />
      <path d="M-22 62c0-22 10-34 22-34-6 8-9 20-9 34Z" fill={ropaSombra} />
      <circle cx="0" cy="12" r="14" fill={C.skin} />
      <path d="M-14 12a14 14 0 0 1 28 0c-6-6-16-8-28 0Z" fill={pelo} />
      <path d="M-14 12c0 6 3 11 7 13-3-4-4-8-3-13Z" fill={C.skinDark} opacity=".5" />
    </g>
  )
}

export function IlusFamilia({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <circle cx="60" cy="52" r="42" fill={C.peachPale} />
      <Persona x={46} y={28} ropa={C.lav} ropaSombra={C.lavDark} />
      <Persona x={80} y={50} s={0.72} ropa={C.peach} ropaSombra={C.peachDark} />
      <rect x="88" y="62" width="12" height="16" rx="4" fill={C.mint} />
      <ellipse cx="60" cy="94" rx="40" ry="4" fill={C.peach} opacity=".25" />
    </svg>
  )
}

export function IlusDocente({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <circle cx="60" cy="52" r="42" fill={C.lavBg} />
      <rect x="18" y="20" width="70" height="48" rx="6" fill={C.mintDark} />
      <rect x="22" y="24" width="62" height="40" rx="4" fill={C.mint} />
      <path d="M32 48l6-14 6 14M34 43h8" stroke={C.white} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M52 41h10M57 36v10" stroke={C.white} strokeWidth="3" strokeLinecap="round" />
      <path d="M68 50c4-6 8 2 12-4" stroke={C.white} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".7" />
      <rect x="44" y="68" width="4" height="18" fill={C.ink} opacity=".7" />
      <rect x="58" y="68" width="4" height="18" fill={C.ink} opacity=".7" />
      <path d="M96 58c-8-6-18 0-14 12 3 9 9 14 14 12 5 2 11-3 14-12 4-12-6-18-14-12Z" fill={C.coral} />
      <path d="M96 58c-8-6-18 0-14 12 2 6 5 10 8 11-6-6-8-16 6-23Z" fill={C.coralDark} opacity=".5" />
      <path d="M96 58c0-6 3-10 7-11" stroke={C.mintDark} strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="60" cy="92" rx="38" ry="4" fill={C.lav} opacity=".18" />
    </svg>
  )
}

export function IlusDireccion({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <circle cx="60" cy="52" r="42" fill={C.mintPale} />
      <rect x="30" y="18" width="56" height="70" rx="8" fill={C.white} />
      <rect x="44" y="12" width="28" height="12" rx="5" fill={C.lavDark} />
      <rect x="40" y="58" width="8" height="20" rx="3" fill={C.lavPale} />
      <rect x="54" y="46" width="8" height="32" rx="3" fill={C.lavMid} />
      <rect x="68" y="34" width="8" height="44" rx="3" fill={C.lav} />
      <path d="M40 44l14-10 10 6 14-12" stroke={C.peachDark} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="94" cy="30" r="10" fill={C.peach} />
      <path d="m90 30 3 3 6-6" stroke={C.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <ellipse cx="60" cy="94" rx="36" ry="4" fill={C.mintDark} opacity=".2" />
    </svg>
  )
}

export function IlusLibros({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="58" cy="90" rx="44" ry="6" fill={C.lav} opacity=".16" />
      <rect x="16" y="66" width="80" height="20" rx="4" fill={C.lav} />
      <rect x="16" y="66" width="12" height="20" rx="4" fill={C.lavDark} />
      <rect x="32" y="72" width="56" height="4" rx="2" fill={C.white} opacity=".55" />
      <rect x="24" y="46" width="72" height="20" rx="4" fill={C.peach} />
      <rect x="24" y="46" width="12" height="20" rx="4" fill={C.peachDark} />
      <rect x="40" y="52" width="48" height="4" rx="2" fill={C.white} opacity=".55" />
      <rect x="20" y="28" width="66" height="18" rx="4" fill={C.mint} />
      <rect x="20" y="28" width="12" height="18" rx="4" fill={C.mintDark} />
      <rect x="36" y="34" width="42" height="4" rx="2" fill={C.white} opacity=".55" />
      <path d="M86 26 104 8l6 6-18 18-9 3Z" fill={C.peach} />
      <path d="m104 8 6 6 3-3-6-6Z" fill={C.coral} />
      <path d="m86 26 6 6-9 3Z" fill={C.ink} opacity=".8" />
      <circle cx="12" cy="20" r="4" fill={C.coral} />
      <path d="M100 48l5 9h-10Z" fill={C.lavMid} />
    </svg>
  )
}

export function IlusMochila({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="60" cy="92" rx="34" ry="5" fill={C.lav} opacity=".16" />
      <path d="M44 22c0-10 7-16 16-16s16 6 16 16" stroke={C.lavDark} strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="28" y="20" width="64" height="70" rx="18" fill={C.lav} />
      <path d="M46 20h-0c-10 0-18 8-18 18v34c0 10 8 18 18 18h4c-8-4-12-12-12-22V38c0-10 4-16 8-18Z" fill={C.lavDark} opacity=".45" />
      <rect x="38" y="52" width="44" height="30" rx="10" fill={C.lavMid} />
      <rect x="38" y="52" width="44" height="10" rx="5" fill={C.lavLight} />
      <rect x="56" y="58" width="8" height="8" rx="2" fill={C.peach} />
      <circle cx="98" cy="30" r="5" fill={C.peach} />
      <path d="M12 40l6-10 6 10Z" fill={C.mint} />
    </svg>
  )
}

export function IlusAlcancia({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="60" cy="92" rx="38" ry="5" fill={C.peach} opacity=".25" />
      <rect x="18" y="30" width="84" height="56" rx="14" fill={C.lav} />
      <rect x="18" y="30" width="84" height="16" rx="8" fill={C.lavDark} />
      <rect x="70" y="52" width="38" height="22" rx="8" fill={C.lavMid} />
      <circle cx="82" cy="63" r="5" fill={C.white} />
      <circle cx="44" cy="22" r="14" fill={C.peachDark} />
      <circle cx="42" cy="20" r="14" fill={C.peach} />
      <path d="M42 13v14M38 16h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6" stroke={C.white} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="70" cy="16" r="8" fill={C.mint} />
    </svg>
  )
}

export function IlusMegafono({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="58" cy="92" rx="36" ry="5" fill={C.coral} opacity=".15" />
      <path d="M24 42h14l40-22v56L38 54H24a6 6 0 0 1-6-6v0a6 6 0 0 1 6-6Z" fill={C.coral} />
      <path d="M38 42 78 20v14L38 54Z" fill={C.white} opacity=".25" />
      <rect x="78" y="16" width="10" height="64" rx="5" fill={C.coralDark} />
      <path d="M32 54l6 22h10l-4-22" fill={C.peach} />
      <path d="M98 34c6 4 6 24 0 28M104 26c10 8 10 36 0 44" stroke={C.lav} strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function IlusReloj({ className }: P) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true">
      <ellipse cx="60" cy="92" rx="32" ry="5" fill={C.lav} opacity=".16" />
      <circle cx="38" cy="18" r="10" fill={C.lavDark} />
      <circle cx="82" cy="18" r="10" fill={C.lavDark} />
      <circle cx="61" cy="52" r="36" fill={C.lavDark} />
      <circle cx="60" cy="50" r="36" fill={C.lav} />
      <circle cx="60" cy="50" r="27" fill={C.white} />
      <path d="M60 32v18l12 8" stroke={C.ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="60" cy="50" r="3.5" fill={C.coral} />
      <path d="M44 86l-6 8M76 86l6 8" stroke={C.lavDark} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function IlusExito({ className }: P) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="80" cy="60" r="46" fill={C.mintPale} />
      <circle cx="80" cy="60" r="32" fill={C.mint} />
      <path d="m66 60 10 10 20-20" stroke={C.white} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Confeti x={18} y={18} />
      <Confeti x={96} y={92} s={0.8} />
    </svg>
  )
}

export function IlusVacio({ className }: P) {
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden="true">
      <ellipse cx="80" cy="100" rx="52" ry="6" fill={C.lav} opacity=".14" />
      <rect x="40" y="20" width="80" height="76" rx="12" fill={C.white} />
      <rect x="40" y="20" width="80" height="76" rx="12" fill="none" stroke={C.lavPale} strokeWidth="2" />
      <rect x="54" y="36" width="52" height="6" rx="3" fill={C.lavPale} />
      <rect x="54" y="50" width="40" height="6" rx="3" fill={C.lavBg} />
      <rect x="54" y="64" width="46" height="6" rx="3" fill={C.lavBg} />
      <circle cx="118" cy="24" r="14" fill={C.mint} />
      <path d="m112 24 4 4 8-8" stroke={C.white} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Confeti x={14} y={16} s={0.8} />
    </svg>
  )
}

/** Sede: pequeño edificio con el color de la sede. */
export function IlusSede({ className, color = 'lav' }: P & { color?: 'lav' | 'peach' | 'mint' | 'sky' }) {
  const tonos = {
    lav: [C.lav, C.lavDark, C.lavBg],
    peach: [C.peach, C.peachDark, C.peachPale],
    mint: [C.mint, C.mintDark, C.mintPale],
    sky: [C.sky, '#2F7FD0', C.skyPale],
  }[color]
  return (
    <svg viewBox="0 0 80 64" className={className} aria-hidden="true">
      <circle cx="40" cy="34" r="28" fill={tonos[2]} />
      <rect x="20" y="26" width="40" height="32" rx="4" fill={C.white} />
      <path d="M16 28 40 12l24 16Z" fill={tonos[1]} />
      <path d="M40 12 16 28h8Z" fill={tonos[0]} />
      <rect x="25" y="33" width="8" height="8" rx="2" fill={tonos[2]} />
      <rect x="47" y="33" width="8" height="8" rx="2" fill={tonos[2]} />
      <rect x="35" y="44" width="10" height="14" rx="3" fill={tonos[0]} />
    </svg>
  )
}
