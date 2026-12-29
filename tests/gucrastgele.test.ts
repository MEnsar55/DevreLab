/** Rastgele yüksek akımlı devreler: her kart yeterli bakırla, kısa devresiz ve kopukluksuz çıkmalı. ADET ve BAS ile genişletilir. */
import { appendFileSync } from 'node:fs'
import { beforeAll, expect, it } from 'vitest'
import { gucluDevre } from './guclu'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
import { gerberAralik, gerberDenetle } from '../src/core/pcb/dogrula'
import { hatCoz } from '../src/core/pcb/akim'
import { gerbers } from '../src/core/pcb/gerber'
import { uretimDenetle } from '../src/core/pcb/uretim'
beforeAll(kur)
const N = Number(process.env.ADET ?? 4), B = Number(process.env.BAS ?? 0)
for (let i = B; i < B + N; i++) it('güçlü devre ' + i, () => {
  const [d, p] = gucluDevre(i), c = parseCircuit(d); expect(c.diags.filter(d => d.sev === 'hata')).toEqual([]); autoLayout(c); const nl = buildNets(c), t = performance.now(), b = kartKur(footprints(c, nl), nl, parsePcb(p), c), ms = Math.round(performance.now() - t), G = gerbers(b), h = b.guc!.hatlar[0]
  if (process.env.YAZ) appendFileSync(process.env.YAZ, `G${i} ${ms} ms %${Math.round(h.oran * 100)} ${b.w}x${b.h}\n`); console.log(`G${i} ${p || '-'} parça ${c.comps.length} ${b.w}x${b.h} ${ms} ms eksik ${b.unrouted.length} en yüklü ${h.ad} ${h.A.toFixed(1)} A %${Math.round(h.oran * 100)} ${h.ne} sıcak ${b.guc!.isi.en.toFixed(1)} düşüm ${(b.guc!.yukler[0].dusum * 1000).toFixed(0)} mV`)
  expect(gerberDenetle(b, G)).toEqual({ kisa: [], kopuk: [] }); expect(gerberAralik(G, b.w, b.h)).toBeGreaterThan(b.kural.aralik - 0.075); const D = uretimDenetle(b), akim = D.find(k => k.ad === 'Akım taşıma')!; expect(D.filter(k => k.durum === 'hata' && k !== akim).map(k => k.ayrinti)).toEqual([]); expect(b.guc!.hatlar.flatMap(h => h.kopuk)).toEqual([])
  // çözücü sınaması: her hatta kaynağın bakırından çıkan akım, yüklerin toplamıdır
  for (const h of b.guc!.hatlar) { const c = hatCoz(b, h.net)!, y = b.pads.filter(q => q.net === h.net && q !== c.kaynak).reduce((s, q) => s + (q.akim ?? 0), 0), W = c.isi.reduce((s, v) => s + v, 0), U = [...c.ped].reduce((s, [q, v]) => s + (q === c.kaynak ? 0 : v * Math.max(0, q.akim ?? 0)), 0); expect(c.ped.size, h.ad).toBe(b.pads.filter(q => q.net === h.net).length); expect(y, h.ad).toBeGreaterThan(0); expect(h.dusum, h.ad).toBeGreaterThan(1e-6 * h.A); if (b.pads.every(q => q.net !== h.net || q === c.kaynak || (q.akim ?? 0) >= 0)) expect(W / U, h.ad).toBeCloseTo(1, 0) }
  // GND alanı kapatılmış ya da iki yüze birden istenmiş ağır kartta bakır yetmeyebilir; o zaman denetim bunu mutlaka söyler
  if (!/dolgu=(yok|iki)/.test(p)) expect(h.oran).toBeLessThan(1.02); else if (h.oran > 1.02) expect(akim.durum).not.toBe('ok'); else expect(akim.durum).toBe('ok')
}, 120000)
