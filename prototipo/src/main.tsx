import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppProvider, type Estado } from './store'

type Hot = { ready?: (f: (d: unknown) => void) => void; data?: unknown }
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot

/** Acepta solo un estado guardado que tenga la forma actual. */
function limpiar(d: unknown): Partial<Estado> | undefined {
  if (!d || typeof d !== 'object') return undefined
  const e = d as Partial<Estado>
  if (!e.config || !e.pagos || Array.isArray(e.pagos) || !Array.isArray(e.tareas)) return undefined
  return e
}

function iniciar(datos: unknown) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProvider inicial={limpiar(datos)}>
        <App />
      </AppProvider>
    </StrictMode>,
  )
}

if (hot?.ready) hot.ready(iniciar)
else iniciar(hot?.data ?? {})
