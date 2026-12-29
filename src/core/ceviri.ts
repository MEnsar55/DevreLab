// Arayüz dili. Kaynaktaki metinler Türkçedir; İngilizce seçiliyken gösterilmeden hemen önce en.txt sözlüğünden çevrilir.
// Sözlük satırı: "Türkçe ⇒ İngilizce". {} değişken yeridir; sırası değişecekse İngilizcede {1}, {2} yazılır.
import { belirtec } from './ingilizce'
export const dil = { en: false }
type Kalip = { lit: string; re: RegExp; out: string; ham: boolean; liste: boolean }
let tam = new Map<string, string>(), kalip: Kalip[] = [], onbellek = new Map<string, string>()
const kac = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), sade = (s: string) => s.replace(/\s+/g, ' ').trim()
/** İçinde kullanıcının kendi yazdığı metin bulunan iletiler: yakalanan kısım çevrilmez */
const HAM = /^(Ekranda|Yanıt|Seri çıktıda|Senaryo satırı|Satır anlaş|Tarayıcıda açıldı)/, LISTE = /^(Seçenekler|Özellikler|Renkler|Ayarlar|Pinler):/
export function sozlukYukle(m: string) {
  tam = new Map(); kalip = []; onbellek = new Map()
  const ekle = (a: string, b: string) => { const p = a.split('{}'); kalip.push({ lit: p.reduce((x, y) => y.length > x.length ? y : x, ''), re: new RegExp('^' + p.map(kac).join('([^]*?)') + '$'), out: b, ham: HAM.test(a), liste: LISTE.test(a) }) }
  for (const l of m.split(/\r?\n/)) {
    const i = l.indexOf(' ⇒ '); if (i < 0) continue; const a = sade(l.slice(0, i)), b = l.slice(i + 3).replace(/ $/, '')
    if (a.includes('{}')) ekle(a, b); else { tam.set(a, b); if (a.endsWith(':')) ekle(a + ' {}', b + ' {}') }
  }
  kalip.sort((a, b) => b.re.source.length - a.re.source.length)
}
const ondalik = (s: string) => /^-?\d+,\d+( ?[\p{L}°%]+)?$/u.test(s) ? s.replace(',', '.') : null
function parca(s: string): string { const b = s.match(/^\s+/)?.[0]; if (b) return b + parca(s.slice(b.length)); return tam.get(s) ?? ondalik(s) ?? (/\s/.test(s) ? cevir(s) ?? s : s) }
/** Paketlerin kendi çevirileri; sözlük yeniden yüklense de kalır */
const ek = new Map<string, string>()
export function sozlukEkle(L: [string, string][]) { for (const [a, b] of L) if (a && b) ek.set(sade(a), b); onbellek.clear() }
function cevir(s: string): string | null {
  const d = tam.get(s) ?? ek.get(s) ?? ondalik(s); if (d != null) return d; if (s.startsWith('· ')) { const r = cevir(s.slice(2)); return r === null ? null : '· ' + r }
  for (const k of kalip) {
    if (!s.includes(k.lit)) continue; const m = s.match(k.re); if (!m) continue
    const v = m.slice(1).map(x => k.ham ? x : k.liste ? belirtec(x) : parca(x)); let i = 0
    return k.out.replace(/\{(\d*)\}/g, (_, n) => v[n ? +n - 1 : i++] ?? '')
  }
  // Birden çok iletinin yan yana yazıldığı durum: "Kod · satır 3", "Birinci cümle. İkinci cümle."
  for (const [ayir, bag] of [[/ · /, ' · '], [/(?<=[.!?])\s+(?=[\p{Lu}"])/u, ' ']] as const) { const p = s.split(ayir); if (p.length > 1) { const q = p.map(x => cevir(x)); if (q.some(x => x !== null)) return q.map((x, i) => x ?? p[i]).join(bag) } }
  return null
}
/** Türkçe metnin seçili dildeki karşılığı; sözlükte yoksa kendisi */
export function t(s: string): string {
  if (!dil.en || !s) return s
  let r = onbellek.get(s)
  if (r === undefined) { const q = sade(s), c = /\p{L}|,/u.test(q) ? cevir(q) : null; r = c === null || c === q ? s : s.match(/^\s*/)![0] + c + (q ? s.match(/\s*$/)![0] : ''); if (onbellek.size > 6000) onbellek.clear(); onbellek.set(s, r) }
  return r
}
/** Devre metnindeki sözcüğün (özellik, seçenek, parça türü) gösterilecek hâli */
export const tb = (s: string) => dil.en ? belirtec(s) : s
