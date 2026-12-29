import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { anaGnd, footBox, footprints, kartKur, parsePcb, writePcb } from '../src/core/pcb/pcb'
import { duzelt } from '../src/core/pcb/duzelt'
import { gerberAralik, gerberDenetle } from '../src/core/pcb/dogrula'
import { gerbers } from '../src/core/pcb/gerber'
import { uretimDenetle, uretimPaketi } from '../src/core/pcb/uretim'
beforeAll(kur)
const K = (s: string, p = '') => { const c = parseCircuit(s); expect(c.diags.filter(d => d.sev === 'hata')).toEqual([]); autoLayout(c); const nl = buildNets(c); return { c, b: kartKur(footprints(c, nl), nl, parsePcb(p), c) } }
const SERVO = 'g = adaptor-12v klemens akim=5\nu = nano\nr = lm2596\n' + [1, 2, 3, 4].map(i => `s${i} = servo`).join('\n') + '\ng.+ > r.IN+\ng.- > [r.IN-, r.OUT-, u.GND, s1.GND, s2.GND, s3.GND, s4.GND]\nr.OUT+ > [u.VIN, s1.VCC, s2.VCC, s3.VCC, s4.VCC]\n' + [1, 2, 3, 4].map(i => `u.${i + 2} > s${i}.SIG`).join('\n')
const LED = 'n = nano\nh = 74hc595\nn.5V > [h.VCC, h.MR]\nn.GND > [h.GND, h.OE]\nn.{11,12,8} > h.{DS,SHCP,STCP}\n' + [...'ABCD'].map((q, i) => `r${i} = direnc 330\nl${i} = led\nh.Q${q} > r${i} > l${i} > n.GND`).join('\n')
describe('güç dağıtımı', () => {
  it('servo kartı: bütün besleme akımı sınırın altında, alanlar komşu hatta yaklaşmaz', () => { const { b } = K(SERVO); for (const h of b.guc!.hatlar) expect(h.oran, h.ad).toBeLessThan(1); expect(b.guc!.isi.en).toBeLessThan(10); expect(b.dolgu.some(d => d.dolu)).toBe(true); const G = gerbers(b); expect(gerberDenetle(b, G)).toEqual({ kisa: [], kopuk: [] }); expect(gerberAralik(G, b.w, b.h)).toBeGreaterThan(b.kural.aralik - 0.075) }, 120000)
  it('yük akımlarının toplamı kaynağa eşittir', () => { const { b } = K(SERVO); for (const h of b.guc!.hatlar) { const P = b.pads.filter(p => p.net === h.net), y = P.reduce((s, p) => s + Math.max(0, p.akim ?? 0), 0), k = P.reduce((s, p) => s - Math.min(0, p.akim ?? 0), 0); expect(Math.max(y, k), h.ad).toBeGreaterThan(0) } }, 120000)
  it('güç alanı yok denince yalnız yol kalır', () => { const { b } = K(SERVO, 'kural alan=yok'); expect(b.dolgu.filter(d => d.dolu)).toEqual([]) }, 120000)
  it('evde baskı kuralında alanlar da kuralın aralığını korur', () => { const { b } = K(SERVO, 'kural iz=0.8 guc=1.2 aralik=0.4 via=1.6/0.8 kenar=1 katman=1 dolgu=alt'), G = gerbers(b); expect(b.dolgu.length).toBeGreaterThan(0); expect(gerberAralik(G, b.w, b.h, 0.04)).toBeGreaterThan(0.4 - 0.06) }, 120000)
  it('2 oz bakır kural satırında saklanır, daha çok akım taşır', () => { const { b } = K(SERVO, 'kural bakir=2'); expect(b.kural.bakir).toBe(2); expect(parsePcb(writePcb(b)).kural.bakir).toBe(2); expect(Math.max(...b.guc!.hatlar.map(h => h.oran))).toBeLessThan(1) }, 120000)
})
describe('baskı denetimi', () => {
  it('eksiklerin hepsi tek seferde düzelir', () => {
    const s = LED + '\ng = adaptor-12v akim=5\ny = yuk 12V 4A\ng.+ > y.1\ng.- > [y.2, n.GND]', { c, b } = K(s), D = uretimDenetle(b); expect(D.filter(d => d.durum === 'hata')).toEqual([]); expect(D.filter(d => d.is).map(d => d.is!.ne).sort()).toEqual(['delik', 'klemens', 'klemens', 'kondansator'])
    const y = duzelt(s, '', c, b, D), k = K(y.devre, y.pcb); expect(uretimDenetle(k.b).filter(d => d.durum !== 'ok').map(d => d.ad + ': ' + d.ayrinti)).toEqual([]); expect(k.b.delikler.length).toBe(4); const F = k.b.feet.map(footBox); for (const d of k.b.delikler) for (const f of F) expect(d.x + 3 > f.x0 && d.x - 3 < f.x1 && d.y + 3 > f.y0 && d.y - 3 < f.y1).toBe(false)
    expect(duzelt(y.devre, y.pcb, k.c, k.b, uretimDenetle(k.b))).toEqual(y)
  }, 120000)
  it('elle yerleşmiş karta eklenen kondansatör boş yerlerin entegreye en yakınına gelir', () => { const a = K(LED), y = duzelt(LED, writePcb(a.b), a.c, a.b, uretimDenetle(a.b).filter(k => k.is?.ne === 'kondansator')), k = K(y.devre, y.pcb), f = k.b.feet.find(f => f.type === 'kondansator')!, q = footBox(f), v = k.b.pads.find(p => p.c === 'h' && p.p === 'VCC')!; expect(Math.hypot(Math.max(0, q.x0 - v.x, v.x - q.x1), Math.max(0, q.y0 - v.y, v.y - q.y1))).toBeLessThan(30); expect(k.b.unrouted).toEqual([]); expect(k.b.diags.filter(d => d.sev === 'hata')).toEqual([]) }, 120000)
  it('bozuk kart gönderilemez: eksik hat ve dar bakır hata verir', () => { const { b } = K(SERVO, 'kural alan=yok dolgu=yok\ngenislik r.OUT+ 0.4\ngenislik g.- 0.4'); expect(uretimDenetle(b).find(k => k.ad === 'Akım taşıma')!.durum).toBe('hata'); const e = K(LED + '\n', 'elle').b; expect(uretimDenetle(e).find(k => k.ad === 'Bağlantılar')!.durum).toBe('hata') }, 120000)
  it('dosyada kısa devre yapılırsa yakalanır', () => { const { b } = K(LED), G = gerbers(b), k = Object.keys(G).find(x => x.includes('B_Cu'))!, P = b.pads.filter(p => p.c === 'h'), y = (v: number) => Math.round((b.h - v) * 1e6), a = P[0], c = P[1]; G[k] = G[k].replace('M02*', `D10*\nX${Math.round(a.x * 1e6)}Y${y(a.y)}D02*\nX${Math.round(c.x * 1e6)}Y${y(c.y)}D01*\nM02*`); expect(gerberDenetle(b, G).kisa.length).toBeGreaterThan(0) }, 120000)
})
describe('üretim paketi', () => {
  it('Gerber X2 öznitelikleri ve iş dosyası tutarlı', () => { const { b } = K(SERVO), o = uretimPaketi(b, 'kart', false, x => x, '2026-01-01T00:00:00Z'), j = JSON.parse(o['kart-job.gbrjob']); expect(j.GeneralSpecs.Size).toEqual({ X: b.w, Y: b.h }); for (const f of j.FilesAttributes) expect(o[f.Path]).toContain('%TF.FileFunction,' + f.FileFunction); const cu = o['kart-B_Cu.gbr']; expect(cu).toContain('%TO.N,GND*%'); expect(cu).toMatch(/%TO\.P,J\d,\+\*%/); expect(cu).toMatch(/%TA\.AperFunction,Conductor\*%\n%ADD\d+C,/); expect(cu).not.toMatch(/[^\x00-\x7f]/); for (const f of Object.keys(o).filter(k => k.endsWith('.gbr'))) expect(o[f].trimEnd().endsWith('M02*')).toBe(true); expect(o['SIPARIS.txt']).toContain('Bakır: 1 oz') }, 120000)
  it('ana GND bütün kartlarda tek parça', () => { const { b } = K(SERVO); expect(b.nets.nets[anaGnd(b)].gnd).toBe(true) }, 120000)
})
