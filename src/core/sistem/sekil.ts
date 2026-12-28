import { dil, t } from '../ceviri'
import { suggest } from '../dsl'
import { norm } from '../registry'
import type { Diag } from '../types'
import type { V3 } from './ag3'
/**
 * ```sekil <ad> bloğu: gövdeyi şekillerden kurar. Satırlar sırayla uygulanır: "+" ekler (yazılmayabilir), "-" oyar, "&" yalnız ortak kısmı bırakır.
 * Birim mm ve derece, z yukarı. Şeklin yeri (@ x,y,z) tabanının ortasıdır. yuz= yazılırsa yer, o ana kadarki gövdenin o yüzünün ortasından,
 * yüze dışarıdan bakarken sağa ve yukarı ölçülür. Sayı yazılan her yere değişken ve işlem yazılabilir: kutu en,boy/2,20
 */
export type Islem = '+' | '-' | '&'
export type Yuz = 'ust' | 'alt' | 'on' | 'arka' | 'sag' | 'sol'
/** Bir satırın yazıldığı hâli: ayarlar Türkçe adlarıyla, değerler metin olarak */
export interface Satir { islem: Islem; tur: string; boy: string[]; konum: string[] | null; kv: Record<string, string>; yorum: string }
/** Hesaba hazır satır */
export interface Adim { satir: number; islem: Islem; tur: string; a: number[]; metin: string; /** Köşeler; üçüncü sayı o köşenin yuvarlama yarıçapı */ noktalar: [number, number, number?][]; /** yol türünün 3B noktaları */ yol?: V3[]; p: V3; s: Record<string, number>; w: Record<string, string>; don: V3; yuz?: Yuz; tekrar: [number, number]; ara: [number, number]; cember: [number, number] | null; ayna: string; gizli: boolean }
export interface Sekil { ad: string; adimlar: Adim[]; degisken: Map<string, number>; diags: Diag[] }
export interface Tanim { ad: string; ornek: string; boy: string[]; kes?: boolean; ayar: string[]; grup: 'temel' | 'oyma' | 'baglanti' | 'ozel' }
/** Şekil türleri: ölçülerinin adları ve kabul ettiği ayarlar. Düzenleyicinin alanları da buradan çıkar. */
export const TURLER: Record<string, Tanim> = {
  kutu: { ad: 'Kutu', ornek: 'kutu 40,30,20', boy: ['En (X)', 'Boy (Y)', 'Yükseklik (Z)'], ayar: ['yuvarla', 'kenar', 'pah', 'dip', 'kalinlik', 'acik', 'ust'], grup: 'temel' },
  silindir: { ad: 'Silindir', ornek: 'silindir 20,30', boy: ['Çap', 'Yükseklik'], ayar: ['kenar', 'pah', 'dip', 'kalinlik', 'acik'], grup: 'temel' },
  koni: { ad: 'Koni', ornek: 'koni 24,10,20', boy: ['Alt çap', 'Üst çap', 'Yükseklik'], ayar: ['dip', 'kalinlik', 'acik'], grup: 'temel' },
  kure: { ad: 'Küre', ornek: 'kure 20', boy: ['Çap'], ayar: ['dip'], grup: 'temel' },
  boru: { ad: 'Boru', ornek: 'boru 20,14,30', boy: ['Dış çap', 'İç çap', 'Yükseklik'], ayar: ['dip'], grup: 'temel' },
  halka: { ad: 'Halka', ornek: 'halka 40,6', boy: ['Çap', 'Kalınlık'], ayar: ['dip'], grup: 'temel' },
  altigen: { ad: 'Altıgen', ornek: 'altigen 20,10', boy: ['Karşılıklı yüz', 'Yükseklik'], ayar: ['n', 'kenar', 'pah', 'dip', 'kalinlik', 'acik'], grup: 'temel' },
  kama: { ad: 'Kama', ornek: 'kama 30,20,15', boy: ['En (X)', 'Boy (Y)', 'Yükseklik (Z)'], ayar: ['ust', 'dip'], grup: 'temel' },
  cokgen: { ad: 'Çizim', ornek: 'cokgen -20,-15;20,-15;20,0;0,0;0,15;-20,15 h=5', boy: [], ayar: ['h', 'yuvarla', 'dip', 'kalinlik', 'acik', 'pah'], grup: 'ozel' },
  cevir: { ad: 'Döndürme', ornek: 'cevir 0,0;15,0;15,4;6,10;6,25;0,25', boy: [], ayar: ['aci', 'dip'], grup: 'ozel' },
  yazi: { ad: 'Yazı', ornek: 'yazi "DevreLab" boy=8 h=1', boy: [], ayar: ['boy', 'h', 'kalin', 'hiza'], grup: 'ozel' },
  disli: { ad: 'Dişli', ornek: 'disli 20,1.5,6 delik=5', boy: ['Diş sayısı', 'Modül', 'Yükseklik'], ayar: ['delik', 'bosluk', 'dip'], grup: 'ozel' },
  yol: { ad: 'Yol boyunca', ornek: 'yol 0,0,0;30,0,0;30,0,20 cap=6 yuvarla=6', boy: [], ayar: ['cap', 'ic', 'kesit', 'yuvarla', 'dip'], grup: 'ozel' },
  gecis: { ad: 'Geçişli', ornek: 'gecis 40,30,20,20,25 yuvarla=2,10', boy: ['Alt en', 'Alt boy', 'Üst en', 'Üst boy', 'Yükseklik'], ayar: ['yuvarla', 'kay', 'kalinlik', 'acik', 'dip'], grup: 'temel' },
  vida: { ad: 'Vida dişi', ornek: 'vida M8,20', boy: ['Çap', 'Yükseklik'], ayar: ['adim', 'pay'], grup: 'baglanti' },
  tirnak: { ad: 'Tırnak', ornek: 'tirnak 8,12', boy: ['En', 'Boy'], ayar: ['kalin', 'cikinti', 'dip'], grup: 'baglanti' },
  delik: { ad: 'Delik', ornek: 'delik 5 yuz=ust', boy: ['Çap'], kes: true, ayar: ['derin', 'kafa', 'pah', 'dip'], grup: 'oyma' },
  yarik: { ad: 'Yarık', ornek: 'yarik 20,4 yuz=ust', boy: ['Uzunluk', 'Genişlik'], kes: true, ayar: ['derin', 'dip'], grup: 'oyma' },
  pencere: { ad: 'Pencere', ornek: 'pencere 16,10 yuz=on', boy: ['En', 'Yükseklik'], kes: true, ayar: ['yuvarla', 'derin', 'dip'], grup: 'oyma' },
  izgara: { ad: 'Havalandırma', ornek: 'izgara 30,20 yuz=ust', boy: ['En', 'Yükseklik'], kes: true, ayar: ['tur', 'cap', 'aralik', 'derin'], grup: 'oyma' },
  ayak: { ad: 'Vida ayağı', ornek: 'ayak M3 h=6', boy: ['Vida'], ayar: ['h', 'dis', 'tur', 'derin', 'dip'], grup: 'baglanti' },
  sekil: { ad: 'Başka şekil', ornek: 'sekil kapak @ 0,0,20', boy: [], ayar: ['dip'], grup: 'ozel' },
  dosya: { ad: '3B dosya (STL, STEP)', ornek: 'dosya onkol.stl', boy: [], ayar: ['birim', 'dip'], grup: 'ozel' }
}
const ORTAK = ['yuz', 'don', 'tekrar', 'ara', 'cember', 'ayna', 'gizli']
/** Ayar açıklamaları ve düzenleyicide gösterilecek adları */
export const AYARLAR: Record<string, { ad: string; ipucu: string; sec?: string[]; varsayilan?: string }> = {
  yuvarla: { ad: 'Köşe yuvarlama', ipucu: 'Dik köşelerin yarıçapı' }, kenar: { ad: 'Kenar yuvarlama', ipucu: 'Üst ve alt kenarların yarıçapı; yalnız üst için 3,0 yaz' }, pah: { ad: 'Pah', ipucu: 'Kenarı 45° kırpar; yalnız üst için 1,0 yaz' },
  kalinlik: { ad: 'İçi boş: duvar', ipucu: 'Yazılırsa içi boşalır; duvar kalınlığı' }, acik: { ad: 'Açık yüzü', ipucu: 'İçi boş şeklin açık tarafı', sec: ['yok', 'ust', 'alt', 'iki'], varsayilan: 'yok' }, ust: { ad: 'Üst ölçü', ipucu: 'Daralan şekil için üstteki en,boy' },
  n: { ad: 'Kenar sayısı', ipucu: '3 üçgen, 6 altıgen, 8 sekizgen', varsayilan: '6' }, h: { ad: 'Yükseklik', ipucu: 'Kalınlık ya da yükseklik' }, aci: { ad: 'Açı', ipucu: 'Döndürme açısı', varsayilan: '360' }, boy: { ad: 'Harf boyu', ipucu: 'Büyük harfin yüksekliği', varsayilan: '8' },
  kalin: { ad: 'Çizgi kalınlığı', ipucu: '0,8 mm altı yazıcıda çıkmayabilir' }, hiza: { ad: 'Hiza', ipucu: 'Yazının duracağı yer', sec: ['orta', 'sol', 'sag'], varsayilan: 'orta' }, delik: { ad: 'Mil deliği', ipucu: 'Ortadaki deliğin çapı' }, bosluk: { ad: 'Diş boşluğu', ipucu: 'Eş dişliyle arasında kalacak boşluk', varsayilan: '0.1' },
  derin: { ad: 'Derinlik', ipucu: 'Boş: ilk duvarı deler. hepsi: gövdeyi boydan boya deler' }, kafa: { ad: 'Vida başı yuvası', ipucu: 'Vida başı ya da somun için yuva', sec: ['yok', 'silindir', 'havsa', 'somun'], varsayilan: 'yok' }, tur: { ad: 'Tür', ipucu: '', sec: [] }, cap: { ad: 'Delik ölçüsü', ipucu: 'Bir deliğin ya da çizginin genişliği', varsayilan: '3' }, aralik: { ad: 'Kalan et', ipucu: 'Delikler arasında kalan kalınlık', varsayilan: '1.6' },
  dis: { ad: 'Dış çap', ipucu: 'Ayağın dış çapı' }, dip: { ad: 'Birleşim yuvarlama', ipucu: 'Gövdeyle birleştiği kenarı yuvarlar; oyarken deliğin ağzını yuvarlar' }, ic: { ad: 'İç çap', ipucu: 'Yazılırsa içi boş boru olur' }, kesit: { ad: 'Köşeli kesit', ipucu: 'Yuvarlak yerine en,boy' },
  adim: { ad: 'Adım', ipucu: 'Dişler arası uzaklık; boş: vidanın standart adımı' }, pay: { ad: 'Boşluk payı', ipucu: 'Oyulan dişte çapa eklenir; yazıcıda rahat dönmesi için', varsayilan: '0.4' }, cikinti: { ad: 'Çıkıntı', ipucu: 'Tırnağın tuttuğu diş', varsayilan: '1' }, kay: { ad: 'Üstün kayması', ipucu: 'Üst yüzün x,y kayması' }, birim: { ad: 'Birim', ipucu: 'Dosyanın birimi', sec: ['mm', 'cm', 'm', 'inc'], varsayilan: 'mm' },
  yuz: { ad: 'Hangi yüz', ipucu: 'Yer bu yüzün ortasından ölçülür', sec: ['ust', 'alt', 'on', 'arka', 'sag', 'sol'] }, don: { ad: 'Dönme', ipucu: 'x,y,z açıları' }, tekrar: { ad: 'Tekrar', ipucu: '3x2: üç sütun, iki satır; ortası @ noktasıdır' }, ara: { ad: 'Aralık', ipucu: 'Tekrarların merkezleri arası: 20,15' }, cember: { ad: 'Çembere diz', ipucu: 'adet,çap' }, ayna: { ad: 'Aynala', ipucu: 'Eşini karşı tarafa koyar', sec: ['x', 'y', 'xy'] }, gizli: { ad: 'Kapalı', ipucu: 'Satır yokmuş gibi davranır', sec: ['evet', 'hayir'] }
}
export const TUR_SEC: Record<string, string[]> = { izgara: ['yuvarlak', 'cizgi', 'petek'], ayak: ['vida', 'insert', 'gecis'] }
/** Vida ölçüleri (mm): geçiş deliği ISO 273 orta, silindir baş DIN 912, havşa baş ISO 10642, somun DIN 934; dis plastikte doğrudan vidalama, insert yaygın ısıl gömme somun */
export const VIDA: Record<string, { gecis: number; dis: number; insert: number; bas: [number, number]; havsa: number; somun: [number, number] }> = {
  m2: { gecis: 2.4, dis: 1.6, insert: 3.2, bas: [3.8, 2], havsa: 4, somun: [4, 1.6] }, 'm2.5': { gecis: 2.9, dis: 2.1, insert: 3.6, bas: [4.5, 2.5], havsa: 5, somun: [5, 2] }, m3: { gecis: 3.4, dis: 2.5, insert: 4, bas: [5.5, 3], havsa: 6, somun: [5.5, 2.4] }, m4: { gecis: 4.5, dis: 3.3, insert: 5.6, bas: [7, 4], havsa: 8, somun: [7, 3.2] },
  m5: { gecis: 5.5, dis: 4.2, insert: 6.4, bas: [8.5, 5], havsa: 10, somun: [8, 4.7] }, m6: { gecis: 6.6, dis: 5, insert: 8, bas: [10, 6], havsa: 12, somun: [10, 5.2] }, m8: { gecis: 9, dis: 6.8, insert: 9.7, bas: [13, 8], havsa: 16, somun: [13, 6.8] }
}
/** Soket açıklıkları: fişin gövdesi değil, metal ağzı için; en, yükseklik, köşe yarıçapı */
export const SOKET: Record<string, [number, number, number]> = { 'usb-c': [9.6, 3.8, 1.8], 'usb-b': [12.6, 11.6, 0.5], 'micro-usb': [8.6, 3.6, 0.8], 'mini-usb': [8.6, 4.6, 0.8], 'usb-a': [14.6, 7, 0.5], 'dc-jak': [9.6, 11.4, 0.5], hdmi: [15.6, 6.6, 0.8], 'mini-hdmi': [11.8, 4, 0.6], 'micro-hdmi': [7.6, 4, 0.6], rj45: [16.6, 14, 0.5], sd: [26, 3.4, 0.5], 'micro-sd': [13, 2.4, 0.4] }
const cift = (s: string) => Object.fromEntries(s.split(' ').map(x => x.split('=') as [string, string]))
const TUR_EN: Record<string, string> = cift('kutu=box silindir=cylinder koni=cone kure=sphere boru=tube halka=ring altigen=hexagon kama=wedge cokgen=polygon cevir=revolve yazi=text disli=gear yol=path gecis=loft vida=thread tirnak=clip delik=hole yarik=slot pencere=window izgara=vent ayak=post sekil=shape dosya=file')
const AYAR_EN: Record<string, string> = cift('yuvarla=round kenar=edge pah=chamfer kalinlik=wall acik=open ust=top n=sides h=height aci=angle boy=size kalin=stroke hiza=align delik=bore bosluk=backlash derin=depth kafa=head tur=type cap=diameter aralik=web dis=outer dip=fillet ic=inner kesit=section adim=pitch pay=play cikinti=hook kay=shift birim=unit yuz=face don=rot tekrar=repeat ara=spacing cember=circle ayna=mirror gizli=hidden')
const DEGER_EN: Record<string, string> = cift('ust=top alt=bottom on=front arka=back sag=right sol=left iki=both yok=none hepsi=all silindir=cylinder havsa=countersink somun=nut vida=screw insert=insert gecis=clearance yuvarlak=round cizgi=slots petek=honeycomb orta=center evet=yes hayir=no inc=inch')
const cevrik = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a])), TUR_TR = cevrik(TUR_EN), AYAR_TR = cevrik(AYAR_EN), DEGER_TR = cevrik(DEGER_EN)
export const turYaz = (t: string) => dil.en ? TUR_EN[t] ?? t : t
const ornekYaz = (T: Tanim) => dil.en ? satirKur(satirOku(T.ornek)!) : T.ornek
export const ayarYazi = (k: string) => dil.en ? AYAR_EN[k] ?? k : k
export const degerYaz = (t: string) => dil.en ? DEGER_EN[t] ?? t : t
// ---- sayılar: değişken ve işlem
const FN: Record<string, (...a: number[]) => number> = { min: Math.min, max: Math.max, abs: Math.abs, sqrt: Math.sqrt, round: Math.round, floor: Math.floor, ceil: Math.ceil, sin: a => Math.sin(a * Math.PI / 180), cos: a => Math.cos(a * Math.PI / 180), tan: a => Math.tan(a * Math.PI / 180) }
/** "en/2+3" gibi bir yazıyı hesaplar; anlaşılmazsa hata atar */
export function hesapla(s: string, d: Map<string, number>): number {
  let i = 0; const hata = (m: string): never => { throw Error(m) }
  const top = (): number => { let v = carp(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], w = carp(); v = o === '+' ? v + w : v - w } return v }
  const carp = (): number => { let v = tek(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], w = tek(); if (o === '/' && !w) hata('Sıfıra bölünüyor.'); v = o === '*' ? v * w : v / w } return v }
  const tek = (): number => {
    if (s[i] === '-') { i++; return -tek() } if (s[i] === '+') { i++; return tek() }
    if (s[i] === '(') { i++; const v = top(); if (s[i++] !== ')') hata(`Parantez kapanmamış: "${s}"`); return v }
    let m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/); if (m) { i += m[0].length; return +m[0] }
    m = s.slice(i).match(/^[\p{L}_][\p{L}\w]*/u); if (!m) hata(s ? `Sayı anlaşılamadı: "${s}"` : 'Sayı eksik.'); i += m![0].length; const k = m![0].toLowerCase()
    if (s[i] === '(' && FN[k]) { i++; const a = [top()]; while (s[i] === ',' || s[i] === ';') { i++; a.push(top()) } if (s[i++] !== ')') hata(`Parantez kapanmamış: "${s}"`); return FN[k](...a) }
    const v = d.get(k); if (v === undefined) { const o = suggest(k, d.keys()); hata(`"${m![0]}" adında bir değişken yok.` + (o ? ` Bunu mu demek istedin: ${o}` : '')) } return v!
  }
  const v = top(); if (i < s.length) hata(`Sayı anlaşılamadı: "${s}"`); if (!Number.isFinite(v)) hata(`Sayı anlaşılamadı: "${s}"`); return v
}
const sf = (v: number) => String(+v.toFixed(3) || 0)
/** Fareyle değişen sayıyı yazar; içinde değişken varsa bağ korunur: "en/2" 5 mm kayarsa "en/2+5" olur */
export function esle(eski: string, yeni: number, d: Map<string, number>): string {
  if (!/[\p{L}_]/u.test(eski)) return sf(yeni); const m = eski.match(/^(.*[\p{L}\w)])([+-](?:\d+\.?\d*|\.\d+))$/u), acik = (q: string) => (q.match(/\(/g) ?? []).length !== (q.match(/\)/g) ?? []).length, kok = m && !acik(m[1]) ? m[1] : eski
  try { const f = +(yeni - hesapla(kok, d)).toFixed(3); return !f ? kok : kok + (f > 0 ? '+' : '') + sf(f) } catch { return sf(yeni) }
}
/** Virgülle ayırır, parantez içindekilere dokunmaz; 120x80x40 yazımı da olur */
export const ayir = (s: string): string[] => { if (/^[\d.]+(x[\d.]+)+$/i.test(s)) return s.split(/x/i); const o: string[] = []; let k = 0, b = 0; for (let i = 0; i <= s.length; i++) { if (s[i] === '(') k++; else if (s[i] === ')') k--; else if (i === s.length || (s[i] === ',' && !k)) { o.push(s.slice(b, i)); b = i + 1 } } return o }
// ---- satırın yazılışı
/** Satırın sonundaki açıklama; tırnak içindeki # ve // açıklama sayılmaz */
const yorumu = (l: string) => { const m = l.replace(/"[^"]*"/g, x => '_'.repeat(x.length)).match(/(^|\s+)(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/); return m ? l.slice(m.index!) : '' }
const yorumsuz = (l: string) => l.slice(0, l.length - yorumu(l).length).trim()
const tirnak = (s: string) => s.replace(/^"|"$/g, '')
/** Satırı parçalarına ayırır; boş, açıklama ya da değişken satırıysa null */
/** Ölçü yerine nokta listesi yazılan türler */
export const NOKTALI = new Set(['cokgen', 'cevir', 'yol'])
export function satirOku(ham: string): Satir | null {
  const yorum = yorumu(ham), s = ham.slice(0, ham.length - yorum.length).trim(); if (!s || KULLAN.test(s) || /^[\p{L}_][\p{L}\w]*\s*=/u.test(s)) return null
  const m = s.match(/^([-+&]|(?:cikar|çıkar|oy|cut|ekle|add|ortak|common)(?=\s))?\s*(.*)$/i)!, o = (m[1] ?? '').toLowerCase(), tok = m[2].match(/[^\s="]+="[^"]*"|"[^"]*"|\S+/g) ?? [], kv: Record<string, string> = {}, duz: string[] = []; let konum: string[] | null = null
  for (let i = 0; i < tok.length; i++) { const t = tok[i]; if (t[0] === '@') { const v = t.length > 1 ? t.slice(1) : tok[++i] ?? ''; konum = ayir(v); continue } const e = t[0] === '"' ? -1 : t.indexOf('='); if (e > 0) { const h = norm(t.slice(0, e)), k = AYAR_TR[h] ?? h, v = tirnak(t.slice(e + 1)); kv[k] = AYARLAR[k]?.sec || k === 'derin' ? DEGER_TR[norm(v)] ?? norm(v) : v } else duz.push(t) }
  const h = norm(duz[0] ?? ''), tur = TUR_TR[h] ?? h, T = TURLER[tur], metinli = tur === 'yazi' || tur === 'sekil' || tur === 'dosya', noktali = NOKTALI.has(tur)
  const boy = metinli ? [duz.slice(1).map(tirnak).join(' ')] : noktali ? (duz[1] ?? '').split(';').filter(Boolean) : duz.slice(1).flatMap(ayir)
  return { islem: !o ? (T?.kes ? '-' : '+') : /^(-|c|ç|oy)/.test(o) ? '-' : /^(&|o|common)/.test(o) ? '&' : '+', tur, boy, konum, kv, yorum }
}
/** Satırı yeniden yazar */
export function satirKur(q: Satir): string {
  const T = TURLER[q.tur], en = dil.en, metinli = q.tur === 'yazi' || q.tur === 'sekil' || q.tur === 'dosya', sira = [...(T?.ayar ?? []), ...ORTAK], kv = Object.entries(q.kv).filter(([, v]) => v !== '').sort((a, b) => sira.indexOf(a[0]) - sira.indexOf(b[0]))
  const b = metinli ? (q.tur === 'yazi' || /\s/.test(q.boy[0]) ? `"${q.boy[0].replace(/"/g, '')}"` : q.boy[0]) : q.boy.join(NOKTALI.has(q.tur) ? ';' : ',')
  const yz = (k: string, v: string) => (en ? AYAR_EN[k] ?? k : k) + '=' + (en && (AYARLAR[k]?.sec || k === 'derin') ? DEGER_EN[v] ?? v : /\s/.test(v) ? `"${v}"` : v)
  return [q.islem === '&' ? '&' : q.islem === '-' ? (T?.kes ? '' : '-') : T?.kes ? '+' : '', turYaz(q.tur), b, ...kv.filter(([k]) => !ORTAK.includes(k)).map(([k, v]) => yz(k, v)), q.kv.yuz ? yz('yuz', q.kv.yuz) : '', q.konum ? '@ ' + q.konum.join(',') : '', ...kv.filter(([k]) => ORTAK.includes(k) && k !== 'yuz').map(([k, v]) => yz(k, v))].filter(Boolean).join(' ') + q.yorum
}
/** Bir satırı değiştirir; dönen değer yeni metindir */
export const satirDegis = (src: string, satir: number, f: (q: Satir) => Satir | void) => { const L = src.split('\n'), q = satirOku(L[satir - 1] ?? ''); if (!q) return src; L[satir - 1] = satirKur(f(q) ?? q); return L.join('\n') }
export const satirEkle = (src: string, yeni: string, sonra?: number) => { const L = src.trimEnd() ? src.trimEnd().split('\n') : []; const y = sonra ?? L.length; L.splice(y, 0, ...yeni.split('\n')); return { metin: L.join('\n'), satir: y + 1 } }
/** Satırı, komşu şekil satırıyla yer değiştirir */
export function satirKaydir(src: string, satir: number, yon: -1 | 1) { const L = src.split('\n'); let k = satir - 1 + yon; while (L[k] !== undefined && !satirOku(L[k])) k += yon; if (L[k] === undefined) return { metin: src, satir }; [L[satir - 1], L[k]] = [L[k], L[satir - 1]]; return { metin: L.join('\n'), satir: k + 1 } }
const DEG = /^([\p{L}_][\p{L}\w]*)\s*=\s*(.+)$/u
/** Şeklin değişkenleri: satır, ad ve yazılan değer */
export const degiskenler = (src: string) => src.split('\n').flatMap((l, i) => { const m = yorumsuz(l).match(DEG); return m && !TURLER[TUR_TR[norm(m[1])] ?? norm(m[1])] ? [{ satir: i + 1, ad: m[1], deger: m[2].trim(), yorum: yorumu(l).replace(/^\s*(#|\/\/)\s*/, '') }] : [] })
export const degiskenYaz = (src: string, satir: number, v: string) => { const L = src.split('\n'), y = yorumu(L[satir - 1]); L[satir - 1] = L[satir - 1].slice(0, L[satir - 1].length - y.length).replace(/=\s*.*$/, '= ' + v) + y; return L.join('\n') }

const KULLAN = /^(?:kullan|use)\s+(\S+)$/i
/** Değişkenleri alınan şekiller */
export const kullanilan = (src: string) => src.split('\n').flatMap(l => yorumsuz(l).match(KULLAN)?.[1] ?? [])
/** Bloğu çözer. metin: projedeki bütün şekiller */
export function sekilCoz(src: string, ad = '', metin: Record<string, string> = {}, yigin: string[] = []): Sekil {
  const adlar = Object.keys(metin)
  const S: Sekil = { ad, adimlar: [], degisken: new Map(), diags: [] }
  src.split('\n').forEach((ham, i) => {
    const satir = i + 1, err = (msg: string, coz?: string, sev: Diag['sev'] = 'hata') => { S.diags.push({ sev, kod: 'SEKIL', msg, coz, line: satir, src: 'sekil', govde: ad }) }, duz = yorumsuz(ham); if (!duz) return
    const km = duz.match(KULLAN); if (km) { if (metin[km[1]] === undefined) { const o = suggest(km[1], adlar); return err(`"${km[1]}" adında bir şekil yok.`, o ? `Bunu mu demek istedin: ${o}` : 'Önce o ada bir sekil bloğu yaz.') } if (km[1] === ad || yigin.includes(km[1])) return err(`"${km[1]}" şekli dolaylı olarak kendini içeriyor.`); for (const [k, v] of sekilCoz(metin[km[1]], km[1], metin, [...yigin, ad]).degisken) S.degisken.set(k, v); return }
    const dm = duz.match(DEG); if (dm) { const k = dm[1].toLowerCase(); if (FN[k]) return err(`"${dm[1]}" adı kullanılamaz.`, 'Başka bir değişken adı seç.'); try { S.degisken.set(k, hesapla(dm[2].replace(/\s+/g, ''), S.degisken)) } catch (e: any) { err(e.message, 'Örnek: duvar = 2') } return }
    const q = satirOku(ham); if (!q) return; const T = TURLER[q.tur]
    if (!T) { const o = suggest(q.tur, [...Object.keys(TURLER), ...Object.keys(TUR_TR)]); return err(`"${q.tur}" diye bir şekil yok.`, o ? `Bunu mu demek istedin: ${o}` : `Şekiller: ${Object.keys(TURLER).map(turYaz).join(', ')}`) }
    if (/\s[+*/]\s|\s-\s/.test(duz.replace(/"[^"]*"/g, '').replace(/^[-+&]\s*/, ''))) return err('Sayının içinde boşluk var.', 'İşlemi boşluksuz yaz: en/2+3')
    const izin = [...T.ayar, ...ORTAK]; for (const k of Object.keys(q.kv)) if (!izin.includes(k)) { const g = suggest(k, [...izin, ...izin.map(x => AYAR_EN[x])]); err(`"${k}" ayarı yok.`, g ? `Bunu mu demek istedin: ${g}` : `Bu satırın ayarları: ${izin.map(ayarYazi).join(', ')}`, 'uyari'); delete q.kv[k] }
    for (const [k, v] of Object.entries(q.kv)) { const L = k === 'tur' ? TUR_SEC[q.tur] : AYARLAR[k].sec; if (L && !L.includes(v)) { err(`Anlaşılamadı: "${k}=${v}"`, `Seçenekler: ${L.map(degerYaz).join('|')}`, 'uyari'); delete q.kv[k] } }
    try {
      const n = (s: string) => hesapla(s, S.degisken), liste = (s: string | undefined, kac: number, vars: number[]) => { const a = ayir(s!).map(n); if (a.length > kac) throw Error(`Fazla sayı var: "${s}"`); return vars.map((v, j) => a[j] ?? v) }, a: number[] = [], s: Record<string, number> = {}, w: Record<string, string> = {}, D: Adim = { satir, islem: q.islem, tur: q.tur, a, metin: '', noktalar: [], p: [0, 0, 0], s, w, don: [0, 0, 0], yuz: q.kv.yuz as Yuz | undefined, tekrar: [1, 1], ara: [10, 10], cember: null, ayna: q.kv.ayna ?? '', gizli: q.kv.gizli === 'evet' }
      const vida = (x: string) => /^m\d/i.test(x) ? x.toLowerCase() : '', vv = vida(q.boy[0] ?? '')
      if (T === TURLER.yazi || T === TURLER.sekil || T === TURLER.dosya) { D.metin = q.boy[0]; if (!D.metin) return err(`${T.ad} satırı eksik.`, `Örnek: ${ornekYaz(T)}`); if (q.tur === 'sekil' && !adlar.includes(D.metin)) { const o = suggest(D.metin, adlar); return err(`"${D.metin}" adında bir şekil yok.`, o ? `Bunu mu demek istedin: ${o}` : 'Önce o ada bir sekil bloğu yaz.') } }
      else if (q.tur === 'cokgen' || q.tur === 'cevir') { D.noktalar = q.boy.map(p => { const v = ayir(p).map(n); if (v.length !== 2 && v.length !== 3) throw Error(`Nokta x,y biçiminde olmalı: "${p}"`); if (v[2] < 0) throw Error('Köşe yarıçapı sıfırdan küçük olamaz.'); return v as [number, number, number?] }); if (D.noktalar.length < 3) return err('Çizim için en az 3 nokta gerekir.', `Örnek: ${ornekYaz(T)}`) }
      else if (q.tur === 'yol') { D.yol = q.boy.map(p => { const v = ayir(p).map(n); if (v.length !== 2 && v.length !== 3) throw Error(`Nokta x,y,z biçiminde olmalı: "${p}"`); return [v[0], v[1], v[2] ?? 0] as V3 }); if (D.yol.length < 2) return err('Yol için en az 2 nokta gerekir.', `Örnek: ${ornekYaz(T)}`) }
      else if (q.tur === 'pencere' && SOKET[norm(q.boy[0] ?? '')]) { const k = SOKET[norm(q.boy[0])]; a.push(k[0], k[1]); s.yuvarla = k[2]; D.metin = norm(q.boy[0]) }
      else if (q.tur === 'vida' && vv) { const c = +vv.slice(1); if (!(c >= 2 && c <= 64)) return err(`${q.boy[0].toUpperCase()} vidası bilinmiyor.`, 'M2 ile M64 arası yaz ya da çapı mm olarak ver.'); if (q.boy.length !== 2) return err('Vida dişi için çap ve yükseklik gerekir.', `Örnek: ${ornekYaz(T)}`); a.push(c, n(q.boy[1])); if (!(a[1] > 0)) return err('Ölçüler sıfırdan büyük olmalı.', `Örnek: ${ornekYaz(T)}`); D.metin = vv }
      else if ((q.tur === 'delik' || q.tur === 'ayak') && vv) { if (!VIDA[vv]) return err(`${q.boy[0].toUpperCase()} vidası bilinmiyor.`, `Vidalar: ${Object.keys(VIDA).map(x => x.toUpperCase()).join(', ')}`); D.metin = vv; a.push(VIDA[vv].gecis) }
      else { if (q.boy.length < T.boy.length || (q.boy.length > T.boy.length)) return err(`${T.ad} için ${T.boy.length} ölçü gerekir: ${T.boy.map(t).join(', ').toLocaleLowerCase(dil.en ? 'en' : 'tr')}.`, `Örnek: ${ornekYaz(T)}`); a.push(...q.boy.map(n)); if (a.some((v, j) => !(v > 0) && !(q.tur === 'koni' && j < 2 && v === 0))) return err('Ölçüler sıfırdan büyük olmalı.', `Örnek: ${ornekYaz(T)}`); if (a.some(v => v > 5000)) return err('Ölçü çok büyük; birim mm.', undefined) }
      if (q.konum) { if (q.konum.length < 2 || q.konum.length > 3) return err('Yer x,y ya da x,y,z biçiminde olmalı.', 'Örnek: @ 10,0,5'); D.p = [n(q.konum[0]), n(q.konum[1]), q.konum[2] ? n(q.konum[2]) : 0] }
      if (q.kv.don) { const v = ayir(q.kv.don); D.don = v.length === 1 ? [0, 0, n(v[0])] : liste(q.kv.don, 3, [0, 0, 0]) as V3 }
      if (q.kv.tekrar) { const v = ayir(q.kv.tekrar).map(n).map(x => Math.round(x)); D.tekrar = [v[0], v[1] ?? 1]; if (D.tekrar.some(x => x < 1) || D.tekrar[0] * D.tekrar[1] > 2500) return err(`Tekrar sayısı uygun değil: "${q.kv.tekrar}"`, 'Örnek: tekrar=3x2 ara=20,15') }
      if (q.kv.ara) { const v = ayir(q.kv.ara).map(n); D.ara = [v[0], v[1] ?? v[0]] }
      if (q.kv.cember) { const v = ayir(q.kv.cember).map(n); if (v.length !== 2 || v[0] < 1 || v[0] > 720) return err(`Çember anlaşılamadı: "${q.kv.cember}"`, 'Örnek: cember=6,40'); D.cember = [Math.round(v[0]), v[1]] }
      for (const k of ['yuvarla', 'kalinlik', 'n', 'h', 'aci', 'boy', 'kalin', 'delik', 'bosluk', 'cap', 'aralik', 'dis', 'dip', 'ic', 'adim', 'pay', 'cikinti']) if (q.kv[k] !== undefined && !(k === 'yuvarla' && q.tur === 'gecis')) { s[k] = n(q.kv[k]); if (s[k] < 0 || (s[k] === 0 && !['yuvarla', 'delik', 'bosluk', 'dip', 'pay'].includes(k))) return err(`"${k}" sıfırdan büyük olmalı.`) }
      if (q.tur === 'gecis' && q.kv.yuvarla !== undefined) { const v = ayir(q.kv.yuvarla).map(n); s.yuvarla = v[0]; s.yuvarlaUst = v[1] ?? v[0]; if (v.some(x => x < 0)) return err('"yuvarla" sıfırdan küçük olamaz.') }
      for (const [k, x, y] of [['kesit', 'kesitEn', 'kesitBoy'], ['kay', 'kayX', 'kayY']] as const) if (q.kv[k] !== undefined) { const v = ayir(q.kv[k]).map(n); s[x] = v[0]; s[y] = v[1] ?? (k === 'kay' ? 0 : v[0]); if (k === 'kesit' && v.some(x => !(x > 0))) return err('"kesit" sıfırdan büyük olmalı.') }
      if (q.kv.derin !== undefined) { if (q.kv.derin === 'hepsi') w.derin = 'hepsi'; else { s.derin = n(q.kv.derin); if (!(s.derin > 0)) return err('"derin" sıfırdan büyük olmalı.') } }
      for (const k of ['kenar', 'pah']) if (q.kv[k] !== undefined) { const v = ayir(q.kv[k]).map(n); s[k] = v[0]; s[k + 'Alt'] = v[1] ?? (q.tur === 'delik' ? 0 : v[0]); if (v.some(x => x < 0)) return err(`"${k}" sıfırdan küçük olamaz.`) }
      if (q.kv.ust !== undefined) { const v = ayir(q.kv.ust).map(n); s.ustEn = v[0]; s.ustBoy = v[1] ?? v[0] }
      for (const k of ['acik', 'hiza', 'kafa', 'tur', 'birim']) if (q.kv[k]) w[k] = q.kv[k]
      if (s.kenar && s.pah) err('Kenar yuvarlama ile pah birlikte olmaz; pah kullanıldı.', undefined, 'uyari')
      S.adimlar.push(D)
    } catch (e: any) { err(e.message, `Örnek: ${ornekYaz(T)}`) }
  })
  return S
}
/** Bazı türlerde ayarın adı farklıdır */
export const AYAR_AD: Record<string, Record<string, string>> = { yol: { cap: 'Dış çap', yuvarla: 'Dönüş yarıçapı' }, tirnak: { kalin: 'Kalınlık' }, gecis: { yuvarla: 'Köşe: alt,üst' } }
/** Projede geçen şekil adı kuralı */
export const sekilAdi = /^[\p{L}_][\p{L}\w-]*$/u
export const ozet = (q: Satir) => q.tur === 'yazi' || q.tur === 'dosya' || q.tur === 'sekil' ? q.boy[0] : NOKTALI.has(q.tur) ? `${q.boy.length} nokta` : q.boy.join(' × ')
