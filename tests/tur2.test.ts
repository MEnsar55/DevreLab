import { beforeAll, describe, expect, it } from 'vitest'
import { dv, kur } from './util'
import { compText, OZEL, parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { erc } from '../src/core/erc'
import { gucHesapla } from '../src/core/guc'
import { fizikOf } from '../src/core/fizik'
import { malzemeListesi } from '../src/core/malzeme'
import { World } from '../src/core/sim/world'
import { runSenaryo } from '../src/core/senaryo'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
beforeAll(kur)
const G = (s: string) => { const c = parseCircuit(s); expect(c.diags).toEqual([]); autoLayout(c); const nl = buildNets(c); return { c, nl, g: gucHesapla(c, nl) } }
describe('özel parça, aynı adlı hazır parçadan etkilenmez', () => {
  it('0.5.0 projesi: özel basinc-sensoru 6 barda 2,5 V verir', () => {
    const { doc } = parseDoc('# T\n\n```devre\ng = guc-kaynagi 5V\nb = basinc-sensoru\nr = direnc 100k\ng.+ > b.VCC\ng.- > [b.GND, r.2]\nb.OUT > r.1\n```\n\n```parca\nid: basinc-sensoru\nad: Basınç Sensörü\nust: VCC GND OUT\nsurgu: bar 0..12 = 6 bar\ncikis: OUT = 0.5 + 4 * bar / 12\nyuk: VCC 8mA\n```\n'), c = parseCircuit(doc.devre, registry, parseCustoms(doc)), w = new World(c, {}); expect(c.diags).toEqual([]); w.run(20000); expect(dv(w, 'b.OUT', 'b.GND')).toBeCloseTo(2.5, 1)
    expect(runSenaryo(c, {}, 'bekle 10ms\nayarla b.bar 12\nbekle 10ms\nkontrol b.OUT ~ 4.5V').ok).toBe(true); expect(compText('b', c.comps[1].type, c.comps[1].props, c.defs.get('b')!)).toBe('b = basinc-sensoru')
  })
  it('bütün hazır parça adları için: gerilim, akım, ölçü, kılıf ve uyarılar yalnız tanımdan gelir', () => {
    const yap = (ad: string) => { const p = parseCustoms({ kartlar: [`parca\nid: ${ad}\nust: VCC GND OUT\nsurgu: k 0..10 = 5\ncikis: OUT = VCC * k / 10\nyuk: VCC 40mA`] } as any), c = parseCircuit(`g = ${ad === 'guc-kaynagi' ? 'usb-guc' : 'guc-kaynagi 5V'}\nx = ${ad}\nr = ${ad === 'direnc' ? 'yuk 5V 0.05mA' : 'direnc 100k'}\ng.+ > x.VCC\ng.- > [x.GND, r.2]\nx.OUT > r.1`, registry, p); expect(c.diags, ad).toEqual([]); autoLayout(c); const nl = buildNets(c), gu = gucHesapla(c, nl), w = new World(c, {}); w.run(3000); const d = c.defs.get('x')!, F = footprints(c, nl).find(f => f.c === 'x')!
      return { v: +dv(w, 'x.OUT', 'x.GND').toFixed(1), i: +gu.raylar[0].tepe.toFixed(3), F: fizikOf(d, c.comps[1].props), ped: F.pads.map(q => [q.x, q.y, q.w]), ref: F.ref, erc: erc(c, nl, new Map()).map(q => q.kod), sim: w.diags.map(q => q.kod), mu: malzemeListesi('', c, nl, gu).kalemler[1].muadil } }
    const beklenen = yap('bu-adda-parca-yok'); expect(beklenen).toMatchObject({ v: 2.5, i: 0.04, erc: [], sim: [] }); const L = registry.all().filter(d => !d.board); expect(L.length).toBeGreaterThan(80); for (const d of L) expect(yap(d.id), d.id).toEqual(beklenen)
  })
  it('iç kimlik kullanıcıya sızmaz', () => { const p = parseCustoms({ kartlar: ['parca\nid: kutum\nust: VCC GND'] } as any), c = parseCircuit('a = kutun', registry, p); expect(p[0].id).toBe(OZEL + 'kutum'); expect(c.diags[0].coz).toBe('Bunu mu demek istedin: kutum'); const d = parseCircuit('a = kutum', registry, p), nl = buildNets(d); expect(malzemeListesi('', d, nl, gucHesapla(d, nl)).kalemler[0].tur).toBe('kutum') })
})
describe('dirençle kurulan yük güç özetinde', () => {
  const ray = (s: string, ad = 'g.+') => G(s).g.raylar.find(r => r.ad === ad)!
  it('tek, seri, paralel ve anahtarlı direnç', () => {
    const iki = ray('g = adaptor-24v akim=1\nv = vana\nr = direnc 88.9 guc=10\ng.+ > [v.1, r.1]\ng.- > [v.2, r.2]'); expect(iki.tepe).toBeCloseTo(0.54, 2); expect(iki.pay).toBeCloseTo(0.46, 2); expect(iki.yukler.map(y => y.c).sort()).toEqual(['r', 'v'])
    expect(ray('g = guc-kaynagi 24V\na = direnc 100\nb = direnc 140\ng.+ > a > b > g.-').tepe).toBeCloseTo(0.1, 3)
    expect(ray('g = guc-kaynagi 24V\na = direnc 100\nb = direnc 280\nd = direnc 280\nm = direnc 1k\ng.+ > a.1\na.2 > [b.1, d.1, m.1]\ng.- > [b.2, d.2]').tepe).toBeCloseTo(0.1, 3)
    expect(ray('g = guc-kaynagi 24V\nr = direnc 100\nq = nmos\ng.+ > r > q.D\nq.S > g.-').tepe).toBeCloseTo(0.24, 3)
    const z = G('g = adaptor-24v\nb = lm2596\nr = direnc 10\ng.+ > b.IN+\ng.- > [b.IN-, b.OUT-, r.2]\nb.OUT+ > r.1').g.raylar; expect(z.find(r => r.ad === 'b.OUT+')!.tepe).toBeCloseTo(0.5, 3); expect(z.find(r => r.ad === 'g.+')!.tepe).toBeCloseTo(2.5 / 24 / 0.87, 3)
  })
  it('LED’ler benzetimle uyuşur; pull-up ve boştaki direnç akım yazmaz', () => {
    const s = 'g = guc-kaynagi 5V\nr = direnc 220\nl = led kirmizi\nr2 = direnc 100\nm = led kirmizi\nn = led kirmizi\ng.+ > r > l > g.-\ng.+ > r2 > m > n > g.-', c = parseCircuit(s), w = new World(c, {}); w.run(30000); const olc = (w.views.get('l').on_i ?? 0) + (w.views.get('m').on_i ?? 0); expect(olc).toBeGreaterThan(0.015); expect(Math.abs(ray(s).tepe - olc) / olc).toBeLessThan(0.2)
    expect(ray('g = guc-kaynagi 5V\nr = direnc 10k\nb = buton\ng.+ > r > b.1\nb.2 > g.-\n').tepe).toBeLessThan(0.001)
  })
  it('5 A düşürücü DS3225 tepe akımına yeter, 2 A olan yetmez', () => { const s = (m: string) => { const { c, nl } = G(`a = adaptor-24v akim=5\nb = ${m}\ne = esp32 usb=hayir\ns = ds3225\na.+ > b.IN+\na.- > [b.IN-, b.OUT-, e.GND, s.GND]\nb.OUT+ > [e.VIN, s.VCC]\ne.18 > s.SIG`); return erc(c, nl, new Map()).map(d => d.kod) }; expect(s('lm2596')).toContain('GUC_SINIRDA'); expect(s('xl4015')).toEqual([]); const w = new World(parseCircuit('g = guc-kaynagi 24V 5A\nb = xl4015\nr = direnc 1.25 guc=30\ng.+ > b.IN+\ng.- > [b.IN-, b.OUT-, r.2]\nb.OUT+ > r.1'), {}); w.run(5000); expect(dv(w, 'r.1', 'r.2')).toBeGreaterThan(4.4); expect(w.diags.map(d => d.kod)).not.toContain('REG_AKIM') })
})
it('PCB bloğunda yanlış ayar ve satır söylenir', () => { const { c, nl } = G('r = direnc 1k\nl = led\nr.2 > l.A'), b = kartKur(footprints(c, nl), nl, parsePcb('kart 40x30\nkural izz=0.4 dolgu=yanlis\nsaçma satır'), c); expect(b.diags.filter(d => d.kod === 'PCB_METIN').map(d => [d.line, d.coz])).toEqual([[2, 'Bunu mu demek istedin: iz'], [2, 'dolgu: yok, alt, ust ya da iki'], [3, expect.any(String)]]) })
