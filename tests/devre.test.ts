import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { findPin, parseCircuit, parseDoc, writeDoc, removeFrom, parseCustoms } from '../src/core/dsl'
import { baglantiVar } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { box, pinPos } from '../src/core/geom'
import { buildNets } from '../src/core/netlist'
import { routeWires } from '../src/core/router'
import { Registry, registry } from '../src/core/registry'
import { parseVal, PARTS } from '../src/core/parts'
beforeAll(kur)
const S = `uno = arduino-uno
r1 = direnc 220
led1 = led yesil
btn = buton
lcd = lcd1602
uno.13 -> r1 -> led1 -> uno.GND
uno.2 -> btn -> uno.GND
uno.{12,11,5,4,3,7} -> lcd.{RS,E,D4,D5,D6,D7}
uno.5V -> [lcd.VDD, lcd.LED+] : kirmizi
uno.GND -> [lcd.VSS, lcd.RW, lcd.VO, lcd.LED-]`
describe('dil', () => {
  it('bağlantı işareti: >, ->, =>, → aynı devreyi verir; tireli pin ve tırnaklı metin karışmaz', () => {
    const T = (o: string) => { const c = parseCircuit(`uno = arduino-uno\nr1 = direnc 220\nled1 = led\nuno.13 ${o} r1 ${o} led1 ${o} uno.GND : siyah`); return [c.diags.length, c.wires.map(w => [w.a.c, w.a.p, w.b.c, w.b.p, w.color])] }
    const ilk = T('>'); expect(ilk[0]).toBe(0); expect((ilk[1] as any[]).length).toBe(3); for (const o of ['->', '-->', '=>', '→']) expect(T(o)).toEqual(ilk)
    const y = parseCircuit('uno = arduino-uno\nr1=direnc 220\nled1=led\nuno.13>r1>led1>uno.GND'); expect(y.diags).toEqual([]); expect(y.wires.length).toBe(3)
    const b = parseCircuit('uno = arduino-uno\nbb = breadboard\nuno.GND > bb.ust-\nbb.ust- > bb.alt-\nbb.ust- -> uno.GND'); expect(b.diags.filter(d => d.sev === 'hata')).toEqual([]); expect(b.wires[1].a.p).toMatch(/-/)
    expect(parseCircuit('uno = arduino-uno\nled1 = led\nuno.13 > > led1').diags[0].msg).toContain('bir tarafı boş')
    expect(baglantiVar('uno.13 > r1')).toBe(true); expect(baglantiVar('> alıntı\n<div>merhaba</div>\n5 > 3')).toBe(false)
  })
  it('zincir, yol ve liste', () => { const c = parseCircuit(S); expect(c.diags).toEqual([]); expect(c.wires.length).toBe(3 + 2 + 6 + 2 + 4); expect(c.wires[1]).toMatchObject({ a: { c: 'r1', p: '2' }, b: { c: 'led1', p: 'A' } }) })
  it('hataları satırıyla ve öneriyle bildirir', () => { const d = parseCircuit('uno = arduino-uno\nled1 = ledd\nuno.99 -> uno.GND\nunu.1->uno.2\nfoo bar').diags; expect(d.map(x => x.line)).toEqual([2, 3, 4, 5]); expect(d[0].coz).toContain('led'); expect(d[2].coz).toContain('uno') })
  it('sıkışık ok ve eksi pin', () => { const c = parseCircuit('uno=arduino-uno\nl=led\nl.-->uno.GND\nuno.13->l.+'); expect(c.diags).toEqual([]); expect(c.wires[0].a.p).toBe('K') })
  it('değerler', () => { expect(parseVal('4k7')).toBe(4700); expect(parseVal('100nF')).toBe(1e-7); expect(parseVal('9V')).toBe(9); expect(parseVal('10k')).toBe(10000); expect(parseVal('1.5M')).toBe(1.5e6); expect(parseVal('abc')).toBe(null) })
  it('kurulu olmayan paketi söyler', () => { const r = new Registry(); r.index = registry.index; expect(parseCircuit('k = deneyap-kart', r).diags[0].kod).toBe('PAKET_GEREKLI') })
  it('belge gidiş-dönüş', () => { const md = `# Deneme\n\nAçıklama\n\n\`\`\`devre\n${S}\n\`\`\`\n\n\`\`\`cpp\nvoid setup(){}\n\`\`\`\n`; const d = parseDoc(md).doc; expect(parseDoc(writeDoc(d)).doc).toEqual(d); expect(d.aciklama).toBe('Açıklama') })
  it('silme kalan bağlantıları korur', () => { const c = parseCircuit(S), t = removeFrom(S, c, new Set(['led1']), new Set()); const n = parseCircuit(t); expect(n.diags).toEqual([]); expect(n.wires.length).toBe(c.wires.length - 2) })
  it('özel kart ve parça', () => { const d = parseDoc('```kart\nid: benim\nmcu: esp32\nsol: 3V3 GND D1=5\nsag: D2=6 D3=7 5V\n```\n```parca\nid: nemx\nust: VCC OUT GND\nsurgu: nem 0..100 = 50 %\ncikis: OUT = VCC*nem/100\nyuk: VCC 5mA\n```\n```devre\nk = benim\nn = nemx\nk.3V3 -> n.VCC\nk.D1 -> n.OUT\n```').doc; const dg: any[] = [], cu = parseCustoms(d, dg); expect(dg).toEqual([]); expect(cu.length).toBe(2); const c = parseCircuit(d.devre, registry, cu); expect(c.diags).toEqual([]) })
})
describe('kütüphane', () => {
  it('pinler ızgarada, gövde içinde ve benzersiz', () => { for (const d of registry.all()) { const n = new Set<string>(), pos = new Set<string>(); for (const p of d.pins) { expect(p.x % 10 || p.y % 10, d.id + p.n).toBe(0); expect(p.x >= 0 && p.x <= d.w && p.y >= 0 && p.y <= d.h, `${d.id}.${p.n}`).toBe(true); expect(n.has(p.n), d.id + p.n).toBe(false); n.add(p.n); const k = p.x + ',' + p.y; expect(pos.has(k), `${d.id}.${p.n} üst üste`).toBe(false); pos.add(k) } } expect(PARTS.length).toBeGreaterThan(45) })
  it('Deneyap GPIO eşlemesi resmi çekirdekle aynı', () => { const d = registry.get('deneyap')!; expect(findPin(d, 'D0')!.gpio).toBe(23); expect(findPin(d, 'SDA')!.gpio).toBe(4); expect(findPin(d, 'A0')!.gpio).toBe(36); expect(d.pins.length).toBe(32); expect(d.board!.consts.D9).toBe(2) })
})
describe('yerleşim ve kablolama', () => {
  it('parçalar üst üste binmez, farklı ağlar aynı hattı paylaşmaz', () => {
    const c = parseCircuit(S); const t0 = performance.now(); autoLayout(c); const nl = buildNets(c), r = routeWires(c, nl); console.log('yerleşim+kablo ms', Math.round(performance.now() - t0))
    const bs = c.comps.map(q => box(q, c.defs.get(q.id)!)); bs.forEach((a, i) => bs.slice(i + 1).forEach(b => expect(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0).toBe(false)))
    const seg = new Map<string, number>(); let clash = 0, body = 0
    for (const q of r) { const pp = (e: any, n: string) => pinPos(c.comps.find(x => x.id === e.c)!, c.defs.get(e.c)!, findPin(c.defs.get(e.c)!, n)!); expect(q.pts[0]).toEqual(pp(q.wire.a, q.a)); expect(q.pts.at(-1)).toEqual(pp(q.wire.b, q.b))
      for (let i = 1; i < q.pts.length; i++) { const [a, b] = [q.pts[i - 1], q.pts[i]]; expect(a[0] === b[0] || a[1] === b[1]).toBe(true); const n = (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) / 10, dx = Math.sign(b[0] - a[0]) * 10, dy = Math.sign(b[1] - a[1]) * 10; for (let k = 0; k < n; k++) { const u = [a[0] + dx * k, a[1] + dy * k], v = [u[0] + dx, u[1] + dy], key = [u.join(), v.join()].sort().join('|'); if (seg.has(key) && seg.get(key) !== q.net) clash++; seg.set(key, q.net); if (i > 1 && i < q.pts.length - 1 && bs.some(b => u[0] > b.x0 && u[0] < b.x1 && u[1] > b.y0 && u[1] < b.y1)) body++ } } }
    expect(clash).toBe(0); expect(body).toBe(0)
  })
  it('breadboard deliğine takma', () => { const c = parseCircuit('bb = breadboard\nr1 = direnc 1k\nl = led\nr1 @ bb.a5\nl @ bb.c9'); autoLayout(c); const n = buildNets(c); expect(n.at('r1', '2')).toBe(n.at('l', 'A')); expect(n.at('r1', '1')).not.toBe(n.at('l', 'A')) })
})
