import { fizikOf } from '../fizik'
import { cember, glbYaz, kutu3, levha, stlYaz, type Parca3 } from '../sistem/ag3'
import type { Circuit } from '../types'
import { don } from './geo'
import { cerceve } from './gerber'
import { footBox, type Pcb } from './pcb'
import { ACIK } from '../sistem/aciklik'
import type { Foot } from './tip'
export const KALINLIK = 1.6
/** Kart eksenleri: x sağa, y yukarı (sol alt köşe 0,0), z kartın alt yüzünden yukarı. Kutular mm. */
export interface KartKutu { ad: string; tur: 'kart' | 'parca' | 'bacak'; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; tahmin: boolean; sicak: boolean; f?: Foot; /** Gövdeden yükselen ince uç: mil, LED başı, sensör gözü */ mil?: boolean }
/** Yuvarlak ucun içine sığan kare */
export const milKare = (cap: number) => cap * 0.354
/** Parçanın kart üstündeki yüksekliği ve gövdenin karttan başladığı yer */
export function parcaBoyu(f: Foot, cc: Circuit): { h: number; tahmin: boolean; sicak: boolean } {
  if (f.sm) return { h: f.kilif === 'soic' ? 1.75 : f.kilif === 'sma' ? 2.3 : 1.2, tahmin: false, sicak: false }; if (f.ref[0] === 'J') return { h: f.kilif === 'klemens' ? 10.2 : 8.5, tahmin: false, sicak: false }
  const d = cc.defs.get(f.c), F = d && fizikOf(d, cc.comps.find(c => c.id === f.c)?.props); return F ? { h: F.yukseklik + (d!.board ? 2.5 : 0), tahmin: F.kaynak === 'tahmin', sicak: !!F.sicak } : { h: 10, tahmin: true, sicak: false }
}
export function kartKutulari(b: Pcb, cc: Circuit): KartKutu[] {
  const o: KartKutu[] = [{ ad: 'pcb', tur: 'kart', x0: 0, y0: 0, z0: 0, x1: b.w, y1: b.h, z1: KALINLIK, tahmin: false, sicak: false }]
  for (const f of b.feet) { const q = footBox(f), { h: tam, tahmin, sicak } = parcaBoyu(f, cc), A = !f.alt && !f.sm && f.ref[0] !== 'J' ? ACIK[f.type] : undefined, uc = A?.mil ? Math.min(A.mil[1], tam - 2) : 0, h = tam - Math.max(0, uc); o.push({ ad: f.c, tur: 'parca', x0: q.x0, y0: b.h - q.y1, z0: f.alt ? -h : KALINLIK, x1: q.x1, y1: b.h - q.y0, z1: f.alt ? 0 : KALINLIK + h, tahmin, sicak, f })
    if (uc > 0) for (const y of A!.yer ?? [[0, 0]]) { const k = don(y[0], y[1], f.rot), x = (q.x0 + q.x1) / 2 + k[0], v = b.h - (q.y0 + q.y1) / 2 - k[1], r = milKare(A!.mil![0]); o.push({ ad: f.c, tur: 'parca', x0: x - r, y0: v - r, z0: KALINLIK + h, x1: x + r, y1: v + r, z1: KALINLIK + tam, tahmin, sicak: false, f, mil: true }) }
    // delikli parçanın altta kalan lehim uçları
    const P = b.pads.filter(p => p.c === f.c && p.drill); if (P.length) o.push({ ad: f.c, tur: 'bacak', x0: Math.min(...P.map(p => p.x - p.w / 2)), y0: b.h - Math.max(...P.map(p => p.y + p.h / 2)), z0: -2, x1: Math.max(...P.map(p => p.x + p.w / 2)), y1: b.h - Math.min(...P.map(p => p.y - p.h / 2)), z1: 0, tahmin: false, sicak: false, f }) }
  return o
}
const RENK = (cc: Circuit, f: Foot) => f.ref[0] === 'J' ? '#2f9e5b' : cc.defs.get(f.c)?.board ? '#14532d' : cc.defs.get(f.c)?.renk ?? '#2a2d31'
/** Kart ve üstündeki parçalar; montaj delikleri gerçek delik olarak çıkar */
export function kartParcalari(b: Pcb, cc: Circuit): Parca3[] {
  const y = (p: [number, number]): [number, number] => [p[0], b.h - p[1]], cik: Parca3[] = [{ ad: 'pcb', renk: '#0c5a34', tri: levha(cerceve(b).map(y), b.delikler.map(d => cember(d.x, b.h - d.y, d.d / 2)), 0, KALINLIK) }]
  for (const k of kartKutulari(b, cc)) if (k.tur === 'parca') cik.push({ ad: k.ad, renk: RENK(cc, k.f!), tri: kutu3(k.x0, k.y0, k.z0, k.x1, k.y1, k.z1) }); return cik
}
export const kartGlb = (b: Pcb, cc: Circuit) => glbYaz(kartParcalari(b, cc))
/** yalniz: parçasız çıplak kart */
export const kartStl = (b: Pcb, cc: Circuit, yalniz = false) => stlYaz(kartParcalari(b, cc).slice(0, yalniz ? 1 : undefined).map(p => p.tri))
export { don }
