// Komut satırını arayüz derlemesiyle birlikte tek zip yapar: npm run build && npm run komut && node scripts/komut-paket.mjs
import JSZip from 'jszip'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const z = new JSZip(), s = JSON.parse(readFileSync('package.json', 'utf8')).version, ekle = (kok, hedef) => { for (const e of readdirSync(kok, { withFileTypes: true })) e.isDirectory() ? ekle(`${kok}/${e.name}`, `${hedef}/${e.name}`) : z.file(`${hedef}/${e.name}`, readFileSync(`${kok}/${e.name}`)) }
ekle('dist-cli', 'devrelab'); ekle('dist', 'devrelab/arayuz'); z.remove('devrelab/occt-import-js.wasm') /* arayüzdeki aynı dosya kullanılır */; for (const f of ['LICENSE', 'UCUNCU_TARAF_LISANSLARI.txt']) z.file('devrelab/' + f, readFileSync(f))
z.file('devrelab/OKU.txt', 'DevreLab komut satırı. Node.js 20 ya da üstü gerekir.\r\nWindows: devrelab.cmd --help\r\nDiğer: node devrelab.mjs --help\r\n\r\nDevreLab command line. Needs Node.js 20 or later.\r\nEnglish help: node devrelab.mjs --help --en\r\n')
mkdirSync('kurulum', { recursive: true }); const yol = `kurulum/DevreLab-Komut-${s}.zip`, b = await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } }); writeFileSync(yol, b); console.log(yol, (b.length / 1024 / 1024).toFixed(2) + ' MB')
