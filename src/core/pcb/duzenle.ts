import { katta, nokUz, pd, sekil, sg } from './geo'
import { absPads, footBox, IZG, viaHata, yolHata } from './pcb'
import type { Foot, Pad, Pcb, PcbHata, Track, Via } from './tip'
type N = [number, number]
const ayni = (a: number, b: number) => Math.abs(a - b) < 0.011
/** Parçaları değiştirir (taşı, döndür, çevir). Pede bağlı yol uçları parçayla birlikte gider. */
export function parcaDegis(b: Pcb, f: (q: Foot) => Foot): Pcb {
  const yeni = b.feet.map(f), kay = new Map<string, [Pad, Pad]>(); b.feet.forEach((q, i) => { if (yeni[i] === q) return; const A = absPads(q), B = absPads(yeni[i]); A.forEach((p, k) => kay.set(p.x.toFixed(2) + ',' + p.y.toFixed(2) + ',' + p.net, [p, B[k]])) })
  const uc = (x: number, y: number, n: number): N => { const k = kay.get(x.toFixed(2) + ',' + y.toFixed(2) + ',' + n); return k && ayni(k[0].x, x) && ayni(k[0].y, y) ? [k[1].x, k[1].y] : [x, y] }
  const cev = (t: Track): Track => { const a = uc(t.x1, t.y1, t.net), c = uc(t.x2, t.y2, t.net); return a[0] === t.x1 && a[1] === t.y1 && c[0] === t.x2 && c[1] === t.y2 ? t : { ...t, x1: a[0], y1: a[1], x2: c[0], y2: c[1] } }
  return { ...b, feet: yeni, pads: yeni.flatMap(absPads), tracks: b.elle ? b.tracks.map(cev) : b.tracks }
}
const izg = (v: number) => Math.round(v / IZG) * IZG
/** Parçayı gövdesinin sol üst köşesi yerinde kalacak biçimde döndürür */
export const dondur = (f: Foot): Foot => { const q = footBox(f), n = { ...f, rot: (f.rot + 90) % 360 }, r = footBox(n); return { ...n, x: n.x + izg(q.x0 - r.x0), y: n.y + izg(q.y0 - r.y0) } }
/** A'dan B'ye yatay/dikey + 45° iki parça */
export function kirik(a: N, c: N, once: boolean): N[] { const dx = c[0] - a[0], dy = c[1] - a[1], m = Math.min(Math.abs(dx), Math.abs(dy)); if (m < 0.01 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.01) return [a, c]; const sx = Math.sign(dx) * m, sy = Math.sign(dy) * m; return [a, once ? [a[0] + sx, a[1] + sy] : [c[0] - sx, c[1] - sy], c] }
export const parcala = (p: N[], layer: 0 | 1, net: number, w: number): Track[] => p.slice(1).map((c, i) => ({ x1: p[i][0], y1: p[i][1], x2: c[0], y2: c[1], layer, net, w })).filter(t => Math.hypot(t.x2 - t.x1, t.y2 - t.y1) > 0.005)
/** Çizilen yolun ilk kural ihlali */
export const cizgiHata = (b: Pcb, T: Track[], haric?: Set<unknown>): PcbHata | null => { for (const t of T) { const h = yolHata(b, t, haric); if (h) return h } return null }
/** Fareye en uygun yol: önce tercih edilen kırılma, engel varsa diğeri */
export function enIyi(b: Pcb, a: N, c: N, layer: 0 | 1, net: number, w: number, once: boolean): { T: Track[]; h: PcbHata | null; pts: N[] } { let ilk: any = null; for (const o of [once, !once]) { const pts = kirik(a, c, o), T = parcala(pts, layer, net, w), h = cizgiHata(b, T); if (!h) return { T, h, pts }; ilk ??= { T, h, pts } } return ilk }
export interface Tutma { x: number; y: number; ped?: Pad; yol?: Track; via?: Via }
/** İmleç altındaki ped/via/yol; yoksa ızgara noktası */
export function tut(b: Pcb, x: number, y: number, kat: 0 | 1, izgara: number, net = -2): Tutma {
  const ok = (n: number) => net === -2 || n === net
  for (const p of b.pads) if (ok(p.net) && (net === -2 || katta(p, kat)) && nokUz(sekil(p), x, y) < 0.15) return { x: p.x, y: p.y, ped: p }
  for (const v of b.vias) if (ok(v.net) && Math.hypot(v.x - x, v.y - y) < v.w / 2 + 0.1) return { x: v.x, y: v.y, via: v }
  const G = Math.round(x / izgara) * izgara, H = Math.round(y / izgara) * izgara; let en: Track | null = null, eu = 1e9; for (const t of b.tracks) if (ok(t.net) && (net === -2 || t.layer === kat)) { const u = pd(x, y, ...sg(t)) - t.w / 2 - (t.layer === kat ? 0.05 : 0); if (u < 0.12 && u < eu) { eu = u; en = t } }
  if (en) { for (const [a, c] of [[en.x1, en.y1], [en.x2, en.y2]]) if (Math.hypot(a - x, c - y) < Math.max(0.5, en.w)) return { x: a, y: c, yol: en }; const u = en.x2 - en.x1, v = en.y2 - en.y1, L = u * u + v * v, t = Math.max(0, Math.min(1, ((x - en.x1) * u + (y - en.y1) * v) / L)); return { x: +(en.x1 + u * t).toFixed(3), y: +(en.y1 + v * t).toFixed(3), yol: en } }
  return { x: +G.toFixed(4), y: +H.toFixed(4) }
}
/** Bir yolun iki ped arasındaki bütün devamı (çatallanmaya ya da pede kadar) */
export function devam(b: Pcb, t: Track): Set<Track | Via> {
  const o = new Set<Track | Via>([t]), is: [number, number, number][] = [[t.x1, t.y1, t.layer], [t.x2, t.y2, t.layer]], T = b.tracks.filter(q => q.net === t.net), P = b.pads.filter(p => p.net === t.net)
  while (is.length) { const [x, y, k] = is.pop()!; if (P.some(p => katta(p, k) && nokUz(sekil(p), x, y) < 0)) continue; const v = b.vias.find(q => q.net === t.net && ayni(q.x, x) && ayni(q.y, y)); if (v) o.add(v); const N = T.filter(q => !o.has(q) && (q.layer === k || v) && ((ayni(q.x1, x) && ayni(q.y1, y)) || (ayni(q.x2, x) && ayni(q.y2, y)))); if (N.length === 1) { const q = N[0]; o.add(q); is.push(ayni(q.x1, x) && ayni(q.y1, y) ? [q.x2, q.y2, q.layer] : [q.x1, q.y1, q.layer]) } }
  return o
}
/** Köşe sürükleme: o noktayı paylaşan bütün yol uçları ve via birlikte gider */
export function koseTasi(b: Pcb, net: number, x: number, y: number, X: number, Y: number): { b: Pcb; h: PcbHata | null } {
  const deg: (Track | Via)[] = [], tracks = b.tracks.map(t => { if (t.net !== net) return t; const a = ayni(t.x1, x) && ayni(t.y1, y), c = ayni(t.x2, x) && ayni(t.y2, y); if (!a && !c) return t; const { oto: _, ...z } = t, q: Track = { ...z, ...(a ? { x1: X, y1: Y } : {}), ...(c ? { x2: X, y2: Y } : {}) }; deg.push(q); return q }).filter(t => Math.hypot(t.x2 - t.x1, t.y2 - t.y1) > 0.005), vias = b.vias.map(v => { if (v.net !== net || !ayni(v.x, x) || !ayni(v.y, y)) return v; const q = { ...v, x: X, y: Y }; deg.push(q); return q }), n = { ...b, tracks, vias }
  let h: PcbHata | null = null; for (const d of deg) h ??= 'layer' in d ? yolHata(n, d) : viaHata(n, d); return { b: n, h }
}
/** Orta noktasından çekilen yolu ikiye böler */
export const bol = (b: Pcb, t: Track, x: number, y: number): Pcb => { const { oto: _, ...z } = t; return { ...b, tracks: b.tracks.flatMap(q => q !== t ? [q] : [{ ...z, x2: x, y2: y }, { ...z, x1: x, y1: y }]) } }
