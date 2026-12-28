/** STEP çıktısını yazar, sonra bir CAD çekirdeğiyle geri okuyup ölçer. Tutmayan gövde daha sade yüzlerle yeniden yazılır; yanlış dosya sessizce verilmez. */
import { hacim, sinir, type Tri } from './ag3'
import { ayrik, stepYaz, type Duzey } from './step'
import { birlestir, stepParcalari } from './stepoku'
export interface StepGovde { ad: string; tri: Tri; kose?: ArrayLike<number> }
export interface StepSonuc { metin: string; /** Yazılan en iyi dosyada bile hacmi tutmayan gövdeler, yüzde farkıyla */ sapan: { ad: string; fark: number }[]; duzey: Duzey[] }
const alani = (t: Tri) => { let A = 0; for (let i = 0; i < t.length; i += 9) { const a = t[i + 3] - t[i], b = t[i + 4] - t[i + 1], c = t[i + 5] - t[i + 2], d = t[i + 6] - t[i], e = t[i + 7] - t[i + 1], f = t[i + 8] - t[i + 2]; A += Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) / 2 } return A }
/** Geri okunan dosyanın hacim farkı (oran); ölçü ya da parça sayısı tutmuyorsa 1 */
async function olc(s: string, g: StepGovde, V: number, n: number): Promise<number> { try { const P = await stepParcalari(new TextEncoder().encode(s).buffer as ArrayBuffer, false), T = birlestir(P.map(p => p.tri)), a = sinir(T), b = sinir(g.tri); if (P.length !== n || a.a.some((v, i) => Math.abs(v - b.a[i]) > 0.06) || a.b.some((v, i) => Math.abs(v - b.b[i]) > 0.06)) return 1; return Math.abs(hacim(T) / V - 1) } catch { return 1 } }
export async function stepHazirla(G: StepGovde[], tarih?: string): Promise<StepSonuc> {
  const duzey: Duzey[] = [], sapan: StepSonuc['sapan'] = []; let tek = ''; for (const g of G) {
    // gerçek yüzey, düz parçalı ağdan yüzey başına birkaç mikron farklıdır
    const V = hacim(g.tri), pay = 0.0008 + 0.004 * alani(g.tri) / Math.max(1e-6, Math.abs(V)), n = ayrik(g.tri, g.kose).length; let en: { d: Duzey; f: number } | null = null; for (const d of [3, 2, 1, 0] as Duzey[]) { if (d === 0 && g.tri.length > 9 * 30000) break; const s = stepYaz([{ ...g, duzey: d }], tarih), f = await olc(s, g, V, n); if (!en || f < en.f) { en = { d, f }; tek = s } if (f <= pay) { en = { d, f }; tek = s; break } } duzey.push(en!.d); if (en!.f > pay) sapan.push({ ad: g.ad, fark: +(en!.f * 100).toFixed(1) }) }
  return { metin: G.length === 1 ? tek : stepYaz(G.map((g, i) => ({ ...g, duzey: duzey[i] })), tarih), sapan, duzey }
}
