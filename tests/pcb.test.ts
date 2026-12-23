import { beforeAll, describe, expect, it } from 'vitest'
import { kur, sim } from './util'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { drc, footprints, kartKur, parsePcb, writePcb } from '../src/core/pcb/pcb'
import { gerbers } from '../src/core/pcb/gerber'
import { erc } from '../src/core/erc'
import { runSenaryo } from '../src/core/senaryo'
import { compileSketch } from '../src/core/mcu/codegen'
beforeAll(kur)
const D: Record<string, string> = {
  basit: 'u = uno\nr = direnc 220\nl = led\nu.13 -> r -> l -> u.GND',
  lcd: 'uno = arduino-uno\nlcd = lcd1602\np = pot\nr1 = direnc 220\nled1 = led\nb = buton\nuno.{12,11,5,4,3,2} -> lcd.{RS,E,D4,D5,D6,D7}\nuno.5V -> [lcd.VDD, lcd.LED+, p.1]\nuno.GND -> [lcd.VSS, lcd.RW, lcd.LED-, p.3]\np.OUT -> lcd.VO\nuno.9 -> r1 -> led1 -> uno.GND\nuno.7 -> b -> uno.GND',
  yogun: 'n = nano\nh = 74hc595\nn.5V -> [h.VCC, h.MR]\nn.GND -> [h.GND, h.OE]\nn.{11,12,8} -> h.{DS,SHCP,STCP}\n' + [...'ABCDEFGH'].map((q, i) => `r${i} = direnc 330\nl${i} = led\nh.Q${q} -> r${i} -> l${i} -> n.GND`).join('\n'),
}
const kart = (s: string, pcb = '') => { const c = parseCircuit(s); expect(c.diags).toEqual([]); autoLayout(c); const nl = buildNets(c); return { b: kartKur(footprints(c, nl), nl, parsePcb(pcb), c), c, nl } }
const D2: Record<string, [string, string]> = {
  smd: [D.yogun.replace(/direnc 330/g, 'direnc 330 kilif=0805').replace(/= led/g, '= led kilif=0805').replace('74hc595', '74hc595 kilif=soic'), 'kural dolgu=iki'],
  smdSik: ['n = nano\nq = npn kilif=sot23\nr = direnc 1k 0603\nd = diyot sod123\nm = motor klemens\nn.9 > r > q.B\nq.E > n.GND\nq.C > m.2\nm.1 > n.5V\nd.A > q.C\nd.K > n.5V', 'kural iz=0.25 guc=0.5 aralik=0.16 via=0.6/0.3'],
  ev: [D.basit, 'kural iz=0.8 guc=1.2 aralik=0.4 via=1.6/0.8 kenar=1 katman=1 dolgu=yok'],
  dolgusuz: [D.lcd, 'kural dolgu=yok'],
}
describe('PCB', () => {
  for (const [k, s, p] of [...Object.entries(D).map(([k, s]) => [k, s, '']), ...Object.entries(D2).map(([k, v]) => [k, ...v])]) it(k + ': hepsi çizilir, DRC temiz', () => { const t = performance.now(), { b } = kart(s, p); console.log(k, `${b.w}x${b.h} mm, ${Math.round(performance.now() - t)} ms, yol ${b.tracks.length}, via ${b.vias.length}`); expect(b.diags.filter(d => d.sev === 'hata').map(d => d.msg)).toEqual([]); const g = gerbers(b); for (const x of Object.values(g)) expect(x).toMatch(/M(02\*|30)\n$/) })
  it('DRC bozuk kartı yakalar', () => { const { b } = kart(D.basit); const t = b.tracks[0], o = b.pads.find(p => p.net !== t.net)!; b.tracks.push({ ...t, x2: o.x, y2: o.y }); expect(drc(b).some(d => d.kod === 'DRC_PED')).toBe(true); b.tracks = []; b.vias = []; b.dolgu = []; expect(drc(b).some(d => d.kod === 'DRC_EKSIK')).toBe(true) })
  it('elle düzenlenen kart metne yazılıp aynen geri gelir', () => { const { b, c, nl } = kart(D.lcd); b.elle = true; b.delikler = [{ x: 3, y: 3, d: 3.2 }]; b.yazilar = [{ x: 5, y: 5, h: 1.5, s: 'DENEME 1', kat: 1, rot: 90 }]; const m = writePcb(b), q = kartKur(footprints(c, nl), nl, parsePcb(m), c); expect(q.tracks.length).toBe(b.tracks.length); expect(q.vias.length).toBe(b.vias.length); expect(q.delikler).toEqual(b.delikler); expect(q.yazilar).toEqual(b.yazilar); expect(writePcb(q)).toBe(m); expect(q.diags.filter(d => d.kod === 'DRC_EKSIK')).toEqual([]) })
})
const E = (s: string, k = '') => { const c = parseCircuit(s); autoLayout(c); const bd = c.comps.find(x => c.defs.get(x.id)!.board); return { c, d: erc(c, buildNets(c), new Map(bd && k ? [[bd.id, compileSketch(k, c.defs.get(bd.id)!.board!)]] : [])) } }
describe('devre denetimi', () => {
  it('temiz devrede bulgu yok', () => { expect(E(D.basit).d).toEqual([]); expect(E(D.lcd).d).toEqual([]) })
  it('dirençsiz LED + tek tık düzeltme', () => { const s = 'u = uno\nl = led\nu.13 -> l -> u.GND', { d } = E(s); expect(d[0].kod).toBe('LED_DIRENC'); const n = d[0].fix!.run(s), q = E(n); expect(q.c.diags).toEqual([]); expect(q.d).toEqual([]) })
  it('kısa devre, motor, 5V seviye, ortak GND', () => { expect(E('u = uno\nu.5V -> u.GND').d[0].kod).toBe('KISA_DEVRE'); expect(E('u = uno\nm = motor\nu.9 -> m -> u.GND').d.map(x => x.kod)).toContain('MOTOR_PIN'); expect(E('u = esp32\ng = guc-kaynagi 5\nh = hc-sr04\ng.+ -> h.VCC\ng.- -> [h.GND, u.GND]\nu.5 -> h.TRIG\nu.18 -> h.ECHO').d.map(x => x.kod)).toContain('SEVIYE_5V'); const s = 'u = uno\ng = pil-aa4\nm = servo\ng.+ -> m.VCC\ng.- -> m.GND\nu.9 -> m.SIG', r = E(s); expect(r.d.map(x => x.kod)).toContain('ORTAK_GND'); expect(E(r.d.find(x => x.kod === 'ORTAK_GND')!.fix!.run(s)).d).toEqual([]) })
  it('kodda kullanılan ama bağlı olmayan pin', () => { const r = E(D.basit, 'void setup(){pinMode(13,OUTPUT);\npinMode(7,OUTPUT);}\nvoid loop(){}'); expect(r.d.map(x => [x.kod, x.line])).toEqual([['KOD_DEVRE', 2]]) })
})
it('senaryo', () => { const c = parseCircuit('uno = arduino-uno\nb = buton\nr = direnc 220\nled1 = led\nuno.2 -> b -> uno.GND\nuno.8 -> r -> led1 -> uno.GND'); const r = runSenaryo(c, { '': 'void setup(){Serial.begin(9600);pinMode(2,INPUT_PULLUP);pinMode(8,OUTPUT);Serial.println("Hazır");} void loop(){digitalWrite(8,!digitalRead(2));}' }, 'bekle 100ms\nkontrol led1 sönük\nkontrol seri "Hazır"\nbas b\nbekle 50ms\nkontrol led1 yanıyor\nkontrol led1 akım < 20mA\nkontrol uno.8 > 4V\nbırak b\nbekle 50ms\nkontrol led1 sönük\nkontrol hata yok'); expect(r.diags).toEqual([]); expect(r.adimlar.filter(a => a.ok === false)).toEqual([]); expect(r.ok).toBe(true) }); void sim
