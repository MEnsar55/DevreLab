import { beforeAll, expect, it } from 'vitest'; import { kur } from './util'
import { registry } from '../src/core/registry'; import { parseCircuit } from '../src/core/dsl'; import { buildNets } from '../src/core/netlist'; import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
beforeAll(kur)
it('her parça her kılıfıyla PCB pedi alır; pedler birbirine değmez, her elektriksel pinin pedi vardır', () => {
  const sorun: string[] = []
  for (const d of registry.all()) { if (d.id === 'breadboard') continue
    for (const kl of d.props.kilif?.sec ?? ['']) { const c = parseCircuit(`x = ${d.id}${kl ? ' kilif=' + kl : ''}`), f = footprints(c, buildNets(c))[0]; if (!f) { sorun.push(d.id + ' yok'); continue }
      const P = f.pads, ad = d.id + (kl ? ':' + kl : ''); if (!P.length) { sorun.push(ad + ' pedsiz'); continue }
      for (const p of d.pins) if (!P.some((q: any) => q.p === p.n)) sorun.push(`${ad} ${p.n} pedi yok`)
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a: any = P[i], b: any = P[j]; if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 0.1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 0.1 && a.p !== b.p && !(a.sk === 'r' && b.sk === 'r') && Math.hypot(a.x - b.x, a.y - b.y) < (Math.min(a.w, a.h) + Math.min(b.w, b.h)) / 2) sorun.push(`${ad} ${a.p}-${b.p} değiyor`) } } }
  expect(sorun).toEqual([])
})
it('yeni parçalarla kurulan kart eksiksiz çizilir', () => { const c = parseCircuit('u = 74hc165\nk = konnektor-6\ng = konnektor-2 kilif=klemens\nr = ams1117\nf = sigorta 1\nd = schottky\nc1 = kondansator 100nF\no = pc817\nr1 = direnc 330 kilif=0805\ng.1 > f > d > r.IN\ng.2 > [r.GND, u.GND, c1.2, k.6, o.K, o.E, u.CE]\nr.OUT > [u.VCC, c1.1, k.5]\nk.{1,2,3} > u.{PL,CP,Q7}\nk.4 > r1 > o.A\no.C > u.D0'), nl = buildNets(c), p = kartKur(footprints(c, nl), nl, parsePcb(''), c); expect(p.tracks.length).toBeGreaterThan(5); expect(p.unrouted).toEqual([]); expect(p.diags.map(x => JSON.stringify(x))).toEqual([]) })
it('pcb bloğu: yalnız boy, yalnız konum, sığmayan boy', () => {
  const kur1 = (t: string) => { const c = parseCircuit('r = direnc 1k\nl = led\ng = konnektor-2\ng.1 > r > l > g.2'), nl = buildNets(c); return kartKur(footprints(c, nl), nl, parsePcb(t), c) }
  const a = kur1('kart 60x40'); expect([a.w, a.h]).toEqual([60, 40]); expect(a.diags).toEqual([]); const xs = a.pads.map(p => p.x); expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 30)).toBeLessThan(6)
  const b = kur1('l 20.32,10.16 90 kilit'), f = b.feet.find(q => q.c === 'l')!; expect([f.x, f.y, f.rot, f.kilit]).toEqual([20.32, 10.16, 90, true]); expect(b.diags).toEqual([]); expect(b.unrouted).toEqual([])
  const k = kur1('kart 5x5'); expect(k.w).toBeGreaterThan(5); expect(k.diags.map(d => d.kod)).toEqual(['KART_KUCUK'])
})
