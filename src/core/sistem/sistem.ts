import { norm } from '../registry'
import { suggest } from '../dsl'
import type { Circuit, Diag } from '../types'
import { BIRIM, type V3 } from './ag3'
/**
 * ```sistem bloğu: kartın, parçaların ve kabloların 3B gövdedeki yeri. Birim mm ve derece, z yukarı.
 * Gövdenin konumu ve dönmesi, bütün eklemler 0 iken sahnedeki yeridir; eklemin merkezi ve ekseni taşıyan gövdenin (govde=) kendi eksenlerindedir.
 * Bir parçanın konumu, tabanının ortasıdır; dönme bu noktanın çevresinde önce x, sonra y, sonra z ekseninde yapılır.
 */
export interface Govde { ad: string; dosya: string; /** Projede çizilen şeklin adı; dosyadan gelen gövdede yok */ sekil?: string; birim: string; /** STEP montajındaki tek parça */ parca?: string; saydam: number; renk?: string; gizli: boolean; kapak: boolean; konum: V3; don: V3; satir: number }
export interface Eklem { ad: string; govde: string; bagli: string; eksen: V3; merkez: V3; en: number; cok: number; su: number; servo?: string; /** Eksenin çevresinde denetlenmeyen yarıçap (mil, yatak) */ muaf: number; satir: number }
export interface Yer { ad: string; govde: string; p: V3; don: V3; satir: number }
export interface KabloTanim { ad: string; yol: { govde: string; p: V3 }[]; kesit?: number; pay?: number; satir: number }
export interface Sistem { govdeler: Govde[]; eklemler: Eklem[]; yerler: Yer[]; kablolar: KabloTanim[]; ayar: { bosluk: number; isi: number; pay: number }; diags: Diag[] }
/** Katı hareket: 3x3 dönme (satır satır) + öteleme */
export interface Poz { r: number[]; t: V3 }
export const BIRIM_POZ: Poz = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }
const D = Math.PI / 180
export const uygula = (p: Poz, v: V3): V3 => [p.r[0] * v[0] + p.r[1] * v[1] + p.r[2] * v[2] + p.t[0], p.r[3] * v[0] + p.r[4] * v[1] + p.r[5] * v[2] + p.t[1], p.r[6] * v[0] + p.r[7] * v[1] + p.r[8] * v[2] + p.t[2]]
export const carp = (a: Poz, b: Poz): Poz => ({ r: [0, 1, 2].flatMap(i => [0, 1, 2].map(k => a.r[i * 3] * b.r[k] + a.r[i * 3 + 1] * b.r[3 + k] + a.r[i * 3 + 2] * b.r[6 + k])), t: uygula(a, b.t) })
export const ters = (p: Poz): Poz => { const r = [p.r[0], p.r[3], p.r[6], p.r[1], p.r[4], p.r[7], p.r[2], p.r[5], p.r[8]]; return { r, t: uygula({ r, t: [0, 0, 0] }, [-p.t[0], -p.t[1], -p.t[2]]) } }
export const donme = ([x, y, z]: V3): number[] => { const a = Math.cos(x * D), b = Math.sin(x * D), c = Math.cos(y * D), d = Math.sin(y * D), e = Math.cos(z * D), f = Math.sin(z * D); return [e * c, e * d * b - f * a, e * d * a + f * b, f * c, f * d * b + e * a, f * d * a - e * b, -d, c * b, c * a] }
/** Dönme matrisinden x, y, z açıları */
export const acilar = (r: number[]): V3 => { const y = Math.asin(Math.max(-1, Math.min(1, -r[6]))); const g = Math.abs(r[6]) > 0.99999; return [g ? 0 : Math.atan2(r[7], r[8]) / D, y / D, (g ? Math.atan2(-r[1], r[4]) : Math.atan2(r[3], r[0])) / D] }
export const eksenDonme = (e: V3, aci: number): number[] => { const L = Math.hypot(...e) || 1, [x, y, z] = e.map(q => q / L), c = Math.cos(aci * D), s = Math.sin(aci * D), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c] }
const EN: Record<string, string> = { body: 'govde', joint: 'eklem', cable: 'kablo', setting: 'ayar', file: 'dosya', unit: 'birim', part: 'parca', opacity: 'saydam', color: 'renk', hidden: 'gizli', lid: 'kapak', child: 'bagli', axis: 'eksen', center: 'merkez', angle: 'aci', now: 'su', rot: 'don', path: 'yol', section: 'kesit', slack: 'pay', clearance: 'bosluk', heat: 'isi', yes: 'evet', no: 'hayir', position: 'konum', pos: 'konum', exempt: 'muaf', shape: 'sekil' }
/** Her satır türünün ayarları */
const AYAR: Record<string, string[]> = { govde: ['dosya', 'parca', 'sekil', 'birim', 'saydam', 'renk', 'gizli', 'kapak', 'konum', 'don'], eklem: ['govde', 'bagli', 'eksen', 'merkez', 'aci', 'su', 'servo', 'muaf'], kablo: ['yol', 'kesit', 'pay'], ayar: ['bosluk', 'isi', 'pay'], yer: ['don'] }
const RENKLER: Record<string, string> = { mavi: '#5b8fc7', kirmizi: '#c75b5b', yesil: '#6aa86f', sari: '#d1b04a', turuncu: '#d18a4a', mor: '#9a76bd', gri: '#8f979f', siyah: '#33373c', beyaz: '#e4e6e8', blue: '#5b8fc7', red: '#c75b5b', green: '#6aa86f', yellow: '#d1b04a', orange: '#d18a4a', purple: '#9a76bd', gray: '#8f979f', black: '#33373c', white: '#e4e6e8' }
const tr = (s: string) => EN[s] ?? s
/** sekiller: projedeki şekil adları; verilirse dosyası da şekli de olmayan gövde söylenir */
export function sistemCoz(src: string, cc?: Circuit, sekiller?: string[]): Sistem {
  const S: Sistem = { govdeler: [], eklemler: [], yerler: [], kablolar: [], ayar: { bosluk: 0, isi: 3, pay: 10 }, diags: [] }, L = src.split('\n')
  const err = (line: number, msg: string, coz?: string, sev: Diag['sev'] = 'hata') => S.diags.push({ sev, kod: 'SISTEM', msg, coz, line, src: 'sistem' })
  const v3 = (s: string | undefined, ln: number, ne: string): V3 | null => { const p = (s ?? '').split(',').map(Number); if (p.length === 3 && s && p.every(Number.isFinite)) return p as V3; err(ln, `${ne}: "${s ?? ''}" üç sayı olmalı.`, 'Örnek: 12,40,8'); return null }
  const noktalar: [Sistem['kablolar'][0], string, number][] = []
  L.forEach((raw, i) => {
    const s = raw.replace(/(^|\s)(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/, '').trim(), ln = i + 1; if (!s) return
    const tok = s.match(/[^\s="]+="[^"]*"|"[^"]*"|\S+/g)!, kv: Record<string, string> = {}, duz: string[] = []; for (const t of tok) { const e = t.indexOf('='); if (e > 0) kv[tr(norm(t.slice(0, e)))] = t.slice(e + 1).replace(/^"|"$/g, ''); else duz.push(t.replace(/^"|"$/g, '')) }
    const k = tr(norm(duz[0] ?? '')), evet = (x?: string) => !!x && /^(evet|yes|true|1)$/i.test(x), tur = duz[1] === '@' ? 'yer' : k
    // yanlış yazılan ayar sessizce geçilmez
    if (AYAR[tur]) for (const t of tok) { const e = t.indexOf('='); if (e <= 0) continue; const yz = t.slice(0, e), a = tr(norm(yz)), v = t.slice(e + 1).replace(/^"|"$/g, ''); if (!AYAR[tur].includes(a)) { const g = suggest(yz, [...AYAR[tur], ...Object.keys(EN).filter(q => AYAR[tur].includes(EN[q]))]); err(ln, `"${yz}" ayarı yok.`, g ? `Bunu mu demek istedin: ${g}` : `Bu satırın ayarları: ${AYAR[tur].join(', ')}`, 'uyari') } else if ((a === 'gizli' || a === 'kapak') && !/^(evet|hayir|hayır|yes|no|true|false|1|0)$/i.test(v)) err(ln, `Anlaşılamadı: "${t}"`, 'evet ya da hayir yaz.', 'uyari'); else if (a === 'renk' && !/^#[0-9a-f]{6}$/i.test(v) && !RENKLER[norm(v)]) err(ln, `Anlaşılamadı: "${t}"`, 'Örnek: renk=#8fa6bd ya da renk=mavi', 'uyari'); else if ((['saydam', 'su', 'muaf', 'kesit'].includes(a) || (a === 'pay' && tur === 'kablo')) && !Number.isFinite(parseFloat(v))) err(ln, `"${v}" sayı değil.`, undefined, 'uyari') }
    if (AYAR[tur] && tur !== 'ayar' && duz.length > (tur === 'yer' ? 4 : 2)) err(ln, `Fazladan yazı: "${duz.slice(tur === 'yer' ? 4 : 2).join(' ')}"`, 'Ayarlar ad=değer biçiminde, boşluksuz yazılır.', 'uyari')
    if (k === 'govde' && duz.length >= 2 && tur !== 'yer') { const b = norm(kv.birim ?? 'mm'); const sekil = kv.dosya ? undefined : kv.sekil ?? duz[1]; if (sekil && sekiller && !sekiller.includes(sekil)) { const o = suggest(sekil, sekiller); err(ln, `${duz[1]} gövdesinin dosyası ya da şekli yok.`, o ? `Bunu mu demek istedin: ${o}` : 'Örnek: govde kol dosya=onkol.stl birim=mm. Kendin çizmek için aynı ada bir sekil bloğu yaz.') } if (!BIRIM[b]) return err(ln, `"${kv.birim}" birimi bilinmiyor.`, 'Birimler: mm, cm, m, inc'); if (S.govdeler.some(g => g.ad === duz[1])) return err(ln, `"${duz[1]}" gövdesi iki kez yazılmış.`); const sd = Number(kv.saydam ?? 0.35), ko = kv.konum !== undefined ? v3(kv.konum, ln, 'konum') : [0, 0, 0] as V3, dn = kv.don !== undefined ? v3(kv.don, ln, 'don') : [0, 0, 0] as V3; S.govdeler.push({ ad: duz[1], dosya: kv.dosya ?? '', sekil, birim: b, parca: kv.parca, saydam: Number.isFinite(sd) ? Math.min(1, Math.max(0.05, sd)) : 0.35, renk: /^#[0-9a-f]{6}$/i.test(kv.renk ?? '') ? kv.renk : RENKLER[norm(kv.renk ?? '')], gizli: evet(kv.gizli), kapak: evet(kv.kapak), konum: ko ?? [0, 0, 0], don: dn ?? [0, 0, 0], satir: ln }) }
    else if (k === 'eklem' && duz.length >= 2 && tur !== 'yer') { const e = v3(kv.eksen ?? '0,0,1', ln, 'eksen'), m = v3(kv.merkez ?? '0,0,0', ln, 'merkez'), a = (kv.aci ?? '0..90').match(/^(-?[\d.]+)\.\.(-?[\d.]+)$/); if (!e || !m) return; if (!a) return err(ln, `Açı aralığı anlaşılamadı: "${kv.aci}"`, 'Örnek: aci=0..120'); if (!Math.hypot(...e)) return err(ln, 'Eksen sıfır olamaz.', 'Örnek: eksen=0,1,0'); const en = Math.min(+a[1], +a[2]), cok = Math.max(+a[1], +a[2]); S.eklemler.push({ ad: duz[1], govde: kv.govde ?? '', bagli: kv.bagli ?? '', eksen: e, merkez: m, en, cok, su: Math.min(cok, Math.max(en, Number(kv.su ?? en) || 0)), servo: kv.servo, muaf: Math.max(0, parseFloat(kv.muaf ?? '0') || 0), satir: ln }) }
    else if (k === 'kablo' && duz.length >= 2 && tur !== 'yer') { const q: KabloTanim = { ad: duz[1], yol: [], kesit: Number(kv.kesit) || undefined, pay: kv.pay ? parseFloat(kv.pay) : undefined, satir: ln }; S.kablolar.push(q); if (kv.yol) for (const n of kv.yol.split(';').filter(Boolean)) noktalar.push([q, n, ln]) }
    else if (k === 'ayar') { for (const a of ['bosluk', 'isi', 'pay'] as const) if (kv[a] !== undefined) { const v = parseFloat(kv[a]); if (v >= 0) S.ayar[a] = v; else err(ln, `"${kv[a]}" sayı değil.`) } }
    else if (duz[1] === '@' && duz.length >= 4) { const p = v3(duz[3], ln, 'konum'), d = kv.don ? v3(kv.don, ln, 'don') : [0, 0, 0] as V3; if (p && d) { if (S.yerler.some(y => y.ad === duz[0])) return err(ln, `"${duz[0]}" iki kez yerleştirilmiş.`); S.yerler.push({ ad: duz[0], govde: duz[2], p, don: d, satir: ln }) } }
    else err(ln, `Satır anlaşılamadı: "${s}"`, 'Örnekler: govde kol dosya=onkol.stl | pcb @ kol 12,40,8 don=0,90,0 | eklem dirsek govde=kol bagli=ust eksen=0,1,0 aci=0..120')
  })
  const G = new Set(S.govdeler.map(g => g.ad)), bak = (g: string, ln: number) => { if (G.has(g) || (g === 'sahne')) return; const o = suggest(g, G); err(ln, `"${g}" adında bir gövde yok.`, o ? `Bunu mu demek istedin: ${o}` : 'Önce tanımla: govde kol dosya=onkol.stl') }
  for (const [q, n, ln] of noktalar) { const m = n.match(/^(?:([^:]+):)?(.+)$/)!, p = v3(m[2], ln, 'yol'); if (p) q.yol.push({ govde: m[1] ?? S.govdeler[0]?.ad ?? 'sahne', p }); if (m[1]) bak(m[1], ln) }
  const ebeveyn = new Set<string>(); for (const e of S.eklemler) { bak(e.govde, e.satir); bak(e.bagli, e.satir); if (e.govde === e.bagli || ebeveyn.has(e.bagli)) err(e.satir, `"${e.bagli}" gövdesi iki ekleme bağlı ya da kendine bağlı.`, 'Her gövde en çok bir eklemle taşınır.'); ebeveyn.add(e.bagli) }
  for (const e of S.eklemler) { let g: string | undefined = e.govde; for (let i = 0; g && i <= S.eklemler.length; i++) { g = S.eklemler.find(x => x.bagli === g)?.govde; if (i === S.eklemler.length) { err(e.satir, 'Eklemler halka oluşturuyor.'); S.eklemler = []; return S } } }
  for (const y of S.yerler) bak(y.govde, y.satir)
  if (cc) for (const e of S.eklemler) if (e.servo && !cc.comps.some(c => c.id === e.servo)) { const o = suggest(e.servo, cc.comps.map(c => c.id)); err(e.satir, `Devrede "${e.servo}" adında bir parça yok.`, o ? `Bunu mu demek istedin: ${o}` : undefined, 'uyari') }
  if (cc) { const ids = new Set(cc.comps.map(c => c.id)); for (const y of S.yerler) if (y.ad !== 'pcb' && !ids.has(y.ad)) { const o = suggest(y.ad, ids); err(y.satir, `Devrede "${y.ad}" adında bir parça yok.`, o ? `Bunu mu demek istedin: ${o}` : undefined, 'uyari') } for (const k of S.kablolar) if (!ids.has(k.ad)) err(k.satir, `Devrede "${k.ad}" adında bir parça yok.`, undefined, 'uyari') }
  return S
}
/** Gövdenin bütün eklemler 0 iken sahnedeki yeri */
export const govdeYeri = (S: Sistem, ad: string): Poz => { const g = S.govdeler.find(q => q.ad === ad); return g ? { r: donme(g.don), t: g.konum } : BIRIM_POZ }
/** Eklemin taşıyan gövdeye göre dönmesi */
export const eklemPozu = (e: Eklem, aci: number): Poz => { const r = eksenDonme(e.eksen, aci), m = e.merkez, q = uygula({ r, t: [0, 0, 0] }, m); return { r, t: [m[0] - q[0], m[1] - q[1], m[2] - q[2]] } }
/** Gövdelerin verilen eklem açılarındaki yeri. Bağlı gövde, açı 0 iken kendi konum ve dönmesinde takılı durur. */
export function govdePozlari(S: Sistem, aci: Record<string, number> = {}): Map<string, Poz> {
  const o = new Map<string, Poz>([['sahne', BIRIM_POZ]]), git = (g: string, d = 0): Poz => { const v = o.get(g); if (v) return v; const e = S.eklemler.find(x => x.bagli === g); let p = govdeYeri(S, g); if (e && d < 50) p = carp(git(e.govde, d + 1), carp(eklemPozu(e, aci[e.ad] ?? e.su), carp(ters(govdeYeri(S, e.govde)), p))); o.set(g, p); return p }
  for (const g of S.govdeler) git(g.ad); return o
}
export const yerPozu = (y: Yer, G: Map<string, Poz>): Poz => carp(G.get(y.govde) ?? BIRIM_POZ, { r: donme(y.don), t: y.p })
const sf = (v: number) => String(+v.toFixed(2) || 0), n3 = (v: V3) => v.map(sf).join(',')
export const yerSatiri = (y: Pick<Yer, 'ad' | 'govde' | 'p' | 'don'>) => `${y.ad} @ ${y.govde} ${n3(y.p)}${y.don.some(d => Math.abs(d) > 0.005) ? ` don=${n3(y.don)}` : ''}`
/** Parçanın satırını değiştirir ya da ekler; diğer satırlar ve açıklamalar yerinde kalır */
export function yerYaz(src: string, y: Pick<Yer, 'ad' | 'govde' | 'p' | 'don'>): string { const S = sistemCoz(src), v = S.yerler.find(q => q.ad === y.ad), L = src.split('\n'); if (!v) return (src.trimEnd() ? src.trimEnd() + '\n' : '') + yerSatiri(y); const ac = L[v.satir - 1].match(/\s+(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/)?.[0] ?? ''; L[v.satir - 1] = yerSatiri(y) + ac; return L.join('\n') }
/** Kablonun ara noktalarını yazar; satırı yoksa ekler, nokta kalmayınca yol ayarını siler */
export function yolYaz(src: string, ad: string, yol: { govde: string; p: V3 }[]): string { const k = sistemCoz(src).kablolar.find(q => q.ad === ad), y = yol.map(q => `${q.govde}:${n3(q.p)}`).join(';'); return k ? ayarYaz(src, k.satir, 'yol', y || null) : y ? (src.trimEnd() ? src.trimEnd() + '\n' : '') + `kablo ${ad} yol=${y}` : src }
export function satirSil(src: string, satir: number) { const L = src.split('\n'); L.splice(satir - 1, 1); return L.join('\n') }
/** Bir satırdaki ayarı değiştirir (saydam, gizli, su …); değer null ise siler */
export function ayarYaz(src: string, satir: number, k: string, v: string | null) { const L = src.split('\n'), ac = L[satir - 1].match(/\s+(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/)?.[0] ?? '', s = L[satir - 1].slice(0, L[satir - 1].length - ac.length), re = new RegExp(`\\s+(?:${[k, ...Object.keys(EN).filter(e => EN[e] === k)].join('|')})=("[^"]*"|\\S+)`, 'i'); L[satir - 1] = re.test(s) ? s.replace(re, v === null ? '' : ` ${k}=${v}`) : (v === null ? s : s.trimEnd() + ` ${k}=${v}`); L[satir - 1] += ac; return L.join('\n') }

/** Gövdenin yeni yerini satırına yazar */
export function govdeYaz(src: string, ad: string, konum: V3, dn: V3): string { const g = sistemCoz(src).govdeler.find(q => q.ad === ad); if (!g) return src; const s = ayarYaz(src, g.satir, 'konum', konum.some(v => Math.abs(v) > 0.005) ? n3(konum) : null); return ayarYaz(s, g.satir, 'don', dn.some(v => Math.abs(v) > 0.005) ? n3(dn) : null) }
/** Sahnede W yerinde görünen gövdenin, bütün eklemler 0 iken yazılacak konumu ve dönmesi */
export function govdeYeriBul(S: Sistem, ad: string, aci: Record<string, number>, W: Poz): { konum: V3; don: V3 } { const e = S.eklemler.find(x => x.bagli === ad), y = e ? carp(ters(carp(govdePozlari(S, aci).get(e.govde) ?? BIRIM_POZ, carp(eklemPozu(e, aci[e.ad] ?? e.su), ters(govdeYeri(S, e.govde))))), W) : W; return { konum: y.t, don: acilar(y.r) } }
