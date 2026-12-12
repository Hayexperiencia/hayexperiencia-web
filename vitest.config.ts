import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.join(__dirname, 'src'),
      // `server-only` solo tiene sentido dentro de Next; en pruebas se reemplaza por un módulo vacío.
      'server-only': path.join(__dirname, 'scripts/apoyo/server-only-vacio.ts'),
    },
  },
  test: {
    exclude: ['node_modules/**', '.next/**'],
  },
})
