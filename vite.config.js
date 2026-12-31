import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { publicar } from './src/legal/campos.js'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // As páginas legais só entram no site completas ou em versão provisória. No computador, aparecem sempre.
  define: { __PAGINAS_LEGAIS__: JSON.stringify(command === 'serve' || publicar()) },
  build: {
    rolldownOptions: {
      output: {
        // Nomes só com o código da versão: evita acentos no endereço dos arquivos.
        entryFileNames: 'assets/[hash].js',
        chunkFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash][extname]',
      },
    },
  },
}))
