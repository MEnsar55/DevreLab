import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { buildNets } from '../src/core/netlist'
import { autoLayout } from '../src/core/layout'
import { gucHesapla } from '../src/core/guc'
import { kutu3, type V3 } from '../src/core/sistem/ag3'
import { Agac, sistemDenetle } from '../src/core/sistem/carpisma'
import { enYakin, kesisir, yakinMi, type Cift } from '../src/core/sistem/agag'
import { acikCsv, acikListesi, nesneYap } from '../src/core/sistem/tarama'
import { BIRIM_POZ, donme, govdePozlari, govdeYaz, sistemCoz, uygula, type Poz } from '../src/core/sistem/sistem'
beforeAll(kur)
const bir = (...P: Float32Array[]) => { const o = new Float32Array(P.reduce((s, p) => s + p.length, 0)); let i = 0; for (const p of P) { o.set(p, i); i += p.length } return o }
/** z ekseninde silindir */
const mil = (r: number, z0: number, z1: number, x = 0, y = 0, n = 64) => { const o: number[] = [], p = (i: number): [number, number] => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]; for (let i = 0; i < n; i++) { const [a, b] = p(i), [c, d] = p(i + 1); o.push(a, b, z0, c, d, z0, c, d, z1, a, b, z0, c, d, z1, a, b, z1, x, y, z0, c, d, z0, a, b, z0, x, y, z1, a, b, z1, c, d, z1) } return Float32Array.from(o) }
/** Küre: sık örülmüş yüzey */
const kure = (r: number, c: V3, n = 60) => { const o: number[] = [], p = (i: number, j: number) => { const a = i / n * 2 * Math.PI, b = j / n * Math.PI; return [c[0] + r * Math.sin(b) * Math.cos(a), c[1] + r * Math.sin(b) * Math.sin(a), c[2] + r * Math.cos(b)] }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (j) o.push(...p(i, j), ...p(i, j + 1), ...p(i + 1, j)); if (j < n - 1) o.push(...p(i + 1, j), ...p(i, j + 1), ...p(i + 1, j + 1)) } return Float32Array.from(o) }
const C = (a: Float32Array, b: Float32Array): Cift => { const A = new Agac(a), B = new Agac(b); return { A, B, tA: A, tB: B, muaf: null } }, kay = (...t: number[]): Poz => ({ r: BIRIM_POZ.r, t: t as V3 })
const den = (sis: string, G: Record<string, Float32Array>, devre = 'r = direnc', x = {}) => { const c = parseCircuit(devre), S = sistemCoz(sis, c); return { S, c, r: sistemDenetle(S, c, null, new Map(Object.entries(G).map(([k, t]) => [k, new Agac(t)])), x) } }
const ileti = (q: ReturnType<typeof den>) => q.r.diags.filter(d => d.sev !== 'bilgi').map(d => d.msg)
describe('ağ–ağ uzaklığı', () => {
  it('bilinen boşluklar ve değme', () => {
    const k = C(kutu3(0, 0, 0, 10, 10, 10), kutu3(0, 0, 0, 10, 10, 10)); expect(enYakin(k, kay(13, 0, 0))).toBeCloseTo(3, 5); expect(enYakin(k, kay(13, 14, 0))).toBeCloseTo(5, 5); expect(enYakin(k, { r: donme([0, 0, 45]), t: [30, 5 - 10 * Math.SQRT1_2, 0] })).toBeCloseTo(20 - 10 * Math.SQRT1_2, 5); expect(enYakin(k, kay(5, 5, 5))).toBe(0); expect(yakinMi(k, kay(13, 0, 0), 2.9)).toBe(false); expect(yakinMi(k, kay(13, 0, 0), 3.1)).toBe(true)
    expect(kesisir(k, kay(10, 0, 0), 0.15)).toBeNull(); expect(kesisir(k, kay(9.9, 1, 1), 0.15)).toBeNull(); expect(kesisir(k, kay(9.7, 1, 1), 0.15)).not.toBeNull(); expect(kesisir(C(kutu3(0, 0, 0, 10, 10, 10), kutu3(4, 4, 4, 5, 5, 5)), BIRIM_POZ, 0.15)).not.toBeNull()
  })
  it('kesin olmayan arama gerçek boşluğu aşmaz (rastgele 200 duruş)', () => { const a = kutu3(-20, -5, -3, 25, 6, 4), b = kure(8, [0, 0, 0], 16), k = C(a, b); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) { const M = { r: donme([R() * 360, R() * 360, R() * 360]), t: [R() * 90 - 45, R() * 90 - 45, R() * 90 - 45] as V3 }, d = enYakin(k, M), h = enYakin(k, M, 60, false, 1); expect(h).toBeLessThanOrEqual(d + 1e-6); expect(yakinMi(k, M, d + 0.01)).toBe(true); if (d > 0.02) expect(yakinMi(k, M, d - 0.01)).toBe(false) } })
  it('sık örülmüş kürenin 0,1 mm değmesi sayılmaz, 0,5 mm girmesi sayılır', () => { const k = C(kutu3(-30, -30, -10, 30, 30, 0), kure(10, [0, 0, 0], 90)); expect(kesisir(k, kay(0.3, 0.2, 9.9), 0.15)).toBeNull(); expect(kesisir(k, kay(0.3, 0.2, 9.5), 0.15)).not.toBeNull() })
})
describe('eklem taraması', () => {
  it('120 mm kol duvara çarptığı açıyı söyler; duvar uzaksa temizdir', () => {
    // kol x ekseninde 120 mm, yarı eni 5; duvar x=60 düzleminde, y=40'tan başlar: tan(a)=(40-5/cos a)/60 → 29,2°; duvarın ön yüzü 60
    const kol = kutu3(-5, -5, 0, 120, 5, 10), eng = kutu3(60, 40, -20, 63, 200, 40), s = 'govde yer dosya=y.stl\ngovde eng dosya=e.stl\ngovde kol dosya=k.stl\neklem d govde=yer bagli=kol eksen=0,0,1 aci=0..90', yer = kutu3(-20, -20, -10, 20, 20, -2)
    const q = den(s, { yer, eng, kol }), h = q.r.diags.find(d => d.kod === 'SISTEM_GOVDELER')!; expect(ileti(q).length).toBe(1); const a = h.basla!.d; expect(h.msg).toBe(`kol, eng gövdesine ${Math.round(a)} derecede giriyor.`)
    // geometriyle doğrula: kolun üst kenarı (y=5) duvarın alt köşesine (60,40) ya da (63,40) ilk ne zaman değer
    const bek = Math.min(...[60, 63].map(x => (Math.atan2(40, x) - Math.asin(5 / Math.hypot(x, 40))) * 180 / Math.PI)); expect(Math.abs(a - bek)).toBeLessThan(0.4)
    expect(ileti(den(s, { yer, kol, eng: kutu3(125, -200, -20, 130, 200, 40) }))).toEqual([]); expect(den(s, { yer, kol, eng: kutu3(125, -200, -20, 130, 200, 40) }).r.tarama).toMatchObject({ tam: true })
  })
  it('mil ve yatak: muaf yazılmadan söylenir, yazılınca temiz; dışarıdaki çarpma yine bulunur', () => {
    const yer = bir(kutu3(-20, -20, -10, 20, 20, 0), kutu3(70, 60, -10, 73, 63, 30)), kol = bir(mil(8, -5, 5), kutu3(-10, -10, 1, 110, 10, 11)), s = (m: string) => `govde yer dosya=y.stl\ngovde kol dosya=k.stl\neklem d govde=yer bagli=kol eksen=0,0,1 aci=0..30${m}`
    const a = den(s(''), { yer, kol }); expect(ileti(a)).toEqual(['yer ile kol, d eklemi 0° iken zaten iç içe; eksenden 8 mm uzağa kadar olan bölge denetlenmedi.']); expect(a.r.diags[0].coz).toContain('muaf=8'); expect(ileti(den(s(' muaf=9'), { yer, kol }))).toEqual([]); const b = den(s(' muaf=9').replace('0..30', '0..90'), { yer, kol }); expect(ileti(b).length).toBe(1); expect(b.r.diags[0].basla!.d).toBeGreaterThan(30); expect(b.r.diags[0].basla!.d).toBeLessThan(41)
  })
  it('390 mm uçtaki servo 32,5 derecedeki 3 mm direğe çarpar', () => {
    const a = 32.5 * Math.PI / 180, R = 390, G = { yer: bir(kutu3(-20, -20, -10, 20, 20, -2), kutu3(R * Math.cos(a) - 1.5, R * Math.sin(a) - 1.5, 0, R * Math.cos(a) + 1.5, R * Math.sin(a) + 1.5, 60)), kol: kutu3(0, -5, -1, 360, 5, 5) }, s = 'govde yer dosya=y.stl\ngovde kol dosya=k.stl\neklem d govde=yer bagli=kol eksen=0,0,1 aci=0..90\ns @ kol 390,0,10', q = den(s, G, 's = servo'), h = q.r.diags.find(d => d.kod === 'SISTEM_GOVDE')!
    expect(h.msg).toMatch(/^s, yer gövdesine \d,\d mm giriyor \(d 3[23]°, ilk değme d 3[012]°\)\.$/); expect(h.aci!.d).toBeGreaterThan(31); expect(h.aci!.d).toBeLessThan(34)
  })
  it('üç eklemli kolda 3 mm direk bulunur; direk olmayınca temiz ve süre makul', () => {
    const G = (d: boolean) => ({ yer: d ? bir(kutu3(-15, -15, -10, 15, 15, -2), kutu3(150, 118, 0, 153, 121, 80)) : kutu3(-15, -15, -10, 15, 15, -2), a: kutu3(0, -6, 0, 100, 6, 8), b: kutu3(100, -6, 10, 190, 6, 18), c: kutu3(190, -5, 20, 260, 5, 28) }), s = 'govde yer dosya=y.stl\ngovde a dosya=a.stl\ngovde b dosya=b.stl\ngovde c dosya=c.stl\neklem e1 govde=yer bagli=a eksen=0,0,1 aci=0..60\neklem e2 govde=a bagli=b eksen=0,0,1 merkez=100,0,0 aci=0..60\neklem e3 govde=b bagli=c eksen=0,0,1 merkez=190,0,0 aci=0..60'
    const t = performance.now(), q = den(s, G(true)), h = q.r.diags.filter(d => d.kod === 'SISTEM_GOVDELER'); expect(h.map(d => d.comps!.join()).sort()).toEqual(['c,yer']); expect(h.find(d => d.comps![0] === 'c')!.msg).toMatch(/^c, yer gövdesine giriyor \(e1 \d+°, e2 \d+°, e3 \d+°\)\.$/)
    // bulunan duruşta gerçekten değiyor
    for (const d of h) { const P = govdePozlari(q.S, d.aci!), g = G(true) as any, M = (() => { const p = P.get(d.comps![0])!; return p })(), A = new Agac(g.yer), B = new Agac(g[d.comps![0]]); expect(kesisir({ A, B, tA: A, tB: B, muaf: null }, M, 0.1)).not.toBeNull() }
    const z = den(s, G(false)); expect(ileti(z)).toEqual([]); expect(z.r.tarama).toMatchObject({ tam: true }); console.log('UCEKLEM', Math.round(performance.now() - t), 'ms', JSON.stringify(q.r.tarama), JSON.stringify(z.r.tarama), z.r.sayi.poz)
  }, 40000)
  it('bellek: değişmeyen çiftler yeniden taranmaz', () => { const b = new Map(), s = 'govde yer dosya=y.stl\ngovde kol dosya=k.stl\neklem d govde=yer bagli=kol eksen=0,0,1 aci=0..90', G = { yer: kutu3(-20, -20, -10, 20, 20, -2), kol: kutu3(0, -5, 0, 100, 5, 5) }; const a = den(s, G, 'r = direnc', { bellek: b }); expect(b.size).toBe(1); const t = performance.now(); expect(den(s, G, 'r = direnc', { bellek: b }).r.tarama).toEqual(a.r.tarama); expect(performance.now() - t).toBeLessThan(200) })
})
describe('gövde konumu', () => {
  it('konum ve don gövdeyi, üstündeki parçayı, eklemi ve sonucu taşır', () => {
    // kendi sıfırında çizilmiş üst kol: yerine konum= ile oturur
    const s = 'govde kol dosya=k.stl konum=0,0,50 don=0,0,90\ngovde ust dosya=u.stl konum=0,100,60 don=0,0,90\neklem d govde=kol bagli=ust eksen=0,0,1 merkez=100,0,0 aci=0..90\ns @ ust 40,0,9', S = sistemCoz(s), y = (g: string, p: V3, a = 0) => uygula(govdePozlari(S, { d: a }).get(g)!, p).map(v => +v.toFixed(6) || 0); expect(S.diags).toEqual([])
    expect(y('kol', [100, 0, 0])).toEqual([0, 100, 50]); expect(y('ust', [0, 0, 0])).toEqual([0, 100, 60]); expect(y('ust', [40, 0, 0])).toEqual([0, 140, 60]); expect(y('ust', [40, 0, 0], 90)).toEqual([-40, 100, 60])
    const G = { kol: kutu3(0, -5, 0, 100, 5, 8), ust: kutu3(-5, -5, 0, 80, 5, 8) }; expect(ileti(den(s, G, 's = servo')).filter(m => /giriyor|iç içe/.test(m))).toEqual([]); expect(ileti(den(s.replace('0..90', '0..90').replace('0,100,60', '0,100,55'), G, 's = servo')).some(m => /iç içe/.test(m))).toBe(true)
  })
  it('120 derece fazla döndürülünce çarptığı açı yazılır', () => { const G = { kol: kutu3(-100, -8, 0, 0, 8, 10), ust: kutu3(12, -8, 0, 100, 8, 10) }, s = (a: string) => `govde kol dosya=k.stl\ngovde ust dosya=u.stl\neklem dirsek govde=kol bagli=ust eksen=0,0,1 aci=${a}`; expect(ileti(den(s('0..100'), G))).toEqual([]); const q = den(s('0..220'), G); expect(ileti(q)[0]).toMatch(/^ust, kol gövdesine 1\d\d derecede giriyor\.$/) })
  it('eklemsiz iki gövde üst üste açılırsa söylenir; fareyle taşıma metne yazılır', () => { const k = kutu3(0, 0, 0, 20, 20, 20), s = '# robot\ngovde a dosya=a.stl saydam=0.4 # not\ngovde b dosya=b.stl'; expect(ileti(den(s, { a: k, b: k.map(v => v + 3) as Float32Array }))).toEqual(['b ile a gövdeleri iç içe duruyor.']); const y = govdeYaz(s, 'a', [0, 0, -120], [0, 90, 0]); expect(y.split('\n')[1]).toMatch(/konum=0,0,-120 don=0,90,0/); expect(sistemCoz(y).govdeler[0]).toMatchObject({ konum: [0, 0, -120], don: [0, 90, 0], saydam: 0.4 }); expect(ileti(den(y, { a: k, b: k }))).toEqual([]); expect(govdeYaz(y, 'a', [0, 0, 0], [0, 0, 0])).not.toMatch(/konum|don=/) })
})
describe('ayarlar ve eksikler', () => {
  it('yanlış ayar adı, değeri ve fazlalık söylenir', () => { const D = sistemCoz('govde g dosya=a.stl rnk=mavi konum=300,0,0\npcb @ g 1,2,3 dönn=0,0,90\neklem e govde=g bagli=h acii=0..5\ngovde h dosya=b.stl gizli=belki\nkablo x yool=g:1,2,3\nayar bosluc=1\ngovde k dosya=c.stl kirmizi').diags; expect(D.map(d => [d.line, d.sev])).toEqual([1, 2, 3, 4, 5, 6, 7].map(l => [l, 'uyari'])); expect(D[0].msg).toBe('"rnk" ayarı yok.'); expect(D.slice(0, 1).concat(D.slice(2, 3), D.slice(4, 6)).map(d => d.coz)).toEqual(['renk', 'aci', 'yol', 'bosluk'].map(x => 'Bunu mu demek istedin: ' + x)); expect(sistemCoz('body a file=x.stl unit=mm position=1,2,3 rot=0,0,90 color=blue\njoint j body=a child=b axis=0,0,1 exempt=5\nbody b file=y.stl').diags).toEqual([]) })
  it('yerleştirilmeyen parça bilgi olarak yazılır', () => { const q = den('govde g dosya=a.stl\ns @ g 0,0,5', { g: kutu3(-50, -50, -3, 50, 50, 0) }, 'ps = adaptor-24v\ns = servo'); expect(q.r.diags.find(d => d.kod === 'SISTEM_YERSIZ')).toMatchObject({ sev: 'bilgi', msg: 'Yerleştirilmedi: ps.' }) })
  it('açı–boşluk tablosu', () => { const q = den('govde yer dosya=y.stl\ngovde kol dosya=k.stl\neklem d govde=yer bagli=kol eksen=0,0,1 aci=0..90', { yer: bir(kutu3(-20, -20, -10, 20, 20, -2), kutu3(-50, 80, 0, 50, 90, 10)), kol: kutu3(0, -5, 1, 70, 5, 9) }), G = nesneYap(q.S, [], new Map([['yer', new Agac(bir(kutu3(-20, -20, -10, 20, 20, -2), kutu3(-50, 80, 0, 50, 90, 10)))], ['kol', new Agac(kutu3(0, -5, 1, 70, 5, 9))]])), L = acikListesi(q.S, G); expect(L.satirlar.length).toBe(91); expect(L.satirlar[0]).toMatchObject({ aci: 0, bosluk: 3, nerede: 'yer–kol' }); expect(L.satirlar.every(s => s.bosluk === 3)).toBe(true); expect(acikCsv(L).split('\r\n')[1]).toBe('d;0;3,00;yer–kol;3,00') })
})
void buildNets; void autoLayout; void gucHesapla
