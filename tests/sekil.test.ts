import { describe, expect, it } from 'vitest'
import { rehber } from '../src/core/rehber'
import { rehberEn } from '../src/core/rehber.en'
import { kur } from './util'
import { parseCircuit, parseDoc, writeDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { Agac, cisimYap, sistemDenetle } from '../src/core/sistem/carpisma'
import { sistemCoz } from '../src/core/sistem/sistem'
import { dilde, HAZIR, KUTU_AYAR, kutula } from '../src/core/sistem/kutula'
import { degiskenler, esle, hesapla, satirDegis, satirKaydir, satirKur, satirOku, sekilCoz, TURLER } from '../src/core/sistem/sekil'
import { katiYap, sekilOzu, type Kati } from '../src/core/sistem/kati'
import { hacim, stlYaz } from '../src/core/sistem/ag3'
import { harfVar } from '../src/core/sistem/yazitipi'
import { dil } from '../src/core/ceviri'
const y = (s: string, ek: Record<string, string> = {}, dosya?: Record<string, ArrayBuffer>) => katiYap('g', { metin: { g: s, ...ek }, dosya })
const boy = (k: Kati) => k.s.b.map((v, i) => +(v - k.s.a[i]).toFixed(2)), P = Math.PI
/** Her kenar tam iki üçgende, ters yönde geçmeli */
const kapali = (k: Kati) => { const N = new Map<string, number>(), id = (i: number) => { const s = `${k.tri[i]},${k.tri[i + 1]},${k.tri[i + 2]}`; if (!N.has(s)) N.set(s, N.size); return N.get(s)! }, E = new Map<string, number>(); for (let i = 0; i < k.tri.length; i += 9) { const v = [id(i), id(i + 3), id(i + 6)]; for (let j = 0; j < 3; j++) { const a = v[j], b = v[(j + 1) % 3]; if (a === b) continue; const s = a < b ? `${a}|${b}` : `${b}|${a}`; E.set(s, (E.get(s) ?? 0) + (a < b ? 1 : -1)) } } return [...E.values()].every(v => v === 0) }
const temiz = async (s: string, ek?: Record<string, string>) => { const k = await y(s, ek); expect(k.diags.map(d => d.msg + '|' + d.line)).toEqual([]); expect(kapali(k)).toBe(true); expect(Math.abs(hacim(k.tri) - k.hacim) / k.hacim).toBeLessThan(1e-3); return k }
describe('şekil dili', () => {
  it('işlem ve değişken', () => { const d = new Map([['en', 40], ['duvar', 2]]); expect(hesapla('en/2-(duvar+1)*2', d)).toBe(14); expect(hesapla('max(en,50)', d)).toBe(50); expect(() => hesapla('enn+1', d)).toThrow(/en/); expect(() => hesapla('3+', d)).toThrow(); expect(() => hesapla('1/0', d)).toThrow() })
  it('fareyle değişen değişkenli sayı bağını korur', () => { const d = new Map([['en', 40]]); expect(esle('en/2', 25, d)).toBe('en/2+5'); expect(esle('en/2+5', 18, d)).toBe('en/2-2'); expect(esle('en/2+5', 20, d)).toBe('en/2'); expect(esle('12', 13.5, d)).toBe('13.5'); expect(esle('(en+5)', 47, d)).toBe('(en+5)+2') })
  it('satır okunup yazılınca aynı kalır, İngilizcesi de aynı şekli verir', () => {
    for (const T of Object.values(TURLER)) { const q = satirOku(T.ornek)!; expect(satirKur(q)).toBe(T.ornek); dil.en = true; const e = satirKur(q); dil.en = false; const g = satirOku(e)!; expect({ ...g }).toEqual({ ...q }) }
    expect(satirKur(satirOku('- kutu 120x80x40 @ 1,2,3 don=0,0,45 yuvarla=2 # cep')!)).toBe('- kutu 120,80,40 yuvarla=2 @ 1,2,3 don=0,0,45 # cep'); expect(satirOku('yazi "No #1 // a" boy=5')!.boy[0]).toBe('No #1 // a')
  })
  it('satır düzenleme', () => { const s = 'en = 40 # genişlik\nkutu en,20,5\n\ndelik 3 yuz=ust'; expect(satirDegis(s, 2, q => { q.boy[1] = '25' })).toContain('kutu en,25,5'); expect(satirKaydir(s, 4, -1)).toEqual({ metin: 'en = 40 # genişlik\ndelik 3 yuz=ust\n\nkutu en,20,5', satir: 2 }); expect(degiskenler(s)).toEqual([{ satir: 1, ad: 'en', deger: '40', yorum: 'genişlik' }]) })
  it('kullan: kapak kutunun ölçülerini izler', () => { const m = { kutu: 'en = 40\nkutu en,20,5', kapak: 'kullan kutu\nkutu en+2,20,2' }; expect(sekilCoz(m.kapak, 'kapak', m).adimlar[0].a).toEqual([42, 20, 2]); expect(sekilOzu('kapak', m)).not.toBe(sekilOzu('kapak', { ...m, kutu: 'en = 50\nkutu en,20,5' })); expect(sekilCoz('kullan a', 'b', { a: 'kullan b', b: 'kullan a' }).diags.length).toBeLessThan(2); expect(sekilCoz('kullan yok', 'a', m).diags[0].msg).toContain('yok') })
  it('yanlışlar satırıyla ve öneriyle söylenir', () => { const D = sekilCoz('kutuu 1,2,3\nkutu 10,20\nkutu 10,20,5 yuvrla=2\ndelik 5 yuz=yan\nkutu a,1,1\nkutu 10,10,5 @ 1\ndelik M7\nkutu 10, 20, 5\nkutu 0,5,5', 'g').diags; expect(D.map(d => d.line)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]); expect(D[0].coz).toContain('kutu'); expect(D[2].coz).toContain('yuvarla') })
})
describe('katı gövde', () => {
  it('temel şekillerin ölçüsü ve hacmi', async () => {
    let k = await temiz('kutu 40,30,20'); expect(boy(k)).toEqual([40, 30, 20]); expect(k.hacim).toBeCloseTo(24000, 1); expect(k.s.a[2]).toBe(0)
    k = await temiz('silindir 20,30'); expect(k.hacim / (P * 100 * 30)).toBeCloseTo(1, 2); k = await temiz('koni 24,10,20'); expect(k.hacim / (P * 20 / 3 * (144 + 60 + 25))).toBeCloseTo(1, 2); await temiz('koni 20,0,15')
    k = await temiz('kure 20'); expect(k.hacim / (4 / 3 * P * 1000)).toBeCloseTo(1, 1); expect(k.s.a[2]).toBeCloseTo(0, 2); k = await temiz('boru 20,14,30'); expect(k.hacim / (P * (100 - 49) * 30)).toBeCloseTo(1, 2)
    k = await temiz('halka 40,6'); expect(boy(k)).toEqual([40, 40, 6]); k = await temiz('altigen 20,10'); expect(Math.min(...boy(k).slice(0, 2))).toBeCloseTo(20, 2); k = await temiz('kama 30,20,15'); expect(k.hacim).toBeCloseTo(4500, 0)
    k = await temiz('cokgen -20,-15;20,-15;20,0;0,0;0,15;-20,15 h=5'); expect(k.hacim).toBeCloseTo(900 * 5, 0); expect((await temiz('cokgen -20,-15;20,-15;20,0;0,0;0,15;-20,15 h=5 yuvarla=3')).hacim).toBeLessThan(4500); k = await temiz('cevir 0,0;15,0;15,4;6,10;6,25;0,25'); expect(boy(k)).toEqual([30, 30, 25])
  })
  it('köşe, kenar, pah ve daralma', async () => {
    let k = await temiz('kutu 40,30,20 yuvarla=5'); expect(k.hacim).toBeCloseTo((1200 - (4 - P) * 25) * 20, -2); k = await temiz('kutu 40,30,20 yuvarla=5 kenar=3'); expect(boy(k)).toEqual([40, 30, 20]); const a = k.hacim; k = await temiz('kutu 40,30,20 yuvarla=5 kenar=3,0'); expect(k.hacim).toBeGreaterThan(a)
    k = await temiz('kutu 40,30,20 pah=2'); expect(k.hacim).toBeLessThan(24000); k = await temiz('kutu 40,40,20 ust=20'); expect(k.hacim).toBeCloseTo(20 / 3 * (1600 + 800 + 400), 0); await temiz('silindir 20,30 kenar=4,1'); await temiz('altigen 20,10 pah=1 n=8'); await temiz('altigen 20,10 n=5')
  })
  it('içi boş: duvar kalınlığı her yönde doğru', async () => {
    let k = await temiz('kutu 40,30,20 kalinlik=2 acik=ust'); expect(k.hacim).toBeCloseTo(24000 - 36 * 26 * 18, 1); k = await temiz('kutu 40,30,20 kalinlik=2'); expect(k.hacim).toBeCloseTo(24000 - 36 * 26 * 16, 1); k = await temiz('silindir 20,30 kalinlik=2 acik=iki'); expect(k.hacim / (P * (100 - 64) * 30)).toBeCloseTo(1, 2)
    await temiz('kutu 40,30,20 yuvarla=4 kenar=3 kalinlik=2 acik=ust'); await temiz('cokgen -20,-15;20,-15;20,0;0,0;0,15;-20,15 h=12 kalinlik=2 acik=ust'); expect((await y('kutu 10,10,10 kalinlik=6')).diags[0].msg).toContain('kalın')
  })
  it('delik ilk duvarı deler, karşı duvar kalır; hepsi boydan boya', async () => {
    const d = P * 16, B = 24000 - 36 * 26 * 18; let k = await temiz('kutu 40,30,20 kalinlik=2 acik=ust\ndelik 8 yuz=on'); expect((B - k.hacim) / (d * 2)).toBeCloseTo(1, 1); k = await temiz('kutu 40,30,20 kalinlik=2 acik=ust\ndelik 8 yuz=on derin=hepsi'); expect((B - k.hacim) / (d * 4)).toBeCloseTo(1, 1)
    k = await temiz('kutu 40,30,20\ndelik 8 derin=5'); expect((24000 - k.hacim) / (d * 5)).toBeCloseTo(1, 1); k = await temiz('silindir 30,20\ndelik 8 yuz=sag'); expect(k.parca).toBe(1); expect(k.hacim).toBeLessThan(P * 225 * 20 - 8 * 100)
  })
  it('delik istenenden dar çıkmaz', async () => { const k = await temiz('kutu 40,30,5\ndelik 6'); let en = 1e9; for (let i = 0; i < k.tri.length; i += 9) { const v = [0, 3, 6].map(j => [k.tri[i + j], k.tri[i + j + 1]]); for (let j = 0; j < 3; j++) { const [a, b] = [v[j], v[(j + 1) % 3]]; if (Math.hypot(...a) < 5 && Math.hypot(...b) < 5) en = Math.min(en, Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) } } expect(en).toBeGreaterThanOrEqual(2.999) })
  it('yüzler: yer dışarıdan bakınca sağa ve yukarı ölçülür', async () => { const orta = async (f: string) => { const k = await y(`kutu 40,30,20\n+ kutu 2,2,1 yuz=${f} @ 5,3`); return k.s }; expect((await orta('ust')).b[2]).toBeCloseTo(21); expect((await orta('alt')).a[2]).toBeCloseTo(-1); expect((await orta('on')).a[1]).toBeCloseTo(-16); expect((await orta('arka')).b[1]).toBeCloseTo(16); expect((await orta('sag')).b[0]).toBeCloseTo(21); expect((await orta('sol')).a[0]).toBeCloseTo(-21)
    const k = await temiz('kutu 40,30,20\ndelik 2 yuz=sag @ 5,3 derin=4'), X = Array.from({ length: k.tri.length / 9 }, (_, i) => i).filter(i => k.sat[i] === 2).map(i => [k.tri[i * 9 + 1], k.tri[i * 9 + 2]]); expect(X.reduce((s, p) => s + p[0], 0) / X.length).toBeCloseTo(5, 0); expect(X.reduce((s, p) => s + p[1], 0) / X.length).toBeCloseTo(13, 0) })
  it('tekrar, çember, ayna', async () => { const b = 24000, d = P * 2.25 * 20; for (const [s, n] of [['tekrar=2x2 ara=30,20', 4], ['tekrar=3 ara=8', 3], ['cember=6,24', 6]] as const) expect((b - (await temiz('kutu 40,30,20\ndelik 3 ' + s)).hacim) / d).toBeCloseTo(n, 0); expect((b - (await temiz('kutu 40,30,20\ndelik 3 @ 12,8 ayna=xy')).hacim) / d).toBeCloseTo(4, 0) })
  it('vida: ayak, somun, havşa, soket, havalandırma', async () => {
    const k = await temiz('duvar = 2\nkutu 80,60,30 kalinlik=duvar acik=ust yuvarla=4\nayak M3 h=6 @ 0,0,duvar tekrar=2x2 ara=60,40\npencere usb-c yuz=sol @ 0,-5\nizgara 30,12 yuz=arka\nizgara 30,12 yuz=on tur=petek cap=4\nizgara 20,10 yuz=sag tur=cizgi'); expect(k.parca).toBe(1)
    for (const f of ['silindir', 'havsa', 'somun']) await temiz(`kutu 20,20,10\ndelik M4 kafa=${f}`); for (const t of ['vida', 'insert', 'gecis']) await temiz(`kutu 20,20,3\nayak M3 h=8 tur=${t} @ 0,0,3`)
  })
  it('yazı: bütün harfler kapalı gövde verir', async () => { for (const s of ['ABCÇDEFGĞHIİJKLMN', 'OÖPQRSŞTUÜVWXYZ', 'abcçdefgğhıijklmn', 'oöpqrsştuüvwxyz', '0123456789', '.,:;!?-_+=/()[]<>*#%&\'°|Ω']) { const k = await y(`yazi "${s}" boy=10 h=2`); expect(k.diags.filter(d => d.kod !== 'SEKIL_PARCALI').map(d => d.msg)).toEqual([]); expect(kapali(k)).toBe(true) } expect([...'ĞÜŞİÖÇğüşıöç'].every(harfVar)).toBe(true); await temiz('kutu 80,20,3\nyazi "Deneyap İĞŞ" boy=8 h=1 yuz=ust'); await temiz('kutu 80,20,3\n- yazi "DevreLab" boy=8 h=0.6 yuz=ust'); const oyuk = await temiz('kutu 40,30,20\n- kutu 10,8,5 yuz=sag @ 2,0'); expect(oyuk.hacim).toBeCloseTo(24000 - 400, 1); expect(boy(oyuk)).toEqual([40, 30, 20]) })
  it('dişli: dış çap ve eş dişlinin sığması', async () => { const k = await temiz('disli 20,1.5,6 delik=5'); expect(boy(k)[0]).toBeCloseTo(33, 0); const iki = await y('disli 20,1.5,6 delik=5\n& disli 21,1.5,6 @ 30.75,0'); expect(iki.hacim).toBeLessThan(0.5); for (const z of [8, 12, 40, 90]) await temiz(`disli ${z},1,4`) })
  it('başka şekil, kendini içerme, STL üstünde delik', async () => {
    const k = await temiz('kutu 30,30,3\nsekil pim @ 5,0,3 tekrar=2 ara=12', { pim: 'silindir 4,6' }); expect(k.hacim / (2700 + 2 * P * 4 * 6)).toBeCloseTo(1, 2); expect((await y('sekil b', { b: 'kutu 1,1,1\nsekil g' })).diags.some(d => d.msg.includes('hata var'))).toBe(true)
    const st = stlYaz([(await temiz('kutu 30,20,10 yuvarla=3')).tri]).buffer as ArrayBuffer, q = await y('dosya a.stl\ndelik 5', {}, { 'a.stl': st }); expect(q.diags).toEqual([]); expect(kapali(q)).toBe(true); expect((await y('dosya yok.stl')).diags[0].msg).toContain('yok.stl'); expect(sekilOzu('g', { g: 'sekil p', p: 'kure 3' })).not.toBe(sekilOzu('g', { g: 'sekil p', p: 'kure 4' }))
  })
  it('uyarılar: boşa delik, ince duvar, ayrı parça, boş sonuç', async () => { const m = async (s: string) => (await y(s)).diags.map(d => d.msg).join('|'); expect(await m('kutu 20,20,5\ndelik 3 @ 40,0')).toContain('değmiyor'); expect(await m('kutu 20,20,20 kalinlik=0.5 acik=ust')).toContain('ince'); expect(await m('kutu 10,10,10\nkutu 10,10,10 @ 40,0,0')).toContain('2 parçadan'); expect(await m('kutu 10,10,10\n- kutu 20,20,20')).toContain('katı kalmadı'); expect(await m('delik 5')).toContain('Oyulacak'); expect(await m('kutu 9,9,9\n- kutu 1,1,1 @ 30,0,0')).toContain('değiştirmiyor') })
  it('üçgenler hangi satırdan geldiğini bilir, 300 delik hızlıdır', async () => { const t = Date.now(), k = await temiz('kutu 200,200,4\ndelik 3 tekrar=17x17 ara=10'); expect(new Set(k.sat)).toEqual(new Set([1, 2])); expect(Date.now() - t).toBeLessThan(6000) })
})
describe('hazır şekiller ve karta göre kutu', () => {
  it('hazır şekillerin hepsi temiz ve tek parça; İngilizcesi de aynı', async () => { for (const h of HAZIR) { const k = await temiz(h.metin); expect(k.parca, h.ad).toBe(1); dil.en = true; const e = dilde(h.metin); dil.en = false; expect((await temiz(e)).hacim, h.ad).toBeCloseTo(k.hacim, 3) } }, 120000)
  it('karta göre kutu: kart, soketler ve kapak çakışmaz', async () => {
    kur(); for (const tip of ['arduino-uno', 'raspberry-pi-4', 'esp32-devkit', 'raspberry-pico', 'arduino-mega', 'servo']) for (const kapak of ['oturan', 'vidali', 'yok'] as const) {
      const cc = parseCircuit(`u = ${tip}`, registry), r = kutula(cisimYap('u', cc, null)!, { ...KUTU_AYAR, kapak }), metin: Record<string, string> = { kutu: r.kutu, ...(r.kapak ? { kapak: r.kapak } : {}) }, ag = new Map<string, Agac>()
      for (const a of Object.keys(metin)) { const k = await katiYap(a, { metin }); expect(k.diags.map(d => a + ': ' + d.msg), tip + kapak).toEqual([]); expect(k.parca).toBe(1); ag.set(a, new Agac(k.tri)) }
      const S = sistemCoz(`govde kutu\n${r.kapak ? `govde kapak konum=0,0,${r.yuk} kapak=evet\n` : ''}u @ kutu 0,0,${r.z}`, cc, Object.keys(metin)); expect(S.diags).toEqual([]); expect(sistemDenetle(S, cc, null, ag).diags.filter(d => d.sev !== 'bilgi').map(d => d.msg), tip + kapak).toEqual([])
    }
  }, 60000)
  it('belge: şekil bloğu okunur, yazılır, gövde satırı kendiliğinden eklenir', () => { const { doc, diags } = parseDoc('# A\n\n```devre\nr = direnc\n```\n\n```sekil kutu\nkutu 10,10,10\nsekil pim\n```\n\n```sekil pim\nsilindir 2,5\n```\n'); expect(diags).toEqual([]); expect(doc.sistem).toBe('govde kutu'); expect(parseDoc(writeDoc(doc)).doc.sekil).toEqual(doc.sekil); expect(parseDoc(writeDoc(doc)).doc.sistem).toBe('govde kutu'); dil.en = true; const e = writeDoc(doc); dil.en = false; expect(e).toContain('```shape kutu'); expect(parseDoc(e).doc.sekil).toEqual(doc.sekil); expect(sistemCoz('govde x', undefined, ['y']).diags[0].msg).toContain('şekli yok') })
})
it('rehberdeki gövde örneği iki dilde de kurulur ve aynıdır', async () => { const H: number[] = []; for (const [g, d, ad] of [[rehber(registry.all()), 'sekil', 'kutu'], [rehberEn(registry.all()), 'shape', 'case']]) { const s = g.match(new RegExp('```' + d + ' ' + ad + '\\n([^]*?)```'))![1].trimEnd(), k = await katiYap(ad, { metin: { [ad]: s } }); expect(k.diags.map(x => x.msg)).toEqual([]); H.push(k.s.b[2], k.parca) } expect(H.slice(0, 2)).toEqual(H.slice(2)) })
