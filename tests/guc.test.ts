import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { gucHesapla, yolGenisligi } from '../src/core/guc'
import { erc } from '../src/core/erc'
import { akimSiniri, enIyiKart, footprints, kartKur, kartPuan, parsePcb, yolAkimi } from '../src/core/pcb/pcb'
import { gerbers } from '../src/core/pcb/gerber'
import { gerberDenetle } from '../src/core/pcb/dogrula'
import { fizikOf } from '../src/core/fizik'
beforeAll(kur)
const G = (s: string) => { const c = parseCircuit(s); expect(c.diags).toEqual([]); autoLayout(c); const nl = buildNets(c); return { c, nl, g: gucHesapla(c, nl) } }, ray = (g: ReturnType<typeof G>['g'], ad: string) => g.raylar.find(r => r.ad === ad)!
const kart = (s: string, pcb = '') => { const { c, nl } = G(s); return kartKur(footprints(c, nl), nl, parsePcb(pcb), c) }
describe('güç özeti', () => {
  it('24 V → 5 V çevirici zinciri ve alt anahtarlar', () => {
    const { g, nl, c } = G('a = adaptor-24v akim=5\nb = lm2596\ne = esp32\ns = ds3225\nv = vana\nw = vana\nq = nmos\nk = nmos\na.+ > [b.IN+, v.1, w.1]\na.- > [b.IN-, b.OUT-, e.GND, s.GND, q.S, k.S]\nb.OUT+ > [e.VIN, s.VCC]\nv.2 > q.D\nw.2 > k.D\ne.16 > q.G\ne.17 > k.G\ne.18 > s.SIG')
    const r5 = ray(g, 'b.OUT+'), r24 = ray(g, 'a.+'); expect(r5.tepe).toBeCloseTo(0.5 + 2.3, 2); expect(r24.tepe).toBeCloseTo(0.54 + 2.8 * 5 / 24 / 0.87, 2); expect(r24.pay).toBeCloseTo(5 - r24.tepe, 5); expect(r24.yukler.map(y => y.c).sort()).toEqual(['b', 'v', 'w'])
    expect(g.pin.get('a.+')).toBeCloseTo(-r24.tepe, 5); expect(g.net.get(nl.at('q', 'D'))).toBeCloseTo(0.27, 5); let t = 0; for (const p of nl.nets[nl.at('a', '-')].pins) t += g.pin.get(p.c + '.' + p.p.n) ?? 0; expect(Math.abs(t)).toBeLessThan(1e-6); expect(erc(c, nl, new Map()).map(d => d.kod)).toContain('GUC_SINIRDA')
  })
  it('kart USB ile beslenirken ve dışarıdan beslenirken', () => { const a = G('u = uno\ns = servo\nu.5V > s.VCC\nu.GND > s.GND\nu.9 > s.SIG').g; expect(ray(a, 'u.5V')).toMatchObject({ sinir: 0.5, volt: 5 }); expect(ray(a, 'u.5V').tepe).toBeCloseTo(0.65, 3); const b = G('u = uno\np = usb-guc\ns = servo\np.+ > [u.5V, s.VCC]\np.- > [u.GND, s.GND]\nu.9 > s.SIG').g; expect(ray(b, 'u.5V')).toBeUndefined(); expect(ray(b, 'p.+').tepe).toBeCloseTo(0.73, 2) })
  it('pil süresi ve yetmeyen kaynak', () => { const { g, c, nl } = G('p = pil-9v\ny = yuk 9V 0.6A\np.+ > y.1\ny.2 > p.-'); expect(ray(g, 'p.+').sure).toBeCloseTo(0.5 * 0.8 / 0.6, 3); expect(erc(c, nl, new Map()).map(d => d.kod)).toContain('GUC_YETMEZ') })
  it('sigorta, ampermetre ve sürücü üzerinden', () => { const { g, nl } = G('p = pil-18650x2\nf = sigorta 2A\na = ampermetre\ns = drv8833\nm = motor\np.+ > f > a > s.VM\ns.GND > p.-\ns.OUT1 > m.1\ns.OUT2 > m.2'); expect(ray(g, 'p.+').tepe).toBeCloseTo(0.6, 3); expect(g.net.get(nl.at('s', 'VM'))).toBeCloseTo(0.6, 3) })
})
describe('PCB akımı', () => {
  it('kalın hat kendiliğinden kalın çizilir, GND dönüşü kartın içinden geçmez', () => {
    const s = 'g = adaptor-24v klemens akim=8\ne = esp32\nb = lm2596\ny = yuk 24V 3A klemens\nz = yuk 24V 3A klemens\nq = nmos\nk = nmos\ng.+ > [y.1, z.1, b.IN+]\ny.2 > q.D\nz.2 > k.D\n[q.S, k.S, e.GND, b.IN-, b.OUT-] > g.-\nb.OUT+ > e.VIN\ne.16 > q.G\ne.17 > k.G'
    for (const p of ['', 'kural dolgu=yok']) { const b = kart(s, p); expect(b.diags.filter(d => d.sev !== 'bilgi').map(d => d.msg)).toEqual([]); const r = gerberDenetle(b, gerbers(b)); expect([r.kisa, r.kopuk]).toEqual([[], []]); const n = b.nets.nets.findIndex(q => q.volt === 24); expect(Math.min(...b.tracks.filter(t => t.net === n).map(t => t.w))).toBeGreaterThanOrEqual(2.5); for (const [t, A] of yolAkimi(b)) expect(A / akimSiniri(t.w)).toBeLessThan(1.4) }
  }, 120000)
  it('ince bırakılan güç yolu ve zayıf pin başlığı uyarılır', () => { const s = 'g = adaptor-12v akim=5\ny = yuk 12V 4A\ng.+ > y.1\ng.- > y.2', b = kart(s, 'kural dolgu=yok alan=yok\ngenislik g.+ 0.4\ngenislik g.- 0.4'), k = b.diags.map(d => d.kod); expect(k).toContain('DRC_AKIM'); expect(k).toContain('DRC_KONNEKTOR'); expect(kart(s.replace('akim=5', 'akim=5 klemens').replace('4A', '4A klemens')).diags.map(d => d.kod)).toEqual([]); expect(akimSiniri(yolGenisligi(3))).toBeCloseTo(3, 5) })
  it('daha iyisini ara: sonuç hiçbir zaman kötüleşmez', () => { const { c, nl } = G('n = nano\nh = 74hc595\nn.5V > [h.VCC, h.MR]\nn.GND > [h.GND, h.OE]\nn.{11,12,8} > h.{DS,SHCP,STCP}\n' + [...'ABCDEFGH'].map((q, i) => `r${i} = direnc 330\nl${i} = led\nh.Q${q} > r${i} > l${i} > n.GND`).join('\n')), F = footprints(c, nl), m = parsePcb(''), a = kartKur(F, nl, m, c), b = enIyiKart(F, nl, m, c, 6, 9000, a), y = (q: typeof a) => `${Math.round(kartPuan(q))} ${q.w}x${q.h} yol ${Math.round(q.tracks.reduce((s, t) => s + Math.hypot(t.x2 - t.x1, t.y2 - t.y1), 0))} via ${q.vias.length}`; console.log('ARA', y(a), '→', y(b)); expect(kartPuan(b)).toBeLessThanOrEqual(kartPuan(a)); expect(gerberDenetle(b, gerbers(b))).toEqual({ kisa: [], kopuk: [] }) }, 120000)
})
it('gerçek ölçüler', () => { const c = parseCircuit('a = uno\nb = mg90s\nd = ds3225\nr = direnc').defs, C = parseCircuit('b = mg90s\nd = ds3225'); expect(fizikOf(c.get('a')!)).toMatchObject({ en: 68.6, kaynak: 'veri' }); expect(C.comps.map(x => fizikOf(C.defs.get(x.id)!, x.props).en)).toEqual([22.8, 40]); expect(fizikOf(c.get('r')!).kaynak).toBe('tahmin') })
