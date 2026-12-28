/**
 * STEP dosyasını okur. Yüzeyleri OpenCascade üçgenlere böler (occt-import-js, LGPL-2.1; ayrı dosyadır ve yalnız STEP açılınca yüklenir).
 * Ölçü birimi dosyanın içinden gelir; sonuç her zaman mm'dir.
 */
import { govdeOku, sinir, type Tri } from './ag3'
interface Dugum { name: string; meshes: number[]; children: Dugum[] }
interface Okunan { success: boolean; root: Dugum; meshes: { name: string; attributes: { position: { array: number[] } }; index: { array: number[] } }[] }
interface Okuyucu { ReadStepFile(b: Uint8Array, a: { linearUnit: string; linearDeflectionType: string; linearDeflection: number; angularDeflection: number }): Okunan }
/** Ortama göre değişen iki şey: okuyucunun kendisi ve wasm dosyasının yeri */
export const okuyucu: { yukle: () => Promise<(a?: { locateFile: () => string }) => Promise<Okuyucu>>; wasm?: string } = { yukle: () => import('occt-import-js').then((m: any) => m.default ?? m) }
export interface StepParca { ad: string; tri: Tri }
export const stepMi = (ad: string) => /\.(step|stp)$/i.test(ad)
/** Son açılan dosyalar: şekil her değiştiğinde aynı dosya yeniden okunmaz */
const bellek = new Map<string, Promise<StepParca[]>>()
const oz = (b: Uint8Array) => { let h = 0x811c9dc5, g = 5381; for (let i = 0; i < b.length; i++) { h = Math.imul(h ^ b[i], 0x01000193); g = Math.imul(g, 33) + b[i] | 0 } return `${b.length}.${h}.${g}` }
/** Dosyadaki katı parçalar, montajdaki yerlerinde. Aynı adlılara sıra numarası eklenir */
export function stepParcalari(buf: ArrayBuffer, sakla = true): Promise<StepParca[]> {
  const b = new Uint8Array(buf); if (!sakla) return ac(b); const k = oz(b); let p = bellek.get(k); if (p) return p
  if (bellek.size >= 6) bellek.delete(bellek.keys().next().value!); p = ac(b); bellek.set(k, p); p.catch(() => bellek.delete(k)); return p
}
async function ac(b: Uint8Array): Promise<StepParca[]> {
  if (!/ISO-10303-21/.test(new TextDecoder('latin1').decode(b.subarray(0, 4096)))) throw Error('Dosya STEP biçiminde değil.')
  // her dosyada yeni okuyucu: büyük dosyanın belleği geri verilir, bozuk dosya sonrakini etkilemez
  const O = await (await okuyucu.yukle())(okuyucu.wasm ? { locateFile: () => okuyucu.wasm! } : undefined), oku = (sapma: number, aci: number) => { try { return O.ReadStepFile(b, { linearUnit: 'millimeter', linearDeflectionType: 'absolute_value', linearDeflection: sapma, angularDeflection: aci }) } catch { return null } }
  let r = oku(0.03, 0.2); if (r?.success && r.meshes.reduce((s, m) => s + m.index.array.length, 0) > 1.8e6) r = oku(0.2, 0.5) ?? r
  if (!r?.success) throw Error('STEP dosyası okunamadı; dosya bozuk olabilir.')
  const ad = new Map<number, string>(), gez = (d: Dugum, ust: string) => { const a = d.name || ust; for (const i of d.meshes) if (!ad.has(i)) ad.set(i, a); for (const c of d.children) gez(c, a) }; gez(r.root, '')
  const say = new Map<string, number>(), o: StepParca[] = []; r.meshes.forEach((m, i) => {
    const P = m.attributes.position.array, I = m.index.array; if (!I.length) return; const tri = new Float32Array(I.length * 3); I.forEach((v, j) => { for (let k = 0; k < 3; k++) tri[j * 3 + k] = P[v * 3 + k] })
    const a = ((/^(solid|master|body|compound|shape|part)?\d*$/i.test(m.name) ? ad.get(i) || m.name : m.name) || 'parça').replace(/["\r\n]/g, ' ').trim() || 'parça', n = (say.get(a) ?? 0) + 1; say.set(a, n); o.push({ ad: n > 1 ? `${a} (${n})` : a, tri }) })
  if (!o.length) throw Error(/DOCUMENT_FILE|EXTERNALLY_DEFINED/.test(new TextDecoder('latin1').decode(b)) ? 'Bu montajın parçaları başka dosyalarda; parça dosyalarını tek tek aç ya da CAD programından tek dosya olarak dışa aktar.' : 'STEP dosyasında katı gövde yok.'); return o
}
const uclar = new WeakMap<Tri, number[]>()
export const birlestir = (P: Tri[]): Tri => { const o = new Float32Array(P.reduce((s, t) => s + t.length, 0)), u: number[] = []; let i = 0; for (const t of P) { o.set(t, i); i += t.length; u.push(i) } uclar.set(o, u); return o }
/** Birleştirilmiş ağın parçaları: birbirine değen parçalar çıktıda kaynamasın */
export const parcalari = (t: Tri): Tri[] => { const u = uclar.get(t) ?? [t.length]; return u.map((b, i) => t.slice(i ? u[i - 1] : 0, b)) }
/** Gövde dosyasını biçimine göre açar. parca: STEP montajındaki tek parçanın adı */
export async function govdeAc(ad: string, buf: ArrayBuffer, birim = 'mm', parca?: string): Promise<Tri> {
  if (!stepMi(ad)) return govdeOku(ad, buf, birim); const P = await stepParcalari(buf); if (!parca) return birlestir(P.map(p => p.tri))
  const k = P.find(p => p.ad === parca) ?? P.find(p => p.ad.toLocaleLowerCase('tr') === parca.toLocaleLowerCase('tr')); if (!k) throw Error(`Dosyada "${parca}" adında parça yok. Parçalar: ${P.slice(0, 8).map(p => p.ad).join(', ')}`); return k.tri.slice()
}
export const stepOzet = async (buf: ArrayBuffer) => (await stepParcalari(buf)).map(p => ({ ad: p.ad, s: sinir(p.tri), n: p.tri.length / 9 }))
