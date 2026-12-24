import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { cember, glbOku, glbYaz, govdeOku, hacim, kutu3, levha, sinir, stlOku, stlYaz } from '../src/core/sistem/ag3'
import { kartGlb, kartStl } from '../src/core/pcb/kart3b'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
beforeAll(kur)
it('STL ve GLB gidiş dönüş, birim çevirme, bozuk dosya', () => {
  const k = kutu3(0, 0, 0, 10, 20, 30); expect(hacim(k)).toBeCloseTo(6000, 3); const s = stlYaz([k]); expect(sinir(stlOku(s.buffer as ArrayBuffer))).toEqual({ a: [0, 0, 0], b: [10, 20, 30] }); expect(sinir(govdeOku('a.stl', s.buffer as ArrayBuffer, 'inc')).b[0]).toBeCloseTo(254, 3)
  const g = sinir(glbOku(glbYaz([{ ad: 'a', renk: '#ff0000', tri: k }]).buffer as ArrayBuffer)); g.b.forEach((v, i) => expect(v).toBeCloseTo([10, 20, 30][i], 3)); const m = new TextEncoder().encode('solid a\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid'); expect(stlOku(m.buffer as ArrayBuffer).length).toBe(9)
  for (const [ad, b] of [['a.stl', 'merhaba dünya'], ['a.glb', 'x'.repeat(40)], ['a.step', '']]) expect(() => govdeOku(ad, new TextEncoder().encode(b).buffer as ArrayBuffer)).toThrow()
})
it('delikli levha kapalıdır', () => { const t = levha([[0, 0], [60, 0], [60, 40], [0, 40]], [cember(4, 4, 1.6), cember(56, 4, 1.6), cember(4, 36, 1.6), cember(56, 36, 1.6), cember(30, 20, 5)], 0, 1.6), da = (r: number) => 24 / 2 * r * r * Math.sin(2 * Math.PI / 24); expect(hacim(t)).toBeCloseTo((2400 - 4 * da(1.6) - da(5)) * 1.6, 0) })
it('kartın 3B dosyası PCB ile aynı ölçüde', () => { const c = parseCircuit('n = nano\nr = direnc\nl = led\nn.13 > r > l > n.GND'); autoLayout(c); const nl = buildNets(c), b = kartKur(footprints(c, nl), nl, parsePcb('kart 80x60 yaricap=3\ndelik 3.2 4,4\ndelik 3.2 76,56'), c); expect([b.w, b.h]).toEqual([80, 60]); const g = sinir(glbOku(kartGlb(b, c).buffer as ArrayBuffer)); expect(g.b[0] - g.a[0]).toBeCloseTo(80, 2); expect(g.b[1] - g.a[1]).toBeCloseTo(60, 2); expect(g.b[2]).toBeGreaterThan(8); const s = sinir(stlOku(kartStl(b, c, true).buffer as ArrayBuffer)); expect(s.b[2] - s.a[2]).toBeCloseTo(1.6, 4) })
