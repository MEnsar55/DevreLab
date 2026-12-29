/** Hizalama, dağıtma, yapışma, tablaya dizme, baskı yönü ve karttan alma */
import { describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { baskiYonu, dagit, hizala, paketle, tablaDiz, yapistir, type K3 } from '../src/core/sistem/dizi'
import { karttanAl } from '../src/core/sistem/karttan'
import { Agac, sistemDenetle } from '../src/core/sistem/carpisma'
import { katiYap } from '../src/core/sistem/kati'
import { sistemCoz } from '../src/core/sistem/sistem'
const k = (x: number, y: number, w: number, h: number): K3 => ({ a: [x, y, 0], b: [x + w, y + h, 5] })
describe('hizala, dağıt, yapıştır', () => {
  it('kenar, orta ve eşit boşluk', () => { const K = [k(0, 0, 10, 4), k(20, 5, 6, 8), k(50, -3, 10, 2)]; expect(hizala(K, 1, -1)).toEqual([-3, -8, 0]); expect(hizala(K, 0, 1)).toEqual([50, 34, 0]); expect(hizala(K, 1, 0).map((d, i) => d + (K[i].a[1] + K[i].b[1]) / 2)).toEqual([5, 5, 5]); const d = dagit(K, 0), y = K.map((q, i) => [q.a[0] + d[i], q.b[0] + d[i]]); expect(d[0]).toBe(0); expect(d[2]).toBe(0); expect(y[1][0] - y[0][1]).toBeCloseTo(y[2][0] - y[1][1], 9); expect(dagit([k(0, 0, 30, 1), k(1, 0, 30, 1), k(20, 0, 30, 1)], 0)[1]).toBeCloseTo(9, 9) })
  it('yakınsa yapışır ve kılavuz verir, uzaksa dokunmaz', () => { const r = yapistir(k(40.4, 3, 10, 10), [k(0, 0, 40, 20)], 1); expect(r.d[0]).toBeCloseTo(-0.4, 9); expect(r.d[1]).toBe(0); expect(r.cizgi.length).toBeGreaterThan(0); expect(yapistir(k(60, 33, 10, 10), [k(0, 0, 40, 20)], 1).d).toEqual([0, 0, 0]); expect(yapistir(k(14.7, 30, 10, 10), [k(0, 0, 40, 20)], 1).d[0]).toBeCloseTo(0.3, 9) })
})
describe('tabla ve kutu dizilimi', () => {
  const cak = (P: { en: number; boy: number }[], o: { x: number; y: number; don: boolean; tabla: number }[]) => { const R = o.map((q, i) => ({ t: q.tabla, x: q.x, y: q.y, w: q.don ? P[i].boy : P[i].en, h: q.don ? P[i].en : P[i].boy })); return R.some((a, i) => R.some((b, j) => j > i && a.t === b.t && a.t >= 0 && a.x < b.x + b.w + 4.9 && b.x < a.x + a.w + 4.9 && a.y < b.y + b.h + 4.9 && b.y < a.y + a.h + 4.9)) }
  it('çakışmadan dizer, taşanı yeni tablaya koyar, sığmayanı söyler', () => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let t = 0; t < 60; t++) { const P = Array.from({ length: 1 + Math.floor(r() * 12) }, () => ({ en: 10 + r() * 120, boy: 10 + r() * 120 })), o = tablaDiz(P, 220, 220); expect(cak(P, o)).toBe(false); o.forEach((q, i) => { expect(q.tabla).toBeGreaterThanOrEqual(0); const w = q.don ? P[i].boy : P[i].en, h = q.don ? P[i].en : P[i].boy; expect(q.x >= -1e-6 && q.y >= -1e-6 && q.x + w <= 220.001 && q.y + h <= 220.001).toBe(true) }) } expect(tablaDiz([{ en: 300, boy: 300 }, { en: 20, boy: 20 }], 220, 220).map(q => q.tabla)).toEqual([-1, 0]) })
  it('kutuya dizme: parçalar çakışmaz, fişin önü boş kalır', () => { const P = [{ en: 70, boy: 50, yasak: [{ a: [30, -6] as [number, number], b: [900, 6] as [number, number] }], disa: ['sag' as const] }, { en: 60, boy: 20 }, { en: 20, boy: 20 }, { en: 40, boy: 10 }], r = paketle(P); expect(r.b[0]).toBeCloseTo(35, 6); const K = r.yer.map((q, i) => { const w = q.don ? P[i].boy : P[i].en, h = q.don ? P[i].en : P[i].boy; return [q.x - w / 2, q.y - h / 2, q.x + w / 2, q.y + h / 2] }); K.forEach((a, i) => K.forEach((b, j) => { if (j > i) expect(a[0] < b[2] + 2.9 && b[0] < a[2] + 2.9 && a[1] < b[3] + 2.9 && b[1] < a[3] + 2.9).toBe(false) })) })
  it('baskı yönü: kapak ters döner, koni tabanına oturur', async () => { const y = async (s: string) => baskiYonu((await katiYap('a', { metin: { a: s } })).tri); const ka = await y('kutu 60,40,2\nkutu 56,36,3 kalinlik=1.6 acik=iki @ 0,0,-3'); expect(ka.r[8]).toBe(-1); expect(ka.destek).toBeLessThan(1); expect((await y('koni 40,10,30')).r[8]).toBe(1); expect((await y('kutu 40,40,3\nkutu 3,40,40 @ 18.5,0,0')).destek).toBeLessThan(1) })
})
describe('karttan al', () => {
  it('elle çizilen boş kutuya bütün delikleri ekler; sonunda çarpışma ve uyarı kalmaz', async () => {
    kur(); const cc = parseCircuit('u = arduino-uno\ns = lcd1602', registry), sis = 'govde kutu\ngovde kapak konum=0,0,40 kapak=evet\nu @ kutu 0,0,10\ns @ kapak 0,0,-14', metin: Record<string, string> = { kutu: 'kutu 110,80,40 kalinlik=2 acik=ust', kapak: 'kutu 110,80,2' }, ag = async () => { const m = new Map<string, Agac>(); for (const a of Object.keys(metin)) { const q = await katiYap(a, { metin }); expect(q.diags.map(d => d.msg)).toEqual([]); m.set(a, new Agac(q.tri)) } return m }
    const S = sistemCoz(sis, cc, ['kutu', 'kapak']), A = await ag(), I = karttanAl(S, cc, null, 'kutu', A.get('kutu')!), K = karttanAl(S, cc, null, 'kapak', A.get('kapak')!); expect(I.filter(i => i.ne === 'soket').length).toBe(2); expect(I.filter(i => i.ne === 'vida').length).toBe(4); expect(K.filter(i => !i.var).map(i => i.ad)).toEqual(['s'])
    for (const [g, L] of [['kutu', I], ['kapak', K]] as const) metin[g] += '\n' + L.filter(i => !i.var).map(i => i.satir).join('\n'); const B = await ag(); expect(sistemDenetle(S, cc, null, B).diags.filter(d => d.sev !== 'bilgi').map(d => d.msg)).toEqual([]); for (const g of ['kutu', 'kapak']) expect(karttanAl(S, cc, null, g, B.get(g)!).filter(i => !i.var).map(i => i.satir), g).toEqual([])
  }, 120000)
  it('döndürülmüş kartta da doğru yüz', async () => { kur(); const cc = parseCircuit('u = arduino-uno', registry), metin = { kutu: 'kutu 90,110,40 kalinlik=2 acik=ust' }, S = sistemCoz('govde kutu\nu @ kutu 0,0,10 don=0,0,90', cc, ['kutu']), a = new Agac((await katiYap('kutu', { metin })).tri), I = karttanAl(S, cc, null, 'kutu', a); expect(new Set(I.filter(i => i.ne === 'soket').map(i => i.satir.match(/yuz=(\S+)/)![1]))).toEqual(new Set(['on'])) })
})
import { kutuKur, KUTU_AYAR, kutula, kutuYenile } from '../src/core/sistem/kutula'
import { kabloDuvar, kablolariBul } from '../src/core/sistem/kablo'
import { gucHesapla } from '../src/core/guc'
import { cisimYap } from '../src/core/sistem/carpisma'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
describe('çok parçalı kutu', () => {
  const D: Record<string, string> = {
    ledli: 'n = nano\ns = hc-sr04 kablolu\ne = oled kablolu\np = pil-9v\nr = direnc 220\nl = led\np.+ > n.VIN\nn.5V > [s.VCC, e.VCC]\nn.GND > [p.-, s.GND, e.GND]\nn.9 > s.TRIG\nn.10 > s.ECHO\nn.A4 > e.SDA\nn.A5 > e.SCL\nn.5 > r > l > n.GND',
    pilli: 'u = nano\np = pil-9v\nm = servo\ns = hc-sr04 kablolu\ne = oled kablolu\nu.5V > [m.VCC, s.VCC, e.VCC]\np.+ > u.VIN\n[p.-, m.GND, s.GND, e.GND] > u.GND\nu.9 > m.SIG\nu.3 > s.TRIG\nu.4 > s.ECHO\nu.A4 > e.SDA\nu.A5 > e.SCL',
    esp: 'k = esp32-devkit\ne = lcd1602-i2c kablolu\np = pil-18650x2\nr = role\nd = potansiyometre 10k\nk.VIN > [e.VCC, r.VCC]\n[k.GND, p.-, e.GND, r.GND, d.1] > p.-\np.+ > k.VIN\nk.21 > e.SDA\nk.22 > e.SCL\nk.4 > r.IN\nk.3V3 > d.3\nk.34 > d.OUT', uno: 'u = arduino-uno\np = pil-aa4\nb = buzzer\nu.VIN > p.+\nu.GND > [p.-, b.-]\nu.8 > b.+' }
  for (const [ad, d] of Object.entries(D)) for (const kapak of ['oturan', 'vidali'] as const) it(`${ad} ${kapak}: her parça yerinde, çarpışma yok, girişler açık`, async () => {
    kur(); const cc = parseCircuit(d, registry); expect(cc.diags.filter(q => q.sev === 'hata').map(q => q.msg)).toEqual([]); autoLayout(cc); const nl = buildNets(cc), pcb = ad === 'uno' ? null : kartKur(footprints(cc, nl), nl, parsePcb(''), cc), ilk = pcb ? 'pcb' : 'u', diger = pcb ? pcb.feet.filter(f => f.ref[0] === 'J').map(f => f.c) : ['p', 'b'], r = kutuKur(cc, pcb, ilk, diger, { ...KUTU_AYAR, kapak, kulak: true })!, metin: Record<string, string> = { kutu: r.kutu, kapak: r.kapak! }, m = new Map<string, Agac>(), S0: string[] = []
    for (const a of ['kutu', 'kapak']) { const q = await katiYap(a, { metin }); S0.push(...q.diags.map(x => a + ': ' + x.msg)); expect(q.parca, a + '\n' + metin[a]).toBe(1); m.set(a, new Agac(q.tri)) }
    const S = sistemCoz(`govde kutu\ngovde kapak konum=0,0,${r.yuk} kapak=evet\n` + r.yerler.map(y => `${y.ad} @ ${y.kapakta ? 'kapak' : 'kutu'} ${y.p.join(',')}${y.don ? ` don=0,0,${y.don}` : ''}`).join('\n'), cc, ['kutu', 'kapak']); expect([...S0, ...[...S.diags, ...sistemDenetle(S, cc, pcb, m).diags].filter(q => q.sev !== 'bilgi').map(q => q.msg)], r.kutu + '\n==\n' + r.kapak).toEqual([]); expect(r.yerler.length).toBe(diger.length + 1)
    if (pcb) expect(kabloDuvar(S, kablolariBul(S, cc, nl, gucHesapla(cc, nl), pcb).kablolar, m).map(q => q.msg)).toEqual([])
    // karttaki LED'in deliği kapaktaki parçanın çerçevesine denk gelmez; giriş duvara yakın kalır
    const satir = r.kapak!.split('\n'), cer = satir.flatMap(l => { const m = l.match(/^kutu ([\d.]+),([\d.]+),[\d.]+ kalinlik=1\.6 acik=iki @ (-?[\d.]+),(-?[\d.]+).* # (\S+)/); return m ? [{ w: +m[1], h: +m[2], x: +m[3], y: +m[4], ad: m[5] }] : [] }); for (const l of satir) { const m = l.match(/^delik ([\d.]+) derin=hepsi @ (-?[\d.]+),(-?[\d.]+) # (\S+)/); if (m) for (const c of cer) if (c.ad !== m[4]) expect(Math.abs(+m[2] - c.x) < c.w / 2 && Math.abs(+m[3] - c.y) < c.h / 2, l + ' ' + c.ad).toBe(false) } expect(r.notlar.filter(n => n.startsWith('Girişi')), ad).toEqual([])
  }, 120000)
  it('yenileyince kullanıcının satırı kalır; işareti silinmiş kutu yenilenmez', () => { kur(); const cc = parseCircuit('u = arduino-uno', registry), r = kutula(cisimYap('u', cc, null)!), y = kutuYenile(r.kutu + '\ndelik 5 yuz=on', kutula(cisimYap('u', cc, null)!, { ...KUTU_AYAR, duvar: 3 }).kutu)!; expect(y).toContain('duvar = 3'); expect(y.trimEnd().endsWith('delik 5 yuz=on')).toBe(true); expect(kutuYenile('kutu 1,1,1', r.kutu)).toBeNull() })
})
import { icineGirer, montajAdimlari, yerBul } from '../src/core/sistem/montaj'
describe('kendiliğinden yerleştirme', () => {
  const kutular = { acik: 'kutu 150,110,45 kalinlik=2 acik=ust', direkli: 'kutu 170,120,50 kalinlik=2 acik=ust\nayak M3 h=40 @ 0,0,2 tekrar=3x2 ara=60,60', levha: 'kutu 180,140,3', lgovde: 'cokgen -90,-70;90,-70;90,0;10,0;10,70;-90,70 h=45 kalinlik=2 acik=ust', kapali: 'kutu 150,110,60 kalinlik=2' }
  for (const [ad, g] of Object.entries(kutular)) it(`${ad}: parçalar birbirine ve gövdeye değmez, içeride kalır`, async () => {
    kur(); const cc = parseCircuit('u = arduino-uno\ns = servo\np = pil-9v\ne = lcd1602\nb = pir', registry), a = new Agac((await katiYap('g', { metin: { g } })).tri), P = ['u', 's', 'p', 'e', 'b'].map(k => cisimYap(k, cc, null)!), t0 = performance.now(), r = yerBul(a, P, []); expect(performance.now() - t0).toBeLessThan(6000); if (ad !== 'direkli') expect(r.sigmayan).toEqual([]); expect(r.yer.length).toBeGreaterThan(2)
    const S = sistemCoz('govde g\n' + r.yer.map(y => `${y.ad} @ g ${y.p.join(',')} don=0,0,${y.don}`).join('\n'), cc, ['g']), d = sistemDenetle(S, cc, null, new Map([['g', a]])).diags.filter(q => q.sev !== 'bilgi' && !/girişinin önü|önünde|altı boş|vidaya yukarıdan/.test(q.msg)).map(q => q.msg); expect(d).toEqual([])
  }, 120000)
  it('sığmayan söylenir; dolu yere konmaz', async () => { kur(); const cc = parseCircuit('u = arduino-uno\np = pil-9v', registry), a = new Agac((await katiYap('g', { metin: { g: 'kutu 80,64,40 kalinlik=2 acik=ust' } })).tri), r = yerBul(a, ['u', 'p'].map(k => cisimYap(k, cc, null)!), []); expect(r.yer.map(y => y.ad)).toEqual(['u']); expect(r.sigmayan).toEqual(['p']); expect(yerBul(a, [cisimYap('p', cc, null)!], [{ a: [-40, -32, 0], b: [40, 32, 40] }]).sigmayan).toEqual(['p']) })
  it('montaj sırası: gövde, içindekiler, kapaktakiler, kablolar, kapak', () => { kur(); const cc = parseCircuit('u = arduino-uno\ne = lcd1602', registry), S = sistemCoz('govde kutu\ngovde kapak kapak=evet\ne @ kapak 0,0,0\nu @ kutu 0,0,0', cc, ['kutu', 'kapak']), A = montajAdimlari(S, cc, S.yerler.map(y => ({ ad: y.ad, c: cisimYap(y.ad, cc, null)! })), [{ ad: 'e', hedef: 'u', boy: 120, teller: [] }]); expect(A.map(q => q.tur + ':' + q.adlar)).toEqual(['govde:kutu', 'parca:u', 'parca:e', 'kablo:e', 'kapak:kapak']); expect(A[1].not[0]).toContain('4 adet'); expect(['konnektor-2', 'adaptor-12v', 'pil-9v', 'yuk'].filter(icineGirer)).toEqual(['pil-9v']) })
})
