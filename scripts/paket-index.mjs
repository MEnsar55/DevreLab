// public/paketler/*.md dosyalarından index.json üretir (boyut + sha256 + içerdiği parça kimlikleri).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const dir = new URL('../public/paketler/', import.meta.url)
const paketler = readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
  const s = readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n'), h = s.match(/^---\n([\s\S]*?)\n---/)[1]
  const g = k => h.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1] ?? ''
  const parcalar = [...s.matchAll(/```(?:kart|parca)\n([\s\S]*?)```/g)].map(m => ({ id: m[1].match(/^id: (.*)$/m)[1], ad: m[1].match(/^ad: (.*)$/m)[1], takma: (m[1].match(/^takma: (.*)$/m)?.[1] ?? '').split(/[ ,]+/).filter(Boolean) }))
  return { id: f.slice(0, -3), ad: g('ad'), surum: g('surum'), aciklama: g('aciklama'), dosya: f, boyut: Buffer.byteLength(s), sha256: createHash('sha256').update(s).digest('hex'), parcalar }
})
writeFileSync(new URL('index.json', dir), JSON.stringify({ surum: 1, paketler }, null, 1) + '\n')
console.log(paketler.map(p => `${p.id} ${p.boyut}B ${p.parcalar.length} parça`).join('\n'))
