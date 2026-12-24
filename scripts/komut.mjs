// Komut satırını tek dosyaya derler: dist-cli/devrelab.mjs + kart paketleri + sözlük
import { build } from 'vite'
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
const v = JSON.parse(readFileSync('package.json', 'utf8')).version
await build({ configFile: false, logLevel: 'warn', publicDir: false, build: { ssr: 'src/cli/index.ts', outDir: 'dist-cli', emptyOutDir: true, target: 'node20', minify: true, rollupOptions: { output: { entryFileNames: 'devrelab.mjs', banner: '#!/usr/bin/env node' } } }, ssr: { noExternal: true }, plugins: [{ name: 'surum', transform: (k, id) => id.includes('/cli/ana') ? k.replace('__SURUM__', v) : undefined }] })
cpSync('public/paketler', 'dist-cli/paketler', { recursive: true }); cpSync('src/core/en.txt', 'dist-cli/en.txt'); writeFileSync('dist-cli/devrelab.cmd', '@node "%~dp0devrelab.mjs" %*\r\n'); console.log('dist-cli/devrelab.mjs hazır')
