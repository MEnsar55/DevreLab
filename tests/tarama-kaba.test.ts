import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { Agac, sistemDenetle } from '../src/core/sistem/carpisma'
import { kesisir } from '../src/core/sistem/agag'
import { kutu3 } from '../src/core/sistem/ag3'
import { carp, govdePozlari, sistemCoz, ters } from '../src/core/sistem/sistem'
beforeAll(kur)
/** Rastgele kollar: sonuç, her açıyı tek tek deneyen yavaş yöntemle aynı olmalı. SAHNE/TOHUM ile çoğaltılır. */
const N = Number(process.env.SAHNE ?? 30), B = Number(process.env.TOHUM ?? 0)
it(`rastgele ${N} kol kaba kuvvetle uyuşur`, () => {
  let carpan = 0, temiz = 0, ms = 0, kaba = 0; for (let t = B; t < B + N; t++) {
    let s = (t + 1) * 7919 % 2147483647; const R = (a: number, b: number) => a + (s = s * 48271 % 2147483647) / 2147483647 * (b - a), ne = 1 + t % 2, c = parseCircuit('r = direnc'), L = [R(60, 160), R(50, 120)], kal = R(2, 5), rad = R(80, ne === 1 ? L[0] * 1.25 : (L[0] + L[1]) * 1.1), a = R(0, 1.9), x = rad * Math.cos(a), y = rad * Math.sin(a), eg = R(-20, 20)
    const G: Record<string, Agac> = { yer: new Agac(kutu3(x - kal / 2, y - kal / 2, -30, x + kal / 2, y + kal / 2, 60)), a: new Agac(kutu3(12, -6, 0, L[0], 6, 8)), ...(ne > 1 ? { b: new Agac(kutu3(L[0] + 8, -5, 9, L[0] + L[1], 5, 17)) } : {}) }
    const S = sistemCoz(`govde yer dosya=y.stl\ngovde a dosya=a.stl konum=0,0,${R(-3, 3).toFixed(2)}\n${ne > 1 ? 'govde b dosya=b.stl\n' : ''}eklem e1 govde=yer bagli=a eksen=0,${(eg / 100).toFixed(3)},1 aci=0..${ne > 1 ? 60 : 100}${ne > 1 ? `\neklem e2 govde=a bagli=b eksen=0,0,1 merkez=${L[0]},0,0 aci=-40..50 su=0` : ''}`, c); expect(S.diags).toEqual([])
    const t0 = performance.now(), r = sistemDenetle(S, c, null, new Map(Object.entries(G))); ms += performance.now() - t0; const bul = new Set(r.diags.filter(d => d.kod === 'SISTEM_GOVDELER').map(d => d.comps![0])), t1 = performance.now()
    for (const g of ne > 1 ? ['a', 'b'] : ['a']) { let ilk: Record<string, number> | null = null; const ad = ne > 1 ? 0.75 : 0.25; dis: for (let e1 = 0; e1 <= (ne > 1 ? 60 : 100); e1 += ad) for (let e2 = g === 'b' ? -40 : 0; e2 <= (g === 'b' ? 50 : 0); e2 += ad) { const P = govdePozlari(S, { e1, e2 }), M = carp(ters(P.get('yer')!), P.get(g)!); if (kesisir({ A: G.yer, B: G[g], tA: G.yer, tB: G[g], muaf: null }, M, 0.4)) { ilk = { e1, e2 }; break dis } }
      if (ilk) { carpan++; expect(bul.has(g), `sahne ${t}: ${g} ${JSON.stringify(ilk)} çarpıyor ama bulunmadı`).toBe(true); const d = r.diags.find(d => d.kod === 'SISTEM_GOVDELER' && d.comps![0] === g)!; if (ne === 1) expect(d.basla!.e1 - ilk.e1, `sahne ${t} başlangıç açısı ${JSON.stringify([d.basla, ilk, r.tarama])}`).toBeLessThan(0.3) } else temiz++
      if (bul.has(g)) { const d = r.diags.find(d => d.kod === 'SISTEM_GOVDELER' && d.comps![0] === g)!, P = govdePozlari(S, d.aci!); expect(kesisir({ A: G.yer, B: G[g], tA: G.yer, tB: G[g], muaf: null }, carp(ters(P.get('yer')!), P.get(g)!), 0.05), `sahne ${t}: ${g} yanlış alarm`).not.toBeNull() } }
    kaba += performance.now() - t1; expect(r.tarama.tam).toBe(true) }
  console.log(`KABA ${N} sahne: ${carpan} çarpan, ${temiz} temiz çift; tarama ${Math.round(ms)} ms, kaba kuvvet ${Math.round(kaba)} ms`); expect(carpan).toBeGreaterThan(3); expect(temiz).toBeGreaterThan(3)
}, 110000)
