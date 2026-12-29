/** Breadboard görünümü: her devre asıl bağlantı listesiyle birebir aynı kurulmalı. ADET ve BAS ile genişletilir. */
import { appendFileSync, readdirSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { registry } from '../src/core/registry'
import { tahtaKur, tahtaSina } from '../src/core/tahta'
beforeAll(kur)
const yap = (d: string, k: any[] = []) => { const c = parseCircuit(d, registry, k); expect(c.diags.filter(x => x.sev === 'hata')).toEqual([]); autoLayout(c); const nl = buildNets(c), t = performance.now(), T = tahtaKur(c, nl); return { c, nl, T, ms: Math.round(performance.now() - t) } }
describe('örnekler', () => { for (const f of readdirSync('public/ornekler').filter(f => f.endsWith('.md'))) it(f, () => { const { doc } = parseDoc(readFileSync('public/ornekler/' + f, 'utf8')), { T, ms } = yap(doc.devre, parseCustoms(doc)); if (process.env.YAZ) appendFileSync(process.env.YAZ, [f, ms + ' ms', T.tahtalar.length + ' tahta', T.cc.wires.length + ' kablo', 'dışarı: ' + T.disari.join(), T.notlar.join(' | '), process.env.ADIM ? '\n' + T.adimlar.map(a => `  ${a.ad} ${a.renk ?? ''}: ${a.metin} ${a.not ?? ''}`).join('\n') : ''].join(' ') + '\n'); expect(T.hata).toBeUndefined() }) })
// ---- rastgele devreler
const rng = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
function rastgele(i: number): string {
  const r = rng(i + 1), sec = <T,>(a: T[]) => a[Math.floor(r() * a.length)], L: string[] = [], B: string[] = [], kart = sec(['uno', 'arduino-nano', 'esp32-devkit', 'deneyap-kart', 'raspberry-pico', 'esp8266-nodemcu', 'stm32-bluepill', 'raspberry-pi-4', 'arduino-mega', 'deneyap-mini', 'esp32-s3-devkit'])
  const d = registry.get(kart)!, io = d.pins.filter(p => p.t === 'io' && p.gpio !== undefined).map(p => p.n).sort(() => r() - 0.5), V = d.pins.some(p => p.n === '5V') ? '5V' : d.pins.some(p => p.n === '3V3') ? '3V3' : d.pins.find(p => p.t === 'pwr')!.n; L.push('k = ' + kart); const io1 = () => 'k.' + io.pop()
  for (let n = 1 + Math.floor(r() * 14), j = 0; j < n && io.length > 9; j++) { const a = 'p' + j; switch (Math.floor(r() * 16)) {
    case 0: case 1: L.push(`${a}r = direnc 220`, `${a} = led mavi`); B.push(`${io1()} > ${a}r > ${a} > k.GND`); break
    case 2: L.push(`${a} = buton`); B.push(`${io1()} > ${a}.1`, `${a}.2 > k.GND`); break
    case 3: L.push(`${a} = potansiyometre`); B.push(`${a}.1 > k.GND`, `${a}.3 > k.${V}`, `${a}.OUT > ${io1()}`); break
    case 4: L.push(`${a} = hc-sr04`); B.push(`${a}.VCC > k.${V}`, `${a}.GND > k.GND`, `${a}.TRIG > ${io1()}`, `${a}.ECHO > ${io1()}`); break
    case 5: L.push(`${a} = servo`); B.push(`${a}.VCC > k.${V}`, `${a}.GND > k.GND`, `${a}.SIG > ${io1()}`); break
    case 6: L.push(`${a} = 74hc595`); B.push(`${a}.VCC > k.${V}`, `${a}.MR > k.${V}`, `${a}.GND > k.GND`, `${a}.OE > k.GND`, `${a}.DS > ${io1()}`, `${a}.SHCP > ${io1()}`, `${a}.STCP > ${io1()}`); for (let q = 0; q < 4; q++) { L.push(`${a}r${q} = direnc 330`, `${a}l${q} = led`); B.push(`${a}.Q${'ABCD'[q]} > ${a}r${q} > ${a}l${q} > k.GND`) } break
    case 7: L.push(`${a} = npn`, `${a}r = direnc 1k`, `${a}m = dc-motor`, `${a}d = diyot`); B.push(`${io1()} > ${a}r > ${a}.B`, `${a}.E > k.GND`, `${a}.C > ${a}m.2`, `${a}m.1 > k.${V}`, `${a}d.A > ${a}.C`, `${a}d.K > k.${V}`); break
    case 8: L.push(`${a} = oled`); B.push(`${a}.VCC > k.${V}`, `${a}.GND > k.GND`, `${a}.SDA > ${io1()}`, `${a}.SCL > ${io1()}`); break
    case 9: L.push(`${a} = dht11`, `${a}r = direnc 10k`); B.push(`${a}.VCC > k.${V}`, `${a}.GND > k.GND`, `${a}.DATA > ${io1()}`, `${a}r.1 > k.${V}`, `${a}r.2 > ${a}.DATA`); break
    case 10: L.push(`${a} = buzzer`); B.push(`${io1()} > ${a}.+`, `${a}.- > k.GND`); break
    case 11: L.push(`${a} = elektrolitik 100uF`, `${a}c = kondansator 100nF`); B.push(`${a}.+ > k.${V}`, `${a}.- > k.GND`, `${a}c.1 > k.${V}`, `${a}c.2 > k.GND`); break
    case 12: L.push(`${a} = ldr`, `${a}r = direnc 10k`); B.push(`k.${V} > ${a} > ${a}r > k.GND`, `${a}.2 > ${io1()}`); break
    case 13: L.push(`${a} = yedi-segment`); for (const s of 'ABCDEFG') { L.push(`${a}${s} = direnc 330`); B.push(`${io1()} > ${a}${s} > ${a}.${s}`) } B.push(`${a}.COM > k.GND`); break
    case 14: L.push(`${a} = rgb-led`); for (const s of 'RGB') { L.push(`${a}${s} = direnc 220`); B.push(`${io1()} > ${a}${s} > ${a}.${s}`) } B.push(`${a}.COM > k.GND`); break
    case 15: L.push(`${a} = l293d`, `${a}m = dc-motor`); B.push(`${a}.VCC > k.${V}`, `${a}.EN1 > k.${V}`, `${a}.VS > k.${V}`, `${a}.GND > k.GND`, `${a}.IN1 > ${io1()}`, `${a}.IN2 > ${io1()}`, `${a}.OUT1 > ${a}m.1`, `${a}.OUT2 > ${a}m.2`); break
  } }
  return [...L, ...B].join('\n')
}
const N = Number(process.env.ADET ?? 25), S = Number(process.env.BAS ?? 0)
for (let i = S; i < S + N; i++) it('rastgele ' + i, () => { const d = rastgele(i), { c, T, ms } = yap(d); if (process.env.YAZ) appendFileSync(process.env.YAZ, [i, d.split('\n')[0], c.comps.length + ' parça', ms + ' ms', T.tahtalar.length + ' tahta', T.cc.wires.length + ' kablo (asıl ' + c.wires.length + ')', T.hata ?? ''].join(' ') + '\n'); expect(T.hata, d).toBeUndefined() }, 60000)
it('sınama, bozulan kurulumu yakalar', () => { const { c, nl, T } = yap('u = uno\nr = direnc 220\nl = led\nu.13 > r > l > u.GND'); expect(tahtaSina(c, nl, T)).toBeNull(); const w = T.cc.wires; T.nl = buildNets({ ...T.cc, wires: w.slice(1) }); expect(tahtaSina(c, nl, T)).toMatch(/kopuk/); T.nl = buildNets({ ...T.cc, wires: [...w, { a: { c: 'u', p: 'D13' }, b: { c: 'u', p: 'GND' }, line: 0 }] }); expect(tahtaSina(c, nl, T)).toMatch(/kısa devre/) })
it('breadboard\'a takılabilen modüller takılır, takılamayanlar kabloyla bağlanır', () => {
  const dene = (t: string) => { const d = registry.get(t)!, P = d.pins.filter(p => p.t !== 'nc').slice(0, 2), { T } = yap(`u = uno\nx = ${t}\nu.7 > x.${P[0].n}\nu.8 > x.${P[1].n}`); expect(T.hata, t).toBeUndefined(); return !T.disari.includes('x') }
  expect(['a4988', 'tb6612', 'drv8833', 'seviye-cevirici', 'arduino-nano', 'raspberry-pico', 'esp8266-nodemcu', 'deneyap-kart', 'stm32-bluepill', 'l293d', '74hc595', 'pc817', 'lcd1602', 'oled', 'mpu6050', 'hc-sr04', 'dht11', 'potansiyometre', 'yedi-segment', 'buton', 'npn', 'nmos', 'buzzer', 'kristal', 'sigorta', 'konnektor-4'].filter(t => !dene(t))).toEqual([])
  expect(['servo', 'dc-motor', 'pil-9v', 'l298n', 'raspberry-pi-4', 'arduino-mega', 'role', 'lcd1602-i2c', 'neopixel', 'keypad'].filter(dene)).toEqual([])
})
it('bütün parçalar kurulabilir', () => { const K: string[] = []; for (const d of registry.all()) { if (d.id === 'breadboard') continue; const P = d.pins.slice(0, 2), { T } = yap(`u = uno\nx = ${d.id}\nu.7 > x.${P[0].n}\nu.8 > x.${P[1].n}`); if (T.hata) K.push(d.id + ' ' + T.hata) } expect(K).toEqual([]) }, 60000)
it('besleme, dışarıdaki bir modülün içinden geçirilmez', () => { const { T } = yap('u = uno\nm = max7219-matris\ns = a4988\ne = mpu6050\nu.5V > [m.VCC, s.VDD, e.VCC]\nu.GND > [m.GND, s.GND, e.GND]\nu.12 > m.DIN'); expect(T.hata).toBeUndefined(); expect(T.disari).toContain('m'); for (const k of ['VCC', 'GND']) expect(T.cc.wires.flatMap(w => [w.a, w.b]).filter(e => e.c === 'm' && e.p.startsWith(k)).length, k).toBe(1) })
it('gövdeler gerçek ölçüsündedir: büyük parçalar üst üste gelmez', () => {
  const { c, T } = yap('u = uno\nc1 = elektrolitik 1000uF 25V\nc2 = elektrolitik 1000uF 25V\nl1 = led\nl2 = led\nm = mq135\nd = dht22\nr1 = direnc 220\nr2 = direnc 220\nu.5V > [c1.+, c2.+, m.VCC, d.VCC]\nu.GND > [c1.-, c2.-, m.GND, d.GND, l1.K, l2.K]\nu.5 > r1 > l1.A\nu.6 > r2 > l2.A\nu.A0 > m.AO\nu.7 > d.DATA'); expect(T.hata).toBeUndefined()
  const g = (k: string) => { const q = T.govde.get(k)!; return [(q[2] - q[0]) * 0.254, (q[3] - q[1]) * 0.254].sort((a, b) => a - b) }; expect(g('c1')[0]).toBeCloseTo(13, 1); expect(g('m')[0]).toBeGreaterThan(19.5); expect(g('m')[1]).toBeGreaterThan(31.5); expect(g('d')[1]).toBeGreaterThan(24.5)
  const L = c.comps.map(q => q.id).filter(k => T.govde.has(k)); for (const a of L) for (const b of L) if (a < b) { const p = T.govde.get(a)!, q = T.govde.get(b)!; expect(p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1], a + ' ' + b).toBe(false) }
  const b = yap('u = uno\nk = stm32-bluepill\nl = led\nk.PA0 > l.A\nk.GND > l.K').T.govde.get('k')!; expect(Math.min(b[2] - b[0], b[3] - b[1]) * 0.254).toBeGreaterThan(22.5)
})
it('kullanıcının breadboard dizilimi korunur; sığmayan dizilim söylenir', () => {
  const { T } = yap('u = uno\nbb = breadboard\nr = direnc 220\nl = led\nb = buton\nr @ bb.c5\nl @ bb.b9\nu.13 > bb.a5\nbb.a10 > bb.alt-3\nbb.alt- > u.GND\nu.7 > b.1\nb.2 > bb.alt-'); expect(T.hata).toBeUndefined(); expect(T.notlar).toEqual([])
  const m = Object.fromEntries(T.adimlar.filter(a => a.tur === 'parca').map(a => [a.ad, a.metin])); expect(m.r).toContain('c5 ile c9'); expect(m.l).toContain('b9'); expect(m.l).toContain('b10'); const k = T.adimlar.filter(a => a.tur === 'kablo').map(a => a.metin); expect(k).toContain('u.D13 → a5'); expect(k.some(x => /a10 → alt − rayı/.test(x))).toBe(true); expect(k.some(x => /u\.GND.*alt − rayı/.test(x))).toBe(true)
  const y = yap('u = uno\nbb = breadboard\nc = elektrolitik 1000uF 25V\nl = led\nl2 = led yesil\nl @ bb.e5\nl2 @ bb.d5\nu.13 > bb.a5\nbb.a6 > u.GND\nu.GND > c.-\nu.5V > c.+').T; expect(y.hata).toBeUndefined(); expect(y.notlar.join()).toContain('yeniden dizildi')
})
/** Farklı iki kablonun üst üste gittiği boy (px) */
const binen = (T: { routes: { pts: [number, number][] }[] }) => { const S = T.routes.flatMap((r, i) => r.pts.slice(1).map((b, j) => { const a = r.pts[j], d = a[0] === b[0] ? 1 : 0; return { i, d, c: a[1 - d], lo: Math.min(a[d], b[d]), hi: Math.max(a[d], b[d]) } })); let n = 0; for (const a of S) for (const b of S) if (a.i < b.i && a.d === b.d && Math.abs(a.c - b.c) < 1.2) n += Math.max(0, Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) - 6); return n }
it('kablolar üst üste binmez, uçları deliğinde kalır', () => {
  for (const f of readdirSync('public/ornekler').filter(f => f.endsWith('.md'))) { const { doc } = parseDoc(readFileSync('public/ornekler/' + f, 'utf8')), c = parseCircuit(doc.devre, registry, parseCustoms(doc)); autoLayout(c); const T = tahtaKur(c, buildNets(c)); expect(binen(T as any), f).toBe(0)
    for (const r of T.routes) { for (let i = 1; i < r.pts.length; i++) expect(r.pts[i][0] === r.pts[i - 1][0] || r.pts[i][1] === r.pts[i - 1][1], f + ' ' + r.wire.a.c + '.' + r.a + ' ' + r.wire.b.c + '.' + r.b + ' ' + JSON.stringify(r.pts)).toBe(true); for (const [e, p] of [[r.wire.a, r.pts[0]], [r.wire.b, r.pts.at(-1)!]] as const) if (T.tahtalar.includes(e.c)) { const b = T.cc.comps.find(q => q.id === e.c)!, q = T.cc.defs.get(e.c)!.pins.find(q => q.n === e.p)!; expect([b.x + q.x, b.y + q.y], f).toEqual([...p]) } } }
}, 120000)
