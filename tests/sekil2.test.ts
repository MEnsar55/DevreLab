/** Yeni şekil türleri: yol, geçiş, vida dişi, tırnak, dip yuvarlama, köşe yarıçapı */
import { describe, expect, it } from 'vitest'
import { katiYap } from '../src/core/sistem/kati'
import { satirKur, satirOku, sekilCoz } from '../src/core/sistem/sekil'
import { Agac } from '../src/core/sistem/carpisma'
import { dil } from '../src/core/ceviri'
const kat = (s: string, metin: Record<string, string> = {}) => katiYap('a', { metin: { ...metin, a: s } })
const temiz = async (s: string, metin: Record<string, string> = {}) => { const k = await kat(s, metin); expect(k.diags.map(d => d.msg), s).toEqual([]); return k }
describe('yol', () => {
  it('düz boru ve köşeli kesit: hacim ve ölçü doğru', async () => {
    const b = await temiz('yol 0,0,0;0,0,40 cap=10 ic=6'); expect(b.hacim / (Math.PI * (25 - 9) * 40)).toBeCloseTo(1, 1); expect(b.s.b[2]).toBeCloseTo(40, 3); expect(b.parca).toBe(1)
    const k = await temiz('yol 0,0,10;50,0,10 kesit=8,4'); expect(k.hacim).toBeCloseTo(50 * 8 * 4, 0); expect(k.s.b[1] - k.s.a[1]).toBeCloseTo(8, 3); expect(k.s.b[2] - k.s.a[2]).toBeCloseTo(4, 3)
  })
  it('dönüşlü yol tek parça; boyu yayla kısalır; üç eksende döner', async () => {
    const r = 10, k = await temiz(`yol 0,0,0;40,0,0;40,40,0;40,40,30 cap=6 yuvarla=${r}`), L = 40 + 40 + 30 - 2 * (2 * r - Math.PI * r / 2); expect(k.parca).toBe(1); expect(k.hacim / (Math.PI * 9 * L)).toBeGreaterThan(0.98); expect(k.hacim / (Math.PI * 9 * L)).toBeLessThan(1.01); expect(k.s.b[2]).toBeCloseTo(30, 2)
    for (const s of ['yol 0,0,0;20,0,0;20,0,20 cap=5 yuvarla=0', 'yol 0,0,0;10,0,5;20,8,5;30,8,0;40,0,0 cap=4 ic=2', 'yol 0,0,0;30,0,0;30,20,0;0,20,0 kesit=5,3 yuvarla=4']) expect((await temiz(s)).parca, s).toBe(1)
  })
  it('gövdeye kanal oyar; geri dönen yol söylenir', async () => { const k = await temiz('kutu 40,20,10\n- yol -25,0,10;25,0,10 cap=6'); expect(8000 - k.hacim).toBeCloseTo(Math.PI * 9 / 2 * 40, -1); expect((await kat('yol 0,0,0;20,0,0;1,0,0 cap=3')).diags.map(d => d.msg).join()).toContain('geri dönüyor') })
})
describe('geçiş ve köşe yarıçapı', () => {
  it('kareden daireye geçer, içi boşalır, üstü kayar', async () => {
    const k = await temiz('gecis 40,40,20,20,30 yuvarla=0,10'); expect(k.s.b[0]).toBeCloseTo(20, 2); const n = (await temiz('gecis 40,40,40,40,30')).hacim; expect(n).toBeCloseTo(48000, 0); expect(k.hacim).toBeLessThan(n * 0.7)
    const i = await temiz('gecis 40,40,20,20,30 yuvarla=0,10 kalinlik=2 acik=iki'); expect(i.hacim).toBeLessThan(k.hacim * 0.35); expect((await temiz('gecis 20,20,10,10,30 kay=15,0')).s.b[0]).toBeCloseTo(20, 2)
  })
  it('köşe başına yarıçap: yalnız o köşe yuvarlanır', async () => { const k = await temiz('cokgen 0,0;40,0,8;40,30;0,30 h=5'); expect(k.hacim).toBeCloseTo((1200 - (64 - Math.PI * 16)) * 5, -1); const c = await temiz('cevir 0,0;15,0,3;15,10,3;0,10'); expect(c.hacim).toBeLessThan(Math.PI * 225 * 10); expect(c.hacim).toBeGreaterThan(Math.PI * 225 * 10 * 0.9) })
})
describe('vida dişi', () => {
  it('ölçüsü ve yönü doğru: sağ diş', async () => {
    const k = await temiz('vida M10,15'); expect(k.s.b[0]).toBeCloseTo(5, 1); expect(k.s.b[2]).toBeCloseTo(15, 3); expect(k.parca).toBe(1)
    // tepe noktası yükseldikçe saat yönünün tersine dönmeli
    const ag = new Agac(k.tri), tepe = (z: number) => { let b = 0, m = 0; for (let a = 0; a < 360; a += 3) { const r = ag.isin([20 * Math.cos(a * Math.PI / 180), 20 * Math.sin(a * Math.PI / 180), z], [-Math.cos(a * Math.PI / 180), -Math.sin(a * Math.PI / 180), 0])[0]; if (20 - r > m + 1e-3) { m = 20 - r; b = a } } return b }, d = ((tepe(7.5 + 0.375) - tepe(7.5)) % 360 + 360) % 360; expect(d).toBeGreaterThan(40) /* tepe düzlüğü 45° geniş */; expect(d).toBeLessThan(140)
  }, 120000)
  it('vida somununa girer: aynı evrede çakışmaz, yarım adım kayınca çakışır', async () => {
    const S = { somun: 'kutu 24,24,12\n- vida M12,14 @ 0,0,-1', vida: 'vida M12,14 @ 0,0,-1' }, kes = async (z: number) => (await kat(`sekil somun\n& sekil vida @ 0,0,${z}`, S)).hacim; expect((await kat(S.somun)).diags).toEqual([]); expect(await kes(0)).toBeLessThan(0.5); expect(await kes(0.875)).toBeGreaterThan(60); expect(await kes(1.75)).toBeLessThan(0.5)
  }, 120000)
  it('üst yüzden açılan dişli delik, büyük kapak dişi; ince diş uyarılır', async () => { const k = await temiz('kutu 30,30,20\n- vida M8,15 yuz=ust'); expect(k.parca).toBe(1); expect(18000 - k.hacim).toBeGreaterThan(Math.PI * 9 * 15); expect((await temiz('vida 60,12 adim=4')).tri.length / 9).toBeLessThan(60000); expect((await kat('vida M3,10')).diags.map(d => d.msg).join()).toContain('çıkmaz') }, 120000)
})
describe('tırnak ve dip yuvarlama', () => {
  it('tırnak ölçüsünde ve tek parça', async () => { const k = await temiz('tirnak 8,12'); expect(k.parca).toBe(1); expect(k.s.b[1] - k.s.a[1]).toBeCloseTo(8, 2); expect(k.s.b[2]).toBeGreaterThan(14); expect((await kat('tirnak 8,4')).diags.map(d => d.msg).join()).toContain('kısa') })
  it('dip yuvarlama hacmi formülle aynı; kenardan taşmaz, boru deliği kapanmaz', async () => {
    const duz = (await temiz('kutu 60,60,5\nsilindir 10,20 @ 0,0,5')).hacim, k = await temiz('kutu 60,60,5\nsilindir 10,20 dip=4 @ 0,0,5'), r = 4, R = 5, V = 2 * Math.PI * (r * r * (1 - Math.PI / 4)) * (R + r * (1 - (1 - 0) + 0.2234)); expect((k.hacim - duz) / V).toBeGreaterThan(0.93); expect((k.hacim - duz) / V).toBeLessThan(1.07)
    const u = await temiz('kutu 20,20,5\nkutu 6,20,15 dip=5 @ 7,0,5'); expect(u.s.b[0]).toBeCloseTo(10, 3); expect(u.s.b[1]).toBeCloseTo(10, 3); const b = await temiz('kutu 40,40,4\nboru 16,10,12 dip=3 @ 0,0,4'); expect(new Agac(b.tri).isin([0, 0, 30], [0, 0, -1])[0]).toBeCloseTo(26, 1)
    const y = await temiz('kutu 40,40,40\nsilindir 10,15 dip=3 yuz=sag'); expect(y.s.b[0]).toBeCloseTo(35, 2); expect(y.parca).toBe(1); expect((await kat('silindir 10,10\nsilindir 5,5 dip=2 @ 30,0,0')).diags.map(d => d.msg).join()).toContain('Yuvarlanacak birleşim yok')
  }, 120000)
  it('girintili çizimin dibi de yuvarlanır', async () => { const k = await temiz('kutu 60,60,3\ncokgen -15,-15;15,-15;15,-5;-5,-5;-5,15;-15,15 h=12 dip=3 @ 0,0,3'); expect(k.parca).toBe(1) })
})
it('yazım: yeni satırlar okunup aynen yazılır, İngilizcesi de aynı gövdeyi verir', async () => {
  for (const s of ['yol 0,0,0;30,0,0;30,0,20 cap=6 ic=4 yuvarla=6', 'gecis 40,30,20,20,25 yuvarla=2,10 kay=5,0 @ 1,2,3', 'vida M8,20 adim=1.5', 'tirnak 8,12 kalin=2 cikinti=1.2 yuz=ust', 'silindir 10,20 dip=3']) { expect(satirKur(satirOku(s)!)).toBe(s); dil.en = true; const e = satirKur(satirOku(s)!); dil.en = false; expect(e).not.toBe(s); expect(satirKur(satirOku(e)!)).toBe(s) }
  expect(sekilCoz('vida M99,5').diags.length).toBe(1); expect(sekilCoz('yol 0,0,0').diags.length).toBe(1)
})
import { HAZIR } from '../src/core/sistem/kutula'
describe('hazır gövdeler', () => {
  for (const h of HAZIR) it(h.ad + (h.kapak ? ': kapağı geçer, çakışmaz' : ''), async () => {
    const metin: Record<string, string> = { [h.kisa]: h.metin }, k = await katiYap(h.kisa, { metin }); expect(k.diags.map(d => d.msg), h.metin).toEqual([]); expect(k.parca).toBe(1); if (!h.kapak) return
    metin.kp = `kullan ${h.kisa}\n\n${h.kapak.metin}`; const p = await katiYap('kp', { metin }); expect(p.diags.map(d => d.msg)).toEqual([]); expect(p.parca).toBe(1); metin.ort = `sekil ${h.kisa}\n& sekil kp @ 0,0,${h.kapak.z}`; expect((await katiYap('ort', { metin })).hacim).toBeLessThan(0.5)
    if (h.kisa === 'tirnakli') { metin.ort = `sekil ${h.kisa}\n& sekil kp @ 0,0,${h.kapak.z + 2}`; expect((await katiYap('ort', { metin })).hacim, 'kapak yukarı çekilince tırnak tutmalı').toBeGreaterThan(5) }
  }, 120000)
})
it('kılavuzdaki yeni satırlar iki dilde de geçerli', async () => { for (const s of ['gecis 40,30,20,20,25 yuvarla=2,10', 'yol 0,0,0;30,0,0;30,0,20 cap=6 ic=4 yuvarla=8', 'yol 0,0,0;30,0,0 kesit=8,4', 'cokgen 0,0;40,0,8;40,30;0,30 h=5', 'loft 40,30,20,20,25 round=2,10', 'path 0,0,0;30,0,0;30,0,20 diameter=6 inner=4 round=8', 'path 0,0,0;30,0,0 section=8,4', 'thread M8,20', 'clip 8,12', 'polygon 0,0;40,0,8;40,30;0,30 height=5', 'box 30,30,20\n- thread M8,15 face=top', 'box 30,30,4\ncylinder 8,10 fillet=3 @ 0,0,4']) await temiz(s) })
describe('birleşim yuvarlama: topun giremediği yer dolu, girdiği yer boş', () => {
  const D: [string, string, string, number, [number[], number[]]][] = [
    ['eğik silindir', 'kutu 60,60,5', 'silindir 12,30 don=30,0,0 @ 0,0,1', 3, [[-12, -16, 4], [12, 12, 14]]], ['kesişen silindirler', 'silindir 20,60', 'silindir 12,40 don=90,0,0 @ 0,0,30', 3, [[-10, -16, 20], [10, -6, 40]]], ['gömülü küre', 'kutu 60,60,5', 'kure 24 @ 0,0,-6', 4, [[-16, -16, 4], [16, 16, 12]]], ['iki eksende eğik kutu', 'kutu 50,50,20', 'kutu 16,16,30 don=0,25,20 @ 0,0,8', 3, [[-16, -16, 19], [18, 16, 26]]], ['L biçimi', 'kutu 60,60,3', 'cokgen -15,-15;15,-15;15,-5;-5,-5;-5,15;-15,15 h=12 @ 0,0,3', 3, [[-19, -19, 2.5], [19, 19, 7]]]]
  for (const [ad, g, x, r, [a, b]] of D) it(ad, async () => {
    const e = new Agac((await katiYap('a', { metin: { a: g + '\n' + x } })).tri), k = await temiz(`${g}\n${x} dip=${r}`), R = new Agac(k.tri); expect(k.parca).toBe(1); let s = 11; const n = () => (s = (s * 48271) % 2147483647) / 2147483647, uz = (A: Agac, p: number[]) => { const q = A.yakin(p as any)!; return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) }; let yanlis = 0, fazla = 0, dolu = 0, bos = 0
    for (let i = 0; i < 2500; i++) { const p = a.map((v, j) => v + n() * (b[j] - v)); if (e.icinde(p as any) || uz(R, p) < 0.12) continue; let girer = false; const ic = R.icinde(p as any), supheli = !ic && uz(R, p) > 0.6; for (let j = 0; j < (supheli ? 6000 : 260) && !girer; j++) { const f = r * Math.cbrt(n()), z = 2 * n() - 1, w = 2 * Math.PI * n(), h = Math.sqrt(1 - z * z), c = [p[0] + f * h * Math.cos(w), p[1] + f * h * Math.sin(w), p[2] + f * z]; if (uz(e, c) >= r && !e.icinde(c as any)) girer = true } if (ic) dolu++; else bos++; if (girer && ic) fazla++; if (!girer && supheli) yanlis++ }
    expect(dolu).toBeGreaterThan(5); expect(bos).toBeGreaterThan(200); expect(yanlis / (dolu + bos), `fazla dolu ${fazla}, eksik ${yanlis}`).toBeLessThan(ad === 'L biçimi' ? 0.008 /* iç köşede iki kavis çizgiyle buluşur */ : 0.004); expect(fazla / (dolu + bos)).toBeLessThan(0.002)
  }, 120000)
  it('delik ağzı ve oyuk kenarı yuvarlanır; hacim formülle aynı', async () => { const h = async (x: string) => (await temiz('kutu 60,60,10\n' + x)).hacim, f = (await h('delik 12 derin=hepsi')) - (await h('delik 12 derin=hepsi dip=2')), R = 6, r = 2, V = 2 * 2 * Math.PI * r * r * (1 - Math.PI / 4) * (R + r * 0.2234); expect(f / V).toBeGreaterThan(0.96); expect(f / V).toBeLessThan(1.05); await temiz('silindir 30,50\n- silindir 10,60 don=90,0,0 dip=2 @ 0,30,25'); await temiz('kutu 60,30,10\npencere 20,10 yuvarla=3 dip=1.5 derin=hepsi') })
})
