import { ozelAd, suggest } from './dsl'
import { fizikOf } from './fizik'
import type { Guc } from './guc'
import type { Netlist } from './netlist'
import { fmtVal, SERVO } from './parts'
import { norm } from './registry'
import type { Circuit, Comp, Diag, PartDef } from './types'
/**
 * ```malzeme bloğu: gerçek ürün seçimleri.
 *   v1 = "1/4 selenoid vana 24V" 265.47 TL magaza=ornek.com tarih=2026-12-24
 *   esp = elimde
 *   ek "PE hortum 1/4, 5 m" 100 TL adet=2 tahmin
 */
export interface Secim { ad: string; ek: boolean; urun: string; fiyat?: number; para: string; magaza?: string; tarih?: string; adet: number; elimde: boolean; tahmin: boolean; satir: number }
const EN: Record<string, string> = { have: 'elimde', owned: 'elimde', extra: 'ek', estimate: 'tahmin', shop: 'magaza', date: 'tarih', qty: 'adet', price: 'fiyat', product: 'urun' }, tr = (s: string) => EN[s] ?? s
export function malzemeCoz(src: string, cc?: Circuit): { secimler: Secim[]; diags: Diag[] } {
  const secimler: Secim[] = [], diags: Diag[] = [], err = (line: number, msg: string, coz?: string, sev: Diag['sev'] = 'hata') => diags.push({ sev, kod: 'MALZEME', msg, coz, line, src: 'malzeme' }), ids = new Set([...(cc?.comps.map(c => c.id) ?? []), 'pcb'])
  src.split('\n').forEach((raw, i) => {
    const ln = i + 1; let s = raw.trim(); if (!s || /^(#|\/\/)/.test(s)) return; const q: Secim = { ad: '', ek: false, urun: '', para: 'TL', adet: 1, elimde: false, tahmin: false, satir: ln }; let m = s.match(/^(ek|extra)\s+"([^"]+)"\s*/i)
    if (m) { q.ek = true; q.ad = q.urun = m[2]; s = s.slice(m[0].length) } else if ((m = s.match(/^([\p{L}_][\p{L}\w-]*)\s*=\s*(?:"([^"]*)"\s*)?/u))) { q.ad = m[1]; q.urun = m[2] ?? ''; s = s.slice(m[0].length) } else return err(ln, `Satır anlaşılamadı: "${raw.trim()}"`, 'Örnekler: v1 = "24V vana" 265.47 TL magaza=ornek.com | esp = elimde | ek "M3 vida" 40 TL')
    for (const t of s.replace(/(^|\s)(#|\/\/).*$/, '').match(/[^\s=]+="[^"]*"|\S+/g) ?? []) { const e = t.indexOf('='), k = tr(norm(e > 0 ? t.slice(0, e) : t)), v = e > 0 ? t.slice(e + 1).replace(/^"|"$/g, '') : ''
      if (e > 0) { if (k === 'magaza') q.magaza = v; else if (k === 'tarih') { if (/^\d{4}-\d\d-\d\d$/.test(v)) q.tarih = v; else err(ln, `Tarih anlaşılamadı: "${v}"`, 'Biçim: tarih=2026-12-24', 'uyari') } else if (k === 'adet' && +v > 0) q.adet = +v; else err(ln, `"${t}" anlaşılamadı.`, 'Ayarlar: magaza, tarih, adet', 'uyari') }
      else if (k === 'elimde') q.elimde = true; else if (k === 'tahmin') q.tahmin = true; else if (/^(tl|try|₺|usd|\$|eur|€)$/i.test(t)) q.para = /^(tl|try|₺)$/i.test(t) ? 'TL' : /^(usd|\$)$/i.test(t) ? 'USD' : 'EUR'
      else { const f = sayi(t); if (f === null) err(ln, `"${t}" anlaşılamadı.`, 'Fiyat örneği: 265.47 TL', 'uyari'); else q.fiyat = f } }
    if (!q.ek && cc && !ids.has(q.ad)) { const g = suggest(q.ad, ids); err(ln, `Devrede "${q.ad}" adında bir parça yok.`, g ? `Bunu mu demek istedin: ${g}` : 'Devrede olmayan kalemler için: ek "M3 vida" 40 TL', 'uyari') } secimler.push(q)
  })
  return { secimler, diags }
}
/** 1.265,47 · 1265.47 · 265,4 · 100TL */
const sayi = (s: string): number | null => { s = s.replace(/(tl|₺)$/i, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? +s : null }
export interface Kalem { adlar: string[]; tur: string; ad: string; deger: string; kilif: string; adet: number; secim?: Secim; muadil: string[] }
export interface Liste { kalemler: Kalem[]; ek: Secim[]; /** Alınacakların toplamı, para birimine göre */ toplam: Record<string, number>; fiyatsiz: number; tahminli: number; elde: number; diags: Diag[] }
const deger = (c: Comp, d: PartDef) => { const v = c.props.deger ?? c.props.gerilim, p = c.props.deger !== undefined ? d.props.deger : d.props.gerilim; return [c.props.model, typeof v === 'number' ? fmtVal(v, p?.birim) : v, c.props.akim !== undefined && typeof c.props.akim === 'number' ? fmtVal(c.props.akim, 'A') : undefined].filter(Boolean).join(' ') }
/** Aynı işi gören parçalar: [ad, tür, en yüksek gerilim V, sürekli akım A] */
const M: [string, string[], number, number][] = [
  ['IRLZ44N', ['nmos'], 55, 30], ['IRLB8721', ['nmos'], 30, 40], ['IRLZ34N', ['nmos'], 55, 20], ['AO3400 (SOT-23)', ['nmos'], 30, 4], ['IRLML6344 (SOT-23)', ['nmos'], 30, 4], ['IRF9540', ['pmos'], 100, 15], ['AO3401 (SOT-23)', ['pmos'], 30, 3],
  ['1N4007', ['diyot'], 1000, 1], ['1N5408', ['diyot'], 1000, 3], ['1N5819', ['schottky', 'diyot'], 40, 1], ['1N5822', ['schottky', 'diyot'], 40, 3], ['SB560', ['schottky', 'diyot'], 60, 5], ['SS34 (SMD)', ['schottky'], 40, 3],
  ['2N2222', ['npn'], 40, 0.6], ['BC337', ['npn'], 45, 0.5], ['BD139', ['npn'], 80, 1.2], ['TIP122', ['npn'], 100, 4], ['2N2907', ['pnp'], 40, 0.6], ['BD140', ['pnp'], 80, 1.2], ['TIP127', ['pnp'], 100, 4],
  ['LM2596 modülü', ['lm2596', '7805'], 40, 2], ['MP1584 modülü (22x17 mm)', ['lm2596', '7805'], 28, 2], ['XL4015 modülü', ['lm2596', 'xl4015'], 36, 5], ['XL4016 modülü', ['lm2596', 'xl4015'], 36, 8], ['Mini360 (17x11 mm)', ['lm2596', '7805'], 23, 1.2], ['7805', ['7805'], 25, 1], ['MT3608 modülü', ['mt3608'], 24, 1.2], ['XL6009 modülü', ['mt3608'], 32, 2],
  ['L298N modülü', ['l298n', 'l293d'], 46, 2], ['TB6612FNG', ['tb6612', 'l293d', 'drv8833', 'l9110s', 'l298n'], 13.5, 1.2], ['DRV8833', ['drv8833', 'tb6612', 'l9110s'], 10.8, 1.5], ['BTS7960 modülü', ['l298n'], 27, 20], ['A4988', ['a4988'], 35, 1], ['DRV8825', ['a4988'], 45, 1.5], ['TMC2209', ['a4988'], 28, 1.4],
]
export function muadil(c: Comp, cc: Circuit, nl: Netlist, g: Guc): string[] {
  const d = cc.defs.get(c.id)!, V = Math.max(0, ...d.pins.map(p => nl.nets[nl.at(c.id, p.n)]?.volt ?? 0)), I = Math.max(0, ...d.pins.map(p => Math.abs(g.pin.get(c.id + '.' + p.n) ?? 0)))
  if (d.id === 'servo') { const s = SERVO[c.props.model], v = nl.nets[nl.at(c.id, 'VCC')]?.volt ?? 5, F = fizikOf(d, c.props); return Object.entries(SERVO).filter(([k, x]) => k !== c.props.model && x.tork >= s.tork && v >= x.v[0] && v <= x.v[1]).map(([k, x]) => { const y = fizikOf(d, { model: k }); return `${k} (${x.tork} kg·cm, ${y.en}x${y.boy}x${y.yukseklik} mm${y.en > F.en + 2 ? ', daha büyük' : ''})` }) }
  return M.filter(([, t, v, a]) => t.includes(d.id) && v >= V * 1.2 && a >= I).map(([ad, , v, a]) => `${ad} (${v} V, ${String(a).replace('.', ',')} A)`)
}
export function malzemeListesi(src: string, cc: Circuit, nl: Netlist, g: Guc): Liste {
  const { secimler, diags } = malzemeCoz(src, cc), S = new Map(secimler.filter(s => !s.ek).map(s => [s.ad, s])), K = new Map<string, Kalem>()
  for (const c of cc.comps) { const d = cc.defs.get(c.id)!, s = S.get(c.id), v = deger(c, d), kl = String(c.props.kilif ?? ''), k = [d.id, v, kl, s ? [s.urun, s.fiyat, s.para, s.magaza, s.elimde].join('|') : ''].join('\u0001'), e = K.get(k); if (e) { e.adlar.push(c.id); e.adet += s?.adet ?? 1 } else K.set(k, { adlar: [c.id], tur: ozelAd(d.id), ad: d.ad, deger: v, kilif: kl, adet: s?.adet ?? 1, secim: s, muadil: muadil(c, cc, nl, g) }) }
  const p = S.get('pcb'); if (p) K.set('pcb', { adlar: ['pcb'], tur: 'pcb', ad: 'PCB', deger: '', kilif: '', adet: p.adet, secim: p, muadil: [] })
  const kalemler = [...K.values()], ek = secimler.filter(s => s.ek), toplam: Record<string, number> = {}; let fiyatsiz = 0, tahminli = 0, elde = 0
  for (const [s, n] of [...kalemler.map(k => [k.secim, k.adet] as const), ...ek.map(e => [e, e.adet] as const)]) { if (s?.elimde) { elde++; continue } if (s?.fiyat === undefined) { fiyatsiz++; continue } toplam[s.para] = +((toplam[s.para] ?? 0) + s.fiyat * n).toFixed(2); if (s.tahmin) tahminli++ }
  return { kalemler, ek, toplam, fiyatsiz, tahminli, elde, diags }
}
const tirn = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`
export function malzemeCsv(L: Liste, t: (s: string) => string = s => s): string { const n = (v?: number) => v === undefined ? '' : v.toFixed(2).replace('.', ','), r = (ad: string, urun: string, adet: number, s?: Secim) => [ad, urun, adet, n(s?.fiyat), s?.fiyat === undefined ? '' : n(s.elimde ? 0 : s.fiyat * adet), s?.para ?? '', s?.magaza ?? '', s?.tarih ?? '', s?.elimde ? t('elimde') : s?.tahmin ? t('tahmin') : ''].map(tirn).join(';'); return '\ufeff' + [t('Parça;Ürün;Adet;Birim fiyat;Tutar;Para;Mağaza;Fiyat tarihi;Not'), ...L.kalemler.map(k => r(k.adlar.join(', '), k.secim?.urun || [t(k.ad), k.deger, ['modul', 'pin'].includes(k.kilif) ? '' : k.kilif].filter(Boolean).join(' '), k.adet, k.secim)), ...L.ek.map(e => r('', e.urun, e.adet, e)), ...Object.entries(L.toplam).map(([p, v]) => ['', t('Alınacakların toplamı'), '', '', n(v), p, '', '', ''].map(tirn).join(';'))].join('\r\n') }
/** Bir parçanın seçimini satır olarak yazar ya da değiştirir */
export function secimYaz(src: string, s: Pick<Secim, 'ad' | 'ek' | 'urun' | 'fiyat' | 'para' | 'magaza' | 'tarih' | 'adet' | 'elimde' | 'tahmin'>): string {
  const q = (x: string) => x.replace(/"/g, "'"), y = [s.ek ? `ek "${q(s.urun)}"` : `${s.ad} =${s.urun ? ` "${q(s.urun)}"` : ''}`, s.fiyat !== undefined ? `${s.fiyat} ${s.para}` : '', s.magaza ? `magaza=${/\s/.test(s.magaza) ? `"${q(s.magaza)}"` : s.magaza}` : '', s.tarih ? 'tarih=' + s.tarih : '', s.adet !== 1 ? 'adet=' + s.adet : '', s.elimde ? 'elimde' : '', s.tahmin ? 'tahmin' : ''].filter(Boolean).join(' '), bos = !s.ek && !s.urun && s.fiyat === undefined && !s.magaza && !s.tarih && s.adet === 1 && !s.elimde && !s.tahmin
  const e = malzemeCoz(src).secimler.find(x => x.ek === s.ek && x.ad === s.ad), L = src.split('\n'); if (e) { bos ? L.splice(e.satir - 1, 1) : L[e.satir - 1] = y; return L.join('\n') } return bos ? src : (src.trimEnd() ? src.trimEnd() + '\n' : '') + y
}
