import { beforeAll, describe, expect, it } from 'vitest'
import { bulaniklik, dinlen, dondur, ekranHizi, type Don } from '../src/ui/donus'
import { komutlar, satirSonu } from '../src/core/telefonKomut'
import { kodlar, kur, sim } from './util'
beforeAll(kur)
const KARE = 1 / 60
describe('ekrandaki dönüş', () => {
  it('hız sıkıştırılır: yavaşta aynı, hızlıda sürekli artar', () => { expect(ekranHizi(5)).toBe(5); let o = 0; for (let w = 1; w < 2000; w *= 1.3) { const e = ekranHizi(w); expect(e).toBeGreaterThan(o); expect(e * KARE).toBeLessThan(0.53); o = e } expect(ekranHizi(-300)).toBeCloseTo(-ekranHizi(300)); expect(bulaniklik(5)).toBe(0); expect(bulaniklik(600)).toBe(1) })
  it('güç kesilince birkaç saniyede yavaşlayarak durur', () => { const d: Don = { a: 0, w: 0 }, v: any = { rpm: 6000 }; for (let i = 0; i < 60; i++) dondur(d, v, 'dc-motor', KARE); expect(d.w).toBeGreaterThan(600); let t = 0, son = d.w; while (dinlen(d, v, 'dc-motor', KARE) && t < 10) { expect(d.w).toBeLessThanOrEqual(son); son = d.w; t += KARE } expect(t).toBeGreaterThan(1.5); expect(t).toBeLessThan(5); expect(v.bul).toBe(0) })
  it('ters yöne geçerken sıfırdan geçer', () => { const d: Don = { a: 0, w: 0 }, v: any = { rpm: 3000 }; for (let i = 0; i < 60; i++) dondur(d, v, 'dc-motor', KARE); v.rpm = -3000; let s = false; for (let i = 0; i < 200; i++) { dondur(d, v, 'dc-motor', KARE); if (Math.abs(d.w) < 40) s = true } expect(s).toBe(true); expect(d.w).toBeCloseTo(-Math.PI * 100, 0) })
  it('adım motoru yavaşken gerçek açıyı gösterir', () => { const d: Don = { a: 0, w: 0 }, v: any = { ang: 0 }; for (let i = 0; i < 100; i++) { v.ang += 0.05; dondur(d, v, 'step-motor', KARE) } expect(v.don).toBeCloseTo(5, 5) })
})
describe('fan', () => {
  const D = 'u = uno\na = adaptor-12v\nf = fan\na.+ > f.+\na.- > [f.-, u.GND]\nu.9 > f.PWM\nf.TACH > u.2', K = (y: number) => `volatile int n=0;void s(){n++;}\nvoid setup(){Serial.begin(9600);pinMode(2,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(2),s,FALLING);pinMode(9,OUTPUT);analogWrite(9,${y});delay(5000);n=0;delay(1000);Serial.print(n*30);}\nvoid loop(){}`
  it('PWM ile hız, TACH ile devir', () => { for (const [y, h] of [[255, 2500], [128, 1255]]) { const w = sim(D, K(y)); w.run(6.2e6); expect(Math.abs(w.views.get('f').rpm - h)).toBeLessThan(h * 0.05); expect(Math.abs(+w.serial.get('u')! - h)).toBeLessThan(h * 0.06) } })
  it('ters bağlanınca uyarır, düşük gerilimde dönmez', () => { const t = sim('a = adaptor-12v\nf = fan\na.- > f.+\na.+ > f.-'); t.run(1e6); expect(kodlar(t)).toContain('BESLEME_TERS'); expect(t.views.get('f').rpm).toBe(0); const d = sim('a = guc-kaynagi 4\nf = fan\na.+ > f.+\na.- > f.-'); d.run(1e6); expect(d.views.get('f').rpm).toBe(0) })
})
it('telefon düğmeleri koddan çıkar', () => {
  expect(komutlar('if (k == "KAPAT") a(); else if (s.startsWith("HIZ")) b(); // == "YORUM"\n if (x.indexOf("RING") >= 0) c(); if (c == \'1\') d(); switch (c) { case \'F\': break; case \'\\n\': break; } if (strcmp(b, "dur") == 0) e(); if (r == "OK") f();')).toEqual(['KAPAT', 'HIZ', '1', 'F', 'dur'])
  expect(komutlar("if s == 'ac' or b'kapat' in veri:\n    pass  # == 'yok'")).toEqual(['ac', 'kapat'])
  expect(satirSonu('s = bt.readString();')).toBe(false); expect(satirSonu("s = bt.readStringUntil('\\n');")).toBe(true); expect(satirSonu('char c = bt.read();')).toBe(true)
})
