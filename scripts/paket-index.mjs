// public/paketler/*.md dosyalarından index.json üretir (boyut + sha256 + içerdiği parça kimlikleri).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const dir = new URL('../public/paketler/', import.meta.url)
const paketler = readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
  const s = readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n'), h = s.match(/^---\n([\s\S]*?)\n---/)[1]
  const g = k => h.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1] ?? ''
  const parcalar = [...s.matchAll(/^```(?:kart|parca)\n([\s\S]*?)^```/gm)].map(m => ({ id: m[1].match(/^id: (.*)$/m)[1], ad: m[1].match(/^ad: (.*)$/m)[1], takma: (m[1].match(/^takma: (.*)$/m)?.[1] ?? '').split(/[ ,]+/).filter(Boolean), kat: m[1].includes('mcu:') ? 'Kartlar' : m[1].match(/^kategori: (.*)$/m)?.[1] ?? (/^dip:/m.test(m[1]) ? 'Entegreler' : undefined), en: m[1].match(/^en: (.*?)(?: *\|.*)?$/m)?.[1], pin: m[1].includes('mcu:') ? undefined : ['sol', 'sag', 'ust', 'alt', 'dip'].flatMap(k => (m[1].match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1] ?? '').split(/\s+/)).filter(q => q && q !== '_').map(q => q.split(/[=/]/)[0]).join(' '), girdi: [...m[1].matchAll(/^(?:surgu|dugme|anahtar|ayar): ([A-Za-z]\w*)/gm)].map(q => q[1]).join(' ') || undefined }))
  const kutuphane = [...s.matchAll(/^```kutuphane (\S+)/gm)].map(m => m[1])
  return { id: f.slice(0, -3), ad: g('ad'), surum: g('surum'), aciklama: g('aciklama'), en: g('en') || undefined, dosya: f, boyut: Buffer.byteLength(s), sha256: createHash('sha256').update(s).digest('hex'), ...(kutuphane.length ? { kutuphane } : {}), parcalar }
})
writeFileSync(new URL('index.json', dir), JSON.stringify({ surum: 1, paketler }, null, 0) + '\n')
console.log(paketler.map(p => `${p.id} ${p.boyut}B ${p.parcalar.length} parça`).join('\n'))
