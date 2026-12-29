import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { agKoprusu } from './scripts/ag.mjs'
/** Arayüzün JSX çağrıları çeviri katmanından geçer (src/ui/dil/jsx-runtime.ts); kitaplıklar React'inkini kullanır */
const ceviri = () => ({ name: 'ceviri', enforce: 'pre' as const, resolveId: (k: string, kim?: string) => { const m = k.match(/^react\/(jsx(?:-dev)?-runtime)$/); return m && kim?.split('?')[0].endsWith('.tsx') && !kim.includes('node_modules') ? fileURLToPath(new URL(`./src/ui/dil/${m[1]}.ts`, import.meta.url)).replace(/\\/g, '/') : null } })
export default defineConfig({ base: './', plugins: [ceviri(), react(), agKoprusu()], server: { watch: { ignored: ['**/src-tauri/**', '**/kurulum/**', '**/.shots/**'] } }, build: { chunkSizeWarningLimit: 900 }, test: { include: ['tests/**/*.test.ts'], testTimeout: 120000 /* pilde yavaşlayan bilgisayarda yanlış alarm vermesin */ } })
