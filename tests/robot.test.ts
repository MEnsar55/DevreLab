import { beforeAll, describe, expect, it } from 'vitest'
import { kodlar, kur, sim } from './util'
import { parseCircuit, parseCustoms, parseDoc, writeDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { erc } from '../src/core/erc'
import { World } from '../src/core/sim/world'
import { runSenaryo } from '../src/core/senaryo'
beforeAll(kur)
const E = (s: string) => { const c = parseCircuit(s); expect(c.diags).toEqual([]); autoLayout(c); return erc(c, buildNets(c), new Map()).map(d => d.kod) }
const calis = (w: World, ms = 200) => { w.run(ms * 1000); return w }
describe('ihtiyaç listesi 1. aşama', () => {
  it('tanınmayan blok aynen saklanır', () => {
    const b = '```yenilik surum=9 x\n  a > b\n\n\tsekmeli  \n\n```\n', md = '# P\n\n```devre\nl = led\n```\n\n' + b + '\n```cpp\nvoid setup(){}\n```\n\n```cpp\nint iki;\n```\n', d = parseDoc(md).doc, y = writeDoc(d)
    expect(y).toContain(b); expect(y).toContain('int iki;'); expect(parseDoc(y).doc).toEqual(d); expect(writeDoc(parseDoc(y).doc)).toBe(y)
  })
  it('sistem ve malzeme blokları kendi yerinde tutulur', () => { const d = parseDoc('# P\n\n```devre\nl = led\n```\n\n```sistem\npcb @ kol 1,2,3\n```\n\n```malzeme\nl = elimde\n```\n').doc; expect([d.sistem, d.malzeme, d.diger.length]).toEqual(['pcb @ kol 1,2,3', 'l = elimde', 0]); expect(parseDoc(writeDoc(d)).doc).toEqual(d) })
  const M = (yuk: string, dio: string) => `u = uno\ng = guc-kaynagi 24V 2A\nq = nmos\nm = ${yuk}\n${dio ? `d = ${dio}\nd.A > q.D\nd.K > g.+\n` : ''}u.9 > q.G\nq.S > [g.-, u.GND]\nq.D > m.2\nm.1 > g.+`
  it('Schottky koruma diyodu sayılır; diyotsuz bobin uyarılır', () => { expect(E(M('motor 24V', 'schottky'))).not.toContain('MOTOR_DIYOT'); expect(E(M('motor 24V', 'diyot'))).not.toContain('MOTOR_DIYOT'); for (const y of ['motor', 'vana', 'pompa', 'yuk 24V bobin=evet']) expect(E(M(y, '')), y).toContain('MOTOR_DIYOT'); expect(E(M('yuk 24V', ''))).not.toContain('MOTOR_DIYOT') })
  it('özel parçanın yükü anma gerilimine göre', () => { const p = parseCustoms({ kartlar: ['parca\nid: kutu\nust: VIN GND\ngerilim: 24\nyuk: VIN 270mA\nolcu: 43x21x14\nagirlik: 12\nbaglanti: kablolu\ndelikler: 2,2,3.2'] } as any); expect(p[0]).toMatchObject({ gerilim: 24, kablolu: true, fizik: { en: 43, boy: 21, yukseklik: 14, agirlik: 12, kaynak: 'olcum' } }); const c = parseCircuit('g = guc-kaynagi 24V 2A\na = ampermetre\nk = kutu\ng.+ > a > k.VIN\nk.GND > g.-', registry, p); expect(c.diags).toEqual([]); const w = calis(new World(c, {})); expect(w.views.get('a').i).toBeCloseTo(0.27, 2); expect(kodlar(w)).toEqual([]) })
  it('24 V motorda yanlış alarm yok, 12 V motor 24 V alırsa uyarı var', () => { const s = (m: string) => kodlar(calis(sim(`g = guc-kaynagi 24V 3A\nm = motor ${m} direnc=20\ng.+ > m.1\nm.2 > g.-`))); expect(s('gerilim=24 rpm=3000')).toEqual([]); expect(s('gerilim=12')).toContain('MOTOR_GERILIM'); expect(s('')).toContain('MOTOR_GERILIM') })
  it('birimli değer doğru ayara gider', () => { const c = parseCircuit('a = elektrolitik 470uF 25V\nb = yuk 24V 0.3A\nc = ds3225\nd = servo\ne = motor 24V'); expect(c.diags).toEqual([]); expect(c.comps.map(x => [x.props.deger, x.props.gerilim, x.props.akim, x.props.model])).toEqual([[470e-6, 25, undefined, undefined], [undefined, 24, 0.3, undefined], [undefined, undefined, undefined, 'DS3225'], [undefined, undefined, undefined, 'SG90'], [undefined, 24, undefined, undefined]]) })
})
describe('robot parçaları', () => {
  it('vana, pompa ve adaptör sınırı', () => {
    const s = 'a = adaptor-24v akim=2\nsw = anahtar\nv = vana\np = pompa\na.+ > sw.COM\nsw.3 > v.1\nv.2 > a.-\na.+ > p.1\np.2 > a.-'
    const r = runSenaryo(parseCircuit(s), {}, 'bekle 50ms\nkontrol v kapalı\nkontrol p dönüyor\nkontrol p akım ~ 450mA\nayarla sw.konum 1\nayarla p.basinc 100\nbekle 50ms\nkontrol v açık\nkontrol v akım ~ 270mA\nkontrol p akım ~ 1A\nkontrol hata yok'); expect(r.diags).toEqual([]); expect(r.adimlar.filter(a => a.ok === false)).toEqual([]); expect(r.simDiags.map(d => d.kod)).toEqual([])
    expect(kodlar(calis(sim('a = adaptor-24v akim=1\ny = yuk 24V 3A\na.+ > y.1\ny.2 > a.-')))).toContain('KAYNAK_SINIR'); expect(kodlar(calis(sim('a = adaptor-24v\nr = direnc 0.1 guc=5\na.+ > r > a.-')))).toContain('KISA_DEVRE')
  })
  it('basınç sensörü ve AS5600 kütüphanesi', () => {
    const w = sim('e = esp32\nb = basinc-sensoru\nr1 = direnc 10k\nr2 = direnc 15k\nm = as5600\ne.VIN > b.VCC\ne.GND > [b.GND, m.GND, r2.2]\nb.OUT > r1 > r2.1\nr1.2 > e.34\ne.3V3 > m.VCC\ne.21 > m.SDA\ne.22 > m.SCL', '#include <Wire.h>\n#include <AS5600.h>\nAS5600 s;\nvoid setup(){Serial.begin(115200);Wire.begin();Serial.println(s.begin()?"var":"yok");Serial.println(s.detectMagnet());}\nvoid loop(){Serial.println(s.readAngle()*AS5600_RAW_TO_DEGREES,1);Serial.println(analogReadMilliVolts(34));delay(100);}', { m: { aci: 90 }, b: { basinc: 50 } })
    calis(w, 400); const o = [...w.serial.values()].join(''); expect(o).toMatch(/^var\r?\n1\r?\n90\.0/); const mv = +o.split('\n')[3]; expect(Math.abs(mv - 1500)).toBeLessThan(80)
  })
  it('CAN motoru konuma gider ve yanıt verir', () => {
    const w = sim('e = esp32\nt = can-alici\nm = can-motor\ng = adaptor-24v\nr = direnc 120\ne.3V3 > t.VCC\ne.GND > [t.GND, g.-, m.GND]\ne.5 > t.CTX\ne.4 > t.CRX\nt.CANH > m.CANH\nt.CANL > m.CANL\nr.1 > t.CANH\nr.2 > t.CANL\ng.+ > m.V+', '#include <CAN.h>\nvoid setup(){Serial.begin(115200);CAN.setPins(4,5);CAN.begin(1000E3);long a=9000;CAN.beginPacket(0x141);CAN.write(0xA4);CAN.write(0);CAN.write(0xE8);CAN.write(0x03);for(int i=0;i<4;i++)CAN.write((a>>(8*i))&0xFF);Serial.println(CAN.endPacket());}\nvoid loop(){int n=CAN.parsePacket();if(n){Serial.print("id ");Serial.print(CAN.packetId(),HEX);Serial.print(" ");Serial.println(CAN.read(),HEX);}delay(5);}')
    calis(w, 1500); const o = [...w.serial.values()].join(''); expect(o).toMatch(/^1\r?\nid 241 A4/); expect(w.views.get('m').ang).toBeCloseTo(90, 0); expect(kodlar(w)).toEqual([])
  })
})
it('iki kaynağın artısı doğrudan birleşince uyarır', () => { expect(E('a = pil-9v\nb = pil-9v\nl = yuk 9V\na.+ > [b.+, l.1]\na.- > [b.-, l.2]')).toContain('PARALEL_KAYNAK') })
