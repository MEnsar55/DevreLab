// Programa giren üçüncü taraf parçaların lisans metinlerini UCUNCU_TARAF_LISANSLARI.txt dosyasına toplar.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const LISANS = /^(un)?licen[sc]e|^copying|^notice|^copyright/i
const oku = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isFile() && LISANS.test(e.name) ? [readFileSync(join(d, e.name), 'utf8')]
    : e.isDirectory() && /^licen[sc]es?$/i.test(e.name) ? readdirSync(join(d, e.name), { withFileTypes: true }).filter(x => x.isFile()).map(x => readFileSync(join(d, e.name, x.name), 'utf8')) : []) : []

const parcalar = []
for (const [yol, p] of Object.entries(JSON.parse(readFileSync('package-lock.json', 'utf8')).packages)) {
  if (!yol || p.dev || yol.includes('@types/')) continue
  const j = JSON.parse(readFileSync(join(yol, 'package.json'), 'utf8'))
  parcalar.push({ ad: j.name, surum: j.version, lisans: p.license, kaynak: j.repository?.url ?? j.repository ?? j.homepage, metin: oku(yol) })
}
const m = JSON.parse(execFileSync('cargo', ['metadata', '--locked', '--format-version', '1', '--filter-platform', 'x86_64-pc-windows-msvc', '--manifest-path', 'src-tauri/Cargo.toml'], { encoding: 'utf8', maxBuffer: 1 << 28 }))
// Yalnız programa bağlanan paketler: derleme ve test bağımlılıkları dışarıda
const dugum = new Map(m.resolve.nodes.map(n => [n.id, n])), gor = new Set(), sira = [m.resolve.root]
while (sira.length) {
  const id = sira.pop(); if (gor.has(id)) continue; gor.add(id)
  for (const d of dugum.get(id).deps) if (d.dep_kinds.some(k => k.kind === null)) sira.push(d.pkg)
}
for (const p of m.packages) if (gor.has(p.id) && p.id !== m.resolve.root)
  parcalar.push({ ad: p.name, surum: p.version, lisans: p.license, kaynak: p.repository ?? `https://crates.io/crates/${p.name}`, metin: oku(dirname(p.manifest_path)) })

// Paketinde lisans dosyası olmayanlar: metinler kendi depolarından alındı (scripts/lisans-ek)
const ek = ad => [readFileSync(`scripts/lisans-ek/${ad}.txt`, 'utf8')], bul = ad => parcalar.find(p => p.ad === ad).metin
const EK = { isarray: () => ek('isarray'), 'qrcode-generator': () => ek('qrcode-generator'), 'alloc-stdlib': () => bul('alloc-no-stdlib'),
  selectors: () => bul('cssparser'), 'webview2-com': () => ek('webview2-com'), 'webview2-com-macros': () => ek('webview2-com'), 'webview2-com-sys': () => ek('webview2-com') }
for (const p of parcalar) if (!p.metin.length) p.metin = EK[p.ad]?.() ?? []
parcalar.push({ ad: 'Microsoft WebView2 Loader', surum: '', lisans: 'BSD-3-Clause', kaynak: 'https://www.nuget.org/packages/Microsoft.Web.WebView2', metin: ek('webview2-loader') },
  { ad: 'Open CASCADE Technology (occt-import-js içinde / inside occt-import-js)', surum: '', lisans: 'LGPL-2.1', kaynak: 'https://dev.opencascade.org', metin: [readFileSync('node_modules/occt-import-js/dist/license.occt.txt', 'utf8')] },
  { ad: 'Rust standard library', surum: '', lisans: 'MIT OR Apache-2.0', kaynak: 'https://github.com/rust-lang/rust', metin: ek('rust-std') })

const grup = new Map(), eksik = []
for (const p of parcalar) {
  if (!p.metin.length) eksik.push(p)
  for (const t of new Set(p.metin.map(t => t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim()))) grup.set(t, [...(grup.get(t) ?? []), `${p.ad} ${p.surum}`.trim()])
}
if (eksik.length) throw new Error('Lisans metni yok, scripts/lisans-ek klasörüne ekle: ' + eksik.map(p => `${p.ad} (${p.lisans})`).join(', '))
const cizgi = '\n\n' + '='.repeat(78) + '\n'
writeFileSync('UCUNCU_TARAF_LISANSLARI.txt', `DevreLab - Üçüncü taraf lisansları / Third-party licenses

DevreLab aşağıdaki parçaları kullanır. Her parça kendi lisansına tabidir.
DevreLab uses the components below. Each is covered by its own license.
Kaynak kodları listedeki adreslerdedir. / Source code is at the listed addresses.

STEP okuyucusu (occt-import-js, Open CASCADE Technology) GNU LGPL 2.1 ile lisanslıdır ve ayrı dosyadır. Kendi
derlediğin sürümü kullanmak için DevreLab kaynağında (github.com/MEnsar55/DevreLab) node_modules/occt-import-js/dist
içindeki dosyaları değiştirip yeniden derle; komut satırı paketinde occt-import-js dosyalarını doğrudan değiştir.
The STEP reader (occt-import-js, Open CASCADE Technology) is licensed under the GNU LGPL 2.1 and is a separate file.
To use your own build, replace the files in node_modules/occt-import-js/dist in the DevreLab source and rebuild;
in the command line package replace the occt-import-js files directly.

${parcalar.map(p => `${p.ad} ${p.surum} | ${p.lisans} | ${String(p.kaynak ?? '').replace(/^git\+/, '')}`).join('\n')}${[...grup].map(([t, a]) => `${cizgi}${a.join(', ')}\n${'-'.repeat(78)}\n${t}`).join('')}
`)
console.log(`${parcalar.length} parça, ${grup.size} ayrı metin`)
