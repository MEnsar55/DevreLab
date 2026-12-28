import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { gucHesapla } from '../src/core/guc'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
import { kutu3, levha } from '../src/core/sistem/ag3'
import { Agac, cisimYap, kutuAg, kutuKutu, sistemDenetle } from '../src/core/sistem/carpisma'
import { acilar, ayarYaz, BIRIM_POZ, donme, govdePozlari, sistemCoz, uygula, yerYaz } from '../src/core/sistem/sistem'
import { kablolariBul, kesimListesi } from '../src/core/sistem/kablo'
import { malzemeCoz, malzemeCsv, malzemeListesi, secimYaz } from '../src/core/malzeme'
beforeAll(kur)
/** İçi boş kutu: et kalınlığı k, üstü açık */
const kap = (x: number, y: number, z: number, k: number) => { const P = [kutu3(-x / 2, -y / 2, -k, x / 2, y / 2, 0), kutu3(-x / 2 - k, -y / 2 - k, -k, -x / 2, y / 2 + k, z), kutu3(x / 2, -y / 2 - k, -k, x / 2 + k, y / 2 + k, z), kutu3(-x / 2, -y / 2 - k, -k, x / 2, -y / 2, z), kutu3(-x / 2, y / 2, -k, x / 2, y / 2 + k, z)], o = new Float32Array(P.reduce((s, p) => s + p.length, 0)); let i = 0; for (const p of P) { o.set(p, i); i += p.length } return o }
const kur3 = (devre: string, sistem: string, G: Record<string, Float32Array>, pcb = '') => { const c = parseCircuit(devre); expect(c.diags).toEqual([]); autoLayout(c); const nl = buildNets(c), b = kartKur(footprints(c, nl), nl, parsePcb(pcb), c), S = sistemCoz(sistem, c); return { c, nl, b, S, d: sistemDenetle(S, c, b, new Map(Object.entries(G).map(([k, t]) => [k, new Agac(t)]))) } }
const k = (x: number, y: number, z: number, h = 5) => ({ ad: 'a', tur: 'parca' as const, m: [x, y, z] as any, h: [h, h, h] as any, tahmin: false, sicak: false })
it('dönme açıları gidiş dönüş', () => { for (const a of [[10, 20, 30], [0, 90, 0], [-45, 0, 170], [90, 0, 0]] as [number, number, number][]) { const r = donme(a), q = donme(acilar(r)); r.forEach((v, i) => expect(q[i]).toBeCloseTo(v, 6)) } expect(uygula({ r: donme([0, 0, 90]), t: [0, 0, 0] }, [1, 0, 0])[1]).toBeCloseTo(1, 9); expect(uygula({ r: donme([90, 0, 0]), t: [0, 0, 0] }, [0, 1, 0])[2]).toBeCloseTo(1, 9) })
it('kutu–kutu ve kutu–gövde: 2 mm giren bulunur, 1 mm boşluk temizdir', () => {
  expect(kutuKutu(k(0, 0, 0), BIRIM_POZ, k(8, 0, 0), BIRIM_POZ)).toBeCloseTo(2, 6); expect(kutuKutu(k(0, 0, 0), BIRIM_POZ, k(11, 0, 0), BIRIM_POZ)).toBeCloseTo(-1, 6)
  const ag = new Agac(kap(40, 40, 30, 3)); expect(kutuAg(k(17, 0, 10), BIRIM_POZ, ag)).toBeCloseTo(2, 3); expect(kutuAg(k(14, 0, 10), BIRIM_POZ, ag)).toBe(0); expect(kutuAg(k(14, 0, 10), BIRIM_POZ, ag, 1.5)).toBeGreaterThan(0); expect(kutuAg(k(0, 0, 5), BIRIM_POZ, ag)).toBe(0); expect(ag.icinde([0, 0, 10])).toBe(false); expect(ag.icinde([21.5, 1, 10])).toBe(true)
  const e = kutuAg(k(0, 0, 0), { r: donme([0, 0, 45]), t: [14, 0, 10] }, ag); expect(e).toBeGreaterThan(0.7); expect(e).toBeLessThan(1.2)
})
const D = 'g = konnektor-2 klemens\nr = lm2596\ns = servo\nv = vana klemens\ne = nano\ng.1 > [r.IN+, v.1]\ng.2 > [r.IN-, r.OUT-, e.GND, s.GND, v.2]\nr.OUT+ > [e.5V, s.VCC]\ne.9 > s.SIG'
describe('sistem', () => {
  it('sığan yerleşim temiz; duvara 2 mm giren servo ve kapalı USB bulunur', () => {
    const p = kur3(D, '', {}).b, W = p.w + 12, H = p.h + 12, G = { kutu: kap(W + 140, H + 80, 120, 3) }, z = (x: string) => kur3(D, `govde kutu dosya=kutu.stl\npcb @ kutu 0,0,3\n${x}`, G).d.diags
    expect(z(`s @ kutu ${Math.round(W / 2 + 34)},0,0\nv @ kutu ${-Math.round(W / 2 + 34)},0,0`).filter(d => d.sev === 'hata').map(d => d.msg)).toEqual([])
    const ic = (W + 140) / 2, q = z(`s @ kutu ${ic - 22.5 / 2 + 2},0,0`).filter(d => d.sev === 'hata'); expect(q.length).toBe(1); expect(q[0].mm).toBeCloseTo(2, 1); expect(q[0].msg).toMatch(/^s, kutu gövdesine 2,0 mm giriyor/); expect(z(`s @ kutu ${ic - 22.5 / 2 - 1},0,0`).filter(d => d.sev === 'hata')).toEqual([])
    { const A = `r @ kutu 0,0,30\ns @ kutu ${ic - 22.5 / 2 - 0.6},0,30`, B = kur3('r = lm2596 kablolu\ns = servo', `govde kutu dosya=k.stl\n${A}\nayar bosluk=1`, G).d.diags; expect(B.filter(d => d.kod !== 'SISTEM_DELIK' && d.sev !== 'bilgi').map(d => d.msg)).toEqual(['s ile kutu arası istenen 1,0 mm boşluktan az.']); expect(kur3('r = lm2596 kablolu\ns = servo', `govde kutu dosya=k.stl\n${A}`, G).d.diags.map(d => d.kod)).toEqual(['SISTEM_DELIK', 'SISTEM_YERSIZ']) }
    const dar = { kutu: kap(p.w + 1, p.h + 1, 40, 3) }, r = kur3(D, 'govde kutu dosya=k.stl\npcb @ kutu 0,0,3', dar).d.diags; expect(r.some(d => d.kod === 'SISTEM_SOKET' && /USB/.test(d.msg))).toBe(true); expect(r.filter(d => d.sev === 'hata')).toEqual([]); expect(kur3(D, 'govde kutu dosya=k.stl\npcb @ kutu 200,0,3', dar).d.diags.map(d => d.kod)).toContain('SISTEM_DISARI')
  })
  it('montaj deliğinin altı boşsa söyler, ayak varsa söylemez; ısınan parça yakınsa uyarır', () => {
    const pcb = 'kart 90x90\ndelik 3.2 4,4\ndelik 3.2 86,86', p = kur3('r = 7805', '', {}, pcb).b; expect(p.w).toBe(90); const ayak = (x: number, y: number) => levha([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y + 4], [x - 4, y + 4]], [], 0, 5), bir = (...T: Float32Array[]) => Float32Array.from(T.flatMap(t => [...t])), k0 = kap(110, 110, 60, 3), y = (g: Float32Array, z = 5) => kur3('r = 7805', `govde k dosya=k.stl\npcb @ k 0,0,${z}`, { k: g }, pcb).d.diags.map(d => d.kod)
    expect(y(k0)).toContain('SISTEM_DELIK'); expect(y(bir(k0, ayak(-41, 41), ayak(41, -41)))).toEqual([]); const c = cisimYap('pcb', p.feet.length ? parseCircuit('r = 7805') : parseCircuit(''), p)!; expect(c.kutular.some(q => q.sicak)).toBe(true)
  })
  it('eklem: bütün aralık denenir, en kötü açı yazılır; kablo en uzun açıya göre kesilir', () => {
    const G = { kol: kutu3(-20, -20, -5, 20, 20, 0), ust: kutu3(-20, -20, 100, 20, 20, 104) }, s = 'govde kol dosya=a.stl\ngovde ust dosya=b.stl\neklem dirsek govde=kol bagli=ust eksen=0,1,0 merkez=0,0,60 aci=0..120\nv @ kol 0,0,1\ns @ ust 0,0,60\nkablo s yol=kol:40,0,60', { S, c, nl, d } = kur3('v = vana\ns = servo\nu = uno\nu.5V > s.VCC\nu.GND > s.GND\nu.9 > s.SIG\nv.1 > s.VCC\nv.2 > s.GND', s, G); expect(S.diags).toEqual([])
    const P = govdePozlari(S, { dirsek: 90 }).get('ust')!; uygula(P, [0, 0, 100]).forEach((v, i) => expect(v).toBeCloseTo([40, 0, 60][i], 6)); const h = d.diags.find(x => x.kod === 'SISTEM_CARPISMA'); expect(h?.msg).toMatch(/v ile s|s ile v/); expect(d.sayi.poz).toBeGreaterThan(20)
    const K = kablolariBul(S, c, nl, gucHesapla(c, nl), null).kablolar; expect(K.length).toBe(1); expect(K[0].hareketli).toBe(true); expect(K[0].uzun).toBeGreaterThanOrEqual(K[0].kisa); expect(K[0].boy).toBeGreaterThan(K[0].uzun); expect(kesimListesi(K).split('\r\n').length).toBe(1 + K[0].teller.length)
  })
  it('metin ↔ görünüm: taşıma yalnız o satırı değiştirir', () => { const s = '# yorum\ngovde kol dosya="benim kol.stl" birim=cm saydam=0.5\npcb @ kol 1,2,3 don=0,90,0 # kart\nsrv @ kol 5,5,5', y = yerYaz(s, { ad: 'pcb', govde: 'kol', p: [4, 5.126, 6], don: [0, 0, 0] }); expect(y).toBe(s.replace('1,2,3 don=0,90,0', '4,5.13,6')); expect(yerYaz(s, { ad: 'x', govde: 'kol', p: [0, 0, 0], don: [0, 0, 90] }).split('\n').at(-1)).toBe('x @ kol 0,0,0 don=0,0,90'); expect(sistemCoz(s).govdeler[0]).toMatchObject({ dosya: 'benim kol.stl', birim: 'cm', saydam: 0.5 }); expect(ayarYaz(s, 2, 'saydam', '0.8')).toContain('saydam=0.8'); expect(ayarYaz(s, 2, 'gizli', 'evet')).toContain('gizli=evet') })
  it('hatalar satırıyla ve önerisiyle; İngilizce anahtarlar', () => { const S = sistemCoz('govde kol dosya=a.stl\npcb @ kal 1,2,3\nsrv @ kol 1,2\nsaçma satır\neklem e govde=kol bagli=yok aci=5'); expect(S.diags.map(d => d.line)).toEqual([3, 4, 5, 2]); expect(S.diags.find(d => d.line === 2)?.coz).toContain('kol'); expect(sistemCoz('body arm file=a.stl unit=mm opacity=0.4\npcb @ arm 1,2,3 rot=0,90,0').diags).toEqual([]) })
})
describe('malzeme', () => {
  const s = 'v1 = "1/4 selenoid vana 24V" 265.47 TL magaza=ornek.com tarih=2026-12-24\nesp = elimde\nq = 1.250,50 TL adet=2\nek "PE hortum 1/4, 5 m" 100 TL tahmin'
  it('toplam yalnız alınacakları sayar, seçim metne geri yazılır', () => { const c = parseCircuit('v1 = vana\nv2 = vana\nesp = esp32\nq = nmos\ng = adaptor-24v\ng.+ > v1.1\nv1.2 > q.D\nq.S > g.-'); const nl = buildNets(c), L = malzemeListesi(s, c, nl, gucHesapla(c, nl)); expect(L.diags).toEqual([]); expect(L.toplam).toEqual({ TL: 2866.47 }); expect([L.elde, L.fiyatsiz, L.tahminli]).toEqual([1, 2, 1]); expect(L.kalemler.find(k => k.tur === 'nmos')!.muadil.join()).toMatch(/IRLZ44N/); expect(malzemeCsv(L)).toContain('2866,47'); const y = secimYaz(s, { ...malzemeCoz(s).secimler[0], elimde: true }); expect(y.split('\n')[0]).toMatch(/^v1 = "1\/4 selenoid vana 24V" 265.47 TL .*elimde$/); expect(malzemeCoz(y).secimler.length).toBe(4); expect(malzemeCoz('x = "a" 5 TL', c).diags[0].coz).toBeTruthy() })
})
