/**
 * Karttan al: gövdenin içindeki kartın ve parçaların gövdeden istediği delikler, ayaklar ve pencereler.
 * Elle ölçmeye gerek kalmasın diye her biri hazır bir şekil satırı olarak verilir; yeri kartın o anki yerinden hesaplanır.
 */
import type { Circuit } from '../types'
import type { Pcb } from '../pcb/pcb'
import type { V3 } from './ag3'
import { Agac, cisimYap } from './carpisma'
import { yuzCerceve } from './kati'
import type { Yuz } from './sekil'
import { acilar, BIRIM_POZ, carp, govdePozlari, ters, uygula, yerPozu, type Poz, type Sistem } from './sistem'
export interface Istek { /** Parça ve özelliği */ ad: string; ne: 'soket' | 'ekran' | 'vida' | 'kablo' | 'destek'; satir: string; /** Gövdede bu yer zaten hazır */ var: boolean }
const n = (v: number) => String(+v.toFixed(2) || 0), YUZ: [Yuz, V3][] = [['sag', [1, 0, 0]], ['sol', [-1, 0, 0]], ['arka', [0, 1, 0]], ['on', [0, -1, 0]], ['ust', [0, 0, 1]], ['alt', [0, 0, -1]]]
const vidaSec = (r: number) => r >= 2 ? 'M4' : r >= 1.45 ? 'M3' : r >= 1.2 ? 'M2.5' : 'M2', ic = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export function karttanAl(S: Sistem, cc: Circuit, pcb: Pcb | null, govde: string, ag: Agac, aci: Record<string, number> = {}): Istek[] {
  const G = govdePozlari(S, aci), T = ters(G.get(govde) ?? BIRIM_POZ), o: Istek[] = [], s = { a: ag.s.a, b: ag.s.b }, konan = new Set(S.yerler.map(y => y.ad)), derin = Math.hypot(...s.a.map((v, i) => s.b[i] - v)) + 5
  for (const y of S.yerler) {
    const c = cisimYap(y.ad, cc, pcb); if (!c) continue; const M: Poz = carp(T, yerPozu(y, G)), yon = (v: V3): V3 => { const p = uygula(M, v), q = uygula(M, [0, 0, 0]); return p.map((x, i) => x - q[i]) as V3 }, kart = c.kutular.find(k => k.tur === 'kart') ?? c.kutular[0], ad = (q: string) => y.ad === 'pcb' ? q : y.ad
    /** Yöne en yakın yüz; eğik duran parçaya pencere açılmaz */
    const yuzu = (d: V3): Yuz | null => YUZ.find(([, v]) => ic(v, d) > 0.94)?.[0] ?? null, yuzde = (f: Yuz, p: V3): [number, number] => { const C = yuzCerceve(f, s), q = p.map((v, i) => v - C[12 + i]) as V3; return [ic(q, C.slice(0, 3) as V3), ic(q, C.slice(4, 7) as V3)] }, boyu = (f: Yuz, h: V3): [number, number] => { const C = yuzCerceve(f, s), e = [yon([h[0], 0, 0]), yon([0, h[1], 0]), yon([0, 0, h[2]])], t = (u: V3) => 2 * e.reduce((m, v) => m + Math.abs(ic(v, u)), 0); return [t(C.slice(0, 3) as V3), t(C.slice(4, 7) as V3)] }
    const pencere = (ne: Istek['ne'], isim: string, bas: V3, d: V3, h: V3, tur = 'pencere') => { const D = yon(d), f = yuzu(D); if (!f) return; const p = uygula(M, bas), H = ag.isin(p, D, derin); const [u, v] = yuzde(f, p), [en, yu] = boyu(f, h); if (!H.length) { if (ne !== 'kablo') o.push({ ad: isim, ne, satir: '', var: true }); return } o.push({ ad: isim, ne, var: false, satir: (tur === 'delik' ? `delik ${n(en)}` : tur === 'izgara' ? `izgara ${n(en)},${n(yu)} tur=cizgi cap=2` : `pencere ${n(en)},${n(yu)} yuvarla=1`) + ` yuz=${f} @ ${n(u)},${n(v)} # ${isim}` }) }
    for (const k of c.soketler) { const X = kart.h[0], Y = kart.h[1], t = [[k.m[0] + k.h[0] - X, [1, 0, 0]], [k.h[0] - k.m[0] - X, [-1, 0, 0]], [k.m[1] + k.h[1] - Y, [0, 1, 0]], [k.h[1] - k.m[1] - Y, [0, -1, 0]]] as [number, V3][], [tas, d] = t.sort((a, b) => b[0] - a[0])[0]; if (tas < 0.5) continue; const e = d[0] ? 0 : 1, bas = [...k.m] as V3; bas[e] = d[e] * (e ? Y : X) - d[e] * 0.5; const h = k.h.map((v, i) => i === e ? 0 : v + 0.5) as V3; pencere('soket', `${ad(k.ad)} ${k.etiket ?? ''}`.trim(), bas, d, h) }
    for (const a of c.acik) pencere('ekran', ad(a.ad), [a.p[0], a.p[1], a.ust - 0.5], [0, 0, 1], [a.b[0] / 2, a.b[1] / 2, 0], a.tur)
    for (const k of c.kablo) if (!konan.has(k.ad)) { const Y4 = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as V3[]).map(d => [ag.isin(uygula(M, k.p), yon(d), derin)[0] ?? Infinity, d] as [number, V3]).sort((a, b) => a[0] - b[0]); if (Number.isFinite(Y4[0][0]) && !c.soketler.some(q => q.ad === k.ad)) { const d = Y4[0][1]; pencere('kablo', k.ad, k.p, d, d[0] ? [0, k.en / 2 + 0.75, 3] : [k.en / 2 + 0.75, 0, 3]) } }
    if (y.govde !== govde) continue // ayak yalnız parçanın oturduğu gövdeye konur
    // kartın altı: vida delikleri, yoksa köşe destekleri
    const asagi = yon([0, 0, -1]), don = acilar(M.r), eg = don.some(v => Math.abs(v) > 0.05) && Math.abs(M.r[8]) < 0.9999 ? ` don=${don.map(n).join(',')}` : M.r[8] < 0 ? ' don=180,0,0' : ''
    const alt = (x: number, z: number, r: number, isim: string, yaz: (h: number) => string, ne: Istek['ne']) => { const cev = [0, 1, 2, 3, 4, 5].map(i => ag.isin(uygula(M, [x + Math.cos(i * Math.PI / 3) * (r + 0.9), z + Math.sin(i * Math.PI / 3) * (r + 0.9), 0.05]), asagi, derin)[0] ?? Infinity).sort((a, b) => a - b); if (cev[2] < 1) { o.push({ ad: isim, ne, satir: '', var: true }); return } const h = cev[3]; if (!Number.isFinite(h)) return; const p = uygula(M, [x, z, 0.05 - h]); o.push({ ad: isim, ne, var: false, satir: `${yaz(+(h - 0.05).toFixed(2))} @ ${p.map(n).join(',')}${eg} # ${isim}` }) }
    if (c.delikler.length) c.delikler.forEach((d, i) => { if (d.r >= 0.7) alt(d.p[0], d.p[1], d.r, `${y.ad} vida ${i + 1}`, h => `ayak ${vidaSec(d.r)} h=${n(h)}`, 'vida') })
    else if (kart.tur === 'kart' || cc.defs.get(y.ad)?.board) { const X = kart.h[0] - 2, Y = kart.h[1] - 2; for (const [i, [x, z]] of [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].entries()) alt(x, z, 0.5, `${y.ad} köşe ${i + 1}`, h => `kutu 4,4,${n(h)}`, 'destek') }
  }
  return o
}
