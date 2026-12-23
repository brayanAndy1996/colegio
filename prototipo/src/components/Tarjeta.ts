// Imagen para compartir un primer puesto: logo del colegio arriba y marca del software abajo y de fondo.
// Se dibuja en el teléfono: ningún dato sale de ahí hasta que la familia decide compartirla.
import { MARCA } from '../marca'

export interface DatosTarjeta { lugar: number; puesto: string; nombre: string; seccion: string; periodo: string; promedio?: string; colegio: string; logo?: string }
export type Formato = 'historia' | 'publicacion'
export const TAMANO: Record<Formato, [number, number]> = { historia: [1080, 1920], publicacion: [1080, 1080] }
const LETRA = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif'
const [TINTA, SUAVE, LAVANDA] = ['#1e1b39', '#5f5b7a', '#5b4bd6']
const MEDALLA = [{ f: '#ffc53d', b: '#e09a00', t: '#5c3d00' }, { f: '#cfd6e4', b: '#98a2b8', t: '#2f3850' }, { f: '#eaa26c', b: '#c06f35', t: '#51270a' }]
const PAPEL = ['#6c5ce7', '#ffb36b', '#45c992', '#5aa9f5', '#ff7a6b']

const redondo = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r) }
/** Logo de nuestro software en cualquier tamaño. */
/** Con `solo`, el trazo sin el fondo: en la marca de agua, tan suave, el cuadro lo taparía. */
function logoSoftware(c: CanvasRenderingContext2D, x: number, y: number, t: number, solo = false) {
  c.save(); c.translate(x, y); c.scale(t / 32, t / 32)
  if (!solo) { c.fillStyle = MARCA.color; redondo(c, 0, 0, 32, 32, MARCA.radio); c.fill() }
  c.strokeStyle = solo ? MARCA.color : '#ffffff'; c.lineWidth = MARCA.grosor; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(MARCA.trazo))
  c.restore()
}
const cargar = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
/** Escribe en una línea y achica la letra si no entra. */
function linea(c: CanvasRenderingContext2D, t: string, x: number, y: number, max: number, tam: number, peso: number, color: string, al: CanvasTextAlign = 'center') {
  let n = tam
  do { c.font = `${peso} ${n}px ${LETRA}`; n -= 2 } while (c.measureText(t).width > max && n > 24)
  c.textAlign = al; c.fillStyle = color; c.fillText(t, x, y)
  return c.measureText(t).width
}
/** Corta por la palabra que deja las dos líneas más parejas. */
const partir = (t: string) => { const p = t.split(' '); let k = 1; for (let i = 1; i < p.length; i++) if (Math.abs(p.slice(0, i).join(' ').length - t.length / 2) < Math.abs(p.slice(0, k).join(' ').length - t.length / 2)) k = i; return [p.slice(0, k).join(' '), p.slice(k).join(' ')] }
/** Logo del colegio; si todavía no lo subió, un escudo con su inicial. */
async function logoColegio(c: CanvasRenderingContext2D, e: DatosTarjeta, x: number, y: number, t: number) {
  const img = e.logo ? await cargar(e.logo) : null
  if (img) { const k = Math.min(t / img.width, t / img.height); c.drawImage(img, x + (t - img.width * k) / 2, y + (t - img.height * k) / 2, img.width * k, img.height * k); return }
  c.save(); c.translate(x, y); c.scale(t / 100, t / 100); c.fillStyle = LAVANDA
  c.fill(new Path2D('M50 4 90 18v32c0 24-17 39-40 46C27 89 10 74 10 50V18Z')); c.restore()
  linea(c, (e.colegio.replace(/^(Colegio|I\.E\.P?\.?|Institución Educativa)( (Particular|Privada|Pública))? /, '')[0] ?? 'C').toUpperCase(), x + t / 2, y + t * 0.63, t, t * 0.46, 800, '#ffffff')
}

export async function dibujar(e: DatosTarjeta, formato: Formato): Promise<HTMLCanvasElement> {
  const [w, h] = TAMANO[formato]
  const alto = formato === 'historia'
  const lienzo = document.createElement('canvas')
  lienzo.width = w; lienzo.height = h
  const c = lienzo.getContext('2d')!
  await Promise.all([500, 700, 800].map((p) => document.fonts?.load(`${p} 40px "Plus Jakarta Sans Variable"`).catch(() => [])))
  c.fillStyle = '#eeebff'; c.fillRect(0, 0, w, h)
  // Marca de agua: el logo y el nombre del software, repetidos y muy suaves
  const agua = (fuerza: number) => {
    c.save(); c.globalAlpha = fuerza; c.translate(w / 2, h / 2); c.rotate(-0.42); c.textBaseline = 'middle'
    for (let f = -9; f <= 9; f++) for (let k = -4; k <= 4; k++) { const [x, y] = [k * 420 + (f % 2 ? 210 : 0), f * 150]; logoSoftware(c, x - 164, y - 45, 64, true); linea(c, MARCA.nombre, x - 88, y, 300, 40, 700, MARCA.color, 'left') }
    c.restore()
  }
  agua(0.1)
  // En historias, todo lo importante queda lejos de los bordes que tapan los botones de la red
  const [m, arriba, abajo] = alto ? [80, 210, 1450] : [60, 50, 910]
  c.save(); c.shadowColor = 'rgba(91,75,214,.16)'; c.shadowBlur = 60; c.shadowOffsetY = 20; c.fillStyle = '#ffffff'; redondo(c, m, arriba, w - m * 2, abajo - arriba, 64); c.fill(); c.restore()
  // También sobre la hoja: aunque la recorten, se sabe de dónde salió
  c.save(); redondo(c, m, arriba, w - m * 2, abajo - arriba, 64); c.clip(); agua(0.055); c.restore()
  // Colegio
  const lc = alto ? 120 : 96
  const yc = arriba + (alto ? 60 : 40)
  const max = w - m * 2 - lc - 120
  c.font = `800 ${alto ? 50 : 42}px ${LETRA}`
  // Un nombre muy largo va en dos líneas parejas, para que se siga leyendo
  const l = c.measureText(e.colegio).width > max * 1.25 ? partir(e.colegio) : [e.colegio]
  const tam = l.length > 1 ? (alto ? 40 : 36) : alto ? 50 : 42
  c.font = `800 ${tam}px ${LETRA}`
  const ancho = Math.min(Math.max(...l.map((t) => c.measureText(t).width)), max)
  const xc = (w - (lc + 26 + ancho)) / 2
  await logoColegio(c, e, xc, yc, lc)
  l.forEach((t, i) => linea(c, t, xc + lc + 26, yc + lc / 2 + tam * 0.36 + (i - (l.length - 1) / 2) * tam * 1.2, max, tam, 800, TINTA, 'left'))
  // Medalla con cinta y papel picado
  const r = alto ? 170 : 122
  const ym = yc + lc + r + (alto ? 112 : 62)
  const k = MEDALLA[Math.min(e.lugar, 3) - 1]
  PAPEL.concat(PAPEL).forEach((x, i) => { const g = (i / 10) * Math.PI * 2 + 0.2; if (Math.sin(g) > 0.6) return; const q = r * (1.45 + (i % 3) * 0.22); c.save(); c.translate(w / 2 + Math.cos(g) * q * 1.25, ym + Math.sin(g) * q * 0.86); c.rotate(g * 2); c.fillStyle = x; redondo(c, -14, -7, 28, 14, 7); c.fill(); c.restore() })
  for (const s of [-1, 1]) { c.save(); c.translate(w / 2, ym); c.rotate(s * 0.38); c.fillStyle = LAVANDA; c.beginPath(); c.moveTo(-r * 0.34, r * 0.55); c.lineTo(r * 0.34, r * 0.55); c.lineTo(r * 0.34, r * 1.5); c.lineTo(0, r * 1.3); c.lineTo(-r * 0.34, r * 1.5); c.closePath(); c.fill(); c.restore() }
  c.fillStyle = k.b; c.beginPath(); c.arc(w / 2, ym, r, 0, 7); c.fill()
  c.fillStyle = k.f; c.beginPath(); c.arc(w / 2, ym, r * 0.86, 0, 7); c.fill()
  linea(c, String(e.lugar), w / 2, ym + r * 0.36, r, r * 1.02, 800, k.t)
  // Textos
  let y = ym + r * 1.5 + (alto ? 122 : 84)
  linea(c, e.puesto, w / 2, y, w - m * 2 - 100, alto ? 104 : 80, 800, LAVANDA)
  y += alto ? 110 : 84; linea(c, e.nombre, w / 2, y, w - m * 2 - 100, alto ? 84 : 64, 800, TINTA)
  y += alto ? 72 : 54; linea(c, `${e.seccion} · ${e.periodo}`, w / 2, y, w - m * 2 - 100, alto ? 42 : 36, 500, SUAVE)
  if (e.promedio) {
    y += alto ? 50 : 34
    const t = `Promedio ${e.promedio}`; c.font = `700 ${alto ? 44 : 36}px ${LETRA}`
    const [pw, ph] = [c.measureText(t).width + 72, alto ? 84 : 66]
    c.fillStyle = '#e3f6ee'; redondo(c, (w - pw) / 2, y, pw, ph, ph / 2); c.fill()
    linea(c, t, w / 2, y + ph / 2 + (alto ? 16 : 13), pw, alto ? 44 : 36, 700, '#047857')
  }
  // Nuestro software
  const yl = abajo + (alto ? 56 : 36)
  const ls = alto ? 84 : 64
  c.font = `700 ${alto ? 42 : 34}px ${LETRA}`
  const tx = `Hecho con ${MARCA.nombre}`
  const xs = (w - (ls + 22 + c.measureText(tx).width)) / 2
  logoSoftware(c, xs, yl, ls)
  linea(c, tx, xs + ls + 22, yl + ls / 2 + (alto ? 15 : 12), w, alto ? 42 : 34, 700, TINTA, 'left')
  linea(c, 'Ejemplo de la versión de prueba', w / 2, yl + ls + (alto ? 56 : 42), w, alto ? 28 : 24, 500, SUAVE)
  return lienzo
}
/** Reduce el logo que sube el colegio, para guardarlo con la configuración. */
export async function leerLogo(archivo: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(archivo.type)) throw new Error('Sube una imagen PNG, JPG o SVG')
  if (archivo.size > 4_000_000) throw new Error('La imagen pesa más de 4 MB')
  const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('No se pudo leer la imagen')); r.readAsDataURL(archivo) })
  const img = await cargar(url)
  if (!img) throw new Error('No se pudo leer la imagen')
  const [iw, ih] = [img.width || 256, img.height || 256]
  const k = Math.min(1, 256 / Math.max(iw, ih))
  const l = document.createElement('canvas'); l.width = Math.max(1, Math.round(iw * k)); l.height = Math.max(1, Math.round(ih * k))
  l.getContext('2d')!.drawImage(img, 0, 0, l.width, l.height)
  return l.toDataURL('image/png')
}
