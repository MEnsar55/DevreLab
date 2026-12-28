import { pinPos } from '../src/core/geom'
/** Elle çekilen kablo yolları: yazılır, okunur, çizimde aynen kalır; uç değiştirince yalnız o bağlantı değişir */
import { afterEach, expect, it } from 'vitest'
import { kur } from './util'
import { dil } from '../src/core/ceviri'
import { parseCircuit, parseDoc, parseKablolar, parsePlacement, ucDegistir, writeDoc, writeKablolar, writePlacement } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { dikYap, parcaKaydir, routeWires, tasinanYol, yakinParca } from '../src/core/router'
import type { Pt } from '../src/core/geom'
kur(); afterEach(() => { dil.en = false })
const dik = (p: Pt[]) => p.every((q, i) => !i || q[0] === p[i - 1][0] || q[1] === p[i - 1][1]), D = 'u = uno\nr = direnc 220\nl = led\nu.13 > r > l > u.GND : siyah'
it('parça kaydırma uçları yerinde tutar ve yol hep dik kalır', () => {
  const p: Pt[] = [[0, 0], [0, 60], [80, 60], [80, 120]]; for (let i = 0; i < 3; i++) for (const d of [-50, -10, 10, 70]) { const q = parcaKaydir(p, i, d); expect(q[0]).toEqual([0, 0]); expect(q.at(-1)).toEqual([80, 120]); expect(dik(q), JSON.stringify(q)).toBe(true); expect(String(q)).not.toBe(String(p)) }
  const k: Pt[] = [[0, 0], [100, 0]]; expect(parcaKaydir(k, 0, 40)).toEqual([[0, 0], [10, 0], [10, 40], [90, 40], [90, 0], [100, 0]]); expect(parcaKaydir([[0, 0], [20, 0]], 0, 30)).toEqual([[0, 0], [0, 30], [20, 30], [20, 0]]); expect(yakinParca(p, 40, 58)).toBe(1); expect(dik(dikYap([[0, 0], [30, 40], [90, 10]]))).toBe(true)
})
it('yol yazılır, geri okunur ve çizimde aynen kalır; öteki kablolar da çizilir', () => {
  const c = parseCircuit(D); autoLayout(c); const nl = buildNets(c), r0 = routeWires(c, nl), i = r0.findIndex(r => r.pts.length > 1), k = r0[i], cek = parcaKaydir(k.pts, 0, 60), m = new Map([[k.wire, { a: k.a, b: k.b, pts: cek.slice(1, -1) }]])
  for (const en of [false, true]) { dil.en = en; const y = writePlacement(c.comps) + '\n' + writeKablolar(m); expect(y).toMatch(en ? /^cable /m : /^kablo /m); const c2 = parseCircuit(D); parsePlacement(y, c2.comps); expect(c2.comps.every(q => q.placed)).toBe(true); const m2 = parseKablolar(y, c2), r2 = routeWires(c2, buildNets(c2), [], { elle: m2 }); expect(m2.size).toBe(1); expect(r2[i].pts).toEqual(cek); expect(r2.length).toBe(r0.length); expect(r2.every(r => dik(r.pts))).toBe(true); const d = parseDoc('```devre\n' + D + '\n```\n```yerlesim\n' + y + '\n```').doc; expect(parseDoc(writeDoc(d)).doc.yerlesim).toBe(y) }
  // ters yazılmış ve artık olmayan bağlantı
  const [a, b] = [`u.${k.a}`, `r.${k.b}`]; if (k.wire.a.c === 'u' && k.wire.b.c === 'r') expect([...parseKablolar(`kablo ${b} ${a} 10,20 30,20`, c).values()][0].pts).toEqual([[30, 20], [10, 20]]); expect(parseKablolar('kablo x.1 y.2 10,20', c).size).toBe(0)
})
it('taşınan parçanın kablosu peşinden gelir', () => { const c = parseCircuit(D); autoLayout(c); for (const r of routeWires(c, buildNets(c))) for (const id of ['u', 'r', 'l']) { const q = tasinanYol(r, new Set([id]), 30, -50), ta = r.wire.a.c === id, tb = r.wire.b.c === id; expect(dik(q)).toBe(true); expect(q[0]).toEqual([r.pts[0][0] + (ta ? 30 : 0), r.pts[0][1] - (ta ? 50 : 0)]); expect(q.at(-1)).toEqual([r.pts.at(-1)![0] + (tb ? 30 : 0), r.pts.at(-1)![1] - (tb ? 50 : 0)]) } })
it('uç değiştirme satırdaki öteki bağlantıları ve rengi korur', () => { const c = parseCircuit(D), s = ucDegistir(D, c, c.wires[0], 'a', { c: 'u', p: 'D12' }), y = parseCircuit(s), n = buildNets(y); expect(y.diags).toEqual([]); expect(n.at('u', 'D12')).toBe(n.at('r', '1')); expect(n.at('r', '2')).toBe(n.at('l', 'A')); expect(n.at('l', 'K')).toBe(n.at('u', 'GND')); expect(y.wires.every(w => w.color === '#2b2d31')).toBe(true); expect(n.at('u', 'D13')).not.toBe(n.at('r', '1')) })
it('aynı pine giden çok kablo: hepsi kendi pininden çıkar, başka hatta binmez, hızlıdır', () => {
  const c = parseCircuit('u = uno\n' + Array.from({ length: 24 }, (_, i) => `r${i} = direnc 1k\nl${i} = led`).join('\n') + '\n' + Array.from({ length: 24 }, (_, i) => `u.${2 + i % 10} > r${i} > l${i} > u.GND`).join('\n')); autoLayout(c); const nl = buildNets(c), t = performance.now(), R = routeWires(c, nl), ms = performance.now() - t; expect(R.length).toBe(c.wires.length); expect(ms).toBeLessThan(1500)
  for (const r of R) for (const [e, n, p] of [[r.wire.a, r.a, r.pts[0]], [r.wire.b, r.b, r.pts.at(-1)!]] as const) { const k = c.comps.find(q => q.id === e.c)!, d = c.defs.get(e.c)!, q = d.pins.find(q => q.n === n)!; expect(pinPos(k, d, q)).toEqual([...p]); expect(nl.at(e.c, n)).toBe(r.net) }
  let bin = 0; const S = R.flatMap(r => r.pts.slice(1).map((b, j) => { const a = r.pts[j], d = a[0] === b[0] ? 1 : 0; return { n: r.net, d, c: a[1 - d], lo: Math.min(a[d], b[d]), hi: Math.max(a[d], b[d]) } })); for (const a of S) for (const b of S) if (a.n < b.n && a.d === b.d && a.c === b.c) bin += Math.max(0, Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo)); expect(bin).toBeLessThan(60)
})
