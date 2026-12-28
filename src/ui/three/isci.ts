/** Gövde hesabını yapan arka plan işçisi; Sistem sekmesi ve şekil düzenleyicisi aynı işçiyi kullanır */
import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { V3 } from '../../core/sistem/ag3'
import { sekilDosyalari, type Kati } from '../../core/sistem/kati'
import { govdeGetir } from '../govde'
export type Ag = { geo: T.BufferGeometry; s: { a: V3; b: V3 } } | { err: string }
let isci: Worker | null = null, no = 0; const bek = new Map<number, (d: any) => void>()
/** Okunan gövdeler; sekme kapanıp açılınca yeniden okunmaz */
export const okunan = new Map<string, Ag>()
export const iste = (m: any, tasi: Transferable[] = []) => new Promise<any>(ok => { isci ??= (() => { const w = new Worker(new URL('../sistem.isci.ts', import.meta.url), { type: 'module' }); w.onmessage = e => { bek.get(e.data.no)?.(e.data); bek.delete(e.data.no) }; w.onerror = () => { for (const f of bek.values()) f({ err: 'Hesaplanamadı' }); bek.clear(); isci = null; okunan.clear() }; return w })(); bek.set(++no, ok); isci.postMessage({ ...m, no }, tasi) })
/** Şekil motorunu bir kez çalıştırıp önbelleğe aldırır: sonra internetsiz de açılır */
export const isit = async () => { if (isci) return; await iste({ is: 'sekil', anahtar: '', ad: 'a', metin: { a: 'kutu 1,1,1' }, dosya: {}, taslak: true }); if (no === 1) { (isci as Worker | null)?.terminate(); isci = null } }
/** Kullanılmayan eski gövdeleri iki tarafta birden bırakır */
export function unut(kalan: Set<string>) { for (const [k, a] of okunan) { if (okunan.size <= 24) return; if (kalan.has(k)) continue; okunan.delete(k); if ('geo' in a) a.geo.dispose(); void iste({ is: 'unut', anahtar: k }) } }
export function geoYap(tri: Float32Array): T.BufferGeometry { let q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(tri, 3)); if (tri.length < 9 * 60000) q = toCreasedNormals(q, 0.5); else q.computeVertexNormals(); q.computeBoundingSphere(); return q }
/** Kenar çizgileri; vida dişi gibi çok ince yüzeylerde yalnız keskin kenarlar çizilir */
export function kenarlar(g: T.BufferGeometry): T.BufferGeometry { let e: T.BufferGeometry = new T.EdgesGeometry(g, 28); if (e.getAttribute('position').count > 9000) { e.dispose(); e = new T.EdgesGeometry(g, 62) } return e }
/** Geri okununca hacmi tutmayan gövdeler sessizce geçilmez */
export const sapanIleti = (S?: { ad: string; fark: number }[]) => S?.length ? `STEP yazıldı ama CAD programında farklı açılabilir: ${S.map(q => `${q.ad} %${q.fark}`).join(', ')}. Ölçüsünü denetle ya da 3MF kullan.` : ''
export async function dosyalar(ad: string, metin: Record<string, string>) { const o: Record<string, ArrayBuffer> = {}; for (const y of sekilDosyalari(ad, metin)) { const b = await govdeGetir(y); if (!('err' in b)) o[y] = b } return o }
/** Çizilen gövdeyi kurar ve denetim için işçide saklar */
export async function sekilAg(anahtar: string, ad: string, metin: Record<string, string>): Promise<Ag> { const r = await iste({ is: 'sekil', anahtar, ad, metin, dosya: await dosyalar(ad, metin), taslak: false }); if (r.err) return { err: r.err }; const k = r.k as Kati; if (!k.tri.length || k.diags.some(d => d.sev === 'hata')) return { err: k.diags.find(d => d.sev === 'hata')?.msg ?? 'Şekil boş' }; return { geo: geoYap(k.tri), s: k.s } }
export function etiket(s: string) { const c = document.createElement('canvas'), x = c.getContext('2d')!; x.font = '600 34px "Segoe UI",sans-serif'; c.width = Math.ceil(x.measureText(s).width) + 24; c.height = 48; x.font = '600 34px "Segoe UI",sans-serif'; x.fillStyle = '#15181ad0'; x.beginPath(); x.roundRect(0, 0, c.width, 48, 10); x.fill(); x.fillStyle = '#fff'; x.fillText(s, 12, 36); const p = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false })); p.scale.set(c.width / 48 * 0.028, 0.028, 1); p.renderOrder = 9; return p }
