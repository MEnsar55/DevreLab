import { WIRE_COLORS } from '../dsl'
import { KESIT, kesitSec, type Guc } from '../guc'
import type { Netlist } from '../netlist'
import type { Pcb } from '../pcb/pcb'
import type { Circuit, Diag } from '../types'
import type { V3 } from './ag3'
import { acilariSec, cisimYap, type Agac, type Bulgu, type Cisim } from './carpisma'
import { BIRIM_POZ, donme, govdePozlari, ters, uygula, yerPozu, type Sistem, type Yer } from './sistem'
export interface Tel { nereden: string; nereye: string; renk: string; kesit: number; akim: number; dusum: number; volt?: number }
/** Bir kablo demeti: parça ile kart (ya da başka parça) arasındaki teller */
export interface Kablo { ad: string; hedef: string; teller: Tel[]; /** Düz yol, en uzun ve en kısa açıda (mm) */ uzun: number; kisa: number; uzunAci: Record<string, number>; /** Pay eklenmiş kesim boyu */ boy: number; cap: number; uc: [string, string]; hareketli: boolean; yol: V3[]; bukum?: number; istenen: number; /** Uçlar ve ara noktalar, bağlı oldukları gövdenin eksenlerinde */ dugum: Dugum[]; satir?: number }
export interface Dugum { govde: string; p: V3 }
export interface KabloYolu { ad: string; dugum: Dugum[]; hareketli: boolean; satir?: number }
const uz = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** Köşeye sığan en büyük bükülme yarıçapı */
const bukum = (a: V3, b: V3, c: V3) => { const u = uz(a, b), v = uz(b, c); if (u < 1e-6 || v < 1e-6) return Infinity; const k = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) + (b[2] - a[2]) * (c[2] - b[2])) / u / v, d = Math.acos(Math.max(-1, Math.min(1, k))); return d < 0.02 ? Infinity : Math.min(u, v) / 2 / Math.tan(d / 2) }
const merkez = (c: Cisim, ad: string): V3 => { const k = c.kutular.find(k => k.ad === ad && k.tur === 'parca') ?? c.kutular[0]; return ad === 'pcb' || c.ad !== 'pcb' ? k.m : [k.m[0], k.m[1], k.m[2]] }
/** Kapağın altına asılan parçanın kablosu arkasından çıkar: çerçevesinin dışına, aşağıya */
const arkasi = (S: Sistem, q: { y: Yer; c: Cisim }, ad: string): V3[] => { const m = merkez(q.c, ad); return S.govdeler.find(g => g.ad === q.y.govde)?.kapak ? [[m[0], m[1], -4]] : [] }
const yerel = (y: Yer, p: V3): Dugum => ({ govde: y.govde, p: uygula({ r: donme(y.don), t: y.p }, p) })
export function kablolariBul(S: Sistem, cc: Circuit, nl: Netlist, guc: Guc, pcb: Pcb | null): { kablolar: Kablo[]; diags: Diag[] } {
  const diags: Diag[] = [], C = S.yerler.map(y => ({ y, c: cisimYap(y.ad, cc, pcb) })).filter((q): q is { y: typeof q.y; c: Cisim } => !!q.c), kart = C.find(q => q.y.ad === 'pcb'), kablolar: Kablo[] = [], acilar = acilariSec(S), kok = (g: string): string => { const e = S.eklemler.find(x => x.bagli === g); return e ? e.ad + '/' + kok(e.govde) : '' }
  const D = (id: string) => cc.defs.get(id)!, renkOf = (n: number, w?: string) => { const N = nl.nets[n], r = Object.entries(WIRE_COLORS).find(([, v]) => v === w)?.[0]; return r ?? (N?.gnd ? 'siyah' : N?.volt !== undefined ? 'kirmizi' : ['sari', 'yesil', 'mavi', 'beyaz', 'turuncu', 'mor'][Math.abs(n) % 6]) }
  const telRenk = (a: string, p: string) => cc.wires.find(w => (w.a.c === a && w.a.p === p) || (w.b.c === a && w.b.p === p))?.color
  const kur = (A: typeof C[0], B: typeof C[0], bAd: string, uclar: { a: string; b: string; n: number; i: number; w?: string }[], ucA: string, ucB: string) => {
    if (!uclar.length) return; const T = S.kablolar.find(k => k.ad === A.y.ad), nok = (aci: Record<string, number>): V3[] => { const G = govdePozlari(S, aci), pa = uygula(yerPozu(A.y, G), merkez(A.c, A.y.ad)), pb = uygula(yerPozu(B.y, G), merkez(B.c, bAd)); return [pa, ...(T?.yol.length ? T.yol.map(q => uygula(G.get(q.govde) ?? G.get('sahne')!, q.p)) : [...arkasi(S, A, A.y.ad).map(p => uygula(yerPozu(A.y, G), p)), ...arkasi(S, B, bAd).map(p => uygula(yerPozu(B.y, G), p))]), pb] }, boy = (P: V3[]) => P.slice(1).reduce((s, q, i) => s + uz(P[i], q), 0)
    const govdeler = new Set([A.y.govde, B.y.govde, ...(T?.yol.map(q => q.govde) ?? [])].map(kok)), hareketli = govdeler.size > 1; let uzun = 0, kisa = Infinity, uzunAci: Record<string, number> = {}, bk = Infinity
    for (const a of hareketli ? acilar : [{}]) { const P = nok(a), L = boy(P); if (L > uzun) { uzun = L; uzunAci = a } kisa = Math.min(kisa, L); if (T?.yol.length) for (let i = 1; i + 1 < P.length; i++) bk = Math.min(bk, bukum(P[i - 1], P[i], P[i + 1])) }
    const L = Math.ceil((uzun * (1 + (T?.pay ?? S.ayar.pay) / 100) + 30) / 5) * 5, teller = uclar.map(u => { const v = nl.nets[u.n]?.volt ?? (nl.nets[u.n]?.gnd ? undefined : undefined), I = u.i, dus = (k: number) => 2 * L / 1000 * 0.0175 / k * I; let k = T?.kesit ?? Math.max(0.22, kesitSec(I)); const kay = v ?? Math.max(5, ...uclar.map(q => nl.nets[q.n]?.volt ?? 0)); if (!T?.kesit) while (dus(k) > kay * 0.03 && k < KESIT.at(-1)!) k = KESIT[KESIT.indexOf(k) + 1] ?? k; if (T?.kesit && I > T.kesit * 10) diags.push({ sev: 'uyari', kod: 'KABLO_INCE', msg: `${A.y.ad} kablosundan ${I.toFixed(1).replace('.', ',')} A geçebilir; ${String(T.kesit).replace('.', ',')} mm² ince.`, coz: `En az ${String(kesitSec(I)).replace('.', ',')} mm² kullan.`, line: T.satir, src: 'sistem', comps: [A.y.ad] }); if (dus(k) > kay * 0.05) diags.push({ sev: 'uyari', kod: 'KABLO_DUSUM', msg: `${A.y.ad} kablosunda ${dus(k).toFixed(2).replace('.', ',')} V düşüm olur.`, coz: 'Daha kalın kablo kullan ya da kaynağı yaklaştır.', src: 'sistem', comps: [A.y.ad] }); return { nereden: u.a, nereye: u.b, renk: renkOf(u.n, u.w), kesit: k, akim: I, dusum: dus(k), volt: v } })
    const cap = 1.2 * Math.sqrt(teller.reduce((s, t) => s + (2 * Math.sqrt(t.kesit / Math.PI) + 0.8) ** 2, 0)), istenen = cap * (hareketli ? 8 : 4)
    if (bk < istenen) diags.push({ sev: 'uyari', kod: 'KABLO_BUKUM', msg: `${A.y.ad} kablosu ${Math.round(bk)} mm yarıçapla bükülüyor; en az ${Math.round(istenen)} mm olmalı.`, neden: hareketli ? 'Eklemde sürekli bükülen kablo dar yarıçapta kısa sürede kopar.' : undefined, coz: 'Ara noktaları birbirinden uzaklaştır.', src: 'sistem', comps: [A.y.ad], line: T?.satir })
    kablolar.push({ ad: A.y.ad, hedef: bAd, teller, uzun, kisa, uzunAci, boy: L, cap, uc: [ucA, ucB], hareketli, yol: nok(Object.fromEntries(S.eklemler.map(e => [e.ad, e.su]))), bukum: bk === Infinity ? undefined : bk, istenen, dugum: [yerel(A.y, merkez(A.c, A.y.ad)), ...(T?.yol.length ? T.yol : [...arkasi(S, A, A.y.ad).map(p => yerel(A.y, p)), ...arkasi(S, B, bAd).map(p => yerel(B.y, p))]), yerel(B.y, merkez(B.c, bAd))], satir: T?.satir })
  }
  const ucTipi = (id: string) => { const f = pcb?.feet.find(f => f.c === id); return f?.kilif === 'klemens' ? 'yüksük' : 'dişi pin' }, akim = (c: string, p: string) => Math.abs(guc.pin.get(c + '.' + p) ?? 0)
  for (const A of C) { if (A.y.ad === 'pcb') continue; const id = A.y.ad, d = D(id), say = new Set<string>(), P = d.pins.filter(p => { const n = nl.at(id, p.n), k = p.g ?? p.n; if (n < 0 || say.has(k) || !nl.nets[n].pins.some(q => q.c !== id)) return false; say.add(k); return true })
    if (kart && pcb?.feet.some(f => f.c === id)) kur(A, kart, id, P.map(p => ({ a: `${id}.${p.n}`, b: `pcb ${pcb!.feet.find(f => f.c === id)!.ref}.${p.n}`, n: nl.at(id, p.n), i: akim(id, p.n), w: telRenk(id, p.n) })), 'parça ucu', ucTipi(id))
    else for (const B of C) if (B.y.ad > id && B.y.ad !== 'pcb') kur(A, B, B.y.ad, cc.wires.filter(w => (w.a.c === id && w.b.c === B.y.ad) || (w.b.c === id && w.a.c === B.y.ad)).map(w => { const [x, y] = w.a.c === id ? [w.a, w.b] : [w.b, w.a]; return { a: `${x.c}.${x.p}`, b: `${y.c}.${y.p}`, n: nl.at(x.c, x.p), i: akim(x.c, x.p), w: w.color } }), 'parça ucu', 'parça ucu') }
  return { kablolar, diags }
}
export const kesimListesi = (K: Kablo[], t: (s: string) => string = s => s): string => '\ufeff' + [t('Kablo;Nereden;Nereye;Renk;Kesit (mm²);Boy (mm);Uçlar;En yüksek akım (A);Gerilim düşümü (V)'), ...K.flatMap(k => k.teller.map(l => [k.ad, l.nereden, l.nereye, t(l.renk), String(l.kesit).replace('.', ','), k.boy, k.uc.map(t).join(' / '), l.akim.toFixed(2).replace('.', ','), l.dusum.toFixed(2).replace('.', ',')].join(';')))].join('\r\n')

/** Gövdenin malzemesinden geçen kablolar. Yol, uçlar ve ara noktalar arasında düz sayılır. */
export function kabloDuvar(S: Sistem, K: KabloYolu[], aglar: Map<string, Agac>): Bulgu[] {
  const o: Bulgu[] = [], hepsi = acilariSec(S), ad = Math.max(1, Math.ceil(hepsi.length / 60)), acilar = hepsi.filter((_, i) => i % ad === 0), su = Object.fromEntries(S.eklemler.map(e => [e.ad, e.su]))
  for (const k of K) for (const g of S.govdeler) { const ag = aglar.get(g.ad); if (!ag) continue; let en: { n: number; p: V3; aci: Record<string, number>; ic: V3 } | null = null
    for (const a of k.hareketli ? [su, ...acilar] : [su]) { const G = govdePozlari(S, a), T = ters(G.get(g.ad)!), P = k.dugum.map(d => uygula(G.get(d.govde) ?? BIRIM_POZ, d.p)), Y = P.map(p => uygula(T, p)); let n = 0, ilk: V3 | null = null
      for (let i = 1; i < Y.length; i++) { const v: V3 = [Y[i][0] - Y[i - 1][0], Y[i][1] - Y[i - 1][1], Y[i][2] - Y[i - 1][2]], L = Math.hypot(...v); if (L < 0.01) continue; const u: V3 = [v[0] / L, v[1] / L, v[2] / L], R = ag.isin(Y[i - 1], u, L); if (R.length) { n += R.length; ilk ??= [Y[i - 1][0] + u[0] * R[0], Y[i - 1][1] + u[1] * R[0], Y[i - 1][2] + u[2] * R[0]] } }
      if (ilk && (!en || (a !== su && en.aci !== su && n > en.n))) { en = { n, p: uygula(G.get(g.ad)!, ilk), aci: a, ic: ilk }; if (a === su) break } }
    if (en) { const s = (v: number) => String(Math.round(v)); o.push({ sev: 'uyari', kod: 'KABLO_DUVAR', msg: `${k.ad} kablosu ${g.ad} gövdesinin içinden geçiyor (gövdede ${en.ic.map(s).join(', ')}${en.aci === su || !S.eklemler.length ? '' : '; ' + Object.entries(en.aci).map(([e, v]) => `${e} ${s(v)}°`).join(', ')}).`, coz: 'Kabloya ara nokta ekle ya da gövdeye kablo deliği aç.', src: 'sistem', comps: [k.ad, g.ad], line: k.satir ?? S.yerler.find(y => y.ad === k.ad)?.satir, p: en.p, aci: en.aci }) } }
  return o
}
