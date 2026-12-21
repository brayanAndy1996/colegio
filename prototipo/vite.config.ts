import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativo: el build se puede abrir desde cualquier ruta (p. ej. como artifact)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
