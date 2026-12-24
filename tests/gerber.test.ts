import { beforeAll, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { kur } from './util'
import { parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { akimSiniri, footprints, kartKur, parsePcb, yolAkimi } from '../src/core/pcb/pcb'
import { registry } from '../src/core/registry'
import { gerbers } from '../src/core/pcb/gerber'
import { gerberDenetle } from './gerberoku'
beforeAll(kur)
const yap = (devre: string, pcb = '', cu: any[] = []) => { const c = parseCircuit(devre, registry, cu); expect(c.diags.filter(d => d.sev === 'hata')).toEqual([]); autoLayout(c); const nl = buildNets(c); return kartKur(footprints(c, nl), nl, parsePcb(pcb), c) }
export const EKLEM = 'esp = esp32\nps = guc-kaynagi 24V klemens\nbk = lm2596\npm = motor klemens\nsrv = servo\npot = pot\n' + [1, 2, 3, 4, 5].map(i => `q${i} = nmos\nrg${i} = direnc 220\nrd${i} = direnc 10k\nd${i} = schottky\n`).join('') + [1, 2, 3, 4].map(i => `v${i} = konnektor-2 klemens\n`).join('') + 'ps.+ > [bk.IN+, pm.1, v1.1, v2.1, v3.1, v4.1, d1.K, d2.K, d3.K, d4.K, d5.K]\nps.- > [bk.IN-, bk.OUT-, esp.GND, srv.GND, pot.1]\nbk.OUT+ > [esp.VIN, srv.VCC]\nesp.3V3 > pot.3\npot.OUT > esp.34\nesp.13 > srv.SIG\n' + [[1, 16, 'v1.2'], [2, 17, 'v2.2'], [3, 18, 'v3.2'], [4, 19, 'v4.2'], [5, 21, 'pm.2']].map(([i, p, u]) => `esp.${p} > rg${i} > q${i}.G\nrd${i}.1 > q${i}.G\nrd${i}.2 > ps.-\nq${i}.S > ps.-\nq${i}.D > ${u}\nd${i}.A > q${i}.D\n`).join('')
const K: [string, () => ReturnType<typeof yap>][] = readdirSync('public/ornekler').filter(f => f.endsWith('.md')).map(f => [f, () => { const { doc } = parseDoc(readFileSync('public/ornekler/' + f, 'utf8')); return yap(doc.devre, doc.pcb, parseCustoms(doc)) }])
K.push(['eklem', () => yap(EKLEM)], ['eklem ince', () => yap(EKLEM, 'kural iz=0.25 guc=0.5 aralik=0.16 via=0.6/0.3')], ['eklem dolgusuz', () => yap(EKLEM, 'kural dolgu=yok')], ['eklem iki', () => yap(EKLEM, 'kural dolgu=iki')])
for (const [ad, f] of K) it(ad + ': Gerber bakırı bağlantı listesiyle aynı', () => { const t = performance.now(), b = f(), s = Math.round(performance.now() - t), r = gerberDenetle(b, gerbers(b)); console.log(ad, `${b.w}x${b.h}`, s + ' ms', 'via', b.vias.length, 'DRC', b.diags.map(d => d.sev[0] + ':' + d.msg).slice(0, 4).join(' | '), 'KISA', r.kisa.slice(0, 3).join(), 'KOPUK', r.kopuk.slice(0, 3).join(), 'boy', Math.round(b.tracks.reduce((s, t) => s + Math.hypot(t.x2 - t.x1, t.y2 - t.y1), 0)), 'yük', Math.max(0, ...[...yolAkimi(b)].map(([t, A]) => A / akimSiniri(t.w))).toFixed(2), 'hat', b.nets.nets.filter(n => (n.akim ?? 0) > 0.3).map(n => n.name + ':' + n.akim!.toFixed(1)).join(' ')); expect(r.kisa).toEqual([]); expect(r.kopuk).toEqual([]) }, 30000)
/** Rastgele devre: gerçek parçalar, anlamsız ama geçerli bağlantılar */
export function rasgele(t: number): [string, string] {
  let s = t * 7919 + 13; const r = (n: number) => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) >> 8 && ((s >> 8) % n), P = ['direnc', 'kondansator', 'led', 'npn', 'nmos', 'diyot', 'buton', '74hc595', 'lm358', 'konnektor-4', 'dht22', 'oled', 'servo klemens', 'vana klemens', 'direnc 0805', '74hc595 soic', 'npn sot23', 'potansiyometre'], K = ['nano', 'esp32', 'pico', 'uno'][r(4)]
  const L = [`u = ${K}`, 'g = adaptor-24v klemens akim=5'], C: string[] = []; for (let i = 0; i < 6 + r(12); i++) { L.push(`p${i} = ${P[r(P.length)]}`); C.push('p' + i) }
  const c = parseCircuit(L.join('\n')), H: string[][] = Array.from({ length: 5 + r(12) }, () => []); H.push(['u.GND', 'g.-'], ['g.+']); for (const q of c.comps) if (q.id !== 'u' && q.id !== 'g') for (const p of c.defs.get(q.id)!.pins) if (r(10) < 8) H[p.t === 'gnd' ? H.length - 2 : r(9) === 0 ? H.length - 1 : r(H.length - 2)].push(q.id + '.' + p.n)
  const io = c.defs.get('u')!.pins.filter(p => p.gpio !== undefined); H.slice(0, -2).forEach((h, i) => { if (h.length && r(2) && io[i]) h.push('u.' + io[i].n) })
  return [L.join('\n') + '\n' + H.filter(h => h.length > 1).map(h => h.slice(1).map(x => `${h[0]} > ${x}`).join('\n')).join('\n'), ['', 'kural iz=0.25 guc=0.5 aralik=0.16 via=0.6/0.3', 'kural dolgu=yok', 'kural dolgu=iki'][r(4)]]
}
const N = Number(process.env.RASGELE ?? 6), B = Number(process.env.BAS ?? 0)
for (let i = B; i < B + N; i++) it('rastgele devre ' + i, () => { const [d, p] = rasgele(i), c = parseCircuit(d); autoLayout(c); const nl = buildNets(c), t = performance.now(), b = kartKur(footprints(c, nl), nl, parsePcb(p), c), r = gerberDenetle(b, gerbers(b)); console.log('R' + i, `parça ${c.comps.length} hat ${nl.nets.filter(n => n.pins.length > 1).length}`, Math.round(performance.now() - t) + ' ms', 'eksik', b.unrouted.length, 'via', b.vias.length, b.diags.filter(d => d.kod !== 'DRC_EKSIK').map(d => d.msg).slice(0, 3).join(' | '), 'KISA', r.kisa.slice(0, 3).join(), 'KOPUK', r.kopuk.length); expect(r.kisa).toEqual([]); if (!b.unrouted.length) expect(r.kopuk).toEqual([]); else expect(b.diags.some(d => d.kod === 'DRC_EKSIK')).toBe(true); expect(b.diags.filter(d => d.sev === 'hata' && d.kod !== 'DRC_EKSIK')).toEqual([]) }, 60000)
it('delikli ayaktan öbür yüze geçen yol komşusuna yaklaşmaz', () => { const [d, p] = rasgele(109), c = parseCircuit(d); autoLayout(c); const nl = buildNets(c), b = kartKur(footprints(c, nl), nl, parsePcb(p), c); expect(b.diags.filter(d => d.sev === 'hata').map(d => d.msg)).toEqual([]) }, 20000)
it('sıkışık SMD kart: iki yüz dolgu, hiçbir GND ayağı boşta kalmaz', () => {
  const d = 'n = nano\nh = 74hc595 soic\nr = direnc 1k 0805\nl = led 0805\nn.5V > [h.VCC, h.MR]\nn.GND > [h.GND, h.OE]\nn.{11,12,8} > h.{DS,SHCP,STCP}\nh.QA > r > l > n.GND', b = yap(d, 'kart 59x43 yaricap=2\nkural iz=0.25 guc=0.5 aralik=0.16 via=0.6/0.3 kenar=0.5 katman=2 dolgu=iki\nn 52.395,6.675 90\nh 25.09,28.9\nr 32.71,32.71 180\nl 26.36,40.33 180\ndelik 3.2 3.5,3.5\ndelik 3.2 55.5,3.5\ndelik 3.2 3.5,39.5\ndelik 3.2 55.5,39.5')
  expect(b.diags.filter(d => d.sev === 'hata').map(d => d.msg)).toEqual([]); expect(gerberDenetle(b, gerbers(b))).toEqual({ kisa: [], kopuk: [] })
}, 20000)
