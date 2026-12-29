/** Gerçek gövde ölçüleri: karttaki yer, baskı denetimi ve kutunun açıklıkları */
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { footBox, footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
import { gerbers } from '../src/core/pcb/gerber'
import { gerberDenetle } from '../src/core/pcb/dogrula'
import { uretimDenetle } from '../src/core/pcb/uretim'
import { fizikOf, fizikVar } from '../src/core/fizik'
import { Agac, cisimYap, sistemDenetle } from '../src/core/sistem/carpisma'
import { KUTU_AYAR, kutula } from '../src/core/sistem/kutula'
import { katiYap } from '../src/core/sistem/kati'
import { sistemCoz } from '../src/core/sistem/sistem'
kur()
const kart = (s: string, p = '') => { const c = parseCircuit(s); expect(c.diags.filter(d => d.sev === 'hata').map(d => d.msg)).toEqual([]); autoLayout(c); const nl = buildNets(c); return { c, b: kartKur(footprints(c, nl), nl, parsePcb(p), c) } }
describe('PCB: modülün gerçek gövdesi kadar yer ayrılır', () => {
  it('ölçüsü bilinen hiçbir parça gerçekten küçük değil; pinleri gövdenin içinde', () => {
    const kucuk: string[] = []; let say = 0
    for (const d of registry.all()) { if (d.id === 'breadboard' || !fizikVar(d.id)) continue; const c = parseCircuit(`x = ${d.id}`), f = footprints(c, buildNets(c))[0], F = fizikOf(d, c.comps[0].props); if (!f || f.ref[0] === 'J') continue; say++
      if (f.w < F.en - 1 || f.h < F.boy - 1) kucuk.push(`${d.id} ${f.w.toFixed(1)}x${f.h.toFixed(1)} < ${F.en}x${F.boy}`); for (const p of f.pads) expect(p.x >= f.ox && p.x <= f.ox + f.w && p.y >= f.oy && p.y <= f.oy + f.h, d.id + '.' + p.p).toBe(true) }
    expect(kucuk).toEqual([]); expect(say).toBeGreaterThan(60)
  })
  it('modülün altında başka parça kalmaz; tahmini ölçü baskı denetiminde söylenir', () => {
    for (const t of ['mq135', 'alev-sensoru', 'ldr-modul', 'ds3231']) { const { b } = kart(`k = nano\nm = ${t}\n${[1, 2, 3, 4].map(i => `r${i} = direnc 220\nl${i} = led`).join('\n')}\nk.5V > m.VCC\nk.GND > m.GND\n${[1, 2, 3, 4].map(i => `k.${i + 2} > r${i} > l${i} > k.GND`).join('\n')}`), q = footBox(b.feet.find(f => f.c === 'm')!)
      expect(b.feet.filter(f => f.c !== 'm').filter(f => { const k = footBox(f); return k.x0 < q.x1 - 0.01 && k.x1 > q.x0 + 0.01 && k.y0 < q.y1 - 0.01 && k.y1 > q.y0 + 0.01 }).map(f => f.c), t).toEqual([]); expect(uretimDenetle(b).filter(k => k.ad === 'Modül ölçüsü').map(k => k.durum), t).toEqual(['uyari']) }
  })
  it('kabloyla bağlanan modül 2,5 A üstünde kendiliğinden klemens alır', () => { const k = (A: number) => kart(`g = adaptor-24v klemens akim=6\nb = lm2596\ny = yuk 5V ${A}A klemens\ng.+ > b.IN+\ng.- > b.IN-\nb.OUT+ > y.1\nb.OUT- > y.2`).b.feet.find(f => f.c === 'b')!.kilif; expect(k(0.3)).toBe('kablolu'); expect(k(3)).toBe('klemens') })
  it('kalın yol dar aralıklı pine girerken komşusuna değmez', () => {
    for (const p of ['', 'kural dolgu=yok']) { const { b } = kart('g = adaptor-24v klemens akim=8\ne = esp32\nb = konnektor-4\ny = yuk 24V 3A klemens\nz = yuk 24V 3A klemens\nq = nmos\nk = nmos\ng.+ > [y.1, z.1, b.1]\ny.2 > q.D\nz.2 > k.D\n[q.S, k.S, e.GND, b.2, b.4] > g.-\nb.3 > e.VIN\ne.16 > q.G\ne.17 > k.G', p); expect(b.diags.filter(d => /PED|YOL|KISA/.test(d.kod)).map(d => d.msg)).toEqual([]); expect(gerberDenetle(b, gerbers(b)).kisa).toEqual([]) }
  }, 120000)
})
describe('kutu: dışarı bakan parçalara yer açılır', () => {
  const kutuKur = async (c: ReturnType<typeof kart>['c'], b: ReturnType<typeof kart>['b'], kapak: 'oturan' | 'vidali') => { const k = cisimYap('pcb', c, b)!, r = kutula(k, { ...KUTU_AYAR, kapak }), metin: Record<string, string> = { kutu: r.kutu, kapak: r.kapak! }, ag = new Map<string, Agac>(), S0: string[] = []
    for (const a of Object.keys(metin)) { const q = await katiYap(a, { metin }); S0.push(...q.diags.map(d => a + ': ' + d.msg)); if (q.parca !== 1) S0.push(`${a} ${q.parca} parça`); ag.set(a, new Agac(q.tri)) }
    const S = sistemCoz(`govde kutu\ngovde kapak konum=0,0,${r.yuk} kapak=evet\npcb @ kutu 0,0,${r.z}`, c, Object.keys(metin)); return { k, r, ag, sorun: [...S0, ...[...S.diags, ...sistemDenetle(S, c, b, ag).diags].filter(d => d.sev !== 'bilgi').map(d => d.msg)] } }
  /** Kapağın üstünden aşağı bakınca nokta açık mı */
  const acik = (ag: Agac, x: number, y: number) => ag.isin([x, y, 50], [0, 0, -1], 100).length === 0
  for (const f of readdirSync('public/ornekler').filter(f => f.endsWith('.md'))) it(f, async () => {
    const { doc } = parseDoc(readFileSync('public/ornekler/' + f, 'utf8')), c = parseCircuit(doc.devre, registry, parseCustoms(doc)); autoLayout(c); const nl = buildNets(c), b = kartKur(footprints(c, nl), nl, parsePcb(doc.pcb ?? ''), c)
    for (const kapak of ['oturan', 'vidali'] as const) { const { k, r, ag, sorun } = await kutuKur(c, b, kapak); expect(sorun, kapak).toEqual([]); for (const a of k.acik) if (a.tur !== 'izgara') expect(acik(ag.get('kapak')!, a.p[0], a.p[1]), a.ad).toBe(true)
      for (const j of b.feet.filter(f => f.ref[0] === 'J')) expect(r.kutu.split('\n').some(l => l.startsWith('pencere') && l.split('#')[1]?.split(',').map(s => s.trim()).includes(j.c)), j.c + ' kablosu').toBe(true) }
  }, 60000)
  it('ekran, düğme ve mil: yerleri, notları ve kapatılabilmesi', async () => {
    const { c, b } = kart('u = nano\ne = oled\np = pot 10k\nb = buton\ns = hc-sr04\nm = alev-sensoru\nu.5V > [e.VCC, p.3, s.VCC, m.VCC]\nu.GND > [e.GND, p.1, b.1, s.GND, m.GND]\nu.A4 > e.SDA\nu.A5 > e.SCL\nu.A0 > p.OUT\nu.2 > b.2\nu.3 > s.TRIG\nu.4 > s.ECHO\nu.A1 > m.AO'), { r, sorun, ag, k } = await kutuKur(c, b, 'oturan'); expect(sorun).toEqual([])
    expect(k.acik.map(a => a.ad).sort()).toEqual(['b', 'e', 'p', 's', 's']); for (const a of k.acik) expect(acik(ag.get('kapak')!, a.p[0], a.p[1]), a.ad).toBe(true); expect(r.notlar.join(' ')).toContain('görmesi gerekebilir: m'); expect(r.notlar.join(' ')).toMatch(/düğmeler: b \d+ mm/)
    const kapali = kutula(k, { ...KUTU_AYAR, acik: false }); expect(kapali.kapak).not.toContain('# e'); expect(kapali.yuk).toBeGreaterThan(r.yuk + 5)
  }, 120000)
})
